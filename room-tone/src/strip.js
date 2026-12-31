// The channel strip every track has, wired as on a console and run inside the audio engine, before the sound enters the room:
// trim -> high pass -> low pass -> four-band EQ -> leveller, compressor or limiter -> out -> mix bus (tape and glue).
//
// Calibration: 0 VU is -18 dBFS RMS everywhere. Every threshold and knee is set relative to that, so a track trimmed to
// 0 VU meets each stage at its sweet spot and leaves it at about the same level for the next one.
// No zipper noise: every knob glides (filters a few milliseconds, gains sample by sample), and filters keep their memory
// while they move.
// No stage clips inside: everything here runs in floating point with no ceiling; only the desk's last limiter has one.
import {BiquadCoeff, BiquadMono} from "@opendaw/lib-dsp"

export const REF = -18                                          // dBFS RMS that reads 0 VU
const N = 128
const db = x => Math.pow(10, x / 20), todb = x => 20 * Math.log10(Math.max(x, 1e-9))
export const KINDS = ["Leveller", "Compressor", "Limiter"]
export const RATIOS = [4, 8, 12, 20, "All"]
export const BUSES = ["Drums", "Bass", "Music", "Vocals", "Effects"]
export const newStrip = () => ({
    trim: 0, hp: 20, lp: 20000, eqOn: true,
    lf: {g: 0, f: 90, bell: false}, lmf: {g: 0, f: 400, q: 1}, hmf: {g: 0, f: 2500, q: 1}, hf: {g: 0, f: 9000, bell: false},
    kind: "Leveller", amount: 0, speed: .5, ratio: 4, out: 0, bus: ""
})
export const newBus = name => ({name, tape: .25, glue: 0})
export const newMaster = () => ({kind: "Leveller", amount: 0, ceiling: -1})
// a strip that does nothing at all is skipped whole
export const flat = s => !s || (s.trim === 0 && s.hp <= 20 && s.lp >= 20000 && (!s.eqOn || (s.lf.g === 0 && s.lmf.g === 0 && s.hmf.g === 0 && s.hf.g === 0)) && !(s.amount > 0) && s.out === 0)

