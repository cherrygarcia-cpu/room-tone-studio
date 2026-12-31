// The ordinary effects, for when moving a sound is not enough. One set per sound, run inside the audio engine.
import {BiquadCoeff, BiquadMono} from "@opendaw/lib-dsp"
import {bandHz} from "./lens.js"
export const NONE = {cut: 0, top: 0, low: 0, mid: 0, midHz: 400, high: 0, ess: 0, limit: 0, echo: 0, beat: .75, again: .35, off: false, press: null, threads: null}
const N = 128, RING = 131072
export class Effects {
    constructor(sr) {this.sr = sr; this.lp = [0, 0, 0, 0]; this.held = [new Float32Array(N), new Float32Array(N)]; this.next = new Float32Array(N); this.g = 1; this.need = 1; this.ess = 1; this.on = false; this.essDb = 0; this.limitDb = 0; this.pressDb = []; this.tape = null; this.w = 0; this.dark = [0, 0]; this.wet = 0; this.back = 0}
    // The porthole and the blanket. They may be moving with the song, so they glide, and keep their memory while they do.
    sieve(x, chans, cut, top) {
        const S = this.sift ??= {cut: 20, top: 20000, on: [false, false], lit: [false, false], dry: new Float32Array(N), c: [0, 1, 2, 3].map(() => new BiquadCoeff()), m: [0, 1, 2, 3].map(() => [new BiquadMono(), new BiquadMono()])}, near = (a, b) => Math.abs(a / b - 1) < 1e-4 ? b : a * Math.pow(b / a, .16)
        cut = Math.max(20, cut || 20); top = Math.min(20000, top || 20000); const c0 = S.cut, t0 = S.top; S.cut = near(S.cut, cut); S.top = near(S.top, top)
        const low = S.cut > 20.01, high = S.top < 19990; if (low && (S.cut !== c0 || !S.on[0])) {S.c[0].setHighpassParams(S.cut / this.sr, .541); S.c[1].setHighpassParams(S.cut / this.sr, 1.307)} if (high && (S.top !== t0 || !S.on[1])) {S.c[2].setLowpassParams(S.top / this.sr, .541); S.c[3].setLowpassParams(S.top / this.sr, 1.307)} S.on = [low, high]
        // taken up or put away over one block, so that neither is heard to happen
        for (let k = 0; k < 2; k++) {
            const on = k ? high : low, was = S.lit[k]; if (!on && !was) {continue} S.lit[k] = on; for (let c = 0; c < chans; c++) {const b = x[c], d = S.dry; if (on !== was) {d.set(b)} for (const q of [k * 2, k * 2 + 1]) {if (on && !was) {S.m[q][c] = new BiquadMono()} S.m[q][c].process(S.c[q], b, b, 0, N)} if (on !== was) {for (let i = 0; i < N; i++) {const u = on ? i / N : 1 - i / N; b[i] = d[i] + (b[i] - d[i]) * u}}}
        }
    }
    // Hand squeezes, one after the other. Each draws loudness toward its line (or away from it), above and below, for the whole sound or one part of it.
    squeeze(x, chans, list) {
        const P = this.stages ??= []; this.pressDb.length = list.length
        for (let k = 0; k < list.length; k++) {
            const {band, amount, speed, line} = list[k], S = P[k] ??= {key: "", env: -60, g: 1, gain: 0, c: [], m: [], b: [new Float32Array(N), new Float32Array(N)]}
            if (S.key !== band) {S.key = band; const sr = this.sr; S.c = band === "low" ? [new BiquadCoeff().setLowpassParams(180 / sr, .7)] : band === "high" ? [new BiquadCoeff().setHighpassParams(2800 / sr, .7)] : band === "mid" ? [new BiquadCoeff().setHighpassParams(180 / sr, .7), new BiquadCoeff().setLowpassParams(2800 / sr, .7)] : []; S.m = S.c.map(() => [new BiquadMono(), new BiquadMono()])}
            let sum = 0; for (let c = 0; c < chans; c++) {const b = S.b[c]; b.set(x[c]); S.c.forEach((f, i) => S.m[i][c].process(f, b, b, 0, N)); for (let i = 0; i < N; i++) {sum += b[i] * b[i]}}
            const now = 10 * Math.log10(sum / (N * chans) + 1e-9), dt = N / this.sr, hold = .012 + speed * speed * .25; S.env += (now - S.env) * (1 - Math.exp(-dt / (now > S.env ? hold * .25 : hold)))
            // far below the line is silence or noise, which is left where it is rather than dragged up
            const d = S.env - line, quiet = d < -22 ? Math.max(0, 1 - (-22 - d) / 20) : 1; let want = -d * amount; want = amount > 0 ? Math.max(-40, Math.min(12, want)) * (d < 0 ? quiet : 1) : Math.max(-24, Math.min(9, want))
            const quick = want < S.gain ? .003 + speed * speed * .09 : .05 + speed * .6; S.gain += (want - S.gain) * (1 - Math.exp(-dt / quick)); const to = Math.pow(10, S.gain / 20), step = (to - S.g) / N
            for (let c = 0; c < chans; c++) {const b = S.b[c], y = x[c]; let g = S.g - 1; for (let i = 0; i < N; i++) {g += step; y[i] += b[i] * g}} S.g = to; this.pressDb[k] = S.gain
        }
    }
    // Takes out hiss by its share of the moment, not its loudness, so a quiet s is treated like a loud one.
    hiss(x, chans, amount) {
        const a = 1 - Math.exp(-2 * Math.PI * 4800 / this.sr), lp = this.lp, H = this.high ??= [new Float32Array(N), new Float32Array(N)]; let hi = 0, all = 1e-9
        for (let c = 0; c < chans; c++) {const b = x[c], h = H[c]; let p = lp[c], q = lp[c + 2]; for (let i = 0; i < N; i++) {const s = b[i]; p += (s - p) * a; const u = s - p; q += (u - q) * a; h[i] = u - q; hi += h[i] * h[i]; all += s * s} lp[c] = p + 1e-20; lp[c + 2] = q}
        const share = Math.sqrt(hi / all), top = .42 - .3 * amount, to = share > top ? Math.max(1 - amount * .92, top / share) : 1, from = this.ess, step = ((this.ess += (to - from) * (to < from ? .6 : .12)) - from) / N
        for (let c = 0; c < chans; c++) {const b = x[c], h = H[c]; for (let i = 0; i < N; i++) {b[i] -= h[i] * (1 - from - step * i)}}
        this.essDb = -20 * Math.log10(this.ess)
    }
    // A brick wall. It looks one block (under 3 ms) ahead, so it is already down when the peak arrives and nothing gets past.
    limit(x, chans, ceiling) {
        let top = 0; for (let c = 0; c < chans; c++) {for (let i = 0; i < N; i++) {const a = Math.abs(x[c][i]); if (a > top) {top = a}}}
        const need = top > ceiling ? ceiling / top : 1, to = Math.min(this.need, need, this.g + (1 - this.g) * .035), from = this.g, step = (to - from) / N
        for (let c = 0; c < chans; c++) {const b = x[c], h = this.held[c]; this.next.set(b); for (let i = 0; i < N; i++) {b[i] = h[i] * (from + step * (i + 1))} h.set(this.next)}
        this.need = need; this.g = to; this.limitDb = -20 * Math.log10(to)
    }
    // Repeats in time with the song, each one duller than the last.
    echo(x, chans, amount, seconds, again) {
        const T = this.tape ??= [new Float32Array(RING), new Float32Array(RING)], want = Math.min(RING - N * 2, Math.max(N, seconds * this.sr)), from = this.back || want, step = Math.max(-.25, Math.min(.25, (want - from) / N * .02)), w0 = this.wet, dw = (amount - w0) / N
        for (let c = 0; c < chans; c++) {const b = x[c], t = T[c]; let d = this.dark[c]; for (let i = 0; i < N; i++) {const at = this.w + i - from - step * i + RING * 4, k = Math.floor(at), u = at - k, y = t[k & RING - 1] * (1 - u) + t[k + 1 & RING - 1] * u; d += (y - d) * .42; t[this.w + i & RING - 1] = b[i] + d * again + 1e-20; b[i] += y * (w0 + dw * i)} this.dark[c] = d}
        this.back = from + step * N; this.wet = amount; this.w = this.w + N & RING - 1
    }
}
export const filters = (fx, add, sr) => {
    for (const [b, v] of Object.entries(fx.threads ?? {})) {const f = bandHz(+b); if (f < sr * .45) {add(c => c.setPeakingParams(f / sr, 6.5, -30 * v))}}
    if (fx.low) {add(c => c.setLowShelfParams(140 / sr, fx.low))} if (fx.mid) {add(c => c.setPeakingParams(fx.midHz / sr, 1, fx.mid))} if (fx.high) {add(c => c.setHighShelfParams(5500 / sr, fx.high))}
}
