// DEEPFALL — procedural dungeon: rooms + corridors, prerendered floor, wall sprites, flow fields
const T = 40, WALL_H = 30;
const BIOMES = [
  { name: 'The Ossuary', floor: [62, 58, 54], var: 14, mortar: 'rgba(0,0,0,0.45)', wallTop: '#26232a', wallFront: [70, 62, 56], torch: '#ffae4a', ambient: [8, 6, 10], fog: 'rgba(40,30,60,0.0)' },
  { name: 'Ember Caverns', floor: [70, 50, 42], var: 16, mortar: 'rgba(20,0,0,0.5)', wallTop: '#2a1a17', wallFront: [84, 52, 40], torch: '#ff7a2a', ambient: [14, 5, 4] },
  { name: 'The Drowned Abyss', floor: [42, 54, 62], var: 12, mortar: 'rgba(0,0,10,0.5)', wallTop: '#161c24', wallFront: [46, 60, 72], torch: '#6ad0ff', ambient: [3, 7, 12] },
  { name: 'Halls of the Cinder King', floor: [60, 40, 46], var: 14, mortar: 'rgba(10,0,5,0.55)', wallTop: '#24141a', wallFront: [80, 44, 54], torch: '#ff4a3a', ambient: [12, 3, 6] },
];
function biomeFor(floor) { if (floor % 3 === 0) return BIOMES[3]; return BIOMES[Math.floor((floor - 1) / 3) % 3]; }

