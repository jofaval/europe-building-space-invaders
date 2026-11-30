const DESIGNS = [
  [
    '...h.....h...',
    '....m...m....',
    '..hhmmmmmhh..',
    '.hmmhmmmhmms.',
    'hmmddmmmddmms',
    'hmmeemmmeemms',
    '.smmmmmmmmmS.',
    '..sssdSdsss..',
    '.shm.....mhs.',
    'hm.........ms'
  ],
  [
    '.h.........h.',
    '.mh..hhh..hm.',
    '..hhmmmmmhhs.',
    '.hmmmmmmmmmmh',
    'hmddemmmeddms',
    'smmeemmmeemms',
    '.smmmdmdmmms.',
    '..hmmSSSmmh..',
    '.hm.s...s.mh.',
    '.ss.......ss.'
  ],
  [
    '.....hhh.....',
    '....hmmmhh...',
    '...hmmhmmmh..',
    '.hhmmmmmmmmh.',
    'hmmmeemeeemms',
    'smmdeddeddmms',
    '..smmmmmmms..',
    '.hmssdSdssmh.',
    '.ms.hm.mh.sm.',
    'ss..ss.ss..ss'
  ]
];
export const ENEMY_COLORS = ['#56ede5', '#bd8bff', '#ff75a1'];
const PALETTES = [
  {h:'#b1fff4',m:'#52ddd5',s:'#1ba6af',S:'#12677c',d:'#253256',e:'#0f414e'},
  {h:'#ebc6ff',m:'#bd89fc',s:'#8753d0',S:'#573a8c',d:'#413163',e:'#302344'},
  {h:'#ffcbcc',m:'#ff7e9f',s:'#d64779',S:'#91375e',d:'#663650',e:'#452039'}
];
const cache = new Map();
export function sprite(type, frame = 0) {
  const key = type * 2 + frame;
  if (cache.has(key)) return cache.get(key);
  const image = document.createElement('canvas');
  image.width = 15; image.height = 12;
  const c = image.getContext('2d');
  const art = DESIGNS[type];
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < art.length; y++) {
      for (let x = 0; x < art[y].length; x++) {
        const ch = art[y][x];
        if (ch === '.') continue;
        const shift = frame && y > 7 ? (x < 5 ? 1 : x > 7 ? -1 : 0) : 0;
        c.fillStyle = pass ? PALETTES[type][ch] : '#271d40';
        c.fillRect(x + 1 + shift, y + 1, pass ? 1 : 2, pass ? 1 : 2);
      }
    }
  }
  cache.set(key, image);
  return image;
}

export function drawEnemy(c, type, x, y, frame, scale = 2) {
  const s = sprite(type, frame);
  c.drawImage(s, Math.round(x - 7.5 * scale), Math.round(y - 6 * scale), 15 * scale, 12 * scale);
}

export function poly(c, pts, color) {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => i ? c.lineTo(Math.round(x), Math.round(y)) : c.moveTo(Math.round(x), Math.round(y)));
  c.closePath();
  c.fill();
}

export function drawShip(c, x, y, t, lean = 0) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.transform(1, 0, lean * .14, 1, 0, 0);
  const jet = 5 + Math.round(3 * Math.sin(t * 37));
  const glow = c.createRadialGradient(0,14,1,0,14,22);
  glow.addColorStop(0,'#52dffb74'); glow.addColorStop(1,'#50cafa00');
  c.fillStyle = glow; c.fillRect(-23,-8,46,46);
  for (const sx of [-1, 1]) {
    c.save(); c.scale(sx, 1);
    poly(c,[[3,9],[8,9],[8,15],[6,17],[5,18+jet],[3,15]],'#358feb');
    poly(c,[[3,10],[7,10],[6,17],[4,20],[4,15]],'#64f7ff');
    c.fillStyle='#f0ffff';c.fillRect(4,10,2,6);
    poly(c,[[0,-20],[3,-17],[5,-5],[10,2],[13,-1],[14,-7],[16,-6],[17,4],[22,9],[22,14],[18,14],[12,10],[7,10],[7,14],[2,14],[0,9]],'#122840');
    poly(c,[[0,-18],[2,-16],[4,-5],[6,0],[12,5],[15,1],[16,5],[20,10],[20,12],[13,8],[6,7],[4,10],[0,9]],sx === 1 ? '#789baa' : '#c1e3e1');
    poly(c,[[3,-8],[5,-2],[15,7],[19,10],[13,8],[6,5],[4,6]],'#f7ffef');
    poly(c,[[3,1],[10,6],[9,9],[6,9],[5,7],[3,8]],'#2a6f82');
    poly(c,[[12,3],[14,2],[14,-5],[15,-4],[15,4],[19,8],[17,8]],'#a8edf0');
    c.fillStyle='#9bffb4';c.fillRect(14,-6,2,3);
    c.fillStyle='#3e677e';c.fillRect(3,8,5,4);
    c.fillStyle='#83e5ed';c.fillRect(3,12,5,1);
    c.restore();
  }
  poly(c,[[0,-18],[2,-15],[3,-7],[2,4],[0,7],[-2,4],[-3,-7],[-2,-15]],'#ddfff1');
  poly(c,[[0,-12],[2,-8],[2,-2],[0,2],[-2,-1],[-2,-8]],'#17758f');
  c.fillStyle='#73f7ff';c.fillRect(-1,-9,2,7);
  c.fillStyle='#f2ffff';c.fillRect(-1,-9,1,3);
  c.fillStyle='#68bbc8';c.fillRect(-1,6,2,4);
  c.restore();
}
