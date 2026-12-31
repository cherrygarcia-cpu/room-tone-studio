// The lab bench: real things that sound can move, worked by your own tracks. Each is a small physical model fed with the pressure wave itself,
// sample by sample, not a picture drawn from a spectrum.
import * as T from "three"
import {SEAT, clamp, objectPose, propPose, PROPS, rotate} from "./field.js"
const TAU = Math.PI * 2, SR = 48000
// Bessel functions of the first kind, from their integral; exact enough with this many slices for everything here
const bessel = (m, x) => {const n = 48 + Math.ceil(m + x); let s = 0; for (let i = 0; i < n; i++) {const a = Math.PI * (i + .5) / n; s += Math.cos(m * a - x * Math.sin(a))} return s / n}
const roots = (f, from, to, step = .15) => {const out = []; let a = from, fa = f(a); for (let b = from + step; b <= to; b += step) {const fb = f(b); if (fa * fb < 0) {let lo = a, hi = b, fl = fa; for (let i = 0; i < 30; i++) {const c = (lo + hi) / 2, fc = f(c); if (fl * fc <= 0) {hi = c} else {lo = c; fl = fc}} out.push((lo + hi) / 2)} a = b; fa = fb} return out}
const drumRoots = (() => {let list = null; return () => {if (!list) {list = []; for (let m = 0; m < 13; m++) {for (const k of roots(x => bessel(m, x), m + .8, 26)) {list.push({m, k})}} list.sort((a, b) => a.k - b.k)} return list}})()
const dishRoots = (() => {let list = null; return () => {if (!list) {list = []; for (let m = 0; m < 34; m++) {const d = x => m === 0 ? -bessel(1, x) : (bessel(m - 1, x) - bessel(m + 1, x)) / 2; for (const k of roots(d, Math.max(.6, m * .9), 40, .2)) {list.push({m, k})}} list.sort((a, b) => a.k - b.k)} return list}})()