function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class Dungeon {
  constructor(floor, seed, opts = {}) {
    this.floor = floor; this.seed = seed; this.boss = floor % 3 === 0; this.biome = biomeFor(floor);
    const R = this.R = mulberry(seed);
    this.W = this.boss ? 44 : 72; this.H = this.boss ? 52 : 72;
    this.grid = new Uint8Array(this.W * this.H); // 0 solid, 1 floor
    this.explored = new Uint8Array(this.W * this.H);
    this.rooms = []; this.torches = []; this.decals = []; this.braziers = [];
    if (this.boss) this.genBoss(); else this.genRooms();
    this.findWalls(); this.placeTorches();
    this.dist = new Int16Array(this.W * this.H); this.distFrom = -1;
  }
  idx(x, y) { return y * this.W + x; }
  solid(cx, cy) { if (cx < 0 || cy < 0 || cx >= this.W || cy >= this.H) return true; return this.grid[cy * this.W + cx] === 0; }
  solidAt(px, py) { return this.solid(Math.floor(px / T), Math.floor(py / T)); }
  carve(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i > 0 && j > 0 && i < this.W - 1 && j < this.H - 1) this.grid[j * this.W + i] = 1; }
  genRooms() {
    const R = this.R; const target = 11 + ((R() * 4) | 0);
    for (let tries = 0; tries < 400 && this.rooms.length < target; tries++) {
      const w = 7 + ((R() * 8) | 0), h = 6 + ((R() * 7) | 0);
      const x = 2 + ((R() * (this.W - w - 4)) | 0), y = 2 + ((R() * (this.H - h - 4)) | 0);
      if (this.rooms.some(r => x < r.x + r.w + 3 && x + w + 3 > r.x && y < r.y + r.h + 3 && y + h + 3 > r.y)) continue;
      this.rooms.push({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 });
    }
    this.rooms.forEach(r => this.carve(r.x, r.y, r.w, r.h));
    // connect: Prim-style MST by distance, plus 2 extra loops
    const conn = [this.rooms[0]], rest = this.rooms.slice(1);
    while (rest.length) {
      let best = null, bd = 1e9;
      for (const a of conn) for (const b of rest) { const d = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy); if (d < bd) { bd = d; best = [a, b]; } }
      this.corridor(best[0], best[1]); conn.push(best[1]); rest.splice(rest.indexOf(best[1]), 1);
    }
    for (let i = 0; i < 2; i++) this.corridor(this.rooms[(R() * this.rooms.length) | 0], this.rooms[(R() * this.rooms.length) | 0]);
    // pillars in big rooms
    for (const r of this.rooms) if (r.w >= 11 && r.h >= 9 && R() < 0.6) {
      for (const [px, py] of [[r.x + 2, r.y + 2], [r.x + r.w - 3, r.y + 2], [r.x + 2, r.y + r.h - 3], [r.x + r.w - 3, r.y + r.h - 3]]) this.grid[this.idx(px, py)] = 0;
    }
    // start + stairs (farthest by path)
    this.start = this.rooms[0];
    const d = this.bfs(Math.floor(this.start.cx), Math.floor(this.start.cy));
    let far = this.rooms[1], fd = -1;
    for (const r of this.rooms) { const v = d[this.idx(Math.floor(r.cx), Math.floor(r.cy))]; if (v > fd) { fd = v; far = r; } }
    this.stairsRoom = far;
    this.stairs = { x: (Math.floor(far.cx) + 0.5) * T, y: (Math.floor(far.cy) + 0.5) * T };
    this.grid[this.idx(Math.floor(far.cx), Math.floor(far.cy))] = 1;
    this.spawn = { x: (Math.floor(this.start.cx) + 0.5) * T, y: (Math.floor(this.start.cy) + 0.5) * T };
  }
  corridor(a, b) {
    const R = this.R; let x = Math.floor(a.cx), y = Math.floor(a.cy); const tx = Math.floor(b.cx), ty = Math.floor(b.cy);
    const wide = 2 + (R() < 0.5 ? 1 : 0);
    const horizFirst = R() < 0.5;
    const stepX = () => { while (x !== tx) { this.carve(x - 1, y - 1, wide, wide); x += Math.sign(tx - x); } };
    const stepY = () => { while (y !== ty) { this.carve(x - 1, y - 1, wide, wide); y += Math.sign(ty - y); } };
    if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
    this.carve(x - 1, y - 1, wide, wide);
  }
  genBoss() {
    const W = this.W, H = this.H;
    const entry = { x: (W >> 1) - 5, y: H - 12, w: 10, h: 8 }; entry.cx = entry.x + entry.w / 2; entry.cy = entry.y + entry.h / 2;
    const arena = { x: (W >> 1) - 15, y: 4, w: 30, h: 26 }; arena.cx = arena.x + arena.w / 2; arena.cy = arena.y + arena.h / 2;
    this.carve(entry.x, entry.y, entry.w, entry.h); this.carve(arena.x, arena.y, arena.w, arena.h);
    this.carve((W >> 1) - 2, arena.y + arena.h, 4, entry.y - arena.y - arena.h);
    for (const [px, py] of [[arena.x + 5, arena.y + 5], [arena.x + arena.w - 6, arena.y + 5], [arena.x + 5, arena.y + arena.h - 6], [arena.x + arena.w - 6, arena.y + arena.h - 6]]) this.grid[this.idx(px, py)] = 0;
    this.rooms = [entry, arena]; this.start = entry; this.arena = arena; this.stairsRoom = arena;
    this.spawn = { x: (entry.cx) * T, y: (entry.cy + 1) * T };
    this.stairs = { x: arena.cx * T, y: (arena.y + 3) * T, hidden: true };
    for (const [bx, by] of [[arena.x + 1, arena.y + 1], [arena.x + arena.w - 2, arena.y + 1], [arena.x + 1, arena.y + arena.h - 2], [arena.x + arena.w - 2, arena.y + arena.h - 2]]) this.braziers.push({ x: (bx + 0.5) * T, y: (by + 0.5) * T });
  }
  findWalls() {
    this.wall = new Uint8Array(this.W * this.H);
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      if (this.grid[this.idx(x, y)]) continue;
      let adj = false;
      for (let j = -1; j <= 1 && !adj; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < this.W && Y < this.H && this.grid[this.idx(X, Y)]) { adj = true; break; } }
      if (adj) this.wall[this.idx(x, y)] = 1 + ((this.R() * 4) | 0);
    }
  }
  placeTorches() {
    let n = 0;
    for (let y = 1; y < this.H - 1; y++) for (let x = 1; x < this.W - 1; x++) {
      if (this.wall[this.idx(x, y)] && this.grid[this.idx(x, y + 1)] && this.R() < 0.09) {
        if (this.torches.some(t => Math.abs(t.cx - x) + Math.abs(t.cy - y) < 6)) continue;
        this.torches.push({ cx: x, cy: y, x: (x + 0.5) * T, y: (y + 1) * T - WALL_H * 0.4, ph: this.R() * 10 }); n++;
      }
    }
  }
  bfs(sx, sy, maxD = 999) {
    const d = new Int16Array(this.W * this.H).fill(-1); if (this.solid(sx, sy)) return d;
    const q = new Int32Array(this.W * this.H); let h = 0, t = 0; q[t++] = this.idx(sx, sy); d[q[0]] = 0;
    while (h < t) {
      const c = q[h++], cx = c % this.W, cy = (c / this.W) | 0, cd = d[c]; if (cd >= maxD) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (this.solid(nx, ny)) continue; const ni = this.idx(nx, ny); if (d[ni] < 0) { d[ni] = cd + 1; q[t++] = ni; } }
    }
    return d;
  }
  updateFlow(px, py) {
    const cx = Math.floor(px / T), cy = Math.floor(py / T), k = this.idx(cx, cy);
    if (k === this.distFrom) return; this.distFrom = k; this.dist = this.bfs(cx, cy, 40);
  }
  // direction for a monster to follow the flow field toward player
  flowDir(x, y) {
    const cx = Math.floor(x / T), cy = Math.floor(y / T); const cd = this.dist[this.idx(cx, cy)];
    if (cd < 0) return null;
    let best = null, bd = cd;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cx + dx, ny = cy + dy; if (this.solid(nx, ny)) continue;
      if (dx && dy && (this.solid(cx + dx, cy) || this.solid(cx, cy + dy))) continue;
      const v = this.dist[this.idx(nx, ny)]; if (v >= 0 && v < bd) { bd = v; best = [nx, ny]; }
    }
    if (!best) return null;
    const tx = (best[0] + 0.5) * T - x, ty = (best[1] + 0.5) * T - y, l = Math.hypot(tx, ty) || 1; return [tx / l, ty / l];
  }
  los(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / (T / 3));
    for (let i = 1; i < n; i++) { const t = i / n; if (this.solidAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false; }
    return true;
  }
  path(x0, y0, x1, y1) {
    const sx = Math.floor(x0 / T), sy = Math.floor(y0 / T); let tx = Math.floor(x1 / T), ty = Math.floor(y1 / T);
    if (this.solid(tx, ty)) { let f = null; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!this.solid(tx + dx, ty + dy)) { f = [tx + dx, ty + dy]; break; } if (!f) return null; tx = f[0]; ty = f[1]; x1 = (tx + 0.5) * T; y1 = (ty + 0.5) * T; }
    const d = this.bfs(tx, ty, 999); if (d[this.idx(sx, sy)] < 0) return null;
    const pts = []; let cx = sx, cy = sy, guard = 0;
    while ((cx !== tx || cy !== ty) && guard++ < 2000) {
      let best = null, bd = d[this.idx(cx, cy)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (this.solid(nx, ny)) continue; const v = d[this.idx(nx, ny)]; if (v >= 0 && v < bd) { bd = v; best = [nx, ny]; } }
      if (!best) break; cx = best[0]; cy = best[1]; pts.push({ x: (cx + 0.5) * T, y: (cy + 0.5) * T });
    }
    if (pts.length) pts[pts.length - 1] = { x: x1, y: y1 };
    // string-pull
    const out = []; let ax = x0, ay = y0, i = 0;
    while (i < pts.length) { let j = pts.length - 1; while (j > i && !this.los(ax, ay, pts[j].x, pts[j].y)) j--; out.push(pts[j]); ax = pts[j].x; ay = pts[j].y; i = j + 1; }
    return out;
  }
  reveal(px, py, r = 9) {
    const cx = Math.floor(px / T), cy = Math.floor(py / T);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r) continue; const X = cx + i, Y = cy + j; if (X >= 0 && Y >= 0 && X < this.W && Y < this.H) this.explored[this.idx(X, Y)] = 1; }
  }
  randomFloorIn(room, margin = 1) {
    for (let k = 0; k < 40; k++) { const x = room.x + margin + ((this.R() * (room.w - margin * 2)) | 0), y = room.y + margin + ((this.R() * (room.h - margin * 2)) | 0); if (!this.solid(x, y)) return { x: (x + 0.5) * T, y: (y + 0.5) * T }; }
    return { x: room.cx * T, y: room.cy * T };
  }
  // ---------- rendering assets ----------
  prerender() {
    const B = this.biome, R = mulberry(this.seed ^ 0x9e3779b9);
    const c = document.createElement('canvas'); c.width = this.W * T; c.height = this.H * T; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      if (!this.grid[this.idx(x, y)]) continue;
      const px = x * T, py = y * T;
      // flagstones: 2x2 sub-stones or a single slab
      const split = R() < 0.55;
      const stones = split ? [[0, 0, T / 2, T / 2], [T / 2, 0, T / 2, T / 2], [0, T / 2, T / 2, T / 2], [T / 2, T / 2, T / 2, T / 2]] : [[0, 0, T, T]];
      for (const s of stones) {
        const v = (R() - 0.5) * B.var; const [r0, g0, b0] = B.floor;
        g.fillStyle = `rgb(${r0 + v | 0},${g0 + v | 0},${b0 + v | 0})`; g.fillRect(px + s[0], py + s[1], s[2], s[3]);
        // bevel
        g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(px + s[0], py + s[1], s[2], 2);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px + s[0], py + s[1] + s[3] - 2, s[2], 2);
        g.strokeStyle = B.mortar; g.lineWidth = 1.5; g.strokeRect(px + s[0] + 0.5, py + s[1] + 0.5, s[2] - 1, s[3] - 1);
      }
      if (R() < 0.12) { // crack
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.beginPath(); let cx = px + R() * T, cy = py + R() * T; g.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) { cx += (R() - 0.5) * 16; cy += (R() - 0.5) * 16; g.lineTo(cx, cy); } g.stroke();
      }
      if (R() < 0.05) { // bones / rubble
        g.fillStyle = 'rgba(210,200,180,0.55)'; const bx = px + 6 + R() * 26, by = py + 6 + R() * 26;
        g.save(); g.translate(bx, by); g.rotate(R() * 6); g.fillRect(-7, -1.5, 14, 3); g.beginPath(); g.arc(-7, 0, 2.5, 0, 7); g.arc(7, 0, 2.5, 0, 7); g.fill(); g.restore();
      }
      if (R() < 0.04) { g.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(px + R() * T, py + R() * T, 1 + R() * 3, 0, 7); g.fill(); } }
    }
    // large stains / moss blotches
    for (let k = 0; k < this.W * this.H / 30; k++) {
      const x = R() * c.width, y = R() * c.height; if (this.solidAt(x, y)) continue;
      const rr = 20 + R() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, R() < 0.5 ? 'rgba(0,0,0,0.28)' : 'rgba(60,70,30,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    // ambient occlusion along walls
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      if (!this.grid[this.idx(x, y)]) continue; const px = x * T, py = y * T;
      const ao = (dx, dy, gx0, gy0, gx1, gy1, rx, ry, rw, rh) => { if (!this.solid(x + dx, y + dy)) return; const gr = g.createLinearGradient(gx0, gy0, gx1, gy1); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(rx, ry, rw, rh); };
      ao(0, -1, 0, py, 0, py + 18, px, py, T, 18); ao(-1, 0, px, 0, px + 14, 0, px, py, 14, T); ao(1, 0, px + T, 0, px + T - 14, 0, px + T - 14, py, 14, T); ao(0, 1, 0, py + T, 0, py + T - 8, px, py + T - 8, T, 8);
    }
    if (this.boss) { // ritual circle
      const a = this.arena, cx = a.cx * T, cy = a.cy * T;
      g.strokeStyle = 'rgba(255,60,40,0.25)'; g.lineWidth = 3;
      for (const r of [150, 190]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
      for (let i = 0; i < 5; i++) { const a1 = i / 5 * 6.283 - 1.57, a2 = ((i + 2) % 5) / 5 * 6.283 - 1.57; g.beginPath(); g.moveTo(cx + Math.cos(a1) * 150, cy + Math.sin(a1) * 150); g.lineTo(cx + Math.cos(a2) * 150, cy + Math.sin(a2) * 150); g.stroke(); }
    }
    this.floorCanvas = c; this.floorCtx = g;
    this.makeWallSprites();
  }
  makeWallSprites() {
    const B = this.biome, R = mulberry(this.seed + 7);
    this.wallTops = []; this.wallFronts = [];
    for (let v = 0; v < 4; v++) {
      const t = document.createElement('canvas'); t.width = T; t.height = T; let g = t.getContext('2d');
      g.fillStyle = B.wallTop; g.fillRect(0, 0, T, T);
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(255,255,255,${0.02 + R() * 0.03})`; g.fillRect(R() * T, R() * T, 4 + R() * 10, 3 + R() * 6); }
      g.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 4; k++) g.fillRect(R() * T, R() * T, 3, 3);
      this.wallTops.push(t);
      const f = document.createElement('canvas'); f.width = T; f.height = WALL_H; g = f.getContext('2d');
      const [r0, g0, b0] = B.wallFront;
      const rows = 3, bh = WALL_H / rows;
      for (let rr = 0; rr < rows; rr++) {
        const off = (rr % 2) * (T / 4) - (v * 5) % (T / 2);
        for (let bx = -T / 2 + off; bx < T; bx += T / 2) {
          const vv = (R() - 0.5) * 22; g.fillStyle = `rgb(${r0 + vv | 0},${g0 + vv | 0},${b0 + vv | 0})`;
          g.fillRect(bx + 1, rr * bh + 1, T / 2 - 2, bh - 2);
          g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(bx + 1, rr * bh + 1, T / 2 - 2, 1.5);
        }
      }
      const sh = g.createLinearGradient(0, 0, 0, WALL_H); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = sh; g.fillRect(0, 0, T, WALL_H);
      this.wallFronts.push(f);
    }
  }
}
