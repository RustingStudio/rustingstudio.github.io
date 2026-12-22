/* Dependency-free 3D on a 2D canvas: perspective projection, painter's sort,
   additive glow. Based on the studio design system.
   Colours come from CSS custom properties (--accent, --scene-hot, --ink,
   --surface-000), so a data-theme on any ancestor reskins the scene. */

import { N, K, rpuState } from './rpu';
import { animate } from './animation';
import { createBlackHole } from './blackhole';

export type SceneKind = 'forge' | 'engine' | 'brain' | 'shader' | 'strata' | 'rpu';
export interface SceneOptions { still?: boolean; density?: number; focusX?: number; focusY?: number; fill?: number; seed?: number; interactive?: boolean }

type RGB = number[];
type Vec = number[];
interface Colors { accent: RGB; hot: RGB; ink: RGB; bg: RGB; deep: RGB }
interface Par { x: number; y: number }
type Draw = (ctx: CanvasRenderingContext2D, t: number, W: number, H: number, col: Colors, par: Par, opt: SceneOptions) => void;

function parseColor(s: string, fb: RGB): RGB {
  s = (s || '').trim();
  if (!s) return fb;
  if (s[0] === '#') {
    let v = s.slice(1);
    if (v.length === 3 || v.length === 4) v = v.split('').map((c) => c + c).join('');
    const n = parseInt(v.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = s.match(/[\d.]+/g);
  return m && m.length >= 3 ? [+m[0], +m[1], +m[2]] : fb;
}
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3)})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function rot(p: Vec, ay: number, ax: number, az?: number): Vec {
  let x = p[0], y = p[1], z = p[2], c, s, t;
  if (az) { c = Math.cos(az); s = Math.sin(az); t = x * c - y * s; y = x * s + y * c; x = t; }
  c = Math.cos(ay); s = Math.sin(ay); t = x * c + z * s; z = -x * s + z * c; x = t;
  c = Math.cos(ax); s = Math.sin(ax); t = y * c - z * s; z = y * s + z * c; y = t;
  return [x, y, z];
}
function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

