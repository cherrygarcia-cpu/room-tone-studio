// Amps and pedals: the same gear as the desktop app's (a boost, an overdrive, a distortion and a fuzz pedal, a compressor
// pedal, a guitar amp and a bass amp), the same circuits behaving the same way, so a tone sounds the same in both.
//
// - Clipping is anti-aliased with the first-order antiderivative method (the curve's integral, differenced).
// - The guitar amp's tone stack is the classic passive bass/mid/treble network, solved as its third-order filter from the
//   component values and discretised with the bilinear transform, so the knobs interact as they do in the circuit.
// - Cabinets and microphone placements are original filter models of their typical response, not recordings.
// A sound's chain is o.rig = {chain: [{type, on, p: {...}}]}, run in order before the sound goes into the room. The
// curves are exported too, so the faces can draw exactly what the sound goes through.

const TAU = Math.PI * 2
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const db = g => Math.pow(10, g / 20)
const flush = v => (Math.abs(v) < 1e-20 || !Number.isFinite(v) ? 0 : v)

// ---- what each piece of gear is and takes ----------------------------------------------------------------------------------
export const GUITAR_CABS = ["None", "1x12 open back", "2x12", "4x12 closed back"]
export const BASS_CABS = ["None", "4x10 with horn", "1x15", "8x10"]
export const MICS = ["Centre of the cone", "Edge of the cone", "Off axis", "In the room"]
export const CHANNELS = ["Clean", "Crunch", "High gain"]
const k = (id, label, min, max, rest, unit = "", log = false) => ({id, label, min, max, rest, unit, log})
const ch = (id, label, choices, rest) => ({id, label, choices, rest})
export const GEAR = {
    boost: {name: "Boost Pedal", kind: "pedal", color: "#e9e1cc", ink: "#2a241a", knobs: [k("gain", "Boost", 0, 24, 9, "dB"), k("treble", "Treble", -6, 6, 0, "dB"), k("level", "Level", -24, 6, 0, "dB")],
        what: "Turns the guitar up before the amp, clean, with a touch of treble if you want it. Into a driven amp it tightens the low end and adds gain."},
    overdrive: {name: "Overdrive Pedal", kind: "pedal", color: "#3f8f55", ink: "#f0f6ea", knobs: [k("drive", "Drive", 0, 10, 5), k("tone", "Tone", 0, 10, 5), k("level", "Level", -24, 6, -6, "dB")],
        what: "Soft clipping that only bites above about 720 Hz, so the low end stays tight and the mids come forward. Blends some of the clean signal back in."},
    distortion: {name: "Distortion Pedal", kind: "pedal", color: "#d9762b", ink: "#1a1208", knobs: [k("drive", "Drive", 0, 10, 5), k("tone", "Tone", 0, 10, 5), k("level", "Level", -24, 6, -6, "dB")],
        what: "Hard clipping, like a transistor stage pushed past its rails: bright, buzzing odd harmonics, all of the signal driven."},
    fuzz: {name: "Fuzz Pedal", kind: "pedal", color: "#7a3fa0", ink: "#f3e9ff", knobs: [k("drive", "Fuzz", 0, 10, 7), k("bias", "Bias", 0, 10, 2), k("tone", "Tone", 0, 10, 5), k("level", "Level", -24, 6, -9, "dB")],
        what: "A starved transistor: lopsided clipping, even harmonics too, and it sputters as the note dies. Bias starves it more."},
    compressor: {name: "Compressor Pedal", kind: "pedal", color: "#3a6ea8", ink: "#eef4fb", knobs: [k("threshold", "Threshold", -48, 0, -24, "dB"), k("ratio", "Ratio", 1, 20, 4, ":1"), k("attack", "Attack", .5, 100, 5, "ms", true), k("release", "Release", 20, 1000, 120, "ms", true)],
        what: "Evens the playing out: loud notes are held back so quiet ones come forward. First in the chain for funk strums and even bass lines."},
    guitar_amp: {name: "Guitar Amp", kind: "amp", color: "#1b1b1b", ink: "#e7c97a",
        choices: [ch("channel", "Channel", CHANNELS, 1), ch("cab", "Cabinet", GUITAR_CABS, 3), ch("mic", "Microphone", MICS, 0)],
        knobs: [k("gain", "Gain", 0, 10, 5), k("bass", "Bass", 0, 10, 5), k("mid", "Mid", 0, 10, 5), k("treble", "Treble", 0, 10, 5), k("presence", "Presence", 0, 10, 5), k("master", "Master", 0, 10, 4), k("sag", "Sag", 0, 10, 3), k("level", "Level", -24, 12, 0, "dB")],
        what: "Valve preamp stages (one on Clean, two on Crunch, three on High gain), the classic tone stack, a power stage that sags when you dig in, then a cabinet and a microphone."},
    bass_amp: {name: "Bass Amp", kind: "amp", color: "#22262b", ink: "#9fd0ff",
        choices: [ch("cab", "Cabinet", BASS_CABS, 1), ch("mic", "Microphone", MICS, 0)],
        knobs: [k("blend", "Blend", 0, 100, 60, "%"), k("drive", "Drive", 0, 10, 3), k("crossover", "Crossover", 80, 500, 220, "Hz", true), k("bass", "Bass", -12, 12, 0, "dB"), k("mid", "Mid", -12, 12, 0, "dB"), k("mid_freq", "Mid freq", 200, 2500, 800, "Hz", true), k("treble", "Treble", -12, 12, 0, "dB"), k("level", "Level", -24, 12, 0, "dB")],
        what: "The lows stay clean and solid under a crossover; only what is above it is driven. EQ, a cabinet, and a blend with the clean DI, the studio standard."},
}
export const fresh = type => {const G = GEAR[type], p = {}; for (const q of [...G.knobs, ...(G.choices ?? [])]) {p[q.id] = q.rest} return {id: Math.random().toString(36).slice(2, 9), type, on: true, p}}
export const isAmp = u => u.type === "guitar_amp" || u.type === "bass_amp"