// ---- salt on a plate or a drumskin. Every way the plate can ring is a resonator of its own, struck by the waveform.
export class Sand {
    constructor(count = 22000) {
        this.G = 72; this.count = count; this.shape = "Plate"; this.size = .3; this.thick = 1; this.tension = 110; this.grain = .4; this.edge = false; this.at = new Float32Array(count * 2); this.field = new Float32Array(this.G ** 2); this.level = 1e-6; this.scatter(); this.build()
    }
    scatter() {for (let i = 0; i < this.count; i++) {let x, y; do {x = Math.random() * 2 - 1; y = Math.random() * 2 - 1} while (this.shape !== "Plate" && x * x + y * y > .98); this.at[i * 2] = x; this.at[i * 2 + 1] = y}}
    build() {
        const G = this.G, M = this.modes = [], push = (f, name, fn, px, py) => {if (f < 28 || f > 6000) {return} const r = Math.exp(-Math.PI * f / 34 / SR), w = TAU * f / SR; M.push({f, name, fn, couple: fn(px, py), a: 2 * r * Math.cos(w), b: -r * r, g: (1 - r) * 2 * Math.sin(w), y1: 0, y2: 0, map: null, s: [0, 0, 0]})}
        if (this.shape === "Plate") {
            // a square steel plate: thicker rings higher, larger rings lower. Free edges, so the pattern is a pair of crossed cosines, added or taken away.
            const base = Math.PI / 2 * 1527 * this.thick / 1000 / this.size ** 2, c = (n, v) => Math.cos(n * Math.PI * (v + 1) / 2), [px, py] = this.edge ? [.06, -1] : [0, 0]
            for (let m = 0; m < 13; m++) {for (let n = m; n < 13; n++) {if (m + n < 2) {continue} const f = base * (m * m + n * n); if (m !== n) {push(f * .985, `${m}, ${n} −`, (x, y) => c(n, x) * c(m, y) - c(m, x) * c(n, y), px, py)} push(f * (m === n ? 1 : 1.015), `${m}, ${n}`, (x, y) => (c(n, x) * c(m, y) + c(m, x) * c(n, y)) * (m === n ? .5 : 1), px, py)}}
        } else {
            // plastic wrap over a bowl: a drumskin, tight at the rim
            const [px, py] = this.edge ? [.46, .2] : [0, 0]; for (const {m, k} of drumRoots()) {const table = Float32Array.from({length: 65}, (_, i) => bessel(m, k * i / 64)), top = table.reduce((a, v) => Math.max(a, Math.abs(v)), 0); push(this.tension * k / 2.4048, `${m} spokes`, (x, y) => {const r = Math.min(1, Math.hypot(x, y)) * 64, i = Math.min(63, Math.floor(r)), v = table[i] + (table[i + 1] - table[i]) * (r - i); return v / top * Math.cos(m * Math.atan2(y, x))}, px, py)}
        }
        this.modes = M.filter(m => Math.abs(m.couple) > .02).sort((a, b) => a.f - b.f).slice(0, 90); this.near = null
    }
    map(m) {if (!m.map) {const G = this.G; m.map = new Float32Array(G * G); for (let j = 0; j < G; j++) {for (let i = 0; i < G; i++) {m.map[j * G + i] = m.fn(i / (G - 1) * 2 - 1, j / (G - 1) * 2 - 1)}}} return m.map}
    feed(x) {
        const n = x.length, cuts = [Math.floor(n * .31), Math.floor(n * .67), n - 1]; for (const m of this.modes) {let {y1, y2} = m; const {a, b} = m, g = m.g * m.couple; let k = 0; for (let i = 0; i < n; i++) {const y = a * y1 + b * y2 + g * x[i]; y2 = y1; y1 = y; if (i === cuts[k]) {m.s[k++] = y}} m.y1 = Math.abs(y1) < 1e-20 ? 0 : y1; m.y2 = Math.abs(y2) < 1e-20 ? 0 : y2}
        this.fresh = true
    }
    step(dt, drive) {
        const G = this.G, F = this.field, at = this.at, round = this.shape !== "Plate"
        if (this.fresh) {
            this.fresh = false; const top = [...this.modes].sort((a, b) => Math.hypot(...b.s) - Math.hypot(...a.s)).slice(0, 10), z = this.z ??= new Float32Array(G * G); let peak = 0; const add = new Float32Array(G * G)
            for (let k = 0; k < 3; k++) {z.fill(0); for (const m of top) {const v = m.s[k]; if (!v) {continue} const s = this.map(m); for (let i = 0; i < z.length; i++) {z[i] += v * s[i]}} for (let i = 0; i < z.length; i++) {add[i] += z[i] * z[i]}} for (let i = 0; i < add.length; i++) {add[i] = Math.sqrt(add[i] / 3); peak = Math.max(peak, add[i])}
            this.near = top[0]; this.loud = peak; this.level = Math.max(peak, this.level * Math.exp(-dt * .35), 1e-5); const k = 1 / this.level; for (let i = 0; i < F.length; i++) {F[i] += (add[i] * k - F[i]) * .45}
        }
        // a grain stays put until the plate throws it harder than gravity holds it; then it lands somewhere near, at random
        const hold = .035 + .16 * this.grain, far = .13 * drive * (1.25 - .7 * this.grain) * Math.min(2, dt * 60); this.hop ??= new Float32Array(this.count)
        for (let i = 0; i < this.count; i++) {
            let x = at[i * 2], y = at[i * 2 + 1]; const u = (x + 1) / 2 * (G - 1), v = (y + 1) / 2 * (G - 1), a = u | 0, b = v | 0, fu = u - a, fv = v - b, q = b * G + a, z = (F[q] * (1 - fu) + (F[q + 1] ?? 0) * fu) * (1 - fv) + ((F[q + G] ?? 0) * (1 - fu) + (F[q + G + 1] ?? 0) * fu) * fv, kick = z * drive - hold; this.hop[i] *= .6; if (kick <= 0) {continue}
            const s = far * Math.min(1, kick * 1.5); x += (Math.random() + Math.random() - 1) * s; y += (Math.random() + Math.random() - 1) * s; if (round) {const r = Math.hypot(x, y); if (r > .985) {x *= .97 / r; y *= .97 / r}} else {if (x > .995 || x < -.995) {x = Math.sign(x) * (1.99 - Math.abs(x))} if (y > .995 || y < -.995) {y = Math.sign(y) * (1.99 - Math.abs(y))}} at[i * 2] = x; at[i * 2 + 1] = y; this.hop[i] = Math.min(1, kick) * Math.random()
        }
    }
    tones() {return this.modes.filter(m => Math.abs(m.couple) > .25 && m.f < 3000).map(m => m.f)}
}
// ---- a mirror glued to a balloon. The skin tips two ways at once, not quite together, and stiffens as it stretches.
export class Laser {
    constructor() {this.tension = 150; this.far = 1; this.x = this.vx = this.y = this.vy = 0; this.path = []; this.late = new Float32Array(256); this.w = 0; this.level = 1e-4}
    feed(p) {
        const wx = TAU * this.tension / SR, wy = wx * 1.31, d = .045, path = this.path; path.length = 0; let e = 0; for (const v of p) {e = Math.max(e, Math.abs(v))} this.level = Math.max(e, this.level * .995, 3e-4); const k = .9 / this.level
        for (let i = 0; i < p.length; i++) {
            const v = p[i] * k, u = this.late[this.w + 256 - 96 & 255]; this.late[this.w] = v; this.w = this.w + 1 & 255; const sx = this.x * (1 + 2.2 * this.x * this.x), sy = this.y * (1 + 2.2 * this.y * this.y)
            this.vx += wx * (v * .8 - sx + .12 * this.y) - 2 * d * wx * this.vx; this.vy += wy * (u * .8 - sy + .12 * this.x) - 2 * d * wy * this.vy; this.x = clamp(this.x + wx * this.vx, -2, 2); this.y = clamp(this.y + wy * this.vy, -2, 2); if (i % 3 === 0) {path.push(this.x, this.y)}
        }
    }
}
// ---- water in a shaken dish. Each way the surface can stand is a mode with its true pitch, from gravity and surface tension. Shaking the dish
// up and down makes gravity itself wobble, and past a certain strength the surface answers at half the pitch: Faraday's ripples (1831).
export class Water {
    constructor() {this.R = .036; this.thin = .35; this.G = 128; this.lp = [0, 0]; this.h = new Float32Array(this.G ** 2); this.level = 1e-5; this.radial = new Map(); this.build()}
    build() {
        this.modes = []; for (const {m, k} of dishRoots()) {const K = k / this.R, t = Math.tanh(K * .012), w2 = (9.81 * K + 7.2e-5 * K ** 3) * t; if (Math.sqrt(w2) / TAU > 52) {continue} for (const s of m ? [0, 1] : [0]) {this.modes.push({m, k, s, K, w2, w: Math.sqrt(w2), t, q: (Math.random() - .5) * 1e-6, v: 0})}} this.radial.clear()
    }
    // the drive is the low part of the sound, made into a lift of the dish in metres a second squared
    feed(p, drive) {
        const every = 12, n = Math.floor(p.length / every), dt = every / SR, c = 1 - Math.exp(-TAU * 95 / SR); this.a ??= []; let e = 0; const A = this.a; A.length = 0; for (let i = 0; i < n; i++) {for (let j = 0; j < every; j++) {this.lp[0] += (p[i * every + j] - this.lp[0]) * c; this.lp[1] += (this.lp[0] - this.lp[1]) * c} A.push(this.lp[1]); e = Math.max(e, Math.abs(this.lp[1]))}
        this.level = Math.max(e, this.level * Math.exp(-n * dt * .4), 2e-4); const lift = 24 * drive / this.level, nu = 1e-6 * (1 + 40 * this.thin * this.thin); let E = 0; for (const m of this.modes) {E += (m.K * m.q) ** 2} this.steep = E
        for (const m of this.modes) {const loss = 2 * nu * m.K * m.K + .6 + 260 * E, push = m.m === 0 ? .00045 * m.w2 / m.k : 0, hold = Math.exp(-2 * loss * dt); let {q, v} = m; for (const a of A) {v += (-(m.w2 + m.K * m.t * a * lift) * q + push * a * lift * .1) * dt; v *= hold; q += v * dt} m.q = Math.abs(q) < 1e-9 ? 1e-9 * (Math.random() - .5) : clamp(q, -.004, .004); m.v = clamp(v, -4, 4)}
    }
    // drawn as if lit by a lamp blinking in time with the ripples, so that they stand still to be looked at
    step() {
        const G = this.G, H = this.h, big = this.modes.map(m => [Math.hypot(m.q, m.v / m.w), m]).sort((a, b) => b[0] - a[0]).slice(0, 14), lead = big[0][1], p0 = Math.atan2(-lead.v / lead.w, lead.q), next = this.next ??= new Float32Array(G * G); next.fill(0); this.lead = lead; this.tall = big[0][0]
        for (const [amp, m] of big) {if (amp < 2e-7) {continue} const c = amp * Math.cos(Math.atan2(-m.v / m.w, m.q) - p0), key = `${m.m}|${m.k}`; let R = this.radial.get(key); if (!R) {R = Float32Array.from({length: 97}, (_, i) => bessel(m.m, m.k * i / 96)); const top = R.reduce((a, v) => Math.max(a, Math.abs(v)), 0); R = R.map(v => v / top); this.radial.set(key, R)}
            for (let j = 0; j < G; j++) {const y = j / (G - 1) * 2 - 1; for (let i = 0; i < G; i++) {const x = i / (G - 1) * 2 - 1, r = Math.sqrt(x * x + y * y); if (r > 1.04) {continue} const f = Math.min(95.999, r * 96), k = f | 0, th = m.m ? (this.turn ??= this.angles())[j * G + i] * m.m : 0; next[j * G + i] += c * (R[k] + (R[k + 1] - R[k]) * (f - k)) * (m.m ? m.s ? Math.sin(th) : Math.cos(th) : 1)}}}
        const same = next.reduce((s, v, i) => s + v * H[i], 0) < 0 ? -1 : 1; for (let i = 0; i < H.length; i++) {H[i] += (next[i] * same - H[i]) * .16}
    }
    angles() {const G = this.G, a = new Float32Array(G * G); for (let j = 0; j < G; j++) {for (let i = 0; i < G; i++) {a[j * G + i] = Math.atan2(j / (G - 1) * 2 - 1, i / (G - 1) * 2 - 1)}} return a}
}
// ---- a flame: hot gas rising through cold, on a grid (after Stam's stable fluids). Bass is air moving to and fro, and it carries the flame with it.
export class Flame {
    constructor() {const W = this.W = 48, H = this.H = 96, n = W * H; for (const k of ["u", "v", "u0", "v0", "T", "T0", "p", "d"]) {this[k] = new Float32Array(n)} this.lp = [0, 0]; this.env = 0; this.gusts = []; this.near = .5; this.out = 0; this.level = 1e-5}
    feed(p, drive) {const c = 1 - Math.exp(-TAU * 130 / SR), n = 4, L = Math.floor(p.length / n); let e = 0; this.gusts.length = 0; for (let k = 0; k < n; k++) {let s = 0; for (let i = 0; i < L; i++) {this.lp[0] += (p[k * L + i] - this.lp[0]) * c; this.lp[1] += (this.lp[0] - this.lp[1]) * c; s += this.lp[1]; e += this.lp[1] ** 2} this.gusts.push(s / Math.max(1, L))} const r = Math.sqrt(e / Math.max(1, L * n)); this.level = Math.max(r, this.level * .9985, 2e-4); this.env += (r / this.level * Math.min(1, r * 60) - this.env) * .3; this.k = drive / this.level}
    carry(to, from, dt, sway = 0) {const {W, H, u, v} = this; for (let j = 1; j < H - 1; j++) {const w = sway * Math.min(1, Math.max(0, j - 8) / 16); for (let i = 1; i < W - 1; i++) {const q = j * W + i, x = clamp(i - (u[q] + w) * dt, .5, W - 1.5), y = clamp(j - v[q] * dt, .5, H - 1.5), a = x | 0, b = y | 0, s = x - a, t = y - b, k = b * W + a; to[q] = (from[k] * (1 - s) + from[k + 1] * s) * (1 - t) + (from[k + W] * (1 - s) + from[k + W + 1] * s) * t}}}
    step(dt) {
        const {W, H} = this, reach = 1.6 - this.near, S = 4, h = Math.min(.034, dt) / S; for (let k = 0; k < S; k++) {
            const {u, v, T: heat, p, d} = this, sway = clamp((this.gusts[k] ?? 0) * (this.k ?? 0), -2, 2) * 420 * reach, wind = this.env * 5 * reach * reach * (this.k ? Math.min(1.5, this.k * this.level) : 0); this.out = Math.max(0, this.out - h)
            // the wick
            if (!this.out) {for (let j = 5; j < 10; j++) {for (let i = -3; i <= 3; i++) {const q = j * W + (W >> 1) + i, w = Math.exp(-i * i / 3.5); heat[q] = Math.max(heat[q], w); v[q] = Math.max(v[q], 26 * w)}}}
            for (let j = 1; j < H - 1; j++) {for (let i = 1; i < W - 1; i++) {const q = j * W + i, t = heat[q]; v[q] += t * 520 * h; u[q] += (wind * Math.min(1, j / 14) - u[q]) * Math.min(1, h * (5 + 30 * t))
                heat[q] = Math.max(0, t - h * (.55 + 2.4 * j / H + Math.abs(wind) * .004) * (.35 + t))}}
            for (let q = 0; q < d.length; q++) {p[q] *= .8} for (let j = 1; j < H - 1; j++) {for (let i = 1; i < W - 1; i++) {const q = j * W + i; d[q] = -.5 * (u[q + 1] - u[q - 1] + v[q + W] - v[q - W])}} for (let n = 0; n < 9; n++) {for (let j = 1; j < H - 1; j++) {for (let i = 1; i < W - 1; i++) {const q = j * W + i; p[q] = (d[q] + p[q - 1] + p[q + 1] + p[q - W] + p[q + W]) * .25}}}
            for (let j = 1; j < H - 1; j++) {for (let i = 1; i < W - 1; i++) {const q = j * W + i; u[q] -= .5 * (p[q + 1] - p[q - 1]); v[q] -= .5 * (p[q + W] - p[q - W])}}
            // the sound itself moves all the air at once, there and back: it shifts the gas bodily and presses on nothing
            this.carry(this.u0, u, h, sway); this.carry(this.v0, v, h, sway); this.carry(this.T0, heat, h, sway); [this.u, this.u0] = [this.u0, this.u]; [this.v, this.v0] = [this.v0, this.v]; [this.T, this.T0] = [this.T0, this.T]
        }
        let body = 0; for (let q = this.W * 12; q < this.W * 40; q++) {body += this.T[q]} this.body = body; if (!this.out && body < 2.2 && this.near < .25 && this.env > .75 && Math.random() < dt * 1.5) {this.out = 1.6; this.T.fill(0)}
    }
}
// ---- the air itself, seen from above in slow motion: pressure worked out cell by cell over twenty metres of ground, with your sounds pushing on it and
// your walls in its way
export class Air {
    constructor() {const N = this.N = 200; this.wide = 20; this.a = new Float32Array(N * N); this.b = new Float32Array(N * N); this.wall = new Uint8Array(N * N); this.soak = new Float32Array(N * N); this.k = .45; this.slow = 1; this.dt = Math.sqrt(this.k) * this.wide / N / 343; this.clock = 0; this.moment = 0; this.level = 1e-4; this.low = new Map(); this.knife = 0; this.sponge()}
    sponge() {const N = this.N; for (let j = 0; j < N; j++) {for (let i = 0; i < N; i++) {const e = Math.min(i, j, N - 1 - i, N - 1 - j), s = Math.max(0, 1 - e / 18); this.soak[j * N + i] = .998 * (1 - .22 * s * s)}}}
    cell(x, z) {return [(x / this.wide + .5) * this.N, (z / this.wide + .5) * this.N]}
    walls(props, t) {
        const N = this.N, P = [0, 0, 0]; this.wall.fill(0); this.sponge(); for (const p of props) {const kind = PROPS[p.type]; if (!kind) {continue} const {pos, rot} = propPose(p, t), [sx, sy, sz] = p.size, [cx, cz] = this.cell(pos[0], pos[2]), r = Math.ceil(Math.hypot(sx, sz) / 2 / this.wide * N) + 1; if (pos[1] - sy / 2 > 1.6 || pos[1] + sy / 2 < .9 || r > N) {continue} const inv = [-rot[0], -rot[1], -rot[2], rot[3]], thick = Math.max(sz, this.wide / N * 1.3), soft = (kind.l ?? 0) > .6
            for (let j = Math.max(1, Math.floor(cz - r)); j <= Math.min(N - 2, cz + r); j++) {for (let i = Math.max(1, Math.floor(cx - r)); i <= Math.min(N - 2, cx + r); i++) {rotate(inv, ((i + .5) / N - .5) * this.wide - pos[0], 0, ((j + .5) / N - .5) * this.wide - pos[2], P); if (Math.abs(P[0]) < sx / 2 && Math.abs(P[2]) < thick / 2) {if (soft) {this.soak[j * N + i] = Math.min(this.soak[j * N + i], .8)} else {this.wall[j * N + i] = 1}}}}}
    }
    // one small slice of time. A hard wall gives back whatever pressure leans on it.
    tick(push) {
        const {N, wall, soak, k} = this; let {a, b} = this; for (let j = 1; j < N - 1; j++) {for (let i = 1; i < N - 1; i++) {const q = j * N + i; if (wall[q]) {b[q] = 0; continue} const p = a[q], s = (wall[q - 1] ? p : a[q - 1]) + (wall[q + 1] ? p : a[q + 1]) + (wall[q - N] ? p : a[q - N]) + (wall[q + N] ? p : a[q + N]) - 4 * p; b[q] = (p + (p - b[q]) * .9985 + k * s) * soak[q]}}
        for (const [x, z, v] of push) {const [fx, fz] = this.cell(x, z), i = Math.floor(fx), j = Math.floor(fz); if (i < 3 || j < 3 || i > N - 4 || j > N - 4) {continue} for (let y = -1; y <= 1; y++) {for (let w = -1; w <= 1; w++) {b[(j + y) * N + i + w] += v * (y || w ? .5 : 1) * .25}}} this.a = b; this.b = a
    }
}