/* -- forge: the extruded R mark ------------------------------------------ */
function prism(outline: Vec[], z0: number, z1: number, holes: Vec[][] = []) {
  const contours = [outline, ...holes];
  const front = contours.map((ring) => ring.map((p) => [p[0] - 128, 128 - p[1], z0]));
  const back = contours.map((ring) => ring.map((p) => [p[0] - 128, 128 - p[1], z1]));
  const sides: Vec[][] = [];
  contours.forEach((ring, k) => {
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      sides.push([front[k][j], front[k][i], back[k][i], back[k][j]]);
    }
  });
  return { front: front[0], holes: front.slice(1), back: back[0].slice().reverse(), sides };
}
function makeForge(): Draw {
  // Exact silhouette, opening, and aligned cream stripe from RustingStudio.svg.
  const MARK = prism([[40, 28], [164, 28], [212, 76], [212, 120], [172, 160], [128, 160], [220, 228], [160, 228], [84, 158], [84, 228], [40, 228]], -18, 18, [[[84, 72], [84, 116], [150, 116], [168, 98], [168, 90], [150, 72]]]);
  const CAP = prism([[108, 28], [140, 28], [140, 72], [108, 72]], -18.6, 18);
  const r = rng(7), sparks: { a: number; rad: number; y: number; sp: number; s: number; tw: number }[] = [];
  for (let i = 0; i < 70; i++) sparks.push({ a: r() * 6.283, rad: 150 + r() * 120, y: (r() - 0.5) * 220, sp: 0.08 + r() * 0.22, s: 0.6 + r() * 1.6, tw: r() * 6 });
  return (ctx, t, W, H, col, par, opt) => {
    const narrow = W <= 960;
    const cxp = narrow ? W * 0.5 : W * (opt.focusX || 0.7), cyp = H * (narrow ? 0.3 : (opt.focusY || 0.46));
    const scale = Math.min(H * (opt.fill || 0.0026), W * (narrow ? 0.0026 : 0.0019));
    const cam = 900, f = 900;
    const yaw = Math.sin(t * 0.62) * 0.41 + par.x * 0.5 - 0.18, pitch = Math.sin(t * 0.27) * 0.1 + par.y * 0.25 - 0.08, roll = Math.sin(t * 0.21) * 0.03;
    const bob = Math.sin(t * 0.8) * 6;
    const P = (v: Vec): [number, number, number, Vec] => { const q = rot(v, yaw, pitch, roll); const z = q[2] * scale + cam; return [cxp + q[0] * scale * f / z, cyp - (q[1] + bob) * scale * f / z, z, q]; };

    // floor grid
    ctx.lineWidth = 1;
    const gy = -190;
    for (let gi = -8; gi <= 8; gi++) {
      const a1 = P([gi * 50, gy, -300]), a2 = P([gi * 50, gy, 500]);
      const gl = ctx.createLinearGradient(a1[0], a1[1], a2[0], a2[1]);
      gl.addColorStop(0, rgba(col.accent, 0.0)); gl.addColorStop(0.35, rgba(col.accent, 0.16)); gl.addColorStop(1, rgba(col.accent, 0));
      ctx.strokeStyle = gl; ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke();
    }
    for (let gz = -300; gz <= 500; gz += 50) {
      const b1 = P([-400, gy, gz]), b2 = P([400, gy, gz]);
      ctx.strokeStyle = rgba(col.accent, 0.13 * (1 - (gz + 300) / 800)); ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
    }
    // halo
    const c0 = P([0, 0, 0]);
    const hg = ctx.createRadialGradient(c0[0], c0[1], 0, c0[0], c0[1], 260 * scale * 1.4);
    hg.addColorStop(0, rgba(col.accent, 0.22)); hg.addColorStop(1, rgba(col.accent, 0));
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);

    const drawSparks = (behind: boolean) => {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i], a = s.a + t * s.sp;
        const p = P([Math.cos(a) * s.rad, s.y + Math.sin(t * 0.5 + s.tw) * 10, Math.sin(a) * s.rad]);
        if ((p[2] > cam) !== behind) continue;
        const al = 0.35 + 0.35 * Math.sin(t * 2 + s.tw);
        ctx.fillStyle = rgba(i % 5 === 0 ? col.hot : col.accent, al);
        ctx.beginPath(); ctx.arc(p[0], p[1], s.s * (behind ? 0.8 : 1.2), 0, 6.283); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    };
    drawSparks(true);

    const light = [-0.45, 0.6, -0.65];
    type Face = { pts: ReturnType<typeof P>[]; area: number; z: number; base: RGB; edge: RGB; edgeA: number };
    const face = (poly: Vec[], base: RGB, edge: RGB, edgeA: number): Face => {
      const pts = poly.map(P);
      let area = 0;
      for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; area += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
      return { pts, area, z: pts.reduce((s, p) => s + p[2], 0) / pts.length, base, edge, edgeA };
    };
    const frontR = face(MARK.front, col.accent, col.hot, 0.25);
    const frontHole = face(MARK.holes[0], col.accent, col.hot, 0);
    const sign = frontR.area > 0 ? 1 : -1;
    const faces: Face[] = [];
    [MARK, CAP].forEach((obj, k) => {
      obj.sides.forEach((q) => {
        const fc = face(q, k ? col.hot : col.accent, col.accent, 0.2);
        if (fc.area * sign <= 0) return;
        const a = fc.pts[0][3], b = fc.pts[1][3], c = fc.pts[2][3];
        const uu = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const nx = uu[1] * v[2] - uu[2] * v[1], ny = uu[2] * v[0] - uu[0] * v[2], nz = uu[0] * v[1] - uu[1] * v[0], nl = Math.hypot(nx, ny, nz) || 1;
        const lam = Math.abs((nx * light[0] + ny * light[1] + nz * light[2]) / nl);
        fc.base = mix(k ? mix(col.hot, col.deep, 0.35) : col.deep, k ? col.hot : col.accent, 0.15 + lam * 0.6);
        faces.push(fc);
      });
    });
    faces.sort((a, b) => b.z - a.z);
    const path = (fc: Face, holes: Face[] = []) => { ctx.beginPath(); [fc, ...holes].forEach((ring) => { ring.pts.forEach((p, i) => { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }); };
    const fill = (fc: Face, alpha: number) => {
      path(fc);
      ctx.fillStyle = rgba(fc.base, alpha); ctx.fill();
      ctx.strokeStyle = rgba(fc.edge, fc.edgeA); ctx.lineWidth = 1; ctx.stroke();
    };
    faces.forEach((fc) => fill(fc, 1));
    // front face with a subtle sheen
    ctx.save();
    path(frontR, [frontHole]);
    const copper = ctx.createLinearGradient(0, c0[1] - 120 * scale, 0, c0[1] + 120 * scale);
    copper.addColorStop(0, rgba(mix(col.accent, col.hot, .32), 1));
    copper.addColorStop(.52, rgba(col.accent, 1));
    copper.addColorStop(1, rgba(mix(col.accent, col.deep, .52), 1));
    ctx.fillStyle = copper; ctx.fill('evenodd');
    ctx.clip('evenodd');
    const sx = c0[0] + Math.sin(t * 0.85) * 220 * scale;
    const sh = ctx.createLinearGradient(sx - 120 * scale, 0, sx + 120 * scale, H);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.14)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    fill(face(CAP.front, col.hot, col.hot, 0), 1);
    drawSparks(false);
  };
}