// ---- the dynamics: three ways of turning loud parts down ----------------------------------------------------------------
// Leveller: a lamp shines on a photocell. Loud sound lights the lamp, the cell turns the sound down. The cell lets go fast
// at first, then slowly, and the longer it was lit the slower it lets go: it rides a whole phrase rather than each word.
// Compressor: a transistor used as a resistor, fast enough to catch the front of a drum. Push more in for more squeeze.
// Limiter: nothing above the ceiling gets out.
export class Dynamics {
    constructor(sr) {this.sr = sr; this.env = 0; this.gr = 0; this.lamp = 0; this.mem = 0; this.g = 1; this.dist = 0}
    // x: channels, n: frames. Returns the gain reduction in dB.
    process(x, chans, n, kind, amount, speed, ratio, key = null) {
        const sr = this.sr, dt = n / sr
        if (!(amount > 0)) {const from = this.g, step = (1 - from) / n; if (from !== 1) {for (let c = 0; c < chans; c++) {const b = x[c]; let g = from; for (let i = 0; i < n; i++) {g += step; b[i] *= g}}} this.g = 1; this.gr *= .8; this.lamp *= .8; return this.gr}
        // what it hears: its own sound, or the sum of a bus
        let peak = 0, sum = 0
        if (key) {peak = key.peak; sum = key.power * n} else {for (let c = 0; c < chans; c++) {const b = x[c]; for (let i = 0; i < n; i++) {const s = b[i]; sum += s * s; const a = Math.abs(s); if (a > peak) {peak = a}}} sum /= chans}
        const rms = Math.sqrt(sum / n), vu = todb(rms) - REF, pk = todb(peak) - REF
        let want = 0
        if (kind === "Leveller") {
            // Peak reduction lowers the point where the lamp starts to glow: 10 VU above 0 at the least, 20 below at the most
            const th = 10 - amount * 30, knee = 10, over = vu - th, r = 3
            want = over <= -knee / 2 ? 0 : over >= knee / 2 ? over * (1 - 1 / r) : (1 - 1 / r) * (over + knee / 2) ** 2 / (2 * knee)
            // the lamp: on in about 10 ms
            const on = 1 - Math.exp(-dt / .01)
            if (want > this.gr) {this.gr += (want - this.gr) * on} else {
                // two-stage release: half back in about 60 ms, the rest in 0.5 to 5 s, slower the longer the cell was lit
                const slow = .5 + this.mem * 4.5, k = this.gr > want + 3 ? .06 : slow
                this.gr += (want - this.gr) * (1 - Math.exp(-dt / k))
            }
            this.mem += ((this.gr > 1 ? 1 : 0) - this.mem) * (1 - Math.exp(-dt / (this.gr > 1 ? 4 : 12)))
            this.lamp = Math.min(1, this.gr / 12)
        } else if (kind === "Compressor") {
            // the input knob drives the sound into a fixed threshold; the output is turned down by the same amount
            const drive = amount * 36, th = 6, all = ratio === "All", r = all ? 12 : ratio, level = pk * .6 + vu * .4 + drive - th
            want = level > 0 ? level * (1 - 1 / r) : 0
            if (all) {want *= 1.25}
            const atk = (.00002 + (1 - speed) * .0008), rel = .05 + (1 - speed) * 1.05
            this.gr += (want - this.gr) * (1 - Math.exp(-dt / (want > this.gr ? atk : rel)))
            this.dist = all ? Math.min(1, this.gr / 18) : 0
        } else {
            // the ceiling comes down with the knob, from 0 VU + 12 to 0 VU - 12
            const ceil = 12 - amount * 24, over = pk - ceil
            want = over > 0 ? over : 0
            this.gr += (want - this.gr) * (1 - Math.exp(-dt / (want > this.gr ? .00005 : .06 + (1 - speed) * .3)))
        }
        if (!(this.gr >= 0 && this.gr < 80)) {this.gr = 0}
        // what is taken off loud parts is put back on everything, so the strip leaves at about the level it came in
        const makeup = kind === "Leveller" ? Math.max(0, (amount * 30 - 10)) * (1 - 1 / 3) * .9 : kind === "Compressor" ? amount * 36 * .8 * (1 - 1 / (ratio === "All" ? 12 : ratio)) * (ratio === "All" ? 1.15 : 1) : Math.max(0, amount * 24 - 12)
        const to = db(makeup - this.gr), from = this.g, step = (to - from) / n
        for (let c = 0; c < chans; c++) {
            const b = x[c]; let g = from
            if (this.dist > 0) {const d = this.dist * 1.6; for (let i = 0; i < n; i++) {g += step; const s = b[i] * g; b[i] = s + d * (s * s * s) / (1 + Math.abs(s * s * s) * 4) - d * .3 * s * Math.abs(s)}}
            else {for (let i = 0; i < n; i++) {g += step; b[i] *= g}}
        }
        this.g = to
        return this.gr
    }
}

