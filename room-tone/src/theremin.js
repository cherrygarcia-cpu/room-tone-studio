// The instrument played in the air, inside the engine. What the hands do arrives as notes with a loudness and a tilt; the same thing written down is a part.
const N = 128, SIZE = 1024, OCT = 9, clamp = (x, lo = 0, hi = 1) => x < lo ? lo : x > hi ? hi : x, TAU = 6.283185307
export const hertz = m => 440 * Math.pow(2, (m - 69) / 12)
const cycle = (t, sr) => Array.from({length: OCT}, (_, o) => {const f = 27.5 * Math.pow(2, o), b = new Float32Array(SIZE + 1); let e = 1e-9; t.h.forEach((a, k) => {if (a < 1e-4 || (k + 1) * f * 1.9 > sr * .47) {return} const w = TAU * (k + 1) / SIZE, c = 2 * Math.cos(w), p = t.ph[k] ?? 0; let y1 = Math.sin(p - w), y2 = Math.sin(p - 2 * w); for (let i = 0; i < SIZE; i++) {const y = c * y1 - y2; y2 = y1; y1 = y; b[i] += a * y} e += a * a / 2}); e = .5 / Math.sqrt(e); for (let i = 0; i < SIZE; i++) {b[i] *= e} b[SIZE] = b[0]; return b})
// a held chord of any size, or for a bass one note at a time
export class Theremin {
    constructor(sr) {this.sr = sr; this.voices = new Map(); this.sets = [null, null]; this.reads = []; this.clock = 0; this.seed = 1; this.sounding = false; this.loud = 0; this.turn = 0}
    // the parts already recorded, read up to this moment
    recall(passes, t, want) {
        this.reads.length = passes.length; passes.forEach((p, i) => {
            let r = this.reads[i]; if (!r || r.p !== p || t < r.t - 1e-6) {r = this.reads[i] = {p, n: 0, t, now: []}} r.t = t; while (r.n < p.length && p[r.n][0] <= t) {const e = p[r.n++]; r.now[e[1]] = e}
            for (const e of r.now) {if (e && e.length > 4) {want.push([i + 1, e[1], e[2], e[3], e[4], e.length > 5 ? e.slice(5) : []])} else if (e) {want.push([i + 1, e[1], e[2], e[3], 0, []])}}
        })
    }
    render(x, synth, live, t, playing, open) {
        const {sr} = this, tones = [synth.tone, synth.split ? synth.bass : null]; tones.forEach((q, i) => {if (!q) {return} const S = this.sets[i], key = q.h.join() + q.ph.join(); if (S?.key !== key) {this.sets[i] = {key, now: cycle(q, sr), was: S?.now ?? null, tone: q}} else {S.tone = q; S.was = null}})
        const W = this.want ??= []; W.length = 0; for (const h of live ?? []) {if (h.length > 4) {W.push([0, h[0], h[1], h[2], h[3], h.slice(4)])} else {W.push([0, h[0], h[1], h[2], h[3] ?? 0, []])}} if (playing && synth.passes?.length) {this.recall(synth.passes, t, W)}
        this.turn++; let lead = [null, null]
        for (const [pass, hand, vol, sweep, quick, notes] of W) {
            const side = tones[1] && hand === 0 ? 1 : 0, q = tones[side]; notes.forEach((m, slot) => {
                const key = q.mono ? `m${side}` : pass * 1000 + hand * 10 + slot, was = this.voices.get(key); if (q.mono) {const id = pass * 1000 + hand * 10 + slot, born = (this.born ??= new Map()).get(id) ?? this.clock++; this.born.set(id, born); (this.kept ??= new Set()).add(id); if (lead[side] !== null && lead[side] > born) {return} lead[side] = born}
                const v = was ?? {f: 0, e: 0, p: [.13, .61], vol: 0, sw: sweep, s1: 0, s2: 0, on: false, side}; if (!was) {this.voices.set(key, v)} if (!v.on) {v.on = true; v.top = false; if (v.e < .02) {v.f = 0}} v.to = Math.log2(hertz(m)); if (!v.f) {v.f = v.to} v.want = vol; v.tilt = sweep; v.seen = this.turn; v.quick = 0
            }); if (!notes.length && quick) {for (const [key, v] of this.voices) {if (typeof key === "number" ? Math.floor(key / 10) === pass * 100 + hand : v.side === side && v.seen !== this.turn) {v.quick = 1}}}
        }
        if (this.born) {for (const id of this.born.keys()) {if (!this.kept.has(id)) {this.born.delete(id)}} this.kept.clear()}
        const dt = N / sr; let any = false; for (const [key, v] of this.voices) {
            const S = this.sets[v.side]; if (!S) {this.voices.delete(key); continue} const q = S.tone; if (v.seen !== this.turn) {v.on = false}
            const e0 = v.e; if (v.on) {if (!v.top) {v.e += (1.15 - v.e) * (1 - Math.exp(-dt / (q.attack * .5 + .001))); if (v.e >= 1) {v.e = 1; v.top = true}} else {v.e += (q.hold - v.e) * (1 - Math.exp(-dt / q.decay))}} else {v.e *= Math.exp(-dt / (v.quick ? .012 : q.release * .4 + .004)); if (v.e < 2e-4) {v.e = 0}} if (!v.on && v.e === 0 && e0 === 0) {this.voices.delete(key); continue}
            any = true; const vol0 = v.vol; v.vol += (v.want * v.want - v.vol) * (1 - Math.exp(-dt / .018)); v.sw += (v.tilt - v.sw) * (1 - Math.exp(-dt / .03)); const f0 = v.f, g = Math.max(.004, q.glide); v.f += (v.to - v.f) * (1 - Math.exp(-dt / g))
            v.age = (v.age ?? 0) + dt; const shake = q.vib / 1200 * Math.sin(TAU * q.rate * v.age) * clamp((v.age - .15) * 3), hz0 = v.hz ?? Math.pow(2, f0), hz = v.hz = Math.pow(2, v.f + shake), oct = clamp(Math.log2(hz / 27.5), 0, OCT - 1.001), n = Math.floor(oct), u = oct - n, A = S.now[n], B = S.now[n + 1], A0 = (S.was ?? S.now)[n], B0 = (S.was ?? S.now)[n + 1]
            const fc = clamp(q.cut * Math.pow(2, v.sw * 3.4) * Math.pow(hz / 262, .4), 45, sr * .42), G = Math.tan(Math.PI * fc / sr), k = 2 - 1.86 * q.res, a1 = 1 / (1 + G * (G + k)), a2 = G * a1, a3 = G * a2, two = q.detune > .5 ? Math.pow(2, q.detune / 1200) : 0, push = 1 + q.drive * 9, amp0 = e0 * vol0 * open[0], amp1 = v.e * v.vol * open[1], step = (hz - hz0) / N; let f = hz0, [p1, p2] = v.p, s1 = v.s1, s2 = v.s2
            for (let i = 0; i < N; i++) {
                const read = p => {const z = p * SIZE, j = z | 0, r = z - j, a = A[j] + (A[j + 1] - A[j]) * r, b = B[j] + (B[j + 1] - B[j]) * r, y = a + (b - a) * u; if (!S.was) {return y} const c = A0[j] + (A0[j + 1] - A0[j]) * r, d = B0[j] + (B0[j + 1] - B0[j]) * r, w = i / N; return y * w + (c + (d - c) * u) * (1 - w)}
                f += step; p1 += f / sr / (two || 1); if (p1 >= 1) {p1 -= 1} let y = read(p1); if (two) {p2 += f / sr * two; if (p2 >= 1) {p2 -= 1} y = (y + read(p2)) * .72}
                if (q.breath > 0) {this.seed = Math.imul(this.seed, 1664525) + 1013904223 | 0; y = y * (1 - q.breath * .5) + this.seed / 2147483648 * q.breath * .55} if (q.drive > 0) {y = Math.tanh(y * push) / Math.sqrt(push) * 1.1}
                const v3 = y - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; x[i] += v2 * (amp0 + (amp1 - amp0) * i / N) * .5
            } v.p[0] = p1; v.p[1] = p2; v.s1 = s1 + 1e-20; v.s2 = s2
        }
        for (const S of this.sets) {if (S) {S.was = null}} this.sounding = any; return any
    }
}
export const partEnd = synth => (synth?.passes ?? []).reduce((e, p) => Math.max(e, p.at(-1)?.[0] ?? 0), 0)