// starting points, the same as the desktop Guide's, each with why the knobs sit where they do
export const TONES = [
    {name: "Blues, edge of breakup", why: "A crunch amp with Gain just at the point where soft playing stays clean and digging in breaks up: your hands become the gain knob. Mid at 6 keeps it vocal; Sag at 6 makes chords bloom.",
        chain: [["guitar_amp", {channel: 1, gain: 4, bass: 4, mid: 6, treble: 6, presence: 5, master: 6, sag: 6, cab: 2, mic: 0}]]},
    {name: "Classic rock crunch", why: "An overdrive pushing a crunch amp: the pedal tightens the low end (it only clips above 720 Hz) and pushes the mids forward, the amp adds the roar. The 4x12 closed back gives the thump.",
        chain: [["overdrive", {drive: 3, tone: 5, level: 0}], ["guitar_amp", {channel: 1, gain: 6, bass: 5, mid: 6, treble: 6, presence: 6, master: 5, sag: 3, cab: 3, mic: 0}]]},
    {name: "Tight modern high gain", why: "High-gain channel with a boost in front: the boost is not for volume but to tighten the low end before three valve stages. Mid at 5, not scooped, so it survives in a mix; low Sag for fast riffs.",
        chain: [["boost", {gain: 9, treble: 2, level: 0}], ["guitar_amp", {channel: 2, gain: 6, bass: 5, mid: 5, treble: 6, presence: 6, master: 4, sag: 1, cab: 3, mic: 1}]]},
    {name: "Funk clean", why: "Clean channel with low gain and Treble up for snap; a compressor first evens the strums; the open-back 1x12 keeps the low end light so it sits above the bass.",
        chain: [["compressor", {threshold: -24, ratio: 4, attack: 5, release: 120}], ["guitar_amp", {channel: 0, gain: 3, bass: 3, mid: 5, treble: 7, presence: 6, master: 3, sag: 2, cab: 1, mic: 0}]]},
    {name: "Vintage fuzz lead", why: "Fuzz into a clean-ish amp: the fuzz does the distortion, the amp just makes it big. Roll your guitar's volume back for a glassy clean from the same setting.",
        chain: [["fuzz", {drive: 8, bias: 2, tone: 6, level: -9}], ["guitar_amp", {channel: 0, gain: 4, bass: 5, mid: 6, treble: 5, presence: 5, master: 6, sag: 5, cab: 2, mic: 1}]]},
    {name: "Motown bass", why: "Mostly DI with a warm amp under it, no drive, a gentle cut in the top: round and deep, every note clear. The 1x15 rolls the highs off like an old cabinet.",
        chain: [["bass_amp", {blend: 40, drive: .5, crossover: 220, bass: 3, mid: 0, mid_freq: 500, treble: -6, cab: 2, mic: 0}]]},
    {name: "Rock bass with grit", why: "Drive above the crossover only, so the low end stays as solid as a DI while the growl helps it be heard on small speakers; a lift near 800 Hz keeps it in front of the guitars.",
        chain: [["bass_amp", {blend: 70, drive: 5, crossover: 200, bass: 2, mid: 3, mid_freq: 800, treble: 1, cab: 3, mic: 0}], ["compressor", {threshold: -22, ratio: 4, attack: 10, release: 150}]]},
]
export const toneChain = t => t.chain.map(([type, p]) => {const u = fresh(type); Object.assign(u.p, p); return u})