// ---- tape: each bus prints through its own machine ----------------------------------------------------------------------
// Pushed harder, tape rounds the fronts of loud sounds, adds even harmonics (the bias makes the curve lean one way), and
// a small bump in the low end from the playback head. Quiet sound passes almost untouched.
export class TapeDrive {
    constructor(sr) {this.sr = sr; this.bump = new BiquadCoeff(); this.at = -1; this.m = [new BiquadMono(), new BiquadMono()]; this.pre = [0, 0]; this.a = 1 - Math.exp(-2 * Math.PI * 3200 / sr); this.dc = [0, 0, 0, 0]; this.r = 1 - 2 * Math.PI * 10 / sr; this.d = 0}
    process(x, chans, n, amount) {
        this.d += (amount - this.d) * .2; const t = this.d; if (t < .002) {return}
        if (Math.abs(t - this.at) > .01) {this.at = t; this.bump.setPeakingParams(62 / this.sr, .8, 2.6 * t)}
        // 0 VU (-18 dBFS) is driven to about a third of the way up the curve at full drive; peaks go round the bend
        const G = 1 + t * 6, bias = .12 * t, mix = Math.min(1, t * 2), zero = Math.tanh(bias), lift = .45 * t
        for (let c = 0; c < chans; c++) {
            const b = x[c]; let p = this.pre[c], dx = this.dc[c * 2], dy = this.dc[c * 2 + 1]
            for (let i = 0; i < n; i++) {
                const s = b[i]; p += (s - p) * this.a; const hi = s - p
                const d = s + hi * lift, y = (Math.tanh(G * d + bias) - zero) / G - hi * lift
                const err = y - s, e = err - dx + this.r * dy; dx = err; dy = e
                b[i] = s + e * mix
            }
            this.pre[c] = p + 1e-20; this.dc[c * 2] = dx; this.dc[c * 2 + 1] = dy + 1e-20
            this.m[c].process(this.bump, b, b, 0, n)
        }
    }
}

// ---- the strip itself ---------------------------------------------------------------------------------------------------
const glide = (a, b, k) => Math.abs(a - b) < Math.abs(b) * 1e-4 + 1e-6 ? b : a + (b - a) * k
const HZ = new Set(["hp", "lp", "lff", "lmff", "hmff", "hff"])
const glideHz = (a, b, k) => Math.abs(a / b - 1) < 1e-4 ? b : a * Math.pow(b / a, k)
export class Strip {
    constructor(sr) {
        this.sr = sr; this.dyn = new Dynamics(sr); this.tape = new TapeDrive(sr)
        this.c = Array.from({length: 6}, () => new BiquadCoeff()); this.m = Array.from({length: 6}, () => [new BiquadMono(), new BiquadMono()])
        this.p = null; this.trim = 1; this.out = 1; this.busG = 1
        this.meter = {in: -60, out: -60, gr: 0, lamp: 0, mem: 0, bus: 0}
        this.hiE = 0; this.allE = 1e-9; this.lpz = [0, 0]
    }
    // the filters' own settings glide toward the knobs
    settle(s) {
        const t = {hp: s.hp, lp: s.lp, lf: s.eqOn ? s.lf.g : 0, lff: s.lf.f, lmf: s.eqOn ? s.lmf.g : 0, lmff: s.lmf.f, lmq: s.lmf.q, hmf: s.eqOn ? s.hmf.g : 0, hmff: s.hmf.f, hmq: s.hmf.q, hf: s.eqOn ? s.hf.g : 0, hff: s.hf.f}
        const p = this.p ??= {...t, lfb: s.lf.bell, hfb: s.hf.bell}; let moved = this.fresh !== true; this.fresh = true
        for (const k of Object.keys(t)) {const was = p[k]; p[k] = HZ.has(k) ? glideHz(was, t[k], .35) : glide(was, t[k], .35); if (p[k] !== was) {moved = true}}
        if (p.lfb !== s.lf.bell || p.hfb !== s.hf.bell) {p.lfb = s.lf.bell; p.hfb = s.hf.bell; moved = true}
        if (!moved) {return}
        const sr = this.sr, f = hz => Math.min(hz, sr * .45) / sr
        this.c[0].setHighpassParams(f(p.hp), Math.SQRT1_2); this.c[1].setLowpassParams(f(p.lp), Math.SQRT1_2)
        if (p.lfb) {this.c[2].setPeakingParams(f(p.lff), .9, p.lf)} else {this.c[2].setLowShelfParams(f(p.lff), p.lf)}
        this.c[3].setPeakingParams(f(p.lmff), p.lmq, p.lmf); this.c[4].setPeakingParams(f(p.hmff), p.hmq, p.hmf)
        if (p.hfb) {this.c[5].setPeakingParams(f(p.hff), .9, p.hf)} else {this.c[5].setHighShelfParams(f(p.hff), p.hf)}
    }
    // bus: {tape, glue gain} for this block, or null
    process(x, chans, n, s, bus) {
        const M = this.meter
        let e = 0; for (let c = 0; c < chans; c++) {const b = x[c]; for (let i = 0; i < n; i++) {e += b[i] * b[i]}}
        const trimTo = db(s.trim), dt = trimTo - this.trim
        for (let c = 0; c < chans; c++) {const b = x[c]; let g = this.trim; const st = dt / n; for (let i = 0; i < n; i++) {g += st; b[i] *= g}} this.trim = trimTo
        M.in += (todb(Math.sqrt(e / n / chans) * trimTo) - REF - M.in) * .12
        this.settle(s)
        const p = this.p, on = [p.hp > 20.5, p.lp < 19900, Math.abs(p.lf) > .01, Math.abs(p.lmf) > .01, Math.abs(p.hmf) > .01, Math.abs(p.hf) > .01]
        for (let k = 0; k < 6; k++) {if (on[k]) {for (let c = 0; c < chans; c++) {this.m[k][c].process(this.c[k], x[c], x[c], 0, n)}}}
        M.gr = this.dyn.process(x, chans, n, s.kind, s.amount, s.speed, s.ratio); M.lamp = this.dyn.lamp; M.mem = this.dyn.mem
        const outTo = db(s.out), dO = outTo - this.out
        let o = 0, hi = 0, top = 0
        for (let c = 0; c < chans; c++) {const b = x[c]; let g = this.out; const st = dO / n; let z = this.lpz[c]; for (let i = 0; i < n; i++) {g += st; const v = b[i] *= g; o += v * v; const av = Math.abs(v); if (av > top) {top = av} z += (v - z) * .45; const h = v - z; hi += h * h} this.lpz[c] = z} this.out = outTo
        M.out += (todb(Math.sqrt(o / n / chans)) - REF - M.out) * .12; this.peak = top
        // how much of it is treble, above about 4 kHz: the part ears use to tell height and behind
        this.hiE += (hi - this.hiE) * .05; this.allE += (o - this.allE) * .05; M.air = Math.min(1, Math.sqrt(this.hiE / (this.allE + 1e-12)))
        if (bus) {
            this.tape.process(x, chans, n, bus.tape)
            const to = bus.g, from = this.busG, st = (to - from) / n
            if (from !== 1 || to !== 1) {for (let c = 0; c < chans; c++) {const b = x[c]; let g = from; for (let i = 0; i < n; i++) {g += st; b[i] *= g}}}
            this.busG = to; M.bus = bus.gr
        } else {M.bus = 0; this.busG = 1}
        return o / chans
    }
}