/* -- engine: polyhedra + a field of instanced cubes ----------------------- */
function makeEngine(opt: SceneOptions): Draw {
  const phi = (1 + Math.sqrt(5)) / 2, V: Vec[] = [];
  [[0, 1, phi], [1, phi, 0], [phi, 0, 1]].forEach((b) => {
    [1, -1].forEach((s1) => { [1, -1].forEach((s2) => {
      const p = b.slice(); const nz: number[] = []; p.forEach((c, i) => { if (c) nz.push(i); });
      p[nz[0]] *= s1; p[nz[1]] *= s2; V.push(p);
    }); });
  });
  const E: number[][] = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
    const d = Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]); if (Math.abs(d - 2) < 0.01) E.push([i, j]);
  }
  const CUBE = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  const CE = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const OCT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const OE = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]];
  const r = rng(11), N = Math.round((opt.density || 1) * 92), cubes: { x: number; y: number; z: number; s: number; v: number; ax: number; ay: number; w: number }[] = [];
  for (let k = 0; k < N; k++) cubes.push({ x: (r() - 0.5) * 1000, y: r() * 700, z: -150 + r() * 650, s: 5 + r() * 9, v: 30 + r() * 60, ax: r() * 6, ay: r() * 6, w: (r() - 0.5) * 2 });
  return (ctx, t, W, H, col, par, opt) => {
    const narrow = W <= 960;
    const cxp = W * (narrow ? 0.5 : (opt.focusX || 0.68)), cyp = H * (narrow || opt.interactive === false ? .43 : .31);
    const sc = Math.min(W, H) / (narrow ? 700 : 865), cam = 1000, f = 900;
    const yaw = t * 0.19 + par.x * 0.4, pitch = -0.32 + par.y * 0.2;
    const P = (v: Vec) => { const q = rot(v, yaw, pitch); const z = q[2] + cam; return [cxp + q[0] * f / z * sc, cyp - q[1] * f / z * sc, z]; };
    // floor
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(col.accent, 0.11);
    ctx.beginPath();
    for (let g = -6; g <= 6; g++) {
      let a = P([g * 70, -260, -420]), b = P([g * 70, -260, 420]);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      a = P([-420, -260, g * 70]); b = P([420, -260, g * 70]);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();
    // Ballistic fall and two diminishing rebounds. The same gravity applies
    // to the initial fall and both arcs, with restitution 0.4 at each hit.
    for (let i = 0; i < cubes.length; i++) {
      const c = cubes[i], floor = -260 + c.s;
      const age = (t + c.y / 100) % (5 + c.v / 50);
      const fall = Math.sqrt((350 - floor) / 160);
      let y = 350 - 160 * age * age, elapsed = age - fall;
      if (elapsed >= 0) {
        y = floor;
        for (const duration of [fall * .8, fall * .32]) {
          if (elapsed < duration) { y += 160 * elapsed * (duration - elapsed); break; }
          elapsed -= duration;
        }
      }
      const center = P([c.x, y, c.z]);
      const margin = 2 * c.s * f * sc / center[2];
      if (center[0] < -margin || center[0] > W + margin || center[1] < -margin || center[1] > H + margin) continue;
      const spin = Math.min(age, fall * 2.12) * c.w;
      const ry = c.ay + spin, rx = c.ax + spin * .7;
      const pts = CUBE.map((v) => { const q = rot([v[0] * c.s, v[1] * c.s, v[2] * c.s], ry, rx); return P([q[0] + c.x, q[1] + y, q[2] + c.z]); });
      const depth = Math.max(0, Math.min(1, (1700 - center[2]) / 1100));
      ctx.strokeStyle = rgba(i % 9 === 0 ? col.hot : col.accent, 0.12 + depth * 0.5);
      ctx.beginPath();
      for (const [a, b] of CE) {
        ctx.moveTo(pts[a][0], pts[a][1]);
        ctx.lineTo(pts[b][0], pts[b][1]);
      }
      ctx.stroke();
    }
    // core: icosahedron shell, octahedron, cube
    const wire = (verts: Vec[], edges: number[][], R: number, ry: number, rx: number, color: RGB, alpha: number, lw: number) => {
      const p = verts.map((v) => P(rot([v[0] * R, v[1] * R, v[2] * R], ry, rx)));
      edges.forEach((e) => {
        const a = p[e[0]], b = p[e[1]], dz = Math.max(0, Math.min(1, (cam + R - (a[2] + b[2]) / 2) / (2 * R)));
        ctx.strokeStyle = rgba(color, alpha * (0.25 + dz * 0.75)); ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
      return p;
    };
    const glow = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, 300 * sc);
    glow.addColorStop(0, rgba(col.accent, 0.18)); glow.addColorStop(1, rgba(col.accent, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const ico = wire(V, E, 125, t * 0.25, t * 0.15, col.accent, 0.9, 1.4);
    wire(OCT, OE, 120, -t * 0.4, 0.6, col.hot, 0.55, 1);
    wire(CUBE, CE, 52, t * 0.7, t * 0.5, col.hot, 0.9, 1.6);
    ico.forEach((p) => { ctx.fillStyle = rgba(col.hot, 0.9); ctx.fillRect(p[0] - 2, p[1] - 2, 4, 4); });
    ctx.globalCompositeOperation = 'source-over';
  };
}

/* -- brain: a 3D network of neurons with signals firing forward ----------- */
function makeBrain(opt: SceneOptions): Draw {
  const r = rng(23), nodes: { p: Vec; l: number; act: number }[] = [], edges: number[][] = [], out: number[][] = [], LAYERS = 6, per = Math.round(18 * (opt.density || 1));
  for (let l = 0; l < LAYERS; l++) {
    for (let i = 0; i < per; i++) {
      const a = r() * 6.283, rad = Math.sqrt(r()) * (200 - Math.abs(l - 2.5) * 26);
      const lx = (l - (LAYERS - 1) / 2) * 85;
      nodes.push({ p: [lx + (r() - 0.5) * 34 - rad * rad * 0.0012, Math.sin(a) * rad * 0.8, Math.cos(a) * rad], l, act: 0 });
    }
  }
  nodes.forEach(() => out.push([]));
  nodes.forEach((n, i) => {
    const cand: number[][] = [];
    nodes.forEach((m, j) => {
      if (m.l === n.l + 1 || (m.l === n.l && j > i)) {
        const d = Math.hypot(n.p[0] - m.p[0], n.p[1] - m.p[1], n.p[2] - m.p[2]);
        cand.push([d + (m.l === n.l ? 60 : 0), j]);
      }
    });
    cand.sort((a, b) => a[0] - b[0]);
    cand.slice(0, n.l === LAYERS - 1 ? 1 : 3).forEach((c) => {
      const idx = edges.length; edges.push([i, c[1]]);
      if (nodes[c[1]].l > n.l) out[i].push(idx);
    });
  });
  const starts = out.slice(0, per).filter(row => row.length);
  const pulses: { e: number; u: number; v: number }[] = [];
  const spawn = () => {
    const row = starts[Math.floor(r() * starts.length)];
    const e = row?.[Math.floor(r() * row.length)];
    if (e !== undefined) pulses.push({ e, u: 0, v: 1.15 + r() * 1.15 });
  };
  // Spread the initial signals across all layers, including the still preview.
  const forward = out.flat();
  for (let s = 0; s < 22 && forward.length; s++) {
    pulses.push({ e: forward[Math.floor(r() * forward.length)], u: r(), v: 1.15 + r() * 1.15 });
  }
  let last = 0;
  return (ctx, t, W, H, col, par, opt) => {
    const dt = Math.min(0.05, Math.max(0, t - last)); last = t;
    const narrow = W <= 960;
    const cxp = W * (narrow ? 0.5 : (opt.focusX || 0.68)), cyp = H * (narrow || opt.interactive === false ? .46 : .37);
    const sc = Math.min(W * (narrow ? 1.3 : 0.95), H * (narrow ? 1.45 : 1.12)) / 560, cam = 900, f = 800;
    const yaw = .38 + Math.sin(t * .42) * .48 + par.x * .5, pitch = 0.18 + par.y * 0.25 + Math.sin(t * 0.2) * 0.06;
    const P = nodes.map((n) => { const q = rot(n.p, yaw, pitch); const z = q[2] + cam; return [cxp + q[0] * f / z * sc, cyp - q[1] * f / z * sc, z]; });
    const glow = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, 340 * sc);
    glow.addColorStop(0, rgba(col.accent, 0.14)); glow.addColorStop(1, rgba(col.accent, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 1;
    // Batch the links into depth bands instead of stroking each separately.
    const bands = Array.from({ length: 5 }, () => new Path2D());
    for (const [i, j] of edges) {
      const a = P[i], b = P[j];
      const band = bands[Math.max(0, Math.min(4, Math.floor((cam + 300 - (a[2] + b[2]) / 2) / 120)))];
      band.moveTo(a[0], a[1]); band.lineTo(b[0], b[1]);
    }
    bands.forEach((path, i) => { ctx.strokeStyle = rgba(col.accent, .08 + i * .06); ctx.stroke(path); });
    ctx.globalCompositeOperation = 'lighter';
    for (let i = pulses.length - 1; i >= 0; i--) {
      const pu = pulses[i]; pu.u += dt * pu.v;
      const e = edges[pu.e], a = P[e[0]], b = P[e[1]];
      if (pu.u >= 1) {
        nodes[e[1]].act = 1;
        const nx = out[e[1]];
        if (nx.length && r() < 0.92) { pu.e = nx[Math.floor(r() * nx.length)]; pu.u = 0; } else { pulses.splice(i, 1); spawn(); }
        continue;
      }
      const x = a[0] + (b[0] - a[0]) * pu.u, y = a[1] + (b[1] - a[1]) * pu.u;
      const tu = Math.max(0, pu.u - 0.25), tx = a[0] + (b[0] - a[0]) * tu, ty = a[1] + (b[1] - a[1]) * tu;
      const gr = ctx.createLinearGradient(tx, ty, x, y); gr.addColorStop(0, rgba(col.hot, 0)); gr.addColorStop(1, rgba(col.hot, 0.9));
      ctx.strokeStyle = gr; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = rgba(col.hot, 1); ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    const order = P.map((_, i) => i).sort((a, b) => P[b][2] - P[a][2]);
    order.forEach((i) => {
      const p = P[i], n = nodes[i], dz = Math.max(0, Math.min(1, (cam + 300 - p[2]) / 600));
      n.act *= Math.pow(0.12, dt);
      const rr = (1.8 + dz * 2.6) * (f / p[2]) * Math.max(0.8, sc);
      if (n.act > 0.05) {
        const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr * 6);
        g.addColorStop(0, rgba(col.hot, 0.5 * n.act)); g.addColorStop(1, rgba(col.hot, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], rr * 6, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = rgba(mix(col.bg, col.accent, 0.35 + dz * 0.65), 1);
      ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, 6.283); ctx.fill();
      ctx.fillStyle = rgba(mix(col.accent, col.hot, n.act), 0.5 + dz * 0.5);
      ctx.beginPath(); ctx.arc(p[0], p[1], rr * 0.45, 0, 6.283); ctx.fill();
    });
  };
}

/* -- shader: a lensed black hole with an accretion disk ------------------- */
function makeShader(opt: SceneOptions): Draw {
  const r = rng(5), stars: { x: number; y: number; s: number; tw: number; b: number }[] = [], disk: { r: number; a: number; w: number; s: number }[] = [], N = Math.round(900 * (opt.density || 1));
  for (let i = 0; i < 260; i++) stars.push({ x: r(), y: r(), s: r() < 0.9 ? 0.8 : 1.5, tw: r() * 6.283, b: 0.25 + r() * 0.6 });
  for (let k = 0; k < N; k++) { const uu = r(); disk.push({ r: 1.5 + Math.pow(uu, 2.2) * 3.4, a: r() * 6.283, w: (r() - 0.5) * 0.05, s: 0.7 + r() * 1.4 }); }
  return (ctx, t, W, H, col, par, opt) => {
    const narrow = W <= 960;
    const cxp = W * (narrow ? 0.5 : (opt.focusX || 0.68)) + par.x * 14, cyp = H * 0.47 + par.y * 10;
    const rs = Math.min(W * (narrow ? 0.13 : 0.085), H * 0.15);
    const k = 0.16 + par.y * 0.05 + Math.sin(t * 0.15) * 0.015, tilt = -0.14 + par.x * 0.06;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const T = (x: number, y: number) => [cxp + x * ct - y * st, cyp + x * st + y * ct];
    // stars, pushed outward near the hole (weak lensing)
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i]; let x = s.x * W - cxp, y = s.y * H - cyp; const d = Math.hypot(x, y) || 1;
      const f = (d + (rs * rs * 1.8) / d) / d; x *= f; y *= f;
      if (Math.hypot(x, y) < rs * 1.2) continue;
      ctx.fillStyle = rgba(col.ink, s.b * (0.6 + 0.4 * Math.sin(t * 1.3 + s.tw)));
      ctx.fillRect(cxp + x, cyp + y, s.s, s.s);
    }
    const glow = ctx.createRadialGradient(cxp, cyp, rs, cxp, cyp, rs * 6);
    glow.addColorStop(0, rgba(col.accent, 0.3)); glow.addColorStop(0.35, rgba(col.accent, 0.09)); glow.addColorStop(1, rgba(col.accent, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // Doppler: the approaching (left) side burns brighter
    const dop = () => {
      const g = ctx.createLinearGradient(cxp - rs * 5, 0, cxp + rs * 5, 0);
      g.addColorStop(0, rgba(col.hot, 1)); g.addColorStop(0.45, rgba(mix(col.hot, col.accent, 0.4), 0.9)); g.addColorStop(1, rgba(col.accent, 0.45));
      return g;
    };
    // continuous bands of the disk; half = 1 near side (lower), -1 far side (upper)
    const bands = (half: number, alphaMul: number) => {
      ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(tilt);
      for (let b = 0; b < 30; b++) {
        const R = rs * (1.5 + b * 0.11);
        ctx.globalAlpha = alphaMul * Math.pow(1 - b / 30, 1.8) * 0.32;
        ctx.strokeStyle = dop(); ctx.lineWidth = Math.max(1, rs * 0.06);
        ctx.beginPath(); ctx.ellipse(0, 0, R, R * k, 0, half > 0 ? 0 : Math.PI, half > 0 ? Math.PI : 2 * Math.PI); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    };
    const sparks = (back: boolean) => {
      for (let i = 0; i < disk.length; i++) {
        const p = disk[i], a = p.a + t * 0.9 * Math.pow(p.r, -1.5);
        if ((Math.sin(a) < 0) !== back) continue;
        const R = p.r * rs, q = T(Math.cos(a) * R, Math.sin(a) * R * k + p.w * rs);
        const heat = Math.min(1, (p.r - 1.5) / 2.4), dp = 1 + 0.6 * Math.cos(a + 0.3) * -1;
        ctx.fillStyle = rgba(mix(col.hot, col.accent, heat), Math.min(1, (0.9 - heat * 0.6) * dp * 0.6));
        ctx.fillRect(q[0], q[1], p.s, p.s);
      }
    };
    ctx.globalCompositeOperation = 'lighter';
    bands(-1, 0.8); sparks(true);
    // lensed image of the far side: an arch over the top and a thinner one beneath
    ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(tilt);
    for (let j = 0; j < 22; j++) {
      const rr = rs * (1.1 + j * 0.026);
      ctx.globalAlpha = Math.pow(1 - j / 22, 1.6) * 0.42;
      ctx.strokeStyle = dop(); ctx.lineWidth = Math.max(1, rs * 0.03);
      ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.96, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.globalAlpha *= 0.45;
      ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.98, rr * 0.9, 0, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    // event horizon shadow + photon ring
    ctx.fillStyle = 'rgb(4,6,9)'; ctx.beginPath(); ctx.arc(cxp, cyp, rs, 0, 6.283); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = Math.max(1.2, rs * 0.03); ctx.strokeStyle = rgba(col.hot, 0.9);
    ctx.beginPath(); ctx.arc(cxp, cyp, rs * 1.03, 0, 6.283); ctx.stroke();
    ctx.lineWidth = rs * 0.1; ctx.strokeStyle = rgba(col.accent, 0.16);
    ctx.beginPath(); ctx.arc(cxp, cyp, rs * 1.09, 0, 6.283); ctx.stroke();
    // near side of the disk crosses in front of the shadow
    bands(1, 1); sparks(false);
    ctx.globalCompositeOperation = 'source-over';
  };
}

/* -- strata: stacked MoE layers; tokens descend and light their top-k experts.
   Solid cells live on the GPU, outlined ones on the CPU; a CPU expert that keeps
   getting routed to swaps places with the coldest GPU one (adaptive placement). */
function makeStrata(opt: SceneOptions): Draw {
  const r = rng(31), LAYERS = 6, G = opt.density ? 4 : 6, CELL = 180 / G, GAP = 228 / G, K = 4, GAP_Y = 64;
  const layers = Array.from({ length: LAYERS }, () => Array.from({ length: G * G }, () => ({ gpu: r() < 0.6, act: r() * 0.4, heat: 0 })));
  const tokens: { y: number; v: number; next: number; beams: { l: number; c: number }[] }[] = [];
  const top = ((LAYERS - 1) / 2) * GAP_Y + 50;
  const spawn = (y = top) => tokens.push({ y, v: 110 + r() * 40, next: 0, beams: [] });
  const n = Math.round(3 * (opt.density || 1)) || 1;
  for (let i = 0; i < n; i++) spawn(top - (i / n) * (top * 2));
  const ly = (l: number) => ((LAYERS - 1) / 2 - l) * GAP_Y;
  const cc = (c: number) => [((c % G) - (G - 1) / 2) * GAP, ((c / G | 0) - (G - 1) / 2) * GAP];

  // The expert grid is fixed. Keep the corners and projected points across frames.
  const cells = layers.flatMap((layer, l) => layer.map((e, c) => {
    const [x, z] = cc(c), h = CELL / 2, y = ly(l);
    const corners = [[x - h, y, z - h], [x + h, y, z - h], [x + h, y, z + h], [x - h, y, z + h]];
    return { corners, pts: corners.map(() => [0, 0, 0]), z: 0, e };
  }));
  let last = 0;
  return (ctx, t, W, H, col, par, opt) => {
    const dt = Math.min(0.05, Math.max(0, t - last)); last = t;
    const narrow = W <= 960;
    const cxp = W * (narrow ? 0.5 : (opt.focusX || 0.68)), cyp = H * (narrow || opt.interactive === false ? .46 : .37);
    const sc = Math.min(W * (narrow ? 1.2 : 0.9), H * (narrow ? 1.25 : .99)) / 620, cam = 900, f = 800;
    const yaw = .65 + Math.sin(t * .45) * .48 + par.x * 0.5, pitch = 0.42 + par.y * 0.2 + Math.sin(t * 0.2) * 0.04;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sinPitch = Math.sin(pitch);
    const P = ([x, y, z]: Vec, out: Vec = []) => {
      const depth = z * cy - x * sy;
      out[2] = cam + y * sinPitch + depth * cp;
      const scale = f * sc / out[2];
      out[0] = cxp + (x * cy + z * sy) * scale;
      out[1] = cyp - (y * cp - depth * sinPitch) * scale;
      return out;
    };

    const glow = ctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, 360 * sc);
    glow.addColorStop(0, rgba(col.accent, 0.16)); glow.addColorStop(1, rgba(col.accent, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    // tokens: route at each layer they cross
    for (let i = tokens.length - 1; i >= 0; i--) {
      const tk = tokens[i]; tk.y -= tk.v * dt;
      while (tk.next < LAYERS && tk.y <= ly(tk.next)) {
        const L = layers[tk.next]; tk.beams = [];
        for (let k = 0; k < K; k++) {
          let c = Math.floor(r() * L.length);
          while (tk.beams.some(beam => beam.c === c)) c = (c + 1) % L.length;
          L[c].act = 1; L[c].heat += 1; tk.beams.push({ l: tk.next, c });
          if (!L[c].gpu && L[c].heat > 3) {
            let cold = -1; L.forEach((e, j) => { if (e.gpu && (cold < 0 || e.heat < L[cold].heat)) cold = j; });
            if (cold >= 0) { L[cold].gpu = false; L[c].gpu = true; }
          }
        }
        L.forEach((e) => { e.heat *= 0.9; });
        tk.next++;
      }
      if (tk.y < -top) { tokens.splice(i, 1); spawn(); }
    }

    // cells, back to front
    const decay = Math.pow(.25, dt);
    for (const cell of cells) {
      cell.e.act *= decay;
      for (let i = 0; i < 4; i++) P(cell.corners[i], cell.pts[i]);
      cell.z = (cell.pts[0][2] + cell.pts[2][2]) / 2;
    }
    cells.sort((a, b) => b.z - a.z);
    ctx.lineWidth = 1;
    cells.forEach(({ pts, z, e }) => {
      const dz = Math.max(0, Math.min(1, (cam + 260 - z) / 520));
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
      const c = mix(col.accent, col.hot, e.act);
      if (e.gpu) { ctx.fillStyle = rgba(mix(col.bg, c, 0.3 + dz * 0.35 + e.act * 0.35), 0.9); ctx.fill(); }
      ctx.strokeStyle = rgba(c, (e.gpu ? 0.35 : 0.22) + dz * 0.3 + e.act * 0.4); ctx.stroke();
    });

    // spine, beams and token heads
    ctx.globalCompositeOperation = 'lighter';
    const a = P([0, top, 0]), b = P([0, -top, 0]);
    const sp = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    sp.addColorStop(0, rgba(col.accent, 0)); sp.addColorStop(0.5, rgba(col.accent, 0.35)); sp.addColorStop(1, rgba(col.accent, 0));
    ctx.strokeStyle = sp; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    tokens.forEach((tk) => {
      const hp = P([0, tk.y, 0]);
      tk.beams.forEach(({ l, c }) => {
        const e = layers[l][c], [x, z] = cc(c), q = P([x, ly(l), z]), o = P([0, ly(l), 0]);
        ctx.strokeStyle = rgba(col.hot, e.act * 0.8); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 18 * sc);
        g.addColorStop(0, rgba(col.hot, 0.55 * e.act)); g.addColorStop(1, rgba(col.hot, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], 18 * sc, 0, 6.283); ctx.fill();
      });
      const g = ctx.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], 14 * sc);
      g.addColorStop(0, rgba(col.hot, 0.9)); g.addColorStop(1, rgba(col.hot, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hp[0], hp[1], 14 * sc, 0, 6.283); ctx.fill();
      ctx.fillStyle = rgba(col.hot, 1); ctx.beginPath(); ctx.arc(hp[0], hp[1], 2.4, 0, 6.283); ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
  };
}

/* Orthographic view from above the +row, +column corner. Both axes
   approach the viewer, so drawing in increasing row/column order keeps
   the front faces in front, even when adjacent sums differ sharply. */
function makeRpu(): Draw {
  const pitch = 40, half = 15, middle = (N - 1) / 2;
  return (ctx, t, W, H, col, par, opt) => {
    const compact = opt.interactive === false, stacked = W <= 960;
    const scale = compact ? Math.min(W * .8 / 460, H / 455) :
      Math.min(W * (stacked ? .93 : .43) / 460, H * (stacked ? .91 : .54) / 370);
    const x = W * (stacked ? .5 : opt.focusX ?? .7);
    const y = H * (compact ? .47 : stacked ? .5 : .31);
    // Keep both visible sides facing the camera throughout the parallax range.
    const yaw = .74 + Math.sin(t * .28) * .1 + par.x * .27;
    const elevation = .76 - par.y * .21;
    const up = Math.cos(elevation), down = Math.sin(elevation);
    const a = Math.cos(yaw), b = Math.sin(yaw);
    const clock = t * 5 + 10, cycle = Math.floor(clock), f = clock - cycle;
    const state = rpuState(cycle), next = rpuState(cycle + 1);
    const ease = f * f * (3 - 2 * f);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 300);
    glow.addColorStop(0, rgba(col.accent, .2));
    glow.addColorStop(1, rgba(col.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-300, -300, 600, 600);
    ctx.translate(0, 14);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(.85, .65 / scale);

    // Input pulses travel along the same two projected axes as the array.
    ctx.save();
    ctx.transform(a, b * down, -b, a * down, 0, 0);
    for (let i = 0; i < N; i++) {
      const lane = (i - middle) * pitch;
      ctx.fillStyle = rgba(col.accent, .28);
      ctx.fillRect(-204, lane - 1, 362, 2);
      ctx.fillRect(lane - 1, -204, 2, 362);
      const pulse = -201 + f * pitch;
      ctx.fillStyle = rgba(col.accent, .48 + Math.abs(state.input(i, 'a')) * .06);
      ctx.fillRect(pulse, lane - 2, 8, 4);
      ctx.fillStyle = rgba(col.hot, .5 + Math.abs(state.input(i, 'b')) * .08);
      ctx.fillRect(lane - 2, pulse, 4, 8);
      if (state.outputRow >= 0) {
        ctx.fillStyle = rgba(col.hot, .32);
        ctx.fillRect(lane - 1, 155, 2, 48);
        ctx.fillStyle = rgba(col.hot, 1 - f * .6);
        ctx.fillRect(lane - 3, 155 + f * pitch, 6, 8);
      }
    }
    ctx.restore();

    const dx = half * (a + b), dy = half * (a - b);
    const front = dx * down, side = dy * down;
    const top = new Path2D();
    top.moveTo(-dy, -front);
    top.lineTo(dx, -side);
    top.lineTo(dy, front);
    top.lineTo(-dx, side);
    top.closePath();
    const edge = rgba(col.accent, .54), ice = rgba(col.hot, .96);
    const left = rgba(mix(col.bg, col.accent, .31), 1);
    const right = rgba(mix(col.bg, col.accent, .15), 1);
    const height = (sum: number) => 10 + Math.min(42, Math.abs(sum) * .2);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const u = pitch * (j - middle), v = pitch * (i - middle);
      const h0 = height(state.sum(i, j)), h1 = height(next.sum(i, j));
      const h = (h0 + (h1 - h0) * ease) * up;
      const k = (state.phase - i - j + K) % K;
      const wave = Math.max(0, 1 - (k + f) / 4);
      ctx.save();
      ctx.translate(a * u - b * v, down * (b * u + a * v));
      ctx.strokeStyle = edge;
      // Only the two near walls are visible. The top cap covers their seams.
      ctx.beginPath();
      ctx.moveTo(-dx, side - h); ctx.lineTo(-dx, side);
      ctx.lineTo(dy, front); ctx.lineTo(dy, front - h); ctx.closePath();
      ctx.fillStyle = left; ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(dx, -side - h); ctx.lineTo(dx, -side);
      ctx.lineTo(dy, front); ctx.lineTo(dy, front - h); ctx.closePath();
      ctx.fillStyle = right; ctx.fill(); ctx.stroke();
      ctx.translate(0, -h);
      const lit = mix(col.bg, col.accent, .45 + h * .009);
      ctx.fillStyle = rgba(mix(lit, col.hot, wave), 1);
      ctx.fill(top); ctx.stroke(top);
      const shadow = state.shadow(i, j);
      if (shadow !== null) {
        const length = .22 + Math.min(.58, Math.abs(shadow) / 340);
        ctx.strokeStyle = ice;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(dy, front + 4);
        ctx.lineTo(dy + (dx - dy) * length, front + 4 - (front + side) * length);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  };
}

const SCENES: Record<SceneKind, (opt: SceneOptions) => Draw> = { forge: makeForge, engine: makeEngine, brain: makeBrain, shader: makeShader, strata: makeStrata, rpu: makeRpu };

export function startScene(canvas: HTMLCanvasElement, kind: SceneKind, opt: SceneOptions): () => void {
  return animate(canvas, opt, kind === 'shader', () => {
    if (kind === 'shader') {
      const paint = createBlackHole(canvas, opt);
      if (paint) return paint;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const draw = SCENES[kind](opt);
    const col = {} as Colors;
    const cs = getComputedStyle(canvas);
    col.accent = parseColor(cs.getPropertyValue('--accent'), [239, 146, 94]);
    col.hot = parseColor(cs.getPropertyValue('--scene-hot'), [245, 238, 227]);
    col.ink = parseColor(cs.getPropertyValue('--ink'), [245, 238, 227]);
    col.bg = parseColor(cs.getPropertyValue('--surface-000'), [15, 21, 27]);
    col.deep = mix(col.bg, col.accent, 0.42);
    return (t, W, H, par) => {
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      ctx.clearRect(0, 0, W, H);
      draw(ctx, t, W, H, col, par, opt);
    };
  });
}