// ---- the curves -------------------------------------------------------------------------------------------------------------
const lnCosh = x => {const a = Math.abs(x); return a + Math.log1p(Math.exp(-2 * a)) - Math.LN2}
export function curve(kind, x, bias = 0, gate = 0) {
    if (kind === "soft") {return Math.tanh(x + bias) - Math.tanh(bias)}
    if (kind === "hard") {
        const y = x + bias, knee = .85, a = Math.abs(y), c = a < knee ? a : knee + (1 - knee) * Math.tanh((a - knee) / (1 - knee))
        return Math.sign(y) * c - clamp(bias, -knee, knee)
    }
    const open = gate > 0 ? Math.min(1, Math.abs(x) / gate) ** 2 : 1, y = x * open + bias
    const pos = Math.tanh(1.6 * y) / 1.6, neg = Math.tanh(.7 * y) / .7
    return (y >= 0 ? pos : neg) - (bias >= 0 ? Math.tanh(1.6 * bias) / 1.6 : Math.tanh(.7 * bias) / .7)
}
class Shaper {
    constructor() {this.x1 = 0}
    run(kind, x, bias, gate) {
        const x0 = this.x1, d = x - x0; this.x1 = x
        if (kind === "soft" && Math.abs(d) > 1e-4) {return (lnCosh(x + bias) - lnCosh(x0 + bias)) / d - Math.tanh(bias)}
        if (kind === "hard" && Math.abs(d) > 1e-4 && Math.abs(bias) < 1e-6) {const f = v => Math.abs(v) <= 1 ? v * v * .5 : Math.abs(v) - .5; return clamp((f(x) - f(x0)) / d, -1, 1)}
        return curve(kind, .5 * (x + x0), bias, gate)
    }
}
export const pedalGain = (type, drive) => {const d = clamp(drive / 10); return type === "overdrive" ? 1 + d * d * 60 : type === "distortion" ? 2 + d * d * 300 : type === "fuzz" ? 4 + d * d * 500 : 1}
const SPLIT = {overdrive: 720, distortion: 110, fuzz: 60, boost: 20}
const toneHz = (type, tone) => {const t = clamp(tone / 10); return type === "overdrive" ? 700 * 8 ** t : type === "distortion" ? 1200 * 7 ** t : type === "fuzz" ? 1500 * 5 ** t : 20000}
export const pedalClip = (type, bias) => {if (type === "distortion") {return ["hard", 0, 0]} if (type === "fuzz") {const b = clamp(bias / 10); return ["fuzz", .15 + b * .5, b * .15]} return ["soft", 0, 0]}
export const ampStages = (channel, gain) => {const g = clamp(gain / 10); return channel === 0 ? [[1 + g * 4, .12]] : channel === 1 ? [[1.5 + g * 10, .18], [1 + g * 6, .1]] : [[3 + g * 20, .2], [2 + g * 14, .12], [1.5 + g * 8, .08]]}

