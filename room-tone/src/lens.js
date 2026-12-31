// Looks at one sound the way an ear would, in thirds of an octave: as recorded, after what was done to it, and as it
// lands in the two channels of a UHJ print once distance, air, walls and direction have had their say.
import {bandAt, SLICES} from "./swarm.js"
export const SIZE = 4096, BANDS = 30, FIRST = 25
export const bandHz = i => FIRST * Math.pow(2, i / 3)
const ROOT = Math.SQRT1_2
export class Lens {
    constructor(sr, split) {
        this.sr = sr; const n = SIZE; this.re = new Float64Array(n); this.im = new Float64Array(n); this.win = new Float64Array(n); this.cos = new Float64Array(n / 2); this.sin = new Float64Array(n / 2); this.rev = new Uint16Array(n)
        for (let i = 0; i < n; i++) {this.win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / n); let r = 0; for (let b = 0; b < 12; b++) {r |= (i >> b & 1) << 11 - b} this.rev[i] = r}
        for (let i = 0; i < n / 2; i++) {this.cos[i] = Math.cos(2 * Math.PI * i / n); this.sin[i] = -Math.sin(2 * Math.PI * i / n)}
        // each band takes whole bins and the parts of bins it reaches into, so the lowest ones are honest too
        this.map = Array.from({length: BANDS}, (_, b) => {const f = bandHz(b), lo = f / 1.122 / sr * n, hi = Math.min(n / 2 - 1, f * 1.122 / sr * n), out = []; for (let k = Math.floor(lo + .5); k <= Math.floor(hi + .5); k++) {const w = Math.min(hi, k + .5) - Math.max(lo, k - .5); if (w > 0) {out.push(k, w)}} return out})
        // three pitches inside each band, and what the engine's low and high halves do at each: [re, im] of the low half
        this.at = Array.from({length: BANDS * 3}, (_, i) => {const f = Math.min(sr * .47, bandHz(Math.floor(i / 3)) * Math.pow(2, (i % 3 - 1) / 9)), w = 2 * Math.PI * f / sr, z = 1 - split, a = 1 - z * Math.cos(w), c = z * Math.sin(w), d = a * a + c * c, r = split * a / d, m = -split * c / d; return {w, r: r * r - m * m, i: 2 * r * m}})
        this.sum = new Float64Array(BANDS * 3 * 4)
    }
    // one moment of a stereo recording: power left, power right, and what the two have in common, added to a running count
    pair(L, R, from, sum) {
        const n = SIZE, {re, im, win, rev, cos, sin} = this; for (let i = 0; i < n; i++) {const r = rev[i]; re[r] = L[from + i] * win[i]; im[r] = R[from + i] * win[i]}
        for (let len = 2; len <= n; len <<= 1) {const h = len >> 1, step = n / len; for (let i = 0; i < n; i += len) {for (let j = 0, t = 0; j < h; j++, t += step) {const a = i + j, b = a + h, x = re[b] * cos[t] - im[b] * sin[t], y = re[b] * sin[t] + im[b] * cos[t]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y}}}
        const scale = 4 / (.375 * n * n)
        for (let b = 0; b < BANDS; b++) {const M = this.map[b]; let p = 0, q = 0, x = 0; for (let i = 0; i < M.length; i += 2) {const k = M[i], w = M[i + 1], j = n - k & n - 1, ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2; p += (ar * ar + ai * ai) * w; q += (br * br + bi * bi) * w; x += (ar * br + ai * bi) * w} sum.l[b] += p * scale; sum.r[b] += q * scale; sum.x[b] += x * scale}
    }
    // two real signals go through one transform
    look(v, basis) {
        const n = SIZE, {re, im, win, rev, cos, sin} = this, from = v.ringAt
        for (let i = 0; i < n; i++) {const k = from + i & n - 1, r = rev[i]; re[r] = v.ring[0][k] * win[i]; im[r] = v.ring[1][k] * win[i]}
        for (let len = 2; len <= n; len <<= 1) {const h = len >> 1, step = n / len; for (let i = 0; i < n; i += len) {for (let j = 0, t = 0; j < h; j++, t += step) {const a = i + j, b = a + h, x = re[b] * cos[t] - im[b] * sin[t], y = re[b] * sin[t] + im[b] * cos[t]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y}}}
        const out = new Float32Array(BANDS * 4), scale = 4 / (.375 * n * n)
        for (let b = 0; b < BANDS; b++) {
            const M = this.map[b]; let p = 0, q = 0
            for (let i = 0; i < M.length; i += 2) {const k = M[i], w = M[i + 1], j = n - k & n - 1, ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2; p += (ar * ar + ai * ai) * w; q += (br * br + bi * bi) * w}
            out[b] = p * scale; out[BANDS + b] = q * scale
        }
        // Every way the sound reaches the chair, added up as waves with their own delays: they help or cancel each other,
        // which is what makes a sound beside a wall go hollow.
        const sum = this.sum.fill(0), at = this.at; let first = Infinity
        for (const list of [v.points, v.bounces, v.ways]) {for (const p of list) {if (p.on && p.g[0] > 1e-6) {first = Math.min(first, p.delay)}}}
        for (const list of [v.points, v.bounces, v.ways]) {for (const path of list) {
            const g = path.g, W = g[0]; if (!path.on || W < 1e-6) {continue}
            const rx = -g[1], ry = g[2], rz = -g[3], X = -(rx * basis[2] + ry * basis[5] + rz * basis[8]), Y = -(rx * basis[0] + ry * basis[3] + rz * basis[6])
            const S = .9396926 * ROOT * W + .185574 * X, q = (-.3420201 * ROOT * W + .5098604 * X) / 2, D = .6554516 * Y, l = (S + D) / 2, r = (S - D) / 2, a = path.a, z = 1 - a, more = path.low - path.high
            for (let k = 0, o = 0; k < at.length; k++, o += 4) {
                const {w, r: cr, i: ci} = at[k]; let hr = path.high + more * cr, hi = more * ci
                if (a < .999) {const ar = 1 - z * Math.cos(w), ai = z * Math.sin(w), d = ar * ar + ai * ai, br = a * ar / d, bi = -a * ai / d, t = hr * br - hi * bi; hi = hr * bi + hi * br; hr = t}
                const ph = -w * (path.delay - first), c = Math.cos(ph), s = Math.sin(ph), xr = hr * c - hi * s, xi = hr * s + hi * c
                sum[o] += xr * l - xi * q; sum[o + 1] += xi * l + xr * q; sum[o + 2] += xr * r + xi * q; sum[o + 3] += xi * r - xr * q
            }
        }}
        // specks: each band of the swarm goes out its own way, and the bands are added as separate sounds
        if (v.swarm) {for (let b = 0; b < BANDS; b++) {const x = bandAt(bandHz(b)), k = Math.floor(x), u = x - k; for (const [j, w] of [[k, 1 - u], [Math.min(SLICES - 1, k + 1), u]]) {for (const f of v.swarm.g) {const g = f[j], W = g[0]; if (W < 1e-6 || w < .01) {continue} const rx = -g[1], ry = g[2], rz = -g[3], X = -(rx * basis[2] + ry * basis[5] + rz * basis[8]), Y = -(rx * basis[0] + ry * basis[3] + rz * basis[6]), S = .9396926 * ROOT * W + .185574 * X, q = (-.3420201 * ROOT * W + .5098604 * X) / 2, D = .6554516 * Y, l = (S + D) / 2, r = (S - D) / 2, p = out[BANDS + b] * w; out[BANDS * 2 + b] += p * (l * l + q * q); out[BANDS * 3 + b] += p * (r * r + q * q)}}}}
        for (let k = 0, o = 0; k < at.length; k++, o += 4) {const b = Math.floor(k / 3), p = out[BANDS + b] / 3; out[BANDS * 2 + b] += p * (sum[o] ** 2 + sum[o + 1] ** 2); out[BANDS * 3 + b] += p * (sum[o + 2] ** 2 + sum[o + 3] ** 2)}
        return out
    }
}