// ---- a mix bus: every member is heard together, and turned down together -------------------------------------------------
// In stereo a bus compressor squeezes the summed left and right. In the room that would bake every member into one place,
// so here the bus listens to the sum of its members and sends one gain back to each of them: they are glued together in
// level and each keeps its own place. One block late, under 3 ms, like the attack of a real one.
export class BusGlue {
    constructor(sr) {this.dyn = new Dynamics(sr); this.power = 0; this.peak = 0; this.gr = 0; this.g = 1; this.members = 0}
    hear(power, peak) {this.power += power; this.peak = Math.max(this.peak, peak); this.members++}
    settle(bus, n) {
        const key = {power: this.power / n, peak: this.peak}
        // run the detector on silence of the right size, with the bus as its key; only its gain is used
        const z = this.z ??= [new Float32Array(N)]; z[0].fill(0)
        this.gr = bus.glue > 0 && this.members ? this.dyn.process(z, 1, n, "Leveller", .1 + bus.glue * .4, .5, 2, key) : (this.dyn.gr *= .8)
        const makeup = bus.glue > 0 ? Math.max(0, ((.1 + bus.glue * .4) * 30 - 10)) * (1 - 1 / 3) * .9 : 0
        this.g = db(makeup - this.gr); this.power = 0; this.peak = 0; this.members = 0
        return {tape: bus.tape, g: this.g, gr: this.gr}
    }
}