// ---- filters -----------------------------------------------------------------------------------------------------------------
export function design(type, f, q, g, sr) {
    f = Math.min(f, sr * .45)
    if (type === "lp1") {const a = Math.exp(-TAU * f / sr); return [1 - a, 0, 0, -a, 0]}
    const A = Math.pow(10, g / 40), w = TAU * f / sr, cw = Math.cos(w), sw = Math.sin(w), al = sw / (2 * q)
    let b0, b1, b2, a0, a1, a2
    if (type === "hp") {b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al}
    else if (type === "lp") {b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al}
    else if (type === "peak") {b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A}
    else {
        const s = 2 * Math.sqrt(A) * al
        if (type === "ls") {b0 = A * ((A + 1) - (A - 1) * cw + s); b1 = 2 * A * ((A - 1) - (A + 1) * cw); b2 = A * ((A + 1) - (A - 1) * cw - s); a0 = (A + 1) + (A - 1) * cw + s; a1 = -2 * ((A - 1) + (A + 1) * cw); a2 = (A + 1) + (A - 1) * cw - s}
        else {b0 = A * ((A + 1) + (A - 1) * cw + s); b1 = -2 * A * ((A - 1) + (A + 1) * cw); b2 = A * ((A + 1) + (A - 1) * cw - s); a0 = (A + 1) - (A - 1) * cw + s; a1 = 2 * ((A - 1) - (A + 1) * cw); a2 = (A + 1) - (A - 1) * cw - s}
    }
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]
}
export const magDb = ([b0, b1, b2, a1, a2], f, sr = 48000) => {
    const w = TAU * f / sr, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w)
    const nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2), dr = 1 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2)
    return 10 * Math.log10((nr * nr + ni * ni) / Math.max(1e-30, dr * dr + di * di))
}
class Biquad {
    constructor(c) {this.c = c; this.z1 = 0; this.z2 = 0}
    run(x) {const [b0, b1, b2, a1, a2] = this.c, y = b0 * x + this.z1; this.z1 = flush(b1 * x - a1 * y + this.z2); this.z2 = flush(b2 * x - a2 * y); return y}
}

// the cabinet and the microphone: [type, freq, q, gain]
export function cabFilters(bass, cab, mic) {
    if (!cab) {return []}
    const G = {1: [["hp", 75, .6, 0], ["peak", 110, 1, 2], ["peak", 450, 1.2, -2], ["peak", 2400, 1.6, 4], ["lp", 5200, .8, 0], ["lp", 6500, .6, 0]],
        2: [["hp", 70, .8, 0], ["peak", 120, 1.1, 3], ["peak", 1600, 1.4, 2], ["peak", 2800, 2, 4], ["lp", 5000, .8, 0], ["lp", 6000, .6, 0]],
        3: [["hp", 80, 1.2, 0], ["peak", 105, 1.6, 5], ["peak", 700, 1, -1.5], ["peak", 2600, 2.2, 5], ["lp", 4600, .9, 0], ["lp", 5500, .6, 0]]}
    const B = {1: [["hp", 45, .8, 0], ["peak", 90, 1, 2.5], ["peak", 2000, 1, 2], ["hs", 6000, .7, 3], ["lp", 12000, .7, 0]],
        2: [["hp", 35, .9, 0], ["peak", 70, 1, 4], ["peak", 800, .9, -2], ["lp", 3000, .8, 0], ["lp", 4000, .6, 0]],
        3: [["hp", 40, 1, 0], ["peak", 80, 1, 3], ["peak", 600, .8, 3], ["lp", 4500, .8, 0], ["lp", 5500, .6, 0]]}
    const f = [...(bass ? B : G)[Math.min(3, cab)]]
    if (mic === 1) {f.push(["hs", 3000, .7, -4])} else if (mic === 2) {f.push(["hs", 2500, .7, -7], ["peak", 1200, 2, -2.5])} else if (mic === 3) {f.push(["hs", 2000, .7, -5], ["peak", 300, .8, 2])} else {f.push(["peak", 3500, 1.5, 1.5])}
    return f
}
export const cabDb = (bass, cab, mic, f) => cabFilters(bass, cab, mic).reduce((a, [t, fr, q, g]) => a + magDb(design(t, fr, q, g, 48000), f), 0)

