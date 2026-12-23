export const N = 6, LIMIT = 12, GOAL = 9, BELL_GOAL = 4;
export const flavors = ['樱花', '抹茶', '柚子', '芋泥', '牛奶'];
export const x = i => i % N, y = i => Math.floor(i / N);
export function near(a, b) {
  return a !== b && Math.abs(x(a) - x(b)) <= 1 && Math.abs(y(a) - y(b)) <= 1;
}
const neighbors = Array.from({length: N*N}, (_, i) =>
  Array.from({length:N*N}, (_, j) => j).filter(j => near(i, j)));

export function londonDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Europe/London', day:'2-digit', month:'2-digit', year:'numeric'
  }).formatToParts(date);
  const get = type => parts.find(p => p.type === type).value;
  return get('year') + get('month') + get('day');
}

function random(s, n) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return Math.floor(s.rng / 4294967296 * n);
}
function shuffle(s, a) {
  for (let i = a.length - 1; i; i--) {
    const j = random(s, i+1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function draw(s) {
  if (!s.bag.length) s.bag = shuffle(s, Array.from({length:20}, (_,i) => i%5));
  return s.bag.pop();
}

export function hint(s, size = 3) {
  function visit(path) {
    if (path.length >= size) return path;
    for (const j of neighbors[path.at(-1)]) {
      if (s.board[j] !== s.board[path[0]] || path.includes(j)) continue;
      const result = visit(path.concat(j));
      if (result) return result;
    }
  }
  const wanted = i => s.orders.includes(s.board[i]) && s.counts[s.board[i]] < GOAL;
  const starts = s.board.map((_,i) => i).sort((a,b) => wanted(b) - wanted(a));
  for (const i of starts) {
    const path = visit([i]);
    if (path) return path;
  }
}

// Preserve every piece on a dead board. Bound the retry loop even for unlucky seeds.
export function ensureMove(s, size = 3) {
  if (hint(s, size)) return false;
  for (let i=0; i<16; i++) {
    shuffle(s, s.board);
    if (hint(s, size)) return true;
  }
  const type = flavors.findIndex((_, t) => s.board.filter(v => v === t).length >= size);
  for (let i=0; i<size; i++) {
    const j = s.board.indexOf(type, i);
    [s.board[i], s.board[j]] = [s.board[j], s.board[i]];
  }
  return true;
}
function initial(seed) {
  const s = {rng:seed, board:[], orders:[], counts:[0,0,0,0,0], bag:[], left:LIMIT, score:0, longest:0};
  s.orders = shuffle(s,[0,1,2,3,4]).slice(0,3).sort();
  s.board = Array.from({length:N*N}, () => draw(s));
  ensureMove(s, 5);
  return s;
}
export const completed = s => s.orders.filter(t => s.counts[t] >= GOAL).length;
export const won = s => completed(s) === s.orders.length;

export function preview(path) {
  const end = path.at(-1), cleared = new Set(path);
  for (let i=0; i<N; i++) {
    if (path.length >= 5) cleared.add(y(end)*N + i);
    if (path.length >= 7) cleared.add(i*N + x(end));
  }
  const points = cleared.size * 10 + Math.max(0, path.length-3)**2 * 5;
  return {cleared, points};
}

export function forecast(s,path) {
  const {cleared,points}=preview(path);
  const collected=cleared.has(bellCell(s));
  const counts=s.counts.slice();
  for (const i of cleared) counts[s.board[i]]++;
  const bonus=(completed({...s,counts})-completed(s))*100;
  return {cleared,points:points+bonus,bonus,collected,counts};
}

export function play(s, path) {
  if (!s.left || path.length < 3 || new Set(path).size !== path.length ||
    path.some((i,k) => !Number.isInteger(i) || i < 0 || i >= N*N ||
      s.board[i] !== s.board[path[0]] || (k && !near(i,path[k-1])))) return null;
  const {cleared,points,bonus,collected,counts}=forecast(s,path);
  s.counts=counts;
  if(collected)s.bells++;
  s.score += points;
  s.longest = Math.max(s.longest, path.length);
  s.left--;
  const drops = Array(N*N).fill(0);
  for (let col=0; col<N; col++) {
    let dest = N-1;
    for (let src=N-1; src>=0; src--) {
      if (cleared.has(src*N+col)) continue;
      s.board[dest*N+col] = s.board[src*N+col];
      drops[dest*N+col] = dest-src;
      dest--;
    }
    for (let row=dest; row>=0; row--) {
      s.board[row*N+col] = draw(s);
      drops[row*N+col] = dest+1;
    }
  }
  const mixed = s.left > 0 && ensureMove(s);
  if (mixed) drops.fill(N);
  return {cleared, points, bonus, drops, mixed, collected};
}

// Use a simple player as a witness for each offered board, including the refill sequence.
export function trial(s) {
  const moves = [];
  while (!won(s) && s.left) {
    const path = hint(s, 7) || hint(s, 5) || hint(s);
    moves.push(path);
    play(s, path);
  }
  return moves;
}
function deal(seed) {
  let candidate = Number(seed) >>> 0;
  for (let tries=0; tries<24; tries++) {
    const test = initial(candidate);
    trial(test);
    if (won(test)) return initial(candidate);
    candidate = (candidate + 2654435761) >>> 0;
  }
  return initial(20261223);
}

export function create(seed) {
  const s=deal(seed);
  // Independent sequence: never alter the order, board or refill RNG.
  const sequence=shuffle({rng:Number(seed)^0x543210},Array.from({length:N*N},(_,i)=>i));
  // Teach the sweep on move one. Prefer a bell outside the hand-drawn chain.
  const first=hint(s,5);
  const row=y(first.at(-1));
  const i=sequence.findIndex(cell=>y(cell)===row && !first.includes(cell));
  [sequence[0],sequence[i]]=[sequence[i],sequence[0]];
  return {...s, bells:0, bellCells:sequence.slice(0,LIMIT)};
}
export const bellCell = s => s.bellCells?.[LIMIT-s.left];
export const medal = s => won(s) && s.bells>=BELL_GOAL;
export const tiers = [1000, 1400];
export function stars(s) {
  return won(s) ? 1 + tiers.filter(threshold => s.score >= threshold).length : 0;
}
