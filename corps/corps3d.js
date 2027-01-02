// Corps 3D de l'appli : maillage MakeHuman (CC0), squelette et gestes calculés ici, WebGL2 sans bibliothèque.
(() => {
const V = { a: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], s: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], d: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], k: (a, k) => [a[0] * k, a[1] * k, a[2] * k], l: (a) => Math.hypot(...a), n: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
// matrices 3x3 en lignes
const mm = (A, B) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return r; };
const mv = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const X = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Y = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Zr = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const repere = (d, h) => { const e = V.x(d, h); return [d[0], h[0], e[0], d[1], h[1], e[1], d[2], h[2], e[2]]; }, tr = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
const mir = (v, c) => [v[0] * c, v[1], v[2]], deg = Math.PI / 180, lerp = (a, b, k) => a + (b - a) * k, mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const lisse = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// va-et-vient : descente, petite pause, remontée, petite pause
const rep = (p) => p < .42 ? lisse(p / .42) : p < .54 ? 1 : p < .92 ? 1 - lisse((p - .54) / .38) : 0;
let J, META;
function cle(K, p) { // courbe périodique passant par des points [phase, valeur]
  const n = K.length; let i = 0; while (i < n - 1 && K[i + 1][0] <= p) i++;
  const g = (j) => { const q = ((j % n) + n) % n; return [K[q][0] + Math.floor(j / n), K[q][1]]; }, [x0, y0] = g(i - 1), [x1, y1] = g(i), [x2, y2] = g(i + 1), [x3, y3] = g(i + 2), h = x2 - x1, t = (p - x1) / h, m1 = (y2 - y0) / (x2 - x0) * h, m2 = (y3 - y1) / (x3 - x1) * h;
  return (2 * t ** 3 - 3 * t * t + 1) * y1 + (t ** 3 - 2 * t * t + t) * m1 + (-2 * t ** 3 + 3 * t * t) * y2 + (t ** 3 - t * t) * m2;
}
const PIED = (x, z) => ({ o: [x, .03, z], p: 0 }), HANCHES = (o) => ({ rel: [.27, .02, .03], pole: [1, 0, -.9] }), COTE = { rel: [.30, -.02, .06], pole: [.25, 0, -1] };
const droit = (t) => ({ b: [0, 1.046 + .003 * Math.sin(t * 1.6), 0], r: X(0), v: .01 * Math.sin(t * 1.6), g: PIED(.2, .17), d: PIED(.2, .17), mg: COTE, md: COTE });
// Chaque geste renvoie : b bassin, r orientation, v/t flexions du dos, c tête, g/d pieds, mg/md mains, o objets
const GESTES = {
  debout: { d: 1, yaw: 0, cam: [0, 1, 0, 2.3, 1.25], f: (p, t) => droit(t) },
  squat: { d: 3.2, yaw: -.75, cam: [0, 0.98, 0, 2.3, 1.5], f: (p, t) => { const s = rep(p), h = droit(t); h.b = [0, lerp(1.046, .56, s), -.3 * s]; h.r = X(.62 * s); h.v = .02; h.c = -.45 * s; h.g = h.d = PIED(.22, .17); h.pole = [.45, 0, 1]; h.mg = h.md = { w: mix([.30, 1.02, .08], [.13, .98, .62], s), pole: mix([.3, 0, -1], [1, -.6, 0], s) }; return h; } },
  fente: { d: 6.4, yaw: -1.0, cam: [0, 0.98, -.15, 2.3, 1.5], f: (p, t) => { const n = p < .5, s = rep((p * 2) % 1), h = droit(t); h.b = [0, lerp(1.046, .64, s), -.3 * s]; h.r = X(.14 * s); h.c = -.1 * s; const av = PIED(.15, .17), ar = { o: [.15, .03 + .12 * Math.sin(Math.PI * Math.min(1, s)) * (s < .98 ? 1 : 0) * (1 - s), lerp(.17, -.78, s)], p: 1.0 * s }; h.g = n ? av : ar; h.d = n ? ar : av; h.mg = h.md = HANCHES(); return h; } },
  bulgare: { d: 3.2, yaw: -1.05, cam: [0, 0.98, -.2, 2.3, 1.75], f: (p, t) => { const s = rep(p), h = droit(t); h.b = [0, lerp(.98, .64, s), lerp(-.1, -.28, s)]; h.r = X(.1 + .16 * s); h.c = -.15; h.g = PIED(.14, .2); h.d = { a: [.13, .55, -.82], p: 2.6, plat: 1 }; h.mg = h.md = HANCHES(); h.o = [[0, .22, -.95, .34, .22, .17]]; return h; } },
  stepup: { d: 3.6, yaw: -.95, cam: [0, 1.18, .15, 2.7, 1.6], f: (p, t) => { const s = rep(p), h = droit(t); h.b = [0, lerp(1.0, 1.37, s), lerp(-.02, .42, s)]; h.r = X(.28 * (1 - Math.abs(2 * s - 1)) + .1 * (1 - s)); h.g = { o: [.15, .37, .6], p: 0 }; const k = lisse((s - .15) / .85); h.d = { o: [.15, lerp(.03, .37, k) + .16 * Math.sin(Math.PI * k), lerp(.02, .6, k)], p: .9 * Math.sin(Math.PI * Math.min(1, s * 1.05)) ** 2 + .25 * (1 - s) * s }; h.mg = { rel: mix([.3, .05, .02], [.3, .12, .1], s), pole: [.3, 0, -1] }; h.md = h.mg; h.o = [[0, .17, .55, .36, .17, .24]]; return h; } },
  pont: { d: 3, yaw: -1.15, cam: [0, 0.4, .05, 1.2, 2.0], f: (p, t, un) => { const s = rep(p), a = .5 * s + .02, h = {}; h.b = [0, .15 + .53 * Math.sin(a), -.52 + .53 * Math.cos(a)]; h.r = X(-Math.PI / 2 - a); h.t = .0; h.c = .25 + a * .9; h.g = { o: [.15, .03, .66], p: 0 }; h.d = h.g; h.pole = [.05, 1, .3]; h.mg = h.md = { w: [.34, .06, .0], pole: [1, .2, 0], main: [0, 0, 1] }; if (un) { const q = mv(h.r, [0, -1, 0]); const k = [0, .5 - h.b[1], .46 - h.b[2]]; h.d = { a: V.a(V.a(h.b, [.15, 0, 0]), V.n(k), .965), p: -Math.PI / 2 + Math.atan2(k[1], k[2]) * -1 + .5 }; } return h; } },
  mollets: { d: 2.4, yaw: -1.1, cam: [0, 1.02, 0, 2.35, 1.2], f: (p, t, un) => { const s = rep(p), h = droit(t), a = .68 * s, y = mv(X(a), V.s(J.pied, J.orteil)); h.g = h.d = { o: [.15, .03, .17], p: a }; h.b = [0, 1.046 + y[1] - (J.pied[1] - J.orteil[1]), .17 + y[2] * .98 + .03]; h.b[2] -= .0; h.mg = h.md = HANCHES(); if (un) { h.b[0] = .09; h.g = { o: [.1, .03, .17], p: a }; h.d = { a: [.13, .48, -.38], p: 1.5 }; } return h; } },
  equilibre: { d: 5, yaw: -.5, cam: [0, 1.0, 0, 2.3, 1.75], f: (p, t) => { const h = droit(t), w = Math.sin(p * 2 * Math.PI); h.b = [.11 + .012 * w, 1.05, 0]; h.r = Zr(-.03 + .025 * w); h.g = PIED(.12, .17); h.d = { a: [.14, .62, .22 + .02 * w], p: .35 }; h.mg = { w: [.72, 1.28 + .06 * w, .12], pole: [0, -1, -.3] }; h.md = { w: [.72, 1.28 - .06 * w, .12], pole: [0, -1, -.3] }; return h; } },
  pompes: { d: 2.8, yaw: -1.05, cam: [0, 0.42, .1, 1.1, 2.35], f: (p, t, serre) => sol(lerp(.265, .065, rep(p)), serre ? { w: [.2, .075, .58], pole: [.1, .1, -1], main: [0, 0, 1] } : { w: [.36, .075, .56], pole: [.9, .1, -.75], main: [0, 0, 1] }) },
  planche: { d: 4, yaw: -1.05, cam: [0, 0.4, .1, 1.1, 2.35], f: (p, t) => { const h = sol(.1 + .004 * Math.sin(t * 2), { w: [.2, .06, .86], pole: [.1, -1, 0], main: [0, 0, 1] }); return h; } },
  laterale: { d: 4, yaw: .25, cam: [.05, 0.5, 0, 1.3, 2.5], f: (p, t) => { const a = .2 + .006 * Math.sin(t * 2), h = {}, u = [Math.cos(a), Math.sin(a), 0], ch = [-.95, .13, 0]; h.b = V.a(ch, u, .97); h.r = Zr(-Math.PI / 2 + a); h.g = { a: [-.97, .1, .05], p: 0, yaw: 0, mat: h.r }; h.d = { abs: 1, a: [-.95, .23, -.03], p: 0, mat: h.r }; h.pole = [0, 0, 1]; h.polew = 1; h.mg = { abs: 1, w: [.55, .07, .3], pole: [0, -1, -.1], main: [0, 0, 1] }; h.md = { rel: [.25, .06, .05], pole: [1, 0, -.9] }; return h; } },
  superman: { d: 3.2, yaw: -1.15, cam: [0, 0.3, .05, 1.0, 2.6], f: (p, t) => { const s = rep(p), h = {}; h.b = [0, .14, -.1]; h.r = X(Math.PI / 2 - .03 * s); h.v = -.16 * s; h.t = -.2 * s; h.c = -.25 - .1 * s; h.g = h.d = { a: [.16, lerp(.1, .34, s), -1.03], p: 2.9 }; h.pole = [.1, -1, 0]; h.mg = h.md = { w: [.24, lerp(.09, .42, s), .98 - .04 * s], pole: [1, -.2, 0], main: [0, 0, 1] }; return h; } },
  dips: { d: 2.8, yaw: -1.0, cam: [0, 0.62, .2, 1.6, 1.8], f: (p, t) => { const s = rep(p), h = {}; h.b = [0, lerp(.53, .29, s), .17]; h.r = X(-.06 + .1 * s); h.g = h.d = { a: [.14, .09, .98], p: -.5 }; h.pole = [.1, 1, .2]; h.mg = h.md = { w: [.27, .49, -.04], pole: [.25, 0, -1], main: [0, -.3, 1] }; h.o = [[0, .21, -.14, .42, .21, .16]]; return h; } },
  chaise: { d: 4, yaw: -.95, cam: [0, 0.85, .05, 2.0, 1.6], f: (p, t) => { const h = droit(t); h.b = [0, .575, -.33]; h.r = X(-.02); h.g = h.d = PIED(.19, .33); h.pole = [.12, .1, 1]; h.mg = h.md = { w: [.34, .6, -.1], pole: [.3, 0, -1] }; h.o = [[0, .85, -.54, .6, .85, .03]]; return h; } },
  course: { d: .74, yaw: -1.1, cam: [0, 0.98, 0, 2.3, 1.45], sol: 2.9, f: (p) => foulee(p, [[0, 24], [.15, 12], [.36, -22], [.5, -12], [.68, 34], [.84, 42]], [[0, 14], [.14, 38], [.34, 16], [.52, 92], [.68, 104], [.86, 42]], [[0, -14], [.1, 0], [.24, 10], [.36, 48], [.52, 98], [.7, 62], [.88, 4]], { y: .985, am: .028, ph: .17, lean: .13, bras: 34, off: -4, coude: 98, tors: .14 }) },
  marche: { d: 1.06, yaw: -1.1, cam: [0, 1.0, 0, 2.3, 1.35], sol: 1.35, f: (p) => foulee(p, [[0, 24], [.3, 2], [.52, -16], [.66, 2], [.84, 27]], [[0, 4], [.14, 15], [.4, 5], [.6, 38], [.73, 58], [.9, 12]], [[0, -18], [.1, 0], [.4, 6], [.6, 42], [.74, 28], [.9, -10]], { y: 1.02, am: .014, ph: .3, lean: .03, bras: 20, off: -6, coude: 22, tors: .07 }) }
};
function sol(a, main) { // appui sur la pointe des pieds, corps gainé
  const h = {}, pied = { o: [.13, .03, -.98], p: 1.35 }, k = V.a(pied.o, mv(X(pied.p), V.s(J.pied, J.orteil))), u = [0, Math.sin(a), Math.cos(a)];
  h.b = V.a([0, k[1], k[2]], u, .968); h.r = X(Math.PI / 2 - a); h.c = -.28; h.g = h.d = pied; h.pole = [.05, -1, 0]; h.mg = h.md = main; return h;
}
function foulee(p, H, G, P, o) {
  const l1 = V.l(V.s(J.tibia, J.cuisse)), l2 = V.l(V.s(J.pied, J.tibia)), b = [0, o.y + o.am * Math.cos(4 * Math.PI * (p - o.ph) + Math.PI), 0], tw = o.tors * Math.cos(2 * Math.PI * (p - .05)), jambe = (q, c) => { q = ((q % 1) + 1) % 1; const th = cle(H, q) * deg, k = cle(G, q) * deg, A = V.a(b, [.1, -.005, .03 * Math.cos(2 * Math.PI * q)]), K = V.a(A, [0, -Math.cos(th), Math.sin(th)], l1); return { a: V.a(K, [-.02, -Math.cos(th - k), Math.sin(th - k)], l2 * .995), p: cle(P, q) * deg, ent: 1 }; };
  const br = (q) => { const a = (o.off + o.bras * Math.cos(2 * Math.PI * q)) * deg, e = o.coude * deg; return { bras: [.16, -Math.cos(a), Math.sin(a)], av: [-.3 * Math.sin(e), -Math.cos(a + e), Math.sin(a + e)] }; };
  return { b, r: mm(Y(-tw * .5), X(o.lean)), vt: tw, v: .02, c: -o.lean * .7, g: jambe(p), d: jambe(p + .5), pole: [.06, 0, 1], mg: br(p + .5), md: br(p) };
}
// ===== Squelette : pose -> 21 matrices =====
function ik(A, C, l1, l2, pole) { let d = V.s(C, A), L = V.l(d); const m = (l1 + l2) * .9995; d = V.n(d); if (L > m) { L = m; C = V.a(A, d, L); } L = Math.max(L, Math.abs(l1 - l2) + .01); let q = V.a(pole, d, -V.d(pole, d)); q = V.n(q); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); return [V.a(V.a(A, d, x), q, y), C, q]; }
function squelette(h) {
  const M = new Array(21), pose = (i, R, pos, rep) => { const q = mv(R, rep); M[i] = [R, V.s(pos, q)]; }, R0 = h.r, R1 = mm(R0, mm(Y((h.vt || 0) * .6), X(h.v || 0))), R2 = mm(R1, mm(Y((h.vt || 0) * .6), X(h.t || 0))), pb = h.b, pv = V.a(pb, mv(R0, V.s(J.ventre, J.bassin))), pt = V.a(pv, mv(R1, V.s(J.torse, J.ventre))), pc = V.a(pt, mv(R2, V.s(J.cou, J.torse))), R3 = mm(R2, mm(Y(-(h.vt || 0) * .5), X((h.c || 0) * .5))), ph = V.a(pc, mv(R3, V.s(J.tete, J.cou))), R4 = mm(R3, X((h.c || 0) * .5));
  pose(0, R0, pb, J.bassin); pose(1, R1, pv, J.ventre); pose(2, R2, pt, J.torse); pose(3, R3, pc, J.cou); pose(4, R4, ph, J.tete);
  [1, -1].forEach((c, k) => {
    const e = k * 8, m = (v) => mir(v, c), j = (n) => m(J[n]), pied = k ? h.d : h.g, main = k ? h.md : h.mg;
    // jambe
    const A = V.a(pb, mv(R0, V.s(j('cuisse'), J.bassin))), yaw = pied.yaw ?? .1, Rp = pied.mat || mm(Y(c * yaw), X(pied.p || 0)), l1 = V.l(V.s(J.tibia, J.cuisse)), l2 = V.l(V.s(J.pied, J.tibia));
    const w = (v) => pied.abs || h.polew ? v : m(v); let C = pied.a ? w(pied.a) : V.a(m(pied.o), mv(Rp, V.s(j('pied'), j('orteil'))));
    const pole = h.polew ? h.pole : m(h.pole || [.12, 0, 1]), [B, C2] = ik(A, C, l1, l2, pole); C = C2;
    const hin = (d, q) => V.n(V.x(d, q)), q0 = m([.12, 0, 1]), Ro = (a, b, a0, b0, q, qr) => { const d = V.n(V.s(b, a)), d0 = V.n(V.s(b0, a0)); return mm(repere(d, hin(d, q)), tr(repere(d0, hin(d0, qr)))); };
    pose(9 + e, Ro(A, B, j('cuisse'), j('tibia'), pole, q0), A, j('cuisse')); pose(10 + e, Ro(B, C, j('tibia'), j('pied'), pole, q0), B, j('tibia'));
    pose(11 + e, Rp, C, j('pied')); const po = V.a(C, mv(Rp, V.s(j('orteil'), j('pied')))); pose(12 + e, pied.o && !pied.mat ? mm(Y(c * yaw), X(Math.max(0, (pied.p || 0) - .9))) : Rp, po, j('orteil'));
    // bras
    const S = V.a(pt, mv(R2, V.s(j('bras'), J.torse))), b1 = V.l(V.s(J.avant, J.bras)), b2 = V.l(V.s(J.main, J.avant)); let E, H, pl;
    pose(5 + e, R2, V.a(pt, mv(R2, V.s(j('clav'), J.torse))), j('clav'));
    if (main.bras) { const u = V.n(mv(R2, m(main.bras))), v = V.n(mv(R2, m(main.av))); E = V.a(S, u, b1); H = V.a(E, v, b2); pl = V.s(E, V.k(V.a(S, H), .5)); }
    else { H = main.w ? (main.abs ? main.w : m(main.w)) : V.a(pb, mv(R0, m(main.rel))); pl = main.abs ? main.pole : main.w ? m(main.pole) : mv(R0, m(main.pole)); [E, H] = ik(S, H, b1, b2, pl); }
    const a0 = j('bras'), c0 = j('main'), e0 = j('avant'), dd = V.n(V.s(c0, a0)), pr = V.s(V.s(e0, a0), V.k(dd, V.d(V.s(e0, a0), dd)));
    const Ru = Ro(S, E, a0, e0, pl, pr), Rf = Ro(E, H, e0, c0, pl, pr); pose(6 + e, Ru, S, a0); pose(7 + e, Rf, E, e0);
    let Rm = Rf; if (main.main) { const f0 = V.n(V.s(j('doigts'), j('main'))), n0 = V.n(V.a(m(J.paume), f0, -V.d(m(J.paume), f0))), f = V.n(main.main), n = V.n(V.a([0, -1, 0], f, f[1])); Rm = mm(repere(f, n), tr(repere(f0, n0))); }
    pose(8 + e, Rm, H, c0);
  });
  return M;
}
// ===== Rendu =====
let gl, cv, prog, U = {}, vao, vaob, pret = null, vues = new Set(), raf = 0;
const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in uvec4 bi; layout(location=3) in vec4 bw; layout(location=4) in vec4 m0; layout(location=5) in vec4 m1; layout(location=6) in vec4 m2; layout(location=7) in vec2 cx;
uniform vec4 B[63]; uniform mat4 VP; uniform float pas, mode, A[12]; uniform vec3 bc, bs; out vec3 vn, vp; out float g, cav, sh;
vec3 tf(uint i, vec3 v, float w){ int k=int(i)*3; return vec3(dot(B[k].xyz,v)+B[k].w*w, dot(B[k+1].xyz,v)+B[k+1].w*w, dot(B[k+2].xyz,v)+B[k+2].w*w); }
void main(){ vec3 q,nn; if(mode>1.5){ q=p*bs+bc; nn=n; g=0.; cav=.5; sh=0.; }
 else { vec3 r=p*pas; q=tf(bi.x,r,1.)*bw.x+tf(bi.y,r,1.)*bw.y+tf(bi.z,r,1.)*bw.z+tf(bi.w,r,1.)*bw.w; nn=tf(bi.x,n,0.)*bw.x+tf(bi.y,n,0.)*bw.y+tf(bi.z,n,0.)*bw.z+tf(bi.w,n,0.)*bw.w;
 g=min(1.,dot(m0,vec4(A[0],A[1],A[2],A[3]))+dot(m1,vec4(A[4],A[5],A[6],A[7]))+dot(m2,vec4(A[8],A[9],A[10],A[11]))); cav=cx.x; sh=cx.y; }
 if(mode>.5&&mode<1.5){ float y=max(q.y,0.); q=vec3(q.x-y*.28,0.,q.z-y*.12); }
 vn=nn; vp=q; gl_Position=VP*vec4(q,1.); }`;
const FS = `#version 300 es
precision highp float; in vec3 vn, vp; in float g, cav, sh; uniform float mode, puls, defil, ray; uniform vec3 oeil, glow, teinte, L1, L2; out vec4 o;
void main(){ if(mode>.5&&mode<1.5){ float d=length(vp.xz); float a=.34*(1.-smoothstep(.5,1.5,d)); o=vec4(0.,0.,0.,a); return; }
 if(mode>2.5){ float r=length(vp.xz); float a=(1.-smoothstep(.2*ray,ray,r)); float l=0.; if(defil>=0.){ float z=fract((vp.z+defil)*1.6); l=smoothstep(.0,.04,z)*(1.-smoothstep(.34,.38,z))*(1.-smoothstep(.012,.02,abs(abs(vp.x)-.5))); } vec3 c=mix(teinte,glow,.25); float k=a*.13+l*min(1.,a*2.)*.7; o=vec4(c*k,k); return; }
 vec3 n=normalize(vn), v=normalize(oeil-vp); float k=max(dot(n,L1),0.), f=max(dot(n,L2),0.), h=n.y*.5+.5, fr=pow(1.-max(dot(n,v),0.),3.); vec3 hv=normalize(v+L1);
 float oc=mix(.55,1.18,smoothstep(.15,.85,cav)); vec3 base=mix(teinte,vec3(.11,.12,.2),sh*.82); if(mode>1.5) base=vec3(.30,.32,.44);
 vec3 c=base*(h*.42+.12+k*.72+f*.2)*oc+pow(max(dot(n,hv),0.),28.)*.2*(1.-sh*.6);
 float gg=smoothstep(.12,.85,g); vec3 gc=glow*(.84+.5*k+.2*h)*mix(1.,oc,.6)+glow*fr*.5; c=mix(c,gc*(.86+.2*puls),gg*.93); c+=mix(vec3(.55,.66,1.),glow,.35)*fr*.6;
 o=vec4(c,1.); }`;
async function init() {
  cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, antialias: true, stencil: true, premultipliedAlpha: true }); if (!gl) throw new Error('webgl');
  const base = window.CORPS_BASE || ''; const [me, bin] = await Promise.all([fetch(base + 'corps/corps.json').then((r) => r.json()), fetch(base + 'corps/corps.bin').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })]); META = me; J = me.j;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
  ['B', 'VP', 'pas', 'mode', 'A', 'bc', 'bs', 'puls', 'defil', 'oeil', 'glow', 'teinte', 'L1', 'L2', 'ray'].forEach((u) => U[u] = gl.getUniformLocation(prog, u));
  const n = me.n, buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }; vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  let o = 0; const at = (i, k, t, norm, ent, oct) => { buf(new Uint8Array(bin, o, n * oct)); gl.enableVertexAttribArray(i); if (ent) gl.vertexAttribIPointer(i, k, t, oct, 0); else gl.vertexAttribPointer(i, k, t, norm, oct, 0); o += n * oct; };
  at(0, 3, gl.SHORT, false, 0, 8); at(1, 3, gl.BYTE, true, 0, 4); at(2, 4, gl.UNSIGNED_BYTE, false, 1, 4); at(3, 4, gl.UNSIGNED_BYTE, true, 0, 4);
  buf(new Uint8Array(bin, o, n * 12)); [0, 4, 8].forEach((d, i) => { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.UNSIGNED_BYTE, true, 12, d); }); o += n * 12; at(7, 2, gl.UNSIGNED_BYTE, true, 0, 4);
  buf(new Uint8Array(bin, o, me.t * 2), gl.ELEMENT_ARRAY_BUFFER);
  const C = []; for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const u = (a + 1) % 3, w = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; (s > 0 ? q : q.slice().reverse()).forEach(([x, y]) => { const p = [0, 0, 0], m = [0, 0, 0]; p[a] = s; p[u] = x; p[w] = y; m[a] = s; C.push(...p, ...m); }); }
  vaob = gl.createVertexArray(); gl.bindVertexArray(vaob); gl.vertexAttribI4ui(2, 0, 0, 0, 0); buf(new Float32Array(C)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.enable(gl.DEPTH_TEST); gl.uniform1f(U.pas, 1 / me.pas); cv.addEventListener('webglcontextlost', () => { pret = null; gl = null; });
}
const rgb = (c) => { const m = /^#?(\w\w)(\w\w)(\w\w)$/.exec(c.trim()); return m ? m.slice(1).map((x) => parseInt(x, 16) / 255) : [1, .7, .35]; };
function camera(yaw, pit, [cx, cy, cz, ht, lg], asp, z = 1) {
  const d = (Math.max(ht, lg / asp) / .48 + .2) / z, e = [cx + d * Math.sin(yaw) * Math.cos(pit), cy + d * Math.sin(pit), cz + d * Math.cos(yaw) * Math.cos(pit)], f = V.n(V.s([cx, cy, cz], e)), s = V.n(V.x(f, [0, 1, 0])), u = V.x(s, f), F = 1 / Math.tan(13.5 * deg), n = .5, r = 20, P = [F / asp, F, (r + n) / (n - r), 2 * r * n / (n - r)];
  const t = [-V.d(s, e), -V.d(u, e), V.d(f, e)]; return [e, new Float32Array([P[0] * s[0], P[1] * u[0], -P[2] * f[0], f[0], P[0] * s[1], P[1] * u[1], -P[2] * f[1], f[1], P[0] * s[2], P[1] * u[2], -P[2] * f[2], f[2], P[0] * t[0], P[1] * t[1], P[2] * t[2] + P[3], -t[2]])];
}
function dessine(v, t) {
  const r = Math.min(window.devicePixelRatio || 1, 2.5), w = Math.round(v.c.clientWidth * r), h = Math.round(v.c.clientHeight * r); if (!w || !h) return;
  if (v.c.width !== w || v.c.height !== h) { v.c.width = w; v.c.height = h; } if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  let op = 1; if (v.suite) { const D = 6.4, n = v.suite.length, k = Math.floor(t / D), r2 = t - k * D; Object.assign(v, v.suite[k % n]); if (n > 1) op = Math.min(1, r2 / .35, (D - r2) / .35); t = r2; }
  const G = { ...(GESTES[v.g] || GESTES.debout) }; if (v.cad && G.sol) G.d = 120 / v.cad; const pose = G.f(((t / G.d) % 1 + 1) % 1, t, v.un), M = squelette(pose), B = new Float32Array(252);
  M.forEach(([R, p], i) => { for (let k = 0; k < 3; k++) { B.set(R.slice(k * 3, k * 3 + 3), i * 12 + k * 4); B[i * 12 + k * 4 + 3] = p[k]; } });
  const cs = getComputedStyle(v.c), A = META.g.map((g) => v.m[g] || 0), yaw = G.yaw * (v.sens || 1) + v.dy + (v.tourne ? t * .6 : .22 * Math.sin(t * .5)), [e, VP] = camera(yaw, .1 + v.dx, G.cam, w / h, v.zoom || 1);
  gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.useProgram(prog);
  gl.uniform4fv(U.B, B); gl.uniformMatrix4fv(U.VP, false, VP); gl.uniform1fv(U.A, A); gl.uniform3fv(U.oeil, e); gl.uniform3fv(U.glow, rgb(cs.getPropertyValue('--lueur') || '#ffb35c')); gl.uniform3fv(U.teinte, rgb(cs.getPropertyValue('--peau3d') || '#aab2d4')); { const a = Math.atan2(e[0] - G.cam[0], e[2] - G.cam[2]), R = Y(a); gl.uniform3fv(U.L1, V.n(mv(R, [-.55, .8, .6]))); gl.uniform3fv(U.L2, V.n(mv(R, [.8, .1, .5]))); } gl.uniform1f(U.puls, Math.sin(t * 3)); gl.uniform1f(U.ray, G.cam[4] * .56); gl.uniform1f(U.defil, G.sol ? t * G.sol % 100 : -1);
  const boite = (m, c, s) => { gl.uniform1f(U.mode, m); gl.uniform3fv(U.bc, c); gl.uniform3fv(U.bs, s); gl.drawArrays(gl.TRIANGLES, 0, 36); };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(vaob); gl.uniform1f(U.mode, 3); boite(3, [0, -.02, 0], [1.5, .01, 1.5]); gl.depthMask(true);
  gl.bindVertexArray(vao); gl.uniform1f(U.mode, 1); gl.enable(gl.STENCIL_TEST); gl.disable(gl.DEPTH_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.drawElements(gl.TRIANGLES, META.t, gl.UNSIGNED_SHORT, 0); gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.uniform1f(U.mode, 0); gl.drawElements(gl.TRIANGLES, META.t, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(vaob); (pose.o || []).forEach((b) => boite(2, b.slice(0, 3), b.slice(3)));
  const x = v.x; x.globalAlpha = op; x.clearRect(0, 0, w, h); x.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
}
const calme = matchMedia('(prefers-reduced-motion: reduce)');
function boucle(ms) {
  raf = 0; if (!gl) return; let encore = false; const t = ms / 1000;
  vues.forEach((v) => { if (!v.c.isConnected) { if (v.vu) { vues.delete(v); v.io.disconnect(); } return; } v.vu = true; if (!v.visible) return; encore = true; if (calme.matches && v.fixe === v.g + v.dy + v.c.clientWidth) return; try { dessine(v, calme.matches ? (GESTES[v.g] || GESTES.debout).d * .45 : t); v.fixe = v.g + v.dy + v.c.clientWidth; if (!v.ok) { v.ok = true; v.c.classList.add('pret'); } } catch (e) { console.error(e); vues.delete(v); v.c.remove(); } });
  if (encore && !document.hidden) raf = requestAnimationFrame(boucle);
}
const relance = () => { if (!raf && gl && !document.hidden) raf = requestAnimationFrame(boucle); };
document.addEventListener('visibilitychange', relance);
// c : canvas ; o : { g geste, m {muscle: 0..1}, un variante, tourne, zoom }
window.Corps3D = { gestes: GESTES, montre(c, o) {
  const v = Object.assign({ c, x: c.getContext('2d'), m: {}, g: 'debout', dx: 0, dy: 0, visible: false }, o); let px = null, py;
  v.io = new IntersectionObserver((e) => { v.visible = e[e.length - 1].isIntersecting; relance(); }); v.io.observe(c);
  c.addEventListener('pointerdown', (e) => { px = e.clientX; py = e.clientY; try { c.setPointerCapture(e.pointerId); } catch (x) {} }); c.addEventListener('pointermove', (e) => { if (px === null) return; v.dy -= (e.clientX - px) * .012; px = e.clientX; relance(); }); ['pointerup', 'pointercancel'].forEach((n) => c.addEventListener(n, () => px = null));
  pret = pret || init(); pret.then(() => { vues.add(v); relance(); }).catch((e) => { pret = null; c.remove(); }); return v;
} };
})();