// the tone stack from its component values, knobs 0..1 (the bass pot has a log taper)
function stackAnalog(t, m, l) {
    const r1 = 250e3, r2 = 1e6, r3 = 25e3, r4 = 56e3, c1 = 250e-12, c2 = 20e-9, c3 = 20e-9
    t = clamp(t); m = clamp(m); l = Math.exp(clamp(l) * 3.4 - 3.4)
    const b1 = t * c1 * r1 + m * c3 * r3 + l * (c1 * r2 + c2 * r2) + (c1 * r3 + c2 * r3)
    const b2 = t * (c1 * c2 * r1 * r4 + c1 * c3 * r1 * r4) - m * m * (c1 * c3 * r3 * r3 + c2 * c3 * r3 * r3) + m * (c1 * c3 * r1 * r3 + c1 * c3 * r3 * r3 + c2 * c3 * r3 * r3) + l * (c1 * c2 * r1 * r2 + c1 * c2 * r2 * r4 + c1 * c3 * r2 * r4) + l * m * (c1 * c3 * r2 * r3 + c2 * c3 * r2 * r3) + (c1 * c2 * r1 * r3 + c1 * c2 * r3 * r4 + c1 * c3 * r3 * r4)
    const b3 = l * m * (c1 * c2 * c3 * r1 * r2 * r3 + c1 * c2 * c3 * r2 * r3 * r4) - m * m * (c1 * c2 * c3 * r1 * r3 * r3 + c1 * c2 * c3 * r3 * r3 * r4) + m * (c1 * c2 * c3 * r1 * r3 * r3 + c1 * c2 * c3 * r3 * r3 * r4) + t * c1 * c2 * c3 * r1 * r3 * r4 - t * m * c1 * c2 * c3 * r1 * r3 * r4 + t * l * c1 * c2 * c3 * r1 * r2 * r4
    const a1 = (c1 * r1 + c1 * r3 + c2 * r3 + c2 * r4 + c3 * r4) + m * c3 * r3 + l * (c1 * r2 + c2 * r2)
    const a2 = m * (c1 * c3 * r1 * r3 - c2 * c3 * r3 * r4 + c1 * c3 * r3 * r3 + c2 * c3 * r3 * r3) + l * m * (c1 * c3 * r2 * r3 + c2 * c3 * r2 * r3) - m * m * (c1 * c3 * r3 * r3 + c2 * c3 * r3 * r3) + l * (c1 * c2 * r2 * r4 + c1 * c2 * r1 * r2 + c1 * c3 * r2 * r4 + c2 * c3 * r2 * r4) + (c1 * c2 * r1 * r4 + c1 * c3 * r1 * r4 + c1 * c2 * r3 * r4 + c1 * c2 * r1 * r3 + c1 * c3 * r3 * r4 + c2 * c3 * r3 * r4)
    const a3 = l * m * (c1 * c2 * c3 * r1 * r2 * r3 + c1 * c2 * c3 * r2 * r3 * r4) - m * m * (c1 * c2 * c3 * r1 * r3 * r3 + c1 * c2 * c3 * r3 * r3 * r4) + m * (c1 * c2 * c3 * r3 * r3 * r4 + c1 * c2 * c3 * r1 * r3 * r3 - c1 * c2 * c3 * r1 * r3 * r4) + l * c1 * c2 * c3 * r1 * r2 * r4 + c1 * c2 * c3 * r1 * r3 * r4
    return [[0, b1, b2, b3], [1, a1, a2, a3]]
}
// the stack's response in dB at f, knobs 0..10, as the face draws it
export function stackDb(bass, mid, treble, f) {
    const [b, a] = stackAnalog(treble / 10, mid / 10, bass / 10), w = TAU * f
    const ev = c => {let re = 0, im = 0; c.forEach((v, kk) => {const p = w ** kk * v; if (kk % 4 === 0) {re += p} else if (kk % 4 === 1) {im += p} else if (kk % 4 === 2) {re -= p} else {im -= p}}); return re * re + im * im}
    return 10 * Math.log10(ev(b) / Math.max(1e-30, ev(a)))
}
class Stack {
    constructor() {this.b = [1, 0, 0, 0]; this.a = [1, 0, 0, 0]; this.z = [0, 0, 0]}
    design(t, m, l, sr) {
        const [b, a] = stackAnalog(t, m, l), c = 2 * sr, c2 = c * c, c3 = c2 * c
        const bd = [-b[1] * c - b[2] * c2 - b[3] * c3, -b[1] * c + b[2] * c2 + 3 * b[3] * c3, b[1] * c + b[2] * c2 - 3 * b[3] * c3, b[1] * c - b[2] * c2 + b[3] * c3]
        const ad = [-a[0] - a[1] * c - a[2] * c2 - a[3] * c3, -3 * a[0] - a[1] * c + a[2] * c2 + 3 * a[3] * c3, -3 * a[0] + a[1] * c + a[2] * c2 - 3 * a[3] * c3, -a[0] + a[1] * c - a[2] * c2 + a[3] * c3]
        const n = ad[0]; if (!Number.isFinite(n) || Math.abs(n) < 1e-30) {return}
        this.b = bd.map(v => v / n); this.a = ad.map(v => v / n)
    }
    run(x) {
        const {b, a, z} = this, y = b[0] * x + z[0]
        z[0] = flush(b[1] * x - a[1] * y + z[1]); z[1] = flush(b[2] * x - a[2] * y + z[2]); z[2] = flush(b[3] * x - a[3] * y)
        if (!Number.isFinite(y)) {this.z = [0, 0, 0]; return 0} return y
    }
}