// ---- the bench
export const RIGS = {
    Sand: {say: "salt on a plate", see: "Salt is thrown off wherever the plate shakes and comes to rest where it does not, so the lines are the still places. One clear note draws one clear pattern. A muddy sound never settles."},
    Laser: {say: "a mirror on a balloon", see: "A balloon skin tips a little mirror and the beam writes on the wall. A pure note draws a closed loop. A chord ties a knot. Noise is a scribble. The beam is brightest where it slows down to turn."},
    Water: {say: "a dish of water being shaken", see: "Only the low notes reach it. Shaken gently, rings run in from the rim. Shaken hard enough, the surface breaks into spokes and lattices that beat at half the speed of the note. That half is not drawn in: it comes out of the physics."},
    Candle: {say: "a flame by the bass port", see: "Bass is air moving to and fro, and a flame weighs next to nothing, so it goes with it. Treble leaves it alone. Put it close to the speaker and a big enough hit will blow it out."},
    Air: {say: "the ground around you, in slow motion", see: "A camera that sees pressure, looking down. Light and dark are the front and back of each wave leaving your real sounds. Watch it bend round a baffle, bounce off a wall, and spread from a gap. Only the notes below about 450 Hz are drawn, since shorter waves are finer than the picture."}
}
const flat = (w, h, more) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({transparent: true, fog: false, toneMapped: false, ...more})), board = (w, h) => {const c = document.createElement("canvas"); c.width = w; c.height = h; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; return {c, g: c.getContext("2d"), map}}
const grid = (data, w, h) => {const t = new T.DataTexture(data, w, h, T.RedFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t}
const READ = `float at(sampler2D m, vec2 u, vec2 n){vec2 p=u*n-.5,f=fract(p);ivec2 i=ivec2(floor(p)),e=ivec2(n)-1;f=f*f*(3.-2.*f);float a=texelFetch(m,clamp(i,ivec2(0),e),0).r,b=texelFetch(m,clamp(i+ivec2(1,0),ivec2(0),e),0).r,c=texelFetch(m,clamp(i+ivec2(0,1),ivec2(0),e),0).r,d=texelFetch(m,clamp(i+ivec2(1,1),ivec2(0),e),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}`
const VERT = "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
export class Lab {
    constructor(app) {
        this.app = app; this.rig = null; this.from = "mix"; this.tone = 440; this.heard = true; this.drive = .7; this.queue = []; this.sets = {}; this.models = {}; this.sweep = false; this.phase = 0; this.group = new T.Group(); this.group.visible = false; this.ground = new T.Group(); this.ground.visible = false
        const back = flat(1.3, 1.02, {color: "#0c1013", opacity: .9, depthTest: false, depthWrite: false}); back.position.z = -.3; back.renderOrder = 20; this.back = back; this.group.add(back)
    }
    get model() {return this.models[this.rig]}
    use(rig) {
        this.rig = this.rig === rig ? null : rig; const on = this.rig; this.queue.length = 0; this.app.tape.on && this.app.showTape(false); if (this.app.loom.on) {this.app.showWeave(false)}
        if (on && !this.sets[on]) {this.models[on] = on === "Sand" ? new Sand() : on === "Laser" ? new Laser() : on === "Water" ? new Water() : on === "Candle" ? new Flame() : new Air(); this.sets[on] = this[`make${on}`](this.models[on])} for (const [k, s] of Object.entries(this.sets)) {s.root.visible = k === on; s.root.traverse(m => {if (m.material) {m.material.transparent = true}})} this.tone = on === "Water" && this.tone > 95 ? 60 : on !== "Water" && this.tone < 40 ? 220 : this.tone; this.back.visible = on !== "Air"; this.group.visible = !!on && on !== "Air"; this.ground.visible = on === "Air"; this.listen(); if (on === "Air") {this.fetch()}
    }
    listen() {const id = this.from === "mix" ? "*" : this.from === "sound" ? this.app.selectedId : null; this.id = id; this.app.sound.send({type: "scope", id: this.rig && this.rig !== "Air" ? id : null}); this.ring()}
    // the test tone, quietly, so that the eye and the ear agree
    ring() {
        const c = this.app.sound.context, on = !!this.rig && this.rig !== "Air" && this.from === "tone" && this.heard; if (on && !this.osc) {this.osc = c.createOscillator(); this.amp = c.createGain(); this.amp.gain.value = 0; this.osc.connect(this.amp).connect(c.destination); this.osc.start(); this.amp.gain.setTargetAtTime(.05, c.currentTime, .05)}
        if (this.osc) {this.osc.frequency.setTargetAtTime(this.tone, c.currentTime, .02); if (!on) {const o = this.osc, a = this.amp; this.osc = null; a.gain.setTargetAtTime(0, c.currentTime, .04); setTimeout(() => {o.stop(); a.disconnect()}, 300)}}
    }
    async mic() {try {const s = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}), c = this.app.sound.context, a = c.createAnalyser(); a.fftSize = 2048; c.createMediaStreamSource(s).connect(a); this.ear = {a, s, buf: new Float32Array(2048)}; this.from = "mic"} catch {this.app.say("The microphone is not allowed here. The downloaded copy can ask for it.")} this.listen(); this.app.paneStale = true}
    take(x) {this.queue.push(x); if (this.queue.length > 10) {this.queue.splice(0, this.queue.length - 5)}}
    chunk(dt) {
        const n = clamp(Math.round(dt * SR), 256, 3200); if (this.from === "tone") {if (this.sweep) {this.tone *= Math.exp(dt * .14); if (this.tone > (this.rig === "Water" ? 95 : 2400)) {this.tone = this.rig === "Water" ? 18 : 60} this.ring()} const x = new Float32Array(n), w = TAU * this.tone / SR; for (let i = 0; i < n; i++) {x[i] = .3 * Math.sin(this.phase += w)} this.phase %= TAU; return x}
        if (this.from === "mic" && this.ear) {this.ear.a.getFloatTimeDomainData(this.ear.buf); return this.ear.buf.slice(2048 - Math.min(n, 2048))}
        if (!this.queue.length) {return null} const all = this.queue.splice(0), L = all.reduce((s, q) => s + q.length, 0), x = new Float32Array(L); let k = 0; for (const q of all) {x.set(q, k); k += q.length} return x
    }
    // the next clean note of this plate or dish
    lock(way = 1) {const M = this.model, list = this.rig === "Sand" ? M.tones() : this.rig === "Water" ? [24, 30, 36, 42, 48, 55, 62, 70, 80, 90] : [110, 165, 220, 330, 440, 660]; this.sweep = false; this.from = "tone"; const next = way > 0 ? list.find(f => f > this.tone * 1.01) ?? list[0] : [...list].reverse().find(f => f < this.tone * .99) ?? list.at(-1); this.tone = next; if (this.rig === "Sand") {M.level = 1e-5} this.listen()}
    show(dt) {
        const on = this.rig; if (!on) {return} const xr = this.app.renderer.xr.isPresenting; if (this.from === "sound" && this.id !== this.app.selectedId) {this.listen()}
        if (on === "Air") {this.showAir(dt); return} const slim = innerWidth < 760 && !xr; this.group.position.set(slim ? 0 : xr ? 0 : -.12, xr ? 1.3 : 1.36, xr ? -.85 : -1.12); this.group.scale.setScalar(slim ? .5 : xr ? .7 : .8); const x = this.chunk(dt), M = this.model; if (x) {M.feed(x, this.drive * 1.4)} else if (on === "Laser") {M.path.length = 0} this.sets[on].draw(dt, !!x)
    }
    makeSand(M) {
        const root = new T.Group(), tilt = new T.Group(); tilt.rotation.x = 1.02; root.add(tilt); this.group.add(root); const plate = new T.Mesh(new T.BoxGeometry(.92, .012, .92), new T.MeshStandardMaterial({color: "#3d4247", metalness: .75, roughness: .38, depthTest: true})), skin = new T.Mesh(new T.CylinderGeometry(.47, .47, .008, 64), new T.MeshStandardMaterial({color: "#20262b", roughness: .25, metalness: .1, transparent: true, opacity: .96})), bowl = new T.Mesh(new T.TorusGeometry(.475, .022, 12, 72).rotateX(Math.PI / 2), new T.MeshStandardMaterial({color: "#cfd6d8", roughness: .3, metalness: .2})), post = new T.Mesh(new T.CylinderGeometry(.018, .026, .2, 16), plate.material); post.position.y = -.1; for (const m of [plate, skin, bowl, post]) {m.renderOrder = 21} tilt.add(plate, skin, bowl, post)
        const n = M.count, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), geo = new T.BufferGeometry(); for (let i = 0; i < n; i++) {const v = .74 + .26 * Math.random(); col.set([v, v * .985, v * .94], i * 3)} geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("color", new T.BufferAttribute(col, 3)); const dark = new T.Points(geo, new T.PointsMaterial({color: "#05070a", size: .0052, transparent: true, opacity: .5, depthWrite: false, fog: false})), salt = new T.Points(geo, new T.PointsMaterial({vertexColors: true, size: .0042, fog: false, toneMapped: false})); for (const p of [dark, salt]) {p.frustumCulled = false} dark.position.set(.0022, .0072, .0026); salt.position.y = .0085; dark.renderOrder = 22; salt.renderOrder = 23; tilt.add(dark, salt)
        return {root, draw: dt => {const round = M.shape !== "Plate"; plate.visible = post.visible = !round; skin.visible = bowl.visible = round; tilt.position.y = -.02; M.step(dt, this.drive * 1.6); const s = round ? .47 : .455; for (let i = 0; i < n; i++) {pos[i * 3] = M.at[i * 2] * s; pos[i * 3 + 1] = M.hop[i] * .02; pos[i * 3 + 2] = M.at[i * 2 + 1] * s} geo.attributes.position.needsUpdate = true}}
    }
    makeLaser(M) {
        const root = new T.Group(); this.group.add(root); const B = board(640, 520), wall = flat(1.16, .9425, {map: B.map, transparent: false}); wall.renderOrder = 21; wall.position.z = -.05; root.add(wall); B.g.fillStyle = "#0d0f12"; B.g.fillRect(0, 0, 640, 520); const spot = new T.Vector3(), beam = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(.46, -.5, .34), spot]), new T.LineBasicMaterial({color: "#ff3b2e", transparent: true, opacity: .3, fog: false, depthTest: false})); beam.renderOrder = 24; beam.frustumCulled = false; root.add(beam)
        return {root, draw: dt => {
            const g = B.g, P = M.path; g.globalCompositeOperation = "source-over"; g.fillStyle = `rgba(13,15,18,${1 - Math.exp(-dt / .085)})`; g.fillRect(0, 0, 640, 520); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; const k = 205 * (.55 + .6 * this.drive) * M.far, X = i => 320 + P[i] * k, Y = i => 260 - P[i + 1] * k
            // three strengths of line: a beam that lingers burns brighter than one that sweeps
            const sets = [[], [], [], []]; for (let i = 0; i + 3 < P.length; i += 2) {const v = Math.hypot(X(i + 2) - X(i), Y(i + 2) - Y(i)); sets[v < 1.6 ? 3 : v < 5 ? 2 : v < 14 ? 1 : 0].push(i)}
            sets.forEach((s, q) => {if (!s.length) {return} g.beginPath(); for (const i of s) {g.moveTo(X(i), Y(i)); g.lineTo(X(i + 2), Y(i + 2))} g.lineWidth = 7; g.strokeStyle = `rgba(255,40,24,${[.03, .07, .14, .26][q]})`; g.stroke(); g.lineWidth = 1.7; g.strokeStyle = `rgba(255,${[60, 80, 120, 190][q]},${[45, 60, 90, 150][q]},${[.16, .34, .62, .95][q]})`; g.stroke()}); if (P.length) {spot.set((X(P.length - 2) / 640 - .5) * 1.16, (.5 - Y(P.length - 2) / 520) * .9425, -.045); beam.geometry.setFromPoints([new T.Vector3(.46, -.5, .34), spot])} beam.visible = P.length > 0; B.map.needsUpdate = true}}
    }
    makeWater(M) {
        const root = new T.Group(), tilt = new T.Group(); tilt.rotation.x = -.42; root.add(tilt); this.group.add(root); const map = grid(M.h, M.G, M.G), mat = new T.ShaderMaterial({uniforms: {m: {value: map}, k: {value: 1}}, vertexShader: VERT, fragmentShader: `precision highp float;precision highp sampler2D;varying vec2 q;uniform sampler2D m;uniform float k;${READ}
void main(){vec2 n=vec2(${M.G}.);vec2 c=q*2.-1.;float r=length(c);if(r>1.)discard;float e=1.6/n.x;float dx=at(m,q+vec2(e,0.),n)-at(m,q-vec2(e,0.),n),dy=at(m,q+vec2(0.,e),n)-at(m,q-vec2(0.,e),n);vec2 s=vec2(dx,dy)*k;
float g=length(s+c*.05);float ring=smoothstep(.10,.17,g)*(1.-smoothstep(.23,.33,g));float ring2=smoothstep(.42,.5,g)*(1.-smoothstep(.56,.7,g))*.4;float sheen=.05+.06*(1.-r)+.10*clamp(s.x*.8+s.y,0.,1.);vec3 col=vec3(.02,.028,.034)+sheen*vec3(.55,.68,.78)+(ring+ring2)*vec3(.93,.96,1.);col*=1.-.55*smoothstep(.93,1.,r);gl_FragColor=vec4(col,1.);}`, depthTest: true}), top = new T.Mesh(new T.CircleGeometry(.46, 72), mat), rim = new T.Mesh(new T.TorusGeometry(.472, .02, 12, 80), new T.MeshStandardMaterial({color: "#15191c", roughness: .3, metalness: .5})); top.renderOrder = 21; rim.renderOrder = 22; tilt.add(top, rim)
        return {root, draw: () => {M.step(); mat.uniforms.k.value = .22 / Math.max(6e-5, (M.tall ?? 0) * .30 * (M.lead?.k ?? 10) / M.G * 6.4) * Math.min(1, (M.tall ?? 0) / 4e-5); map.needsUpdate = true}}
    }
    makeCandle(M) {
        const root = new T.Group(); this.group.add(root); const map = grid(M.T, M.W, M.H), mat = new T.ShaderMaterial({uniforms: {m: {value: map}}, vertexShader: VERT, fragmentShader: `precision highp float;precision highp sampler2D;varying vec2 q;uniform sampler2D m;${READ}
void main(){vec2 n=vec2(${M.W}.,${M.H}.);float t=at(m,q,n);float h=(q.y*n.y-6.)/n.y;float a=smoothstep(.05,.30,t);vec3 hot=mix(vec3(.85,.22,.03),vec3(1.,.62,.16),smoothstep(.10,.32,t));hot=mix(hot,vec3(1.,.93,.70),smoothstep(.30,.62,t));float base=1.-smoothstep(.02,.11,h);vec3 col=mix(hot,vec3(.12,.28,.95),base*(1.-.35*smoothstep(.75,1.,t)));a*=mix(1.,.62,base);gl_FragColor=vec4(col*a,a);}`, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false}), fire = new T.Mesh(new T.PlaneGeometry(.5, 1), mat); fire.position.set(0, .06, 0); fire.renderOrder = 24
        const H = board(128, 128), gr = H.g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,190,100,.5)"); gr.addColorStop(.4, "rgba(255,150,60,.14)"); gr.addColorStop(1, "rgba(255,130,40,0)"); H.g.fillStyle = gr; H.g.fillRect(0, 0, 128, 128); const halo = flat(1.1, 1.1, {map: H.map, blending: T.AdditiveBlending, depthTest: false, depthWrite: false}); halo.position.y = -.18; halo.renderOrder = 23
        const wax = new T.Mesh(new T.CylinderGeometry(.052, .056, .2, 28), new T.MeshStandardMaterial({color: "#efe3c8", roughness: .7, emissive: "#7a4a1a", emissiveIntensity: .35})), wick = new T.Mesh(new T.CylinderGeometry(.004, .004, .045, 8), new T.MeshBasicMaterial({color: "#17120e", fog: false})), cone = new T.Mesh(new T.CylinderGeometry(.12, .05, .07, 36, 1, true).rotateZ(-Math.PI / 2), new T.MeshStandardMaterial({color: "#23282c", roughness: .5, side: T.DoubleSide})); wax.position.y = -.5; wick.position.y = -.39; cone.position.y = -.33; for (const m of [wax, wick, cone]) {m.renderOrder = 22} root.add(halo, fire, wax, wick, cone)
        return {root, draw: dt => {M.step(dt); map.image.data = M.T; map.needsUpdate = true; halo.material.opacity = clamp((M.body ?? 0) / 90); cone.position.x = -.2 - .3 * M.near; wax.material.emissiveIntensity = .1 + .3 * halo.material.opacity}}
    }
    // each track once, made mono and thinned to six thousand samples a second, which is all this picture can use
    async fetch() {const M = this.models.Air, S = this.app.sound; for (const o of this.app.scene.objects) {for (const c of o.clips) {if (M.low.has(c.src) || !S.tracks.has(c.src)) {continue} M.low.set(c.src, null); const p = await S.planes(c.src), L = p[0].length, whole = p[0] instanceof Float32Array ? 1 : 1 / 32768, n = Math.floor(L / 8), out = new Float32Array(n); let y1 = 0, y2 = 0, big = 1e-6; for (let i = 0; i < n; i++) {let s = 0; for (const q of p) {for (let k = 0; k < 8; k++) {s += q[i * 8 + k]}} s *= whole / 8 / p.length; y1 += (s - y1) * .32; y2 += (y1 - y2) * .32; out[i] = y2; big = Math.max(big, Math.abs(y2))} M.low.set(c.src, out); await new Promise(r => setTimeout(r))}}}
    makeAir(M) {
        const map = grid(M.a, M.N, M.N), mat = new T.ShaderMaterial({uniforms: {m: {value: map}, k: {value: 1}, d: {value: new T.Vector2(1, 0)}}, vertexShader: VERT, fragmentShader: `precision highp float;precision highp sampler2D;varying vec2 q;uniform sampler2D m;uniform float k;uniform vec2 d;${READ}
void main(){vec2 n=vec2(${M.N}.);vec2 u=vec2(q.x,1.-q.y);float r=length(q*2.-1.);if(r>1.)discard;vec2 e=d*1.2/n;float s=(at(m,u+e,n)-at(m,u-e,n))*k;float g=clamp(.5+s,0.,1.);float a=(.80+.15*clamp(abs(s)*3.,0.,1.))*(1.-smoothstep(.86,1.,r));gl_FragColor=vec4(vec3(g)*vec3(.98,.99,1.),a);}`, transparent: true, depthWrite: false}), sheet = new T.Mesh(new T.PlaneGeometry(M.wide, M.wide).rotateX(-Math.PI / 2), mat); sheet.position.y = .045; sheet.renderOrder = 3; this.ground.add(sheet); return {root: sheet, map, mat}
    }
    showAir(dt) {
        const M = this.models.Air, {map, mat} = this.sets.Air, app = this.app, now = app.now(), t = now; this.wait = (this.wait ?? 0) - 1; if (this.wait <= 0) {this.wait = 12; M.walls(app.scene.props, t)}
        // it plays a short moment of the song many times slower, then catches up with the song and takes another
        M.clock += dt; if (M.clock > 7 || M.at === undefined) {M.clock = 0; M.at = now} M.debt = Math.min(9, (M.debt ?? 0) + dt * 60 * 4 * M.slow); const S = app.scene, solo = S.objects.some(o => o.solo), n = Math.floor(M.debt); M.debt -= n; const from = S.objects.filter(o => !o.mute && (!solo || o.solo) && (this.from !== "sound" || o.id === app.selectedId)).map(o => ({o, p: objectPose(o, t).pos, g: Math.pow(10, Math.min(12, o.level) / 20)}))
        for (let k = 0; k < n; k++) {const at = M.at, push = []; for (const {o, p, g} of from) {let v = 0; if (this.from === "tone") {v = Math.sin(TAU * Math.min(450, this.tone) * at)} else {for (const c of o.clips) {const x = M.low.get(c.src); if (!x || at < c.at || at > c.at + c.len) {continue} const f = (c.from + at - c.at) * 6000, i = f | 0; v += (x[i] ?? 0) + ((x[i + 1] ?? 0) - (x[i] ?? 0)) * (f - i)}} v *= g; const was = (M.before ??= new Map()).get(o.id) ?? v; M.before.set(o.id, v); if (v !== was) {push.push([p[0], p[2], v - was])}} M.tick(push); M.at += M.dt}
        if ((this.wait & 3) === 0) {let big = 0; for (let i = 0; i < M.a.length; i += 7) {big = Math.max(big, Math.abs(M.a[i]))} M.level = Math.max(big, M.level * .93, 1e-6)} mat.uniforms.k.value = 1.9 / M.level * (.35 + 1.3 * this.drive); mat.uniforms.d.value.set(Math.cos(M.knife), Math.sin(M.knife)); map.image.data = M.a; map.needsUpdate = true
    }
    words() {
        const M = this.model, r = this.rig; if (!r) {return ""} if (r === "Sand") {return M.near && M.loud > 1e-5 ? `Ringing now: ${Math.round(M.near.f)} Hz, pattern ${M.near.name}` : "Nothing is shaking it yet. Press play, or use the test tone."}
        if (r === "Water") {const f = M.lead?.w / TAU, on = (M.steep ?? 0) > 2e-3; return on ? `The water is standing at ${f.toFixed(1)} Hz${this.from === "tone" ? `, shaken at ${this.tone.toFixed(1)}: ${(this.tone / f).toFixed(2)} shakes to each ripple` : ""}${M.lead?.m ? `, ${M.lead.m * 2} arms` : ""}` : "Calm. It needs low notes, and enough of them."}
        if (r === "Candle") {return M.out ? "Out! It relights itself in a moment." : M.env > .5 ? "The bass is carrying it." : "Burning quietly."} if (r === "Air") {return `Slowed about ${Math.round(1 / (4 * 60 * M.slow * M.dt))} times`} return M.path.length ? `Balloon rings at ${Math.round(M.tension)} Hz` : "Waiting for a sound."
    }
    rows() {
        const app = this.app, M = this.model, r = this.rig, S = (label, k, min, max, fmt, more = {}) => ({t: "slider", k: "lab" + r + k, label, min, max, get: () => M[k], set: v => {M[k] = v; more.after?.()}, fmt, ...more}), rows = [{t: "choice", label: "Rig", get: () => r, set: v => this.use(v), opts: Object.entries(RIGS).map(([v, q]) => ({v, name: v, say: `${q.say[0].toUpperCase()}${q.say.slice(1)}.`}))}]; if (!r) {rows.push({t: "note", text: "Pick one. It stands in front of you and is worked by your own mix as it plays."}); return rows}
        rows.push({t: "note", text: RIGS[r].see}, {t: "read", label: "labwords", get: () => this.words()}, {t: "choice", label: "What drives it", get: () => this.from, set: v => {if (v === "mic") {this.mic()} else {this.from = v; this.listen()}}, opts: [{v: "mix", name: "The whole mix"}, {v: "sound", name: app.selected ? app.selected.name : "Chosen sound"}, {v: "tone", name: "Test tone"}, ...(r === "Air" ? [] : [{v: "mic", name: "Microphone"}])]})
        if (this.from === "tone") {const [lo, hi] = r === "Water" ? [18, 95] : r === "Air" ? [40, 450] : [40, 2400]; rows.push({t: "slider", k: "labtone", label: "Test tone", min: lo, max: hi, log: 1, get: () => clamp(this.tone, lo, hi), set: v => {this.tone = v; this.sweep = false; this.ring()}, fmt: v => `${v < 100 ? v.toFixed(1) : Math.round(v)} Hz`})}
        if (r !== "Air" && r !== "Candle") {rows.push({t: "buttons", opts: [{name: "◀ Note", do: () => this.lock(-1)}, {name: "Note ▶", do: () => this.lock(1)}, {name: "Sweep", on: this.sweep && this.from === "tone", do: () => {this.sweep = !(this.sweep && this.from === "tone"); this.from = "tone"; this.listen()}}]})} if (this.from === "tone" && r !== "Air") {rows.push({t: "toggle", label: "Hear the tone", get: () => this.heard, set: v => {this.heard = v; this.ring()}})}
        rows.push({t: "slider", k: "labdrive", label: r === "Air" ? "Contrast of the camera" : r === "Laser" ? "How far the mirror tips" : "How hard it is driven", min: 0, max: 1, get: () => this.drive, set: v => {this.drive = v}, fmt: v => `${Math.round(v * 100)}%`})
        if (r === "Sand") {const again = () => M.build(); rows.push({t: "buttons", opts: ["Plate", "Drumskin"].map(v => ({name: v === "Plate" ? "Steel plate" : "Plastic over a bowl", on: M.shape === v, do: () => {M.shape = v; M.build(); M.scatter()}}))}, ...(M.shape === "Plate" ? [S("Size of the plate", "size", .12, .8, v => `${Math.round(v * 100)} cm`, {log: 1, after: again}), S("Thickness", "thick", .3, 5, v => `${v.toFixed(1)} mm`, {log: 1, after: again})] : [S("Tightness of the skin", "tension", 40, 400, v => `lowest note ${Math.round(v)} Hz`, {log: 1, after: again})]), S("Weight of the grains", "grain", 0, 1, v => v < .3 ? "flour" : v < .7 ? "salt" : "gravel"), {t: "toggle", label: "Shake it off centre", say: "wakes the patterns a shake in the middle never can", get: () => M.edge, set: v => {M.edge = v; M.build()}}, {t: "buttons", opts: [{name: "Scatter fresh salt", do: () => M.scatter()}]})}
        if (r === "Laser") {rows.push(S("Tightness of the balloon", "tension", 60, 600, v => `${Math.round(v)} Hz`, {log: 1}), S("How far off the wall is", "far", .4, 1.5, v => `${(v * 3).toFixed(1)} m`))} if (r === "Water") {rows.push(S("Size of the dish", "R", .022, .042, v => `${(v * 200).toFixed(0)} cm across`, {after: () => M.build()}), S("Thickness of the liquid", "thin", 0, 1, v => v < .15 ? "water" : v < .55 ? "milk" : v < .85 ? "oil" : "syrup"))} if (r === "Candle") {rows.push(S("Distance from the speaker", "near", 0, 1, v => `${Math.round(5 + v * 60)} cm`, {ends: ["right in front", "across the table"]}))}
        if (r === "Air") {rows.push(S("Speed", "slow", .15, 2, v => `about ${Math.round(1 / (240 * v * M.dt))} times slower`, {log: 1}), S("Turn the knife edge", "knife", 0, Math.PI, v => `${Math.round(v * 57.3)}°`), {t: "buttons", opts: [{name: app.view === "above" ? "Look from the chair" : "Look from above", do: () => app.setView(app.view === "above" ? "seat" : "above")}]}, {t: "note", text: "Add a baffle, a doorway or a wall under Build and it stands in the waves at once."})}
        rows.push({t: "buttons", opts: [{name: "Put it away", do: () => this.use(r)}]}); return rows
    }
}
