// The desk's electronics. Grown from Cherry Garcia's Mixbus-style worklet (trim, biased op-amp, soft summing, tape with
// pre-emphasis, self-erasure and head bump, high-passed crosstalk), rearranged so that:
//  - the op-amp stage sits on every strip, before a sound goes into the room, and the summing and tape sit on the stereo bus
//  - each curve only adds its error to an untouched straight wire, so quiet sound passes flat and at the same level
//  - the curve is u / sqrt(1 + u^2), whose slope-averaged form has an exact, division-safe answer. That holds down
//    aliasing without oversampling: (a + b) / (sqrt(1 + a^2) + sqrt(1 + b^2)) for neighbouring samples a and b
import {BiquadCoeff, BiquadMono} from "@opendaw/lib-dsp"

export const DESKS = {
    "Straight wire": {say: "no desk at all"},
    "Solid state": {bias: .035, iron: 0, say: "fast op-amps, clean until pushed"},
    "Class A iron": {bias: .2, iron: 1, say: "single-ended transistors and transformers, warm and thick below"}
}
export const newDesk = () => ({type: "Solid state", drive: .45, tape: .35, bleed: .0008})
const pole = (hz, sr) => 1 - Math.exp(-2 * Math.PI * hz / sr)

export class Preamp {
    constructor(sr) {this.was = 0; this.base = 0; this.dcX = 0; this.dcY = 0; this.low = 0; this.r = 1 - 2 * Math.PI * 12 / sr; this.a = pole(110, sr)}
    // push is how hard the sound is driven in; the same amount is taken off again afterwards
    process(b, from, to, desk, push) {
        const {bias, iron} = DESKS[desk.type], k = Math.max(.02, desk.drive) * push, zero = bias / Math.sqrt(1 + bias * bias), slope = Math.pow(1 + bias * bias, -1.5)
        let was = this.was, low = this.low, dx = this.dcX, dy = this.dcY
        for (let i = from; i < to; i++) {
            const x = b[i], u = x * k + bias, straight = (u + was) * .5 - bias
            const bent = ((u + was) / (Math.sqrt(1 + u * u) + Math.sqrt(1 + was * was)) - zero) / slope
            was = u
            let error = (bent - straight) / k
            if (iron > 0) {
                // a transformer core runs out of magnetism from the bottom up
                low += (x - low) * this.a
                const flux = low * k * 2.2
                error += (flux / Math.sqrt(1 + flux * flux) - flux) / (k * 2.2) * .8 * iron
            }
            const y = error - dx + this.r * dy; dx = error; dy = y
            b[i] = x + y
        }
        this.was = was; this.low = low + 1e-20; this.dcX = dx; this.dcY = dy + 1e-20
    }
}

export class Bus {
    constructor(sr) {
        this.sr = sr; this.bump = new BiquadCoeff(); this.tape = -1; this.env = 0
        this.pre = pole(3000, sr); this.roll = pole(9000, sr); this.bleedA = pole(1200, sr); this.r = 1 - 2 * Math.PI * 15 / sr
        this.side = [0, 1].map(() => ({hp: 0, pre: 0, roll: 0, was: 0, dx: 0, dy: 0, bump: new BiquadMono()}))
    }
    process(L, R, n, desk) {
        if (desk.type === "Straight wire") {return}
        const {tape, bleed} = desk, [l, r] = this.side, ch = [L, R]
        for (let i = 0; i < n; i++) {
            const a = L[i], b = R[i]
            l.hp += (a - l.hp) * this.bleedA; r.hp += (b - r.hp) * this.bleedA
            L[i] = a + (b - r.hp) * bleed; R[i] = b + (a - l.hp) * bleed
        }
        // summing amplifiers lean a little as the whole mix piles up. One hand on both sides, so the picture holds still.
        for (let i = 0; i < n; i++) {const g = 1 / (1 + .08 * Math.max(Math.abs(L[i]), Math.abs(R[i]))); L[i] *= g; R[i] *= g}
        if (tape < .001) {return}
        if (tape !== this.tape) {this.tape = tape; this.bump.setPeakingParams(68 / this.sr, .9, 3.2 * tape)}
        const gain = 1 + tape * 3.5, lift = .35 * tape, bias = .06 * tape, zero = bias / Math.sqrt(1 + bias * bias), slope = Math.pow(1 + bias * bias, -1.5)
        const start = this.env; let env = start
        for (let i = 0; i < n; i++) {const f = Math.max(Math.abs(L[i]), Math.abs(R[i])) * gain; env += (f - env) * .005}
        this.env = env
        for (let c = 0; c < 2; c++) {
            const s = this.side[c], b = ch[c]
            for (let i = 0; i < n; i++) {
                const d = b[i] * gain; s.pre += (d - s.pre) * this.pre
                const u = d + (d - s.pre) * lift + bias, straight = (u + s.was) * .5 - bias
                const error = ((u + s.was) / (Math.sqrt(1 + u * u) + Math.sqrt(1 + s.was * s.was)) - zero) / slope - straight; s.was = u
                const e = error - s.dx + this.r * s.dy; s.dx = error; s.dy = e
                const x = d + e
                // loud treble rubs itself out
                const fade = Math.min(.55, (start + (env - start) * i / n) * tape * .6); s.roll += (x - s.roll) * this.roll
                b[i] = (x + (s.roll - x) * fade) / gain
            }
            s.dy += 1e-20; s.roll += 1e-20
            s.bump.process(this.bump, b, b, 0, n)
        }
    }
}