// ---- the units ----------------------------------------------------------------------------------------------------------------
class Lane {constructor() {this.split = 0; this.sh = new Shaper(); this.dc = 0; this.dcx = 0}}
class Pedal {
    constructor(sr, type) {this.sr = sr; this.type = type; this.lanes = [new Lane(), new Lane()]; this.key = ""}
    set(p) {
        const sr = this.sr, t = this.type, f = Math.min(toneHz(t, t === "fuzz" ? p.tone : p.tone), sr * .45)
        this.g = t === "boost" ? db(p.gain) : pedalGain(t, p.drive); this.lv = db(p.level)
        this.tone = [0, 1].map(() => new Biquad(design("lp", f, .707, 0, sr))); this.tone2 = [0, 1].map(() => new Biquad(design("lp1", f * 1.6, .707, 0, sr)))
        this.shelf = [0, 1].map(() => new Biquad(design("hs", 2000, .707, t === "boost" ? p.treble : 0, sr)))
        ;[this.clip, this.bias, this.gate] = pedalClip(t, t === "fuzz" ? p.bias : 0); this.a = Math.exp(-TAU * SPLIT[t] / sr); this.dcA = 1 - Math.exp(-TAU * 12 / sr)
    }
    process(x, chans, N) {
        const {g, lv, a, clip, bias, gate, type} = this
        for (let c = 0; c < chans; c++) {
            const b = x[c], L = this.lanes[c], tone = this.tone[c], tone2 = this.tone2[c], shelf = this.shelf[c]
            for (let i = 0; i < N; i++) {
                const dry = Number.isFinite(b[i]) ? b[i] : 0; let y
                if (type === "boost") {y = shelf.run(dry * g)}
                else {
                    L.split = flush(dry + (L.split - dry) * a); const low = L.split, high = dry - low
                    const driven = L.sh.run(clip, high * g + low * Math.sqrt(g) * .3, bias, gate)
                    y = tone2.run(tone.run(type === "overdrive" ? driven * .8 + dry * .5 : driven))
                    if (bias !== 0) {L.dc += (y - L.dc) * this.dcA; y -= L.dc}
                }
                b[i] = flush(y * lv)
            }
        }
    }
}
class Comp {
    constructor(sr) {this.sr = sr; this.env = 0; this.g = 1}
    set(p) {this.thr = p.threshold; this.ratio = Math.max(1, p.ratio); this.at = 1 - Math.exp(-1 / (p.attack / 1000 * this.sr)); this.rel = 1 - Math.exp(-1 / (p.release / 1000 * this.sr)); this.make = Math.max(0, -this.thr * (1 - 1 / this.ratio) * .5)}
    process(x, chans, N) {
        for (let i = 0; i < N; i++) {
            let peak = 0; for (let c = 0; c < chans; c++) {peak = Math.max(peak, Math.abs(x[c][i]))}
            this.env += (peak - this.env) * (peak > this.env ? this.at : this.rel)
            const lvl = 20 * Math.log10(this.env + 1e-9), over = lvl - this.thr, cut = over > 0 ? over * (1 - 1 / this.ratio) : 0, g = db(this.make - cut)
            for (let c = 0; c < chans; c++) {x[c][i] = flush(x[c][i] * g)}
        }
    }
}
class AmpLane {constructor() {this.st = [new Shaper(), new Shaper(), new Shaper()]; this.cp = [0, 0, 0]; this.bl = [0, 0, 0]; this.stack = new Stack(); this.power = new Shaper(); this.env = 0}}
class GuitarAmp {
    constructor(sr) {this.sr = sr; this.lanes = [new AmpLane(), new AmpLane()]}
    set(p) {
        const sr = this.sr; this.lv = db(p.level + 12); this.stages = ampStages(Math.round(p.channel), p.gain)
        this.ca = [20, 160, 320].map(f => Math.exp(-TAU * f / sr)); this.ba = [12000, 8000, 6500].map(f => 1 - Math.exp(-TAU * f / sr))
        this.master = .3 + p.master / 10 * 2.2; this.sag = p.sag / 10; this.envA = 1 - Math.exp(-1 / (.08 * sr))
        for (const L of this.lanes) {L.stack.design(p.treble / 10, p.mid / 10, p.bass / 10, sr)}
        this.pres = [0, 1].map(() => new Biquad(design("hs", 3500, .7, (p.presence - 5) * 1.6, sr)))
        const cab = cabFilters(false, Math.round(p.cab), Math.round(p.mic)); this.cab = [0, 1].map(() => cab.map(([t, f, q, g]) => new Biquad(design(t, f, q, g, sr))))
    }
    process(x, chans, N) {
        const {stages, ca, ba, master, sag, envA, lv} = this
        for (let c = 0; c < chans; c++) {
            const b = x[c], L = this.lanes[c], pres = this.pres[c], cab = this.cab[c]
            for (let i = 0; i < N; i++) {
                let y = Number.isFinite(b[i]) ? b[i] : 0
                for (let s = 0; s < stages.length; s++) {
                    const [g, lean] = stages[s]
                    L.cp[s] = flush(y + (L.cp[s] - y) * ca[s]); const hp = y - L.cp[s]
                    y = -L.st[s].run("soft", hp * g, lean, 0)
                    L.bl[s] = flush(L.bl[s] + (y - L.bl[s]) * ba[s]); y = L.bl[s]
                }
                y = L.stack.run(y)
                L.env = flush(L.env + (Math.abs(y) - L.env) * envA)
                y = L.power.run("soft", y * master / (1 + sag * L.env * 3), 0, 0) / Math.max(.5, master)
                y = pres.run(y); for (const f of cab) {y = f.run(y)}
                b[i] = flush(y * lv)
            }
        }
    }
}
class BassAmp {
    constructor(sr) {this.sr = sr; this.sh = [new Shaper(), new Shaper()]}
    set(p) {
        const sr = this.sr; this.blend = p.blend / 100; this.lv = db(p.level); const d = clamp(p.drive / 10); this.g = 1 + d * d * 40
        this.low = [0, 1].map(() => [new Biquad(design("lp", p.crossover, .707, 0, sr)), new Biquad(design("lp", p.crossover, .707, 0, sr))])
        const eq = [["ls", 80, .7, p.bass], ["peak", p.mid_freq, .8, p.mid], ["hs", 3000, .7, p.treble]], cab = cabFilters(true, Math.round(p.cab), Math.round(p.mic))
        this.chain = [0, 1].map(() => [...eq, ...cab].map(([t, f, q, g]) => new Biquad(design(t, f, q, g, sr))))
    }
    process(x, chans, N) {
        const {g, blend, lv} = this, gs = Math.max(1, Math.sqrt(g))
        for (let c = 0; c < chans; c++) {
            const b = x[c], [l0, l1] = this.low[c], fs = this.chain[c], sh = this.sh[c]
            for (let i = 0; i < N; i++) {
                const dry = Number.isFinite(b[i]) ? b[i] : 0, low = l1.run(l0.run(dry)), high = dry - low
                let amp = low + sh.run("soft", high * g, .1, 0) / gs
                for (const f of fs) {amp = f.run(amp)}
                b[i] = flush((dry * (1 - blend) + amp * blend) * lv)
            }
        }
    }
}
const make = (type, sr) => type === "guitar_amp" ? new GuitarAmp(sr) : type === "bass_amp" ? new BassAmp(sr) : type === "compressor" ? new Comp(sr) : new Pedal(sr, type)

// A sound's whole chain, kept between blocks: each unit is made once and only re-tuned when its knobs change.
export class Rig {
    constructor(sr) {this.sr = sr; this.units = []; this.seen = null}
    process(x, chans, N, rig) {
        if (rig !== this.seen) {
            this.seen = rig
            const next = []
            for (const u of rig.chain ?? []) {
                if (!GEAR[u.type]) {continue}
                const key = JSON.stringify(u.p), have = this.units.find(h => h.type === u.type && !next.includes(h) && h.id === u.id) ?? this.units.find(h => h.type === u.type && !next.includes(h))
                const h = have ?? {type: u.type, id: u.id, dsp: make(u.type, this.sr), key: ""}
                if (h.key !== key) {h.dsp.set({...fresh(u.type).p, ...u.p}); h.key = key}
                h.on = u.on !== false; h.id = u.id; next.push(h)
            }
            this.units = next
        }
        for (const h of this.units) {if (h.on) {h.dsp.process(x, chans, N)}}
    }
}
