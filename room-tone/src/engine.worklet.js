// The spatial engine. Runs live in an AudioWorklet and, unchanged, inside an OfflineAudioContext for export.
// Every object: source -> amplifier / body / texture -> spring, door, shove -> low/high split -> delay lines ->
// up to eight emission points, each with its own distance, travel time, facing and obstacles -> third-order ambisonics
// (ACN order, SN3D weights) around the listener. Walls and cliffs are mirror images; the tail is an eight-line network.
import {BiquadCoeff, BiquadMono, AudioBuffer as Bus, SimpleLimiter} from "@opendaw/lib-dsp"
import {Preamp, Bus as Tape, newDesk} from "./console.js"
import {Rig} from "./amprig.js"
import {Strip, BusGlue, Dynamics, flat} from "./strip.js"
import {chart, route, wallsOf} from "./routes.js"
import {Lens, SIZE, BANDS} from "./lens.js"
import {Effects, NONE, filters} from "./effects.js"
import {CUTS, SLICES, specksOf, speck, lit, Apart, Turns} from "./swarm.js"
import {Company, leadOf, TROUPES} from "./troupe.js"
import {Theremin} from "./theremin.js"
import {PROPS, LININGS, ROOMS, roomTail, inside, doorOf, unrotate, SPACES, MATERIALS, clamp, smooth, rotate, objectPose, propPose, emitters, setGround, obstruct, mirror, roomBox} from "./field.js"

const N = 128, CH = 16, MAXP = 8, LINE = 1 << 16, MASK = LINE - 1
const db = x => Math.pow(10, x / 20)
const pole = (hz, sr) => 1 - Math.exp(-2 * Math.PI * Math.min(hz, sr * .45) / sr)
const SPLIT = 520
const r3 = Math.sqrt(3), r58 = Math.sqrt(5 / 8), r15 = Math.sqrt(15), r38 = Math.sqrt(3 / 8)

// world-space offset -> spherical harmonics in the listener's own frame
const harmonics = (basis, dx, dy, dz, gain, out, at, order) => {
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6, near = gain * d / (d + .12)
    const rx = (basis[0] * dx + basis[1] * dy + basis[2] * dz) / d, ry = (basis[3] * dx + basis[4] * dy + basis[5] * dz) / d, rz = (basis[6] * dx + basis[7] * dy + basis[8] * dz) / d
    const x = -rz, y = -rx, z = ry
    out[at] = gain; out[at + 1] = near * y; out[at + 2] = near * z; out[at + 3] = near * x
    if (order < 3) {return}
    out[at + 4] = near * r3 * x * y; out[at + 5] = near * r3 * y * z; out[at + 6] = near * (1.5 * z * z - .5); out[at + 7] = near * r3 * x * z; out[at + 8] = near * r3 / 2 * (x * x - y * y)
    out[at + 9] = near * r58 * y * (3 * x * x - y * y); out[at + 10] = near * r15 * x * y * z; out[at + 11] = near * r38 * y * (5 * z * z - 1); out[at + 12] = near * .5 * z * (5 * z * z - 3)
    out[at + 13] = near * r38 * x * (5 * z * z - 1); out[at + 14] = near * r15 / 2 * z * (x * x - y * y); out[at + 15] = near * r58 * x * (x * x - 3 * y * y)
}

class Path {
    constructor(channels) {
        this.g = new Float32Array(channels); this.to = new Float32Array(channels)
        this.low = 0; this.high = 0; this.lowTo = 0; this.highTo = 0; this.delay = -1; this.delayTo = 0; this.a = 1; this.lp = 0; this.on = false; this.side = 0
    }
}

// one sound's specks: the filters that cut it into bands, and where each band is going out
class Swarm {
    constructor(sr) {
        this.sr = sr; this.c = CUTS.map(f => new BiquadCoeff().setLowpassParams(f / sr, Math.SQRT1_2)); this.m = [0, 1].map(() => CUTS.map(() => [new BiquadMono(), new BiquadMono()])); this.g = [0, 1].map(() => Array.from({length: SLICES}, () => new Float32Array(CH))); this.to = [0, 1].map(() => Array.from({length: SLICES}, () => new Float32Array(CH)))
        this.s = new Float32Array(N); this.a = new Float32Array(N); this.b = new Float32Array(N); this.power = new Float32Array(SLICES); this.heard = new Float32Array(SLICES); this.duty = new Float32Array(SLICES).fill(1); this.dutyTo = new Float32Array(SLICES).fill(1); this.delay = -1; this.want = 0; this.at = [0, 0, 0]; this.h = new Float32Array(CH); this.live = false; this.n = 0
    }
    aim(o, pose, t, dt, e, basis, d, c, gains, feeds, kept) {
        const n = Math.round(o.swarm.n), q = {...o, swarm: {...o.swarm, n}}; this.want = Math.round(clamp(d / c * this.sr, 1, LINE - N * 2 - 4)); if (this.delay < 0) {this.delay = this.want} this.live = true; this.spark(o.swarm.burst ?? 0, dt); q.swarm.thrown = this.thrown; if (n !== this.n) {this.n = n; this.homes = Array.from({length: SLICES}, (_, b) => specksOf(b, n))}
        const quick = o.swarm.flicker > .3 ? 1 - Math.exp(-dt * Math.max(35, o.swarm.flicker * 4)) : 1 - Math.exp(-dt * 60)
        for (let f = 0; f < feeds; f++) {for (let b = 0; b < SLICES; b++) {
            const S = this.homes[b], one = lit(q, b, f, t, S.length), to = this.to[f][b], shade = b && CUTS[b - 1] > 400 ? gains.high : gains.low, h = this.h; h.fill(0)
            for (let k = 0; k < S.length; k++) {if (one >= 0 && k !== one) {continue} const p = speck(q, pose, S[k], t, this.at, kept?.n === n ? kept : null), x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2], r = Math.hypot(x, y, z) + 1e-3; harmonics(basis, x, y, z, 3.7 * shade * (feeds > 1 ? .8 : 1) / (r + .52), this.p ??= new Float32Array(CH), 0, 3); const w = one >= 0 ? 1 : 1 / S.length; for (let i = 0; i < CH; i++) {h[i] += this.p[i] * w}}
            for (let i = 0; i < CH; i++) {to[i] += (h[i] - to[i]) * quick}
        }} for (let f = feeds; f < 2; f++) {for (const v of this.to[f]) {v.fill(0)}}
    }
    // a hit is loudness running well ahead of its own recent average. It throws the specks out at once; they drift home.
    spark(burst, dt) {
        const e = Math.sqrt(this.power.reduce((a, b) => a + b, 0)); this.quick = Math.max(e, (this.quick ?? 0) * Math.exp(-dt / .03)); this.slow = (this.slow ?? 0) + (e - (this.slow ?? 0)) * (1 - Math.exp(-dt / .35)); const hit = burst > 0 ? clamp((this.quick / (this.slow + 1e-4) - 1.25) / 1.6) * clamp(this.quick * 40) : 0
        this.aimed = Math.max(hit, (this.aimed ?? 0) * Math.exp(-dt / (.22 + .55 * burst))); this.thrown = (this.thrown ?? 0) + (this.aimed - (this.thrown ?? 0)) * (1 - Math.exp(-dt / (this.aimed > this.thrown ? .03 : .12))); if (this.thrown < 1e-4) {this.thrown = 0}
    }
    fade() {this.live = false; for (const f of this.to) {for (const v of f) {v.fill(0)}}}
    run(v, out, feeds, chans = CH) {
        const up = 1 - Math.exp(-N / this.sr / .02), down = 1 - Math.exp(-N / this.sr / .15), glide = 1 - Math.exp(-N / this.sr / .012), step = clamp((this.want - this.delay) / N * .2, -.5, .5), d0 = this.delay; this.delay += step * N; if (Math.abs(this.want - this.delay) < .02) {this.delay = this.want} this.power.fill(0)
        for (let f = 0; f < feeds; f++) {
            const lo = v.lines[feeds > 1 ? f * 2 : 0], hi = v.lines[feeds > 1 ? f * 2 + 1 : 1], {s, a, b} = this, still = step === 0 || this.delay === d0; for (let i = 0; i < N; i++) {const p = v.w + i - (still ? d0 : d0 + step * i), k = Math.floor(p), u = p - k; s[i] = still ? lo[k & MASK] + hi[k & MASK] : (lo[k & MASK] + hi[k & MASK]) * (1 - u) + (lo[k + 1 & MASK] + hi[k + 1 & MASK]) * u}
            a.fill(0); for (let k = 0; k < SLICES; k++) {
                if (k < SLICES - 1) {const [m0, m1] = this.m[f][k]; m0.process(this.c[k], s, b, 0, N); m1.process(this.c[k], b, b, 0, N)} else {b.set(s)}
                if (f === 0) {this.duty[k] += (this.dutyTo[k] - this.duty[k]) * glide} const g = this.g[f][k], to = this.to[f][k], duty = this.duty[k]; let sum = 0; for (let i = 0; i < N; i++) {const y = b[i] - a[i]; a[i] = y; sum += y * y} for (let c = 0; c < CH; c++) {const goal = c < chans ? to[c] * duty : 0, ds = (goal - g[c]) / N, O = out[c]; let q = g[c]; if (Math.abs(q) + Math.abs(goal) < 1e-7) {continue} for (let i = 0; i < N; i++) {q += ds; O[i] += a[i] * q} g[c] = goal} this.power[k] += sum / N; if (f === 0) {this.w = to[0] * to[0]} a.set(b); if (f === feeds - 1) {const e = this.power[k] * this.w; this.heard[k] += (e - this.heard[k]) * (e > this.heard[k] ? up : down)}
            }
        } if (!this.live && this.g.every(f => f.every(v => Math.abs(v[0]) < 1e-6))) {v.swarm = null}
    }
}

class Voice {
    constructor(sr) {
        this.sr = sr
        this.mono = true; this.track = null; this.advance = -1
        this.x = [new Float32Array(N), new Float32Array(N)]
        this.lines = []
        this.w = 0
        this.split = [0, 0, 0, 0]
        this.points = Array.from({length: MAXP}, () => new Path(CH)); this.bounces = Array.from({length: 8}, (_, i) => Object.assign(new Path(4), {n: i})); this.ways = Array.from({length: 3}, () => new Path(CH)); this.clear = 1
        this.env = 0; this.lastForce = 0; this.gate = 1; this.gr = 0; this.vel = 0; this.push = 0; this.level = 0; this.peak = 0
        this.fade = 0; this.key = ""; this.filters = []; this.texture = {lp: [0, 0], n1: 0, n2: 0, hold: 0, step: 1, phase: .37, buf: [new Float32Array(1024), new Float32Array(1024)], w: 0, seed: 1234567}
        this.pre = [new Preamp(sr), new Preamp(sr)]; this.send = 0
    }
    sizeLines(stereo) {
        const want = stereo ? 6 : 2
        while (this.lines.length < want) {this.lines.push(new Float32Array(LINE))}
        this.mono = !stereo
    }
    rand() {let s = this.texture.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.texture.seed = s; return s / 2147483648}
}

// One room's ringing: eight delay lines feeding each other. A scene has one for the main space and one for each pocket.
const SPREAD = [.61, .73, .87, 1.0, 1.13, 1.29, 1.43, 1.61]
class Tail {
    constructor(sr) {
        this.sr = sr; this.a = new Float32Array(N); this.b = new Float32Array(N); this.out = new Float32Array(N); this.wet = 0; this.wetTo = 0; this.level = 0; this.quiet = 0
        this.fdn = Array.from({length: 8}, () => ({buf: new Float32Array(32768), w: 0, len: 1000, lp: 0, g: 0, y: 0, sh: new Float32Array(4), to: new Float32Array(4)}))
        this.diffuse = Array.from({length: 4}, (_, i) => ({buf: new Float32Array(2048), w: 0, len: [225, 341, 441, 556][i]}))
        // heard from inside: all round. From outside: from its doorway.
        this.around = 1; this.dir = [0, 0, 1]
    }
    tune(mean, rt, cut, steps = SPREAD) {this.fdn.forEach((line, i) => {line.len = Math.min(32000, Math.round(mean * steps[i] * this.sr) | 1); line.g = Math.pow(10, -3 * line.len / this.sr / rt); line.a = pole(cut, this.sr)}); this.norm = steps === SPREAD ? Math.sqrt(1 - Math.pow(this.fdn[3].g, 2)) : Math.sqrt(1 - this.fdn.reduce((n, l) => n + l.g * l.g, 0) / 8); this.rt = rt}
    run(out, B) {
        const {a, b, diffuse: D, fdn: F, around: e, dir} = this, corner = 1 / Math.sqrt(3), wetStep = (this.wetTo - this.wet) / N * .1
        for (let i = 0; i < 8; i++) {
            let x = (i & 1 ? 1 : -1) * corner, y = (i & 2 ? 1 : -1) * corner, z = (i & 4 ? 1 : -1) * corner
            if (e < 1) {const k = e + (1 - e) * .32; x = x * k + dir[0] * (1 - e); y = y * k + dir[1] * (1 - e); z = z * k + dir[2] * (1 - e); const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l}
            const s = F[i].to; s[0] = .5; s[3] = -(B[6] * x + B[7] * y + B[8] * z) * .5; s[1] = -(B[0] * x + B[1] * y + B[2] * z) * .5; s[2] = (B[3] * x + B[4] * y + B[5] * z) * .5
            for (let c = 0; c < 4; c++) {F[i].sh[c] += (s[c] - F[i].sh[c]) * .2}
        }
        const [o0, o1, o2, o3] = out, sum0 = this.out; let wet = this.wet, power = 0
        for (let i = 0; i < N; i++) {
            for (let k = 0; k < 4; k++) {
                const line = D[k], bus = k < 2 ? a : b, x = bus[i], y = line.buf[(line.w - line.len) & 2047], u = x - .62 * y
                line.buf[line.w & 2047] = u; line.w++; bus[i] = y + .62 * u
            }
            let sum = 0
            for (let k = 0; k < 8; k++) {
                const L = F[k], y = L.buf[(L.w - L.len) & 32767]
                L.lp += (y - L.lp) * L.a; L.y = L.lp * L.g; sum += L.y
            }
            sum0[i] = (F[0].y - F[3].y + F[5].y - F[6].y) * .5; power += sum0[i] * sum0[i]
            sum *= .25; wet += wetStep
            let m0 = 0, m1 = 0, m2 = 0, m3 = 0
            for (let k = 0; k < 8; k++) {
                const L = F[k], y = L.y
                L.buf[L.w & 32767] = y - sum + (k & 1 ? a[i] : b[i]) * (k & 2 ? .5 : -.5) + 1e-22; L.w++
                m0 += y * L.sh[0]; m1 += y * L.sh[1]; m2 += y * L.sh[2]; m3 += y * L.sh[3]
            }
            o0[i] += m0 * wet; o1[i] += m1 * wet; o2[i] += m2 * wet; o3[i] += m3 * wet
        }
        this.wet = wet; this.level = Math.sqrt(power / N)
    }
}

// a place or a size that is not a number is put back to what it last was
const mend = (scene, was) => {
    const ok = a => Array.isArray(a) && a.every(Number.isFinite)
    for (const kind of ["objects", "props"]) {for (const o of scene[kind]) {const q = was?.[kind].find(k => k.id === o.id); for (const [k, d] of [["pos", [0, 1.48, -2.5]], ["rot", [0, 0, 0, 1]], ["size", [.35, .35, .35]]]) {if (!ok(o[k])) {o[k] = q && ok(q[k]) ? q[k] : d}} for (const k in o) {if (typeof o[k] === "number" && !Number.isFinite(o[k])) {o[k] = q && Number.isFinite(q[k]) ? q[k] : 0}} o.size = o.size.map(v => Math.max(.005, Math.abs(v)))}}
}
class Field extends AudioWorkletProcessor {
    constructor({processorOptions: opt = {}}) {
        super()
        this.sr = sampleRate
        this.scene = null; this.tracks = new Map(); this.voices = new Map()
        this.playing = false; this.frame = 0; this.length = 1; this.from = 0; this.to = 1; this.edged = false; this.loop = true
        this.ear = [0, 1.48, 0]; this.earNow = [0, 1.48, 0]; this.basis = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1])
        this.p = new Float32Array(N); this.main = new Tail(sampleRate); this.pockets = new Map(); this.turn = 0
        this.tick = 0; this.glance = 0; this.watch = false; this.master = 0; this.offline = !!opt.offline; this.study = opt.study ? {} : null; if (this.study) {this.watch = true} this.blocks = 0; this.fan = 0
        this.port.onmessage = ({data}) => this.receive(data)
        if (opt.offline) {
            for (const track of opt.tracks) {this.addTrack(track)}
            this.setScene(opt.scene); this.length = opt.length; this.loop = false; this.playing = true; this.frame = 0
            this.receive({type: "ear", pos: opt.ear.pos, basis: opt.ear.basis}); this.earNow = [...this.ear]
        }
    }
    addTrack({id, planes}) {this.tracks.set(id, planes); for (const v of this.voices.values()) {if (v.o) {this.cut(v)}}}
    receive(m) {
        switch (m.type) {
            case "scene": {const was = this.scene; mend(m.scene, was); try {this.setScene(m.scene)} catch (error) {this.tell("scene", error); if (was) {this.setScene(was)}} break}
            case "track": this.addTrack(m); break
            case "drop": this.tracks.delete(m.id); break
            case "play": if (m.on && !this.playing) {this.wake()} this.playing = m.on; break
            case "seek": this.frame = Math.max(0, Math.round((Number.isFinite(m.t) ? m.t : 0) * this.sr)); this.target = this.frame; this.wake(); break
            // scrubbing heard: the song follows the tape at the speed it is pulled past the head, backwards too
            case "scrub": this.scrub = !!m.on && !this.playing; this.rate = 0; this.target = this.frame; if (this.scrub) {this.wake()} break
            case "scrubTo": this.target = Math.max(0, (Number.isFinite(m.t) ? m.t : 0) * this.sr); if (!this.scrub) {this.frame = Math.round(this.target)} break
            case "span": {
                this.length = Math.max(1, Math.round(m.seconds * this.sr)); this.loop = m.loop; this.edged = !!m.region
                this.from = m.region ? Math.round(m.region[0] * this.sr) : 0; this.to = m.region ? Math.round(m.region[1] * this.sr) : this.length; if (this.frame >= this.length) {this.frame = this.loop ? this.from : 0} break
            }
            case "hands": (this.hands ??= new Map()).set(m.id, m.list); break
            case "eco": this.eco = m.on; break
            case "kept": this.apart = {kept: new Map(m.kept)}; break
            case "scope": this.scope = m.id ? {id: m.id, buf: new Float32Array(1024), at: 0} : null; break
            case "watch": this.watch = m.on; this.focus = m.focus; break
            case "ear": if (m.pos.every(Number.isFinite) && m.basis.every(Number.isFinite)) {this.ear = m.pos; this.basis.set(m.basis)}
        }
    }
    riding(o) {return !!o?.faderAt && Date.now() - o.faderAt < 4000}
    get heard() {return this.playing || !!this.scrub}
    wake() {for (const v of this.voices.values()) {if (v.lead > 0) {v.prime = true}}}
    // copies that come before the sound need its next few seconds. Starting in the middle, those are run through quickly first
    rehearse(v) {
        v.prime = false; const F = this.frame, n = Math.ceil(v.lead * this.sr / N) + 1; v.company.flush(); v.fade = 1
        for (let k = -n; k < 0; k++) {this.frame = F + k * N; v.pose = objectPose(v.o, this.frame / this.sr); v.ahead = v.pose; this.source(v); this.character(v); v.w = v.w + N & MASK} this.frame = F
    }
    setScene(scene) {
        this.scene = scene; setGround(scene)
        const soloed = scene.objects.some(o => o.solo), alive = new Set()
        for (const o of scene.objects) {
            alive.add(o.id)
            let v = this.voices.get(o.id)
            if (!v) {this.voices.set(o.id, v = new Voice(this.sr)); v.n = this.voices.size}
            if (v.o?.clips !== o.clips) {v.o = o; this.cut(v)} v.o = o; v.silent = o.mute || (soloed && !o.solo); v.gone = false
            v.mean = (o.size[0] + o.size[1] + o.size[2]) / 3 * (o.amp ? 1 : 1)
            v.pts = emitters(o, v.mean)
            const lead = leadOf(o.troupe); if (o.troupe) {v.company ??= new Company(this.sr); if (Math.abs(lead - (v.lead ?? 0)) > 1e-4) {v.prime = lead > 0} v.lead = lead} else {v.lead = 0}
            const key = `${o.material}|${o.body}|${o.amp}|${Math.round(v.mean * 50)}|${o.texture}|${o.rough}|${o.fx ? [o.fx.off, o.fx.low, o.fx.mid, o.fx.midHz, o.fx.high, JSON.stringify(o.fx.threads ?? 0)] : ""}`
            if (key !== v.key) {v.key = key; this.tone(v)}
        }
        for (const [id, v] of this.voices) {if (!alive.has(id)) {v.gone = true; v.silent = true}}
        const S = SPACES[scene.space], b = this.room = roomBox(scene)
        this.space = S; this.rt = Math.max(.08, S.rt * Math.pow(scene.roomSize, .9) * Math.pow(2, (0.5 - scene.softness) * 3))
        const w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y1 - b.y0
        const mean = clamp(4 * w * d * h / (2 * (w * d + w * h + d * h) + .01) / S.c, .004, .085)
        this.main.tune(mean, this.rt, Math.min(S.dark ?? 9500, 16000 * Math.pow(1 - clamp(S.soft[1] + scene.softness * .5 - .25), 1.2) + 900))
        this.wetMain = S.wet * scene.answer * 4.2 * this.main.norm
        // pockets of other air, each with a tail of its own
        const here = new Set(); this.rooms = []
        scene.props.forEach((p, i) => {
            if (PROPS[p.type].kind !== "pocket" || this.rooms.length >= 6) {return}
            here.add(p.id); let tail = this.pockets.get(p.id); if (!tail) {this.pockets.set(p.id, tail = new Tail(this.sr))}
            const [w, h, d] = p.size, Q = LININGS[p.room], shape = ROOMS[p.shape ?? "Box"], how = roomTail(p, scene.props, S.c), key = [how.mean, how.rt, how.bright, how.scatter, p.shape].map(x => typeof x === "number" ? x.toPrecision(3) : x).join()
            if (tail.key !== key) {tail.key = key; tail.tune(how.mean, how.rt, Math.min(how.bright, S.cap ?? 2e4), !p.shape || p.shape === "Box" ? SPREAD : shape.steps.map((s, i) => s + (SPREAD[i] - s) * how.scatter))}
            // a wall that is not solid is as good as an open door
            this.rooms.push({p, i, tail, gap: 1 - (1 - p.open * .85) * p.density, mouth: Math.sqrt(w * h) * .5, wet: Q.wet * p.wet * tail.norm * 2.6})
        })
        for (const id of this.pockets.keys()) {if (!here.has(id)) {this.pockets.delete(id)}}
        this.alive = scene.props.some(p => p.spin !== 0 || p.slide !== 0 || p.push); this.mapped = false
    }
    // what the object is made of, and the cabinet it plays through
    tone(v) {
        const {o, mean, sr} = v, out = [], add = (f, mix = 1) => out.push({c: f(new BiquadCoeff()), m: [new BiquadMono(), new BiquadMono()], mix})
        if (o.amp) {
            const k = clamp(mean, .04, 40)
            add(c => c.setHighpassParams(clamp(95 * Math.pow(k, -.85), 22, 1400) / sr, .9))
            add(c => c.setPeakingParams(clamp(180 * Math.pow(k, -.8), 35, 2200) / sr, 1.1, 5))
            add(c => c.setLowpassParams(clamp(5200 * Math.pow(k, -.22), 1700, 9000) / sr, .9))
        }
        const m = MATERIALS[o.material] ?? {}, amount = o.body
        if (m.hi) {add(c => c.setHighShelfParams((m.at ?? 4000) / sr, m.hi * amount))}
        if (m.low) {add(c => c.setLowShelfParams(300 / sr, m.low * amount))}
        const pitch = clamp(Math.pow(.35 / Math.max(.05, mean), .75), .06, 5)
        for (const [hz, q, g] of m.modes ?? []) {
            const f = clamp(hz * pitch, 28, 14000) / sr
            add(c => c.setPeakingParams(f, Math.min(q, 40) * .35, (g * 17) * amount))
        }
        const fx = o.fx ?? NONE; if (!fx.off) {filters(fx, add, sr)}
        // a knob that is being turned keeps the filter's memory, so it does not click
        const old = v.tone; if (old?.length === out.length) {out.forEach((f, i) => {f.m = old[i].m})} v.tone = out
    }
    source(v) {
        this.clips(v); const S = v.o.synth; if (!S) {v.synth = null; return} v.synth ??= new Theremin(this.sr); v.sizeLines(v.stereo); const was = v.tap ?? 1; v.tap = was + clamp((v.silent ? 0 : 1) - was, -.1, .1)
        if (v.synth.render(v.x[0], S, this.hands?.get(v.o.id), this.frame / this.sr + (v.lead ?? 0), this.playing, [was, v.tap])) {v.active = true} if (v.stereo) {v.x[1].set(v.x[0])}
    }
    clips(v) {
        const [L, R] = v.x, {o} = v, sr = this.sr, at = v.pose.rest
        const dist = Math.hypot(at[0] - this.earNow[0], at[1] - this.earNow[1], at[2] - this.earNow[2]), wantAdvance = this.scene.keepTime ? dist / this.space.c * sr : 0
        if (v.advance < 0) {v.advance = wantAdvance}
        const lim = this.riding(o) ? .0015 : .6, slope = clamp((wantAdvance - v.advance) * .06 / N, -lim, lim), begin = v.advance + (v.lead ?? 0) * sr; v.advance += slope * N
        const want = this.heard && !v.silent ? 1 : 0, step = (want - v.fade) / N * .25, fade = v.fade
        L.fill(0); R.fill(0); v.active = false
        if (fade < 1e-4 && want === 0) {v.fade = 0; return}
        v.fade = fade + step * N; v.sizeLines(v.stereo)
        const rate = this.scrub ? this.rate ?? 0 : 1, still = Math.abs(slope) < 1e-5 && rate === 1, start = this.frame + (still ? Math.round(begin) : begin), {from, to} = this, span = to - from
        // the look-ahead can reach round the end of the loop, so a block may come in two pieces
        for (let i = 0; i < N;) {
            let pos = start + i * (rate + slope), n = N - i
            if (this.loop && !this.scrub && span > 0 && this.frame < to) {
                if (pos >= to) {pos = from + (pos - from) % span}
                n = Math.min(n, Math.max(1, Math.ceil((to - pos) / (1 + slope))))
            }
            for (const c of v.clips) {const a = pos, b = pos + n * (rate + slope); if (Math.min(a, b) < c.at + c.len && Math.max(a, b) >= c.at) {this.read(v, c, pos, i, n, still ? 0 : rate - 1 + slope)}}
            i += n
        }
        const f0 = fade; for (let c = 0; c < (v.stereo ? 2 : 1); c++) {const b = v.x[c]; for (let i = 0; i < N; i++) {b[i] *= f0 + step * (i + 1)}}
    }
    read(v, c, pos, i0, n, slope) {
        const planes = this.tracks.get(c.src); if (!planes) {return}
        v.active = true
        const total = planes[0].length, scale = (planes[0] instanceof Int16Array ? 1 / 32768 : 1) * c.g, shift = c.from - c.at, edge = this.edged, {from, to} = this
        for (let ch = 0; ch < (v.stereo ? 2 : 1); ch++) {
            const src = planes[Math.min(ch, planes.length - 1)], dst = v.x[ch]
            for (let i = 0; i < n; i++) {
                const p = pos + i * (1 + slope), q = p - c.at
                if (q < 0 || q >= c.len) {continue}
                let g = scale
                if (q < c.fi) {const u = q / c.fi; g *= u * (2 - u)} const left = c.len - q; if (left < c.fo) {const u = left / c.fo; g *= u * (2 - u)}
                if (edge) {if (p - from < 144) {g *= Math.max(0, (p - from) / 144)} if (to - p < 144) {g *= Math.max(0, (to - p) / 144)}}
                const s = p + shift
                if (slope === 0) {const k = Math.round(s); if (k >= 0 && k < total) {dst[i0 + i] += src[k] * g}}
                else {
                    const k = Math.floor(s), u = s - k; if (k < 1 || k + 2 >= total) {if (k >= 0 && k < total) {dst[i0 + i] += src[k] * g} continue}
                    const y0 = src[k - 1], y1 = src[k], y2 = src[k + 1], y3 = src[k + 2]
                    dst[i0 + i] += (y1 + .5 * u * (y2 - y0 + u * (2 * y0 - 5 * y1 + 4 * y2 - y3 + u * (3 * (y1 - y2) + y3 - y0)))) * g
                }
            }
        }
    }
    cut(v) {
        const sr = this.sr; v.stereo = false
        v.clips = v.o.clips.map(c => {
            const planes = this.tracks.get(c.src), total = planes?.[0].length ?? 0, from = Math.round(c.from * sr), at = Math.round(c.at * sr), len = Math.round(c.len * sr)
            if (planes?.length > 1) {v.stereo = true}
            // two milliseconds on any edge that lies inside the recording, so that a cut never clicks
            const fi = Math.max(c.fi * sr, from > 0 ? 96 : 0), fo = Math.max(c.fo * sr, from + len < total - 1 ? 96 : 0)
            return {src: c.src, at, from, len, fi, fo, g: db(c.gain)}
        })
    }
    character(v) {
        const {o, x, texture: T, mean} = v, sr = this.sr, chans = v.mono ? 1 : 2, gain = db(v.ahead.level), desk = this.scene.desk
        // first thing any sound meets: the strip's own amplifier
        if (desk && desk.type !== "Straight wire") {const push = db(o.hot * 26); for (let c = 0; c < chans; c++) {v.pre[c].process(x[c], 0, N, desk, push)}}
        // then the channel strip: filters, EQ, dynamics, and out to its mix bus
        const S = o.strip, bus = S?.bus ? this.busNow?.[S.bus] : null
        if (S && (bus || !flat(S) || v.strip)) {const st = v.strip ??= new Strip(sr), power = st.process(x, chans, N, S, bus); if (bus && !(v.lead > .02 && v.company)) {this.glues.get(S.bus)?.hear(power, st.peak)}}
        // the sound's own amps and pedals, in their order, before it meets the room
        if (o.rig?.chain?.length) {(v.rig ??= new Rig(sr)).process(x, chans, N, o.rig)} else if (v.rig) {v.rig = null}
        if (o.amp && !o.rig?.chain?.some(u => u.on !== false && (u.type === "guitar_amp" || u.type === "bass_amp"))) {
            const pre = 1 + o.drive * o.drive * 26, post = 1.15 / Math.pow(pre, .55)
            for (let c = 0; c < chans; c++) {const b = x[c]; for (let i = 0; i < N; i++) {const s = b[i] * pre + .06 * o.drive; b[i] = (s / (1 + Math.abs(s)) * 1.25) * post}}
        }
        for (const {c: coeff, m} of v.tone) {for (let c = 0; c < chans; c++) {m[c].process(coeff, x[c], x[c], 0, N)}}
        if (!o.fx?.off && (v.ahead.cut > 20 || v.ahead.top < 20000 || v.fx?.sift)) {(v.fx ??= new Effects(sr)).sieve(x, chans, v.ahead.cut, v.ahead.top)}
        const r = o.rough
        if (o.texture !== "Smooth" && r > 0) {
            const slow = pole(o.texture === "Grain" ? 90 : o.texture === "Liquid" ? 2.6 : 30, sr)
            for (let i = 0; i < N; i++) {
                const n = v.rand()
                T.n1 += (n - T.n1) * slow; T.n2 += (T.n1 - T.n2) * slow
                if (--T.hold <= 0) {T.hold = 60 + Math.abs(n) * sr * .03; T.step = v.rand()}
                for (let c = 0; c < chans; c++) {
                    let s = x[c][i]
                    switch (o.texture) {
                        case "Grain": s *= 1 + T.n1 * r * 9 ; break
                        case "Gravel": s = Math.tanh(s * (1 + r * 3)) * (1 - r * .8 * (T.step > .1 ? 1 : 0)) * .7 + T.step * s * r * .4; break
                        case "Fur": {const a = 1 - r * .72; T.lp[c] += (s - T.lp[c]) * a * a; T.buf[c][T.w & 1023] = T.lp[c]; s = T.lp[c] * .6 + T.buf[c][(T.w - 311) & 1023] * .3 * r + T.buf[c][(T.w - 797) & 1023] * .3 * r; break}
                        case "Liquid": {T.buf[c][T.w & 1023] = s; const d = clamp(430 + T.n2 * 5200 * r, 2, 1000), k = Math.floor(d), u = d - k; s = T.buf[c][(T.w - k) & 1023] * (1 - u) + T.buf[c][(T.w - k - 1) & 1023] * u; break}
                        case "Rust": {const y = s * (1 + r * 14); s = (Math.tanh(y) + .35 * r * Math.abs(Math.tanh(y * 1.7))) / (1 + r * 3.4); const d = s - T.lp[c]; T.lp[c] += d * .004; s = d; break}
                        case "Frost": {T.lp[c] += (s - T.lp[c]) * .35; const h = s - T.lp[c]; s += h * r * 1.2 * (1 + T.step * 1.6); break}
                    }
                    x[c][i] = s
                }
                T.w++
            }
        }
        // spring, door and shove: the sound's own force moves things
        let sum = 0, top = 0
        for (let c = 0; c < chans; c++) {const b = x[c]; for (let i = 0; i < N; i++) {const s = b[i] *= gain; sum += s * s; const a = Math.abs(s); if (a > top) {top = a}}}
        const now = Math.sqrt(sum / (N * chans)), dt = N / sr
        const rise = 1 - Math.exp(-dt / (.002 + o.weight * .045)), fall = 1 - Math.exp(-dt / (.05 + o.weight * .6)), force = Math.max(now * 1.3, top * .5)
        v.env += (force - v.env) * (force > v.env ? rise : fall)
        const early = v.lead > .02 && !!v.company; if (!early) {v.top = Math.max(v.top ?? 0, top); v.level += (now - v.level) * (now > v.level ? .5 : .06); v.peak = Math.max(top, v.peak * .97)}
        const fx = o.fx ?? NONE, bare = fx.off, spring = bare ? 0 : o.spring; let want = 0
        if (spring > 0) {const over = 20 * Math.log10(v.env + 1e-6) + 12 + spring * 24; if (over > 0) {want = over * (1 - 1 / (1 + spring * 9))}}
        // a mass on a spring: light ones snap, heavy ones lean and overshoot a little
        const k = 1 / Math.pow(.006 + o.weight * .05, 2), sub = 4, h = dt / sub
        for (let i = 0; i < sub; i++) {v.vel += (k * (want - v.gr) - 1.5 * Math.sqrt(k) * v.vel) * h; v.gr += v.vel * h}
        if (!(v.gr > -6 && v.gr < 60)) {v.gr = want; v.vel = 0}
        const bully = o.shovedBy && !bare ? this.voices.get(o.shovedBy) : null, hit = bully ? clamp(bully.lastForce * 3.2) * o.shove * 24 : 0
        v.push += (hit - v.push) * (hit > v.push ? .5 : .025)
        if (o.door > 0 && !bare) {
            const open = 20 * Math.log10(force + 1e-6) > -54 + o.door * 42 ? 1 : 0
            v.gate += (open - v.gate) * (open ? .7 : .03)
        } else {v.gate = 1}
        v.lastForce = v.active ? force : 0
        const target = db(-v.gr - (early ? 0 : v.push) + spring * 8) * (.02 + .98 * v.gate), was = v.dyn ?? target
        const dg = (target - was) / N
        for (let c = 0; c < chans; c++) {const b = x[c]; let g = was; for (let i = 0; i < N; i++) {g += dg; b[i] *= g}}
        // then the ordinary effects, if any are on
        const E = v.fx ??= new Effects(sr); E.essDb = E.limitDb = 0; if (bare) {E.pressDb.length = 0}
        if (!bare) {
            if (fx.press?.length) {E.squeeze(x, chans, fx.press)} else {E.pressDb.length = 0}
            if (fx.ess > 0) {E.hiss(x, chans, fx.ess)} else {E.ess = 1}
            if (fx.limit < 0) {E.limit(x, chans, db(fx.limit))} else if (E.g < 1 || E.need < 1) {E.g = E.need = 1}
            if (fx.echo > 0 || E.wet > 1e-4) {E.echo(x, chans, fx.echo, fx.beat * 60 / (this.scene.bpm || 120), fx.again)}
        }
        if (o.troupe && v.company) {
            const K = v.company, was = K.held ?? 1, now = this.heard || v.synth?.sounding || v.idle < 400 && v.synth || !early ? early ? db(-v.push) : 1 : 0; K.held = was + clamp(now - was, -.12, .12); K.hear(x, chans); K.hold(x, chans, v.lead, K.held, o.troupe.only)
            if (early) {let e = 0, m = 0; for (let c = 0; c < chans; c++) {for (let i = 0; i < N; i++) {const s = Math.abs(x[c][i]); e += s * s; if (s > m) {m = s}}} e = Math.sqrt(e / N / chans); v.top = Math.max(v.top ?? 0, m); v.level += (e - v.level) * (e > v.level ? .5 : .06); v.peak = Math.max(m, v.peak * .97)}
        }
        let left = 0; for (let c = 0; c < chans; c++) {for (let i = 0; i < N; i += 2) {const s = Math.abs(x[c][i]); if (s > left) {left = s}}} v.out = Math.max(v.out ?? 0, left); v.caught = Math.max(v.caught ?? 0, E.limitDb); v.hushed = Math.max(v.hushed ?? 0, E.essDb)
        const a = pole(SPLIT, sr), sp = v.split
        for (let c = 0; c < chans; c++) {
            const b = x[c], lo = v.lines[c * 2], hi = v.lines[c * 2 + 1]
            let l1 = sp[c], l2 = sp[c + 2]
            for (let i = 0; i < N; i++) {
                const s = b[i]
                l1 += (s - l1) * a; l2 += (l1 - l2) * a
                const at = (v.w + i) & MASK
                lo[at] = l2; hi[at] = s - l2
            }
            sp[c] = l1 + 1e-20; sp[c + 2] = l2 + 1e-20
        }
        // the walls hear one voice, not two
        if (chans === 2) {const [l0, h0, l1, h1, l2, h2] = v.lines; for (let i = 0; i < N; i++) {const at = (v.w + i) & MASK; l2[at] = (l0[at] + l1[at]) * .6; h2[at] = (h0[at] + h1[at]) * .6}}
        v.dyn = target
    }
    // geometry once per block, then straight-line ramps
    aim(v, t, poses) {
        const {o, pts} = v, mean = v.mean * v.pose.grow, sr = this.sr, c = this.space.c, e = this.earNow, S = this.scene, B = this.basis
        const pose = v.pose, q = pose.rot, f = rotate(q, 0, 0, 1, [0, 0, 0]), P = [0, 0, 0], gains = {low: 1, high: 1}
        const G = v.pose.grow, half = [o.size[0] / 2 * G, o.size[1] / 2 * G, o.size[2] / 2 * G], s = mean / 2, body = 2 * (1 + s)
        const beam = clamp(o.focus + (o.amp ? .35 : 0) + (o.shape === "Horn" ? .25 : 0)), power = 1 + beam * 2.2, big = clamp(mean / 1.2)
        const share = body * Math.pow(pts.length, -.58), airCut = S.air * S.air * 1.6
        const facing = (dx, dy, dz, d) => {
            const k = .5 + .5 * (f[0] * dx + f[1] * dy + f[2] * dz) / d
            gains.high *= 1 - beam * (1 - Math.max(.015, Math.pow(k, power))) - (1 - beam) * .28 * (1 - k)
            gains.low *= 1 - (.12 + .5 * big * beam) * beam * (1 - k)
        }
        const cutoff = (path, d) => {const hz = Math.min(this.space.cap ?? 20000, 20000 / (1 + d * airCut)); path.aTo = hz > 17500 ? 1 : pole(hz, sr)}
        const place = (path, dx, dy, dz, d, delay, gain, order) => {
            harmonics(B, dx, dy, dz, gain, path.to, 0, order); path.dead = false
            path.lowTo = gains.low; path.highTo = gains.high
            path.delayTo = clamp(delay * sr, 1, LINE - N * 2 - 4)
            if (!path.on) {path.on = true; path.delay = path.delayTo; path.low = path.lowTo; path.high = path.highTo; path.a = path.aTo; path.lp = 0; path.g.fill(0)}
        }
        const run = o.run * o.run * Math.min(1.1, (.25 + (o.size[0] + o.size[1] + o.size[2]) * G) / 34)
        for (let i = 0; i < MAXP; i++) {
            const path = v.points[i]
            if (i >= pts.length || o.swarm) {path.to.fill(0); path.dead = true; continue}
            path.dead = false
            const [x, y, z, height, side, along] = pts[i]
            rotate(q, x * half[0], y * half[1], z * half[2], P)
            const ax = pose.pos[0] + P[0], ay = pose.pos[1] + P[1], az = pose.pos[2] + P[2], dx = ax - e[0], dy = ay - e[1], dz = az - e[2]
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4
            gains.low = gains.high = 1
            // the body speaks highs from its crown and lows from its feet, the more so the larger it is
            const tilt = height * clamp(mean * 1.6, 0, .85)
            gains.high *= 1 + tilt; gains.low *= 1 - tilt
            facing(-dx, -dy, -dz, d)
            this.block(o, poses, ax, ay, az, e[0], e[1], e[2], gains)
            if (i === 0) {v.clear = Math.min(1, gains.high * 1.4 / Math.max(.02, 1 + tilt))}
            // close to your ear the lows swell
            gains.low *= 1 + .5 * clamp((.5 - d) * 2)
            path.side = side
            cutoff(path, d)
            place(path, dx, dy, dz, d, d / c + along * run + .0004, share / (d + .35 + s), 3)
        }
        if (o.swarm) {const dx = pose.pos[0] - e[0], dy = pose.pos[1] - e[1], dz = pose.pos[2] - e[2]; gains.low = gains.high = 1; this.block(o, poses, pose.pos[0], pose.pos[1], pose.pos[2], e[0], e[1], e[2], gains); v.clear = Math.min(1, gains.high * 1.4); (v.swarm ??= new Swarm(sr)).aim(o, pose, t, N / sr, e, B, Math.hypot(dx, dy, dz), c, gains, v.mono ? 1 : 2, this.apart?.kept.get(o.id))} else if (v.swarm) {v.swarm.fade()}
        const R = this.room, soft = this.space.soft, give = 1 - S.softness, src = pose.pos, off = 1 - S.softness * .5
        const refl = (path, x, y, z, low, high, nx, ny, nz, open = true) => {
            const dx = x - e[0], dy = y - e[1], dz = z - e[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-3
            gains.low = low; gains.high = high
            if (S.props.length && open) {path.shade ??= {low: 1, high: 1}; if ((this.turn + path.n) % 4 === 0) {this.bounceShade(o, poses, src, e, x, y, z, nx, ny, nz, path.shade)} gains.low *= path.shade.low; gains.high *= path.shade.high}
            // it leaves the object toward the wall, so mirror the ray back before asking which way the object faces
            let tx = -dx, ty = -dy, tz = -dz
            const along = 2 * (tx * nx + ty * ny + tz * nz); tx -= along * nx; ty -= along * ny; tz -= along * nz
            facing(tx, ty, tz, d)
            cutoff(path, d)
            place(path, dx, dy, dz, d, d / c, body / (d + .35 + s) * (S.answer * 1.6), 1)
        }
        const w = v.bounces, kill = path => {path.to.fill(0); path.dead = true}
        const lo = (1 - soft[0]) * (.5 + give), hi = (1 - soft[1]) * (.35 + give * 1.3) * off
        const far = R.open ? 3.5 : .8, wl = Math.min(.95, lo) * far, wh = Math.min(.95, hi) * far
        const walls = !R.floorOnly && S.answer > .01, tall = walls && !R.open
        src[1] > R.y0 && S.answer > .01 && !this.space.dry ? refl(w[0], src[0], 2 * R.y0 - src[1], src[2], wl * (.8 / far), wh * (.8 / far), 0, 1, 0) : kill(w[0])
        tall && src[1] < R.y1 ? refl(w[1], src[0], 2 * R.y1 - src[1], src[2], wl, wh, 0, 1, 0) : kill(w[1])
        walls && src[0] > R.x0 ? refl(w[2], 2 * R.x0 - src[0], src[1], src[2], wl, wh, 1, 0, 0) : kill(w[2])
        walls && src[0] < R.x1 ? refl(w[3], 2 * R.x1 - src[0], src[1], src[2], wl, wh, 1, 0, 0) : kill(w[3])
        walls && src[2] > R.z0 ? refl(w[4], src[0], src[1], 2 * R.z0 - src[2], wl, wh, 0, 0, 1) : kill(w[4])
        walls && src[2] < R.z1 ? refl(w[5], src[0], src[1], 2 * R.z1 - src[2], wl, wh, 0, 0, 1) : kill(w[5])
        let used = 6
        for (let k = 0; k < S.props.length && used < 8; k++) {
            const image = this.touches(S.props[k], o) ? mirror(S.props[k], poses[k], src, e) : null
            if (image) {
                const boost = S.props[k].type === "Cliff face" ? 4.5 * (S.props[k].loud ?? 1) : 1, nrm = rotate(poses[k].rot, 0, 0, 1, [0, 0, 0]), keep = S.answer
                S.answer = .62; refl(w[used++], image.pos[0], image.pos[1], image.pos[2], image.gain * boost, (image.high ?? image.gain * .9) * boost, nrm[0], nrm[1], nrm[2], false); S.answer = keep
            }
        }
        while (used < 8) {kill(w[used++])}
        // the room hears the object whichever way it turns; a small object outside the room is heard less
        const outside = R.open ? 1 : clamp(1.6 - Math.max(R.x0 - src[0], src[0] - R.x1, R.z0 - src[2], src[2] - R.z1, src[1] - R.y1, 0) * .12, .1, 1)
        // a sound sunk in a hush gives the room nothing either
        let loud = outside * Math.min(2.4, body * .5)
        for (let k = 0; k < S.props.length; k++) {const p = S.props[k]; if (PROPS[p.type].kind === "hush" && this.touches(p, o)) {const {depth} = inside(p, poses[k], src); if (depth > 0) {loud *= Math.exp(-p.density * 6 * depth / (Math.cbrt(p.size[0] * p.size[1] * p.size[2]) / 2))}}}
        // which rooms does it wake? The one it is in, and through doorways a little of the others
        let inMain = 1
        for (const q of this.rooms) {
            const {blend} = inside(q.p, poses[q.i], src), door = q.door, d = Math.hypot(src[0] - door[0], src[1] - door[1], src[2] - door[2])
            const want = loud * (blend + (1 - blend) * q.gap * .4 * q.mouth / (d + q.mouth)); inMain *= 1 - blend * (1 - q.gap * .4)
            q.sends ??= new Map(); const s = q.sends.get(o.id) ?? {now: 0, to: 0}; s.to = want; q.sends.set(o.id, s)
        }
        v.sendTo = loud * inMain
        this.detour(v, src, e, {body, s, c, cutoff, place, facing, gains, kill})
        if (o.troupe && v.company) {v.company.aim(o, pose, e, B, harmonics, body * Math.pow(pts.length, .3) / (Math.hypot(src[0] - e[0], src[1] - e[1], src[2] - e[2]) + .35 + s), S.props.length ? at => {const g = {low: 1, high: 1}; this.block(o, poses, at[0], at[1], at[2], e[0], e[1], e[2], g); return g} : null)}
        v.now = pose; v.at = Math.hypot(src[0] - e[0], src[1] - e[1], src[2] - e[2])
    }
    touches(p, o) {return !p.only?.length || p.only.includes(o.id)}
    block(o, poses, ax, ay, az, bx, by, bz, gains) {const list = this.scene.props; for (let k = 0; k < list.length; k++) {if (this.touches(list[k], o)) {obstruct(list[k], poses[k], ax, ay, az, bx, by, bz, gains)}}}
    // a bounce off the big room's wall is stopped by whatever stands on either leg of it
    bounceShade(o, poses, s, e, x, y, z, nx, ny, nz, out) {
        const a = (s[0] * nx + s[1] * ny + s[2] * nz), b = (x * nx + y * ny + z * nz), wall = (a + b) / 2, l = e[0] * nx + e[1] * ny + e[2] * nz, u = clamp((wall - l) / ((b - l) || 1e-6)), hx = e[0] + (x - e[0]) * u, hy = e[1] + (y - e[1]) * u, hz = e[2] + (z - e[2]) * u
        out.low = out.high = 1; this.block(o, poses, s[0], s[1], s[2], hx, hy, hz, out); this.block(o, poses, hx, hy, hz, e[0], e[1], e[2], out)
    }
    // the ways round: past the ends of walls, through doorways, over the top, and down speaking tubes
    detour(v, src, e, {body, s, c, cutoff, place, facing, gains, kill}) {
        const {o} = v, S = this.scene, path = v.ways[0]
        if ((this.turn + v.n) % 6 === 0 || v.found === undefined) {const own = S.props.some(p => p.only?.length); v.found = this.walls.length ? route(own ? chart(wallsOf(S.props, this.poses, o.id)) : this.map, src, e) : null}
        const f = v.found
        const go = (path, x, y, z, length, low, high, strength) => {
            const dx = x - e[0], dy = y - e[1], dz = z - e[2], d = Math.hypot(dx, dy, dz) + 1e-3; gains.low = low; gains.high = high; cutoff(path, length)
            place(path, dx, dy, dz, d, length / c + .0006, body / (length + .35 + s) * strength, 3)
            for (let k = 0; k < CH; k++) {path.to[k] = path.g[k] + (path.to[k] - path.g[k]) * .12} path.lowTo = path.low + (path.lowTo - path.low) * .12; path.highTo = path.high + (path.highTo - path.high) * .12
        }
        const fade = path => {for (let k = 0; k < CH; k++) {path.to[k] = path.g[k] * .88; if (Math.abs(path.to[k]) < 1e-5) {path.to[k] = 0}} if (path.to[0] === 0) {kill(path)}}
        if (f) {
            const last = f.points.at(-1), first = f.points[0], tx = first[0] - src[0], ty = first[1] - src[1], tz = first[2] - src[2]; gains.low = gains.high = 1; facing(tx, ty, tz, Math.hypot(tx, ty, tz) + 1e-3)
            go(path, ...last, f.length, f.low * gains.low, f.high * gains.high, 1 - Math.min(1, v.clear) * .9)
        } else if (path.on) {fade(path)}
        let used = 1
        for (const t of this.tubes) {
            if (used > 2) {break} if (!this.touches(t.a, o)) {continue}
            for (const [m, n] of [[t.pa, t.pb], [t.pb, t.pa]]) {
                if (used > 2) {break}
                const reach = t.a.size[0] * 1.6 + .5, d = Math.hypot(src[0] - m[0], src[1] - m[1], src[2] - m[2]), catching = Math.max(0, 1 / (1 + (d / reach) ** 2) - .04) * t.a.density
                const way = v.ways[used]; if (catching < .02) {continue}
                const out = Math.hypot(n[0] - e[0], n[1] - e[1], n[2] - e[2]), through = {low: .45, high: .8}; this.block(o, this.poses, n[0], n[1], n[2], e[0], e[1], e[2], through)
                // a tube keeps its strength inside, however long; it only spreads once it is out
                const run = d + t.length; go(way, ...n, out + .3, through.low, through.high, catching * 1.5); way.delayTo = clamp((run + out) / c * this.sr, 1, LINE - N * 2 - 4); used++
            }
        }
        for (; used < 3; used++) {if (v.ways[used].on) {fade(v.ways[used])}}
    }
    // once a block: where the doorways are, what the ear is inside, and the floor plan of the walls
    survey(poses) {
        const S = this.scene, e = this.earNow; this.poses = poses; this.turn++
        if (!this.mapped || (this.alive && this.turn % 12 === 0)) {this.mapped = true; this.walls = wallsOf(S.props, poses, null); this.map = chart(this.walls)}
        this.tubes = []; S.props.forEach((p, i) => {if (PROPS[p.type].kind !== "tube" || !p.lead) {return} const k = S.props.findIndex(q => q.id === p.mate); if (k >= 0) {const pa = poses[i].pos, pb = poses[k].pos; this.tubes.push({a: p, pa, pb, length: Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2])})}})
        let main = 1, dir = null
        for (const q of this.rooms) {
            const pose = poses[q.i], T = q.tail; q.door = q.gap > .97 && q.p.density < .1 ? pose.pos : doorOf(q.p, pose, e)
            const {blend} = inside(q.p, pose, e), dx = q.door[0] - e[0], dy = q.door[1] - e[1], dz = q.door[2] - e[2], d = Math.hypot(dx, dy, dz) + 1e-3, g = {low: 1, high: 1}
            if (blend < 1) {const k = 1 - Math.min(.5, .3 / d); S.props.forEach((p, i) => {if (i !== q.i && !p.only?.length) {obstruct(p, poses[i], e[0] + dx * k, e[1] + dy * k, e[2] + dz * k, e[0], e[1], e[2], g)}})}
            // a horn's echo leaves by the mouth: strong in front of it, faint behind
            let beam = 1; if (q.p.shape === "Cone") {const m = rotate(pose.rot, 0, 0, 1, [0, 0, 0]), c = -(m[0] * dx + m[1] * dy + m[2] * dz) / d; beam = 1 + (.3 + 1.5 * clamp(c * .5 + .5) ** 2 - 1) * q.p.density}
            T.around = blend; T.dir = [dx / d, dy / d, dz / d]
            T.wetTo = q.wet * (blend + (1 - blend) * q.gap * beam * q.mouth / (d * .7 + q.mouth) * (.4 * g.low + .6 * g.high))
            if (blend > 0) {main *= 1 - blend * (1 - q.gap * .5); if (blend > .5) {dir = T.dir}}
        }
        this.main.wetTo = this.wetMain * main; this.main.around = dir ? main : 1; if (dir) {this.main.dir = dir}
    }
    emit(v, path, out, chans, lo, hi) {
        const p = this.p, w = v.w
        // a fader on the desk moves the sound nearer or further, but is heard as level only: while it rides, the time sound takes
        // to arrive catches up too slowly to bend the pitch (no Doppler), and goes back to gliding freely a few seconds after
        const lim = this.riding(v.o) ? .0015 : .6, dStep = clamp((path.delayTo - path.delay) * .06 / N, -lim, lim)
        let gl = path.low, gh = path.high, lp = path.lp, d = path.delay, a = path.a
        const sl = (path.lowTo - gl) / N, sh = (path.highTo - gh) / N, sa = (path.aTo - a) / N
        const open = a >= .999 && path.aTo >= .999, from = w - d + LINE, first = from | 0, part = from - first
        if (dStep < 1e-6 && dStep > -1e-6) {
            // nothing is moving: one fraction for the whole block
            const rest = 1 - part
            for (let i = 0; i < N; i++) {
                const i0 = (first + i) & MASK, i1 = (i0 + 1) & MASK
                p[i] = (lo[i0] * rest + lo[i1] * part) * gl + (hi[i0] * rest + hi[i1] * part) * gh
                gl += sl; gh += sh
            }
        } else {
            for (let i = 0; i < N; i++) {
                const pos = part + i - dStep * i, k = pos | 0, u = pos - k, i0 = (first + k) & MASK, i1 = (i0 + 1) & MASK
                p[i] = (lo[i0] + (lo[i1] - lo[i0]) * u) * gl + (hi[i0] + (hi[i1] - hi[i0]) * u) * gh
                gl += sl; gh += sh
            }
            d += dStep * N
        }
        if (open) {lp = p[N - 1]}
        else {for (let i = 0; i < N; i++) {lp += (p[i] - lp) * a; p[i] = lp; a += sa}}
        path.low = path.lowTo; path.high = path.highTo; path.lp = lp + 1e-20; path.delay = d; path.a = path.aTo
        for (let c = 0; c < chans; c++) {
            let g = path.g[c]
            const s = (path.to[c] - g) / N, o = out[c]
            if (s < 1e-9 && s > -1e-9) {if (g !== 0) {for (let i = 0; i < N; i++) {o[i] += p[i] * g}} continue}
            for (let i = 0; i < N; i++) {g += s; o[i] += p[i] * g}
            path.g[c] = path.to[c]
        }
    }
    // The sound must never be lost. Whatever goes wrong in a block, only the sound that caused it is started afresh, and the rest carry on.
    process(_, outputs) {
        const out = outputs[0]; if (!this.scene || out.length < CH) {return true}
        if (this.offline) {return this.block16(out)}
        const t0 = Date.now(); this.turnOf = null
        try {this.block16(out)} catch (error) {this.quell(out); this.tell("stumble", error); this.turnOf ? this.afresh(this.turnOf) : this.renew(); if (this.playing) {this.frame += N}}
        let e = 0; for (let c = 0; c < CH; c++) {const b = out[c]; for (let i = 0; i < N; i++) {e += Math.abs(b[i])}}
        if (!(e < 1e6)) {this.quell(out); this.tell("overflow"); this.renew()}
        // how much of its time the engine needs, once a second. Too much, and it eases off before it stumbles
        this.busy = (this.busy ?? 0) + Date.now() - t0; if ((this.beat = (this.beat ?? 0) + 1) * N >= this.sr) {this.load = this.busy / 1000 / (this.beat * N / this.sr); this.busy = this.beat = 0; this.hot = this.load > .72 ? (this.hot ?? 0) + 1 : 0; if (this.hot >= 2 && (this.eco || 0) < 2) {this.eco = (+this.eco || 0) + 1; this.hot = 0; this.port.postMessage({type: "eased", level: this.eco})}}
        return true
    }
    quell(out) {for (const b of out) {b.fill(0)}}
    tell(why, error) {this.falls = (this.falls ?? 0) + 1; if (this.falls < 40 && !this.offline) {this.port.postMessage({type: "healed", why, who: this.turnOf, error: error ? String(error.stack ?? error).slice(0, 500) : null})}}
    afresh(id) {this.voices.delete(id); for (const q of this.rooms) {q.sends?.delete(id)} this.setScene(this.scene); const v = this.voices.get(id); if (v) {const again = this.sick?.get(id) ?? 0; (this.sick ??= new Map()).set(id, again + 1); v.bench = Math.min(1500, 4 << Math.min(9, again))}}
    renew() {this.voices.clear(); this.pockets.clear(); this.main = new Tail(this.sr); this.earNow = [...this.ear]; this.setScene(this.scene)}
    block16(out) {
        (this.clouds ??= []).length = 0
        const t = this.frame / this.sr, {a, b} = this.main
        a.fill(0); b.fill(0); for (const {tail} of this.rooms) {tail.a.fill(0); tail.b.fill(0)}
        for (let k = 0; k < 3; k++) {this.earNow[k] += (this.ear[k] - this.earNow[k]) * .15}
        const poses = this.scene.props.map(p => propPose(p, t))
        // the mix buses: each one heard its members last block, and now sends one gain back to all of them
        const G = this.glues ??= new Map(); this.busNow = {}
        for (const bus of this.scene.buses ?? []) {const g = G.get(bus.name) ?? new BusGlue(this.sr); G.set(bus.name, g); this.busNow[bus.name] = g.settle(bus, N)}
        this.survey(poses); const scope = this.scope; if (scope) {scope.buf.fill(0, scope.at, scope.at + N)}
        // while you listen the page works this out and sends it (kept); in a print it is done here:
        // room is found for the specks a dozen times a second at most, and only when something has changed
        if (this.offline && this.scene.objects.some(o => o.swarm)) {if (!this.apart || (this.turn & 31) === 0) {(this.apart ??= new Apart()).update(this.scene.objects, o => objectPose(o, t), this.scene.apart !== false)}}
        for (const [id, v] of this.voices) {
            if (v.bench > 0) {v.bench--; continue} this.turnOf = id
            if (v.prime && this.playing && v.company) {v.sizeLines(v.stereo); this.rehearse(v)}
            v.pose = objectPose(v.o, t); v.ahead = v.lead > .02 ? objectPose(v.o, t + v.lead) : v.pose
            this.source(v)
            if (v.lines.length === 0) {if (v.gone) {this.voices.delete(id)} continue}
            v.idle = v.active ? 0 : (v.idle ?? 0) + 1
            // keep going until everything already in flight has landed
            if (v.idle > LINE / N * (v.o.troupe ? 9 : v.o.fx?.echo > 0 ? 8 : 1)) {if (v.gone) {this.voices.delete(id)} v.level = 0; v.gr *= .9; v.push *= .9; continue}
            const ring = this.watch ? v.ring ??= [new Float32Array(SIZE), new Float32Array(SIZE)] : null
            if (ring) {v.ringAt ??= 0; const b = ring[0], [x0, x1] = v.x, at = v.ringAt; if (v.mono) {b.set(x0, at)} else {for (let i = 0; i < N; i++) {b[at + i] = (x0[i] + x1[i]) * .5}}}
            this.character(v)
            // a broken number would echo round the filters for ever, so it stops here
            if (!this.offline) {let e = v.env + v.dyn; for (let c = 0; c < (v.mono ? 1 : 2); c++) {const b = v.x[c]; for (let i = 0; i < N; i++) {e += Math.abs(b[i])}} if (!(e < 1e5)) {this.tell("sound"); this.afresh(id); continue}}
            this.aim(v, t, poses)
            const stereo = !v.mono
            if (ring) {const b = ring[1], lo = v.lines[stereo ? 4 : 0], hi = v.lines[stereo ? 5 : 1], at = v.ringAt; for (let i = 0; i < N; i++) {const k = v.w + i & MASK; b[at + i] = lo[k] + hi[k]} v.ringAt = at + N & SIZE - 1}
            if (scope && scope.id === id) {const lo = v.lines[stereo ? 4 : 0], hi = v.lines[stereo ? 5 : 1]; for (let i = 0; i < N; i++) {const k = v.w + i & MASK; scope.buf[scope.at + i] = lo[k] + hi[k]}}
            // left of the body speaks the left channel, right the right, the middle speaks both
            const L = v.lines, m0 = stereo ? L[4] : L[0], m1 = stereo ? L[5] : L[1]
            // a body with breadth is already blurred by its own size, so it needs less angular detail than a point
            const chans = v.pts.length > 1 ? (this.eco ? 4 : 9) : (this.eco > 1 ? 4 : this.eco ? 9 : CH)
            // for an Atmos master: each single sound alone on a channel of its own, straight from where it stands
            if (this.scene.split) {const k = v.o.slot; if (k !== undefined) {const dst = [out[k]]; for (const path of v.points) {if (!path.on) {continue} const from = stereo && Math.abs(path.side) > .2 ? path.side < 0 ? 0 : 2 : -1; this.emit(v, path, dst, 1, from < 0 ? m0 : L[from], from < 0 ? m1 : L[from + 1]); if (path.dead) {path.on = false}}} v.w = (v.w + N) & MASK; continue}
            if (!v.o.ghost) {for (const path of v.points) {
                if (!path.on) {continue}
                const from = stereo && Math.abs(path.side) > .2 ? path.side < 0 ? 0 : 2 : -1
                this.emit(v, path, out, chans, from < 0 ? m0 : L[from], from < 0 ? m1 : L[from + 1])
                if (path.dead) {path.on = false}
            }}
            if (v.swarm) {v.swarm.run(v, out, stereo ? 2 : 1, this.eco > 1 ? 4 : this.eco ? 9 : CH); if (v.swarm) {this.clouds.push(v.swarm)}}
            if (v.company) {
                const K = v.company, w = v.o.troupe; if (!w) {if ((K.gate -= .12) <= 0) {v.company = null}} else {
                    const rt = TROUPES[w.kind].hall ?? 1.9; if (w.hall > .01) {K.tail ??= new Tail(this.sr); if (K.tail.key !== w.kind + w.spread) {K.tail.key = w.kind + w.spread; K.tail.tune(clamp(.02 * Math.sqrt(rt) * w.spread, .008, .08), rt * Math.pow(w.spread, .7), rt > 4 ? 5000 : 7500)}} if (K.tail) {K.tail.a.fill(0); K.tail.b.fill(0); K.tail.wetTo = w.hall * w.hall * 3.2 * K.tail.norm}
                    K.run(v.o, t, this.playing || !!v.synth || v.lead <= .02, out, a, b, v.sendTo, K.tail); if (K.tail) {K.tail.run(out, this.basis)}
                }
            }
            for (const path of v.bounces) {if (path.on) {this.emit(v, path, out, 4, m0, m1); if (path.dead) {path.on = false}}}
            for (const path of v.ways) {if (path.on) {this.emit(v, path, out, this.eco ? 4 : 9, m0, m1); if (path.dead) {path.on = false}}}
            for (const q of this.rooms) {
                const s = q.sends?.get(id); if (!s || (s.to < 1e-4 && s.now < 1e-4)) {continue}
                const A = q.tail.a, B = q.tail.b, lo1 = stereo ? L[2] : L[0], hi1 = stereo ? L[3] : L[1], step = (s.to - s.now) / N; let k = s.now
                for (let i = 0; i < N; i++) {const at = (v.w + i) & MASK; k += step; A[i] += (L[0][at] + L[1][at]) * k; B[i] += (lo1[at] + hi1[at]) * k} s.now = s.to
            }
            const lo = v.lines[0], hi = v.lines[1], lo1 = stereo ? v.lines[2] : lo, hi1 = stereo ? v.lines[3] : hi, ds = (v.sendTo - v.send) / N
            let g = v.send
            for (let i = 0; i < N; i++) {const at = (v.w + i) & MASK; g += ds; a[i] += (lo[at] + hi[at]) * g; b[i] += (lo1[at] + hi1[at]) * g}
            v.send = v.sendTo; v.w = (v.w + N) & MASK
        }
        this.turnOf = null; if (this.clouds.length) {(this.turns ??= new Turns()).settle(this.clouds, !!this.scene.clear && this.clouds.length > 1, N / this.sr)}
        // pockets first: what spills out of their doorways wakes the big room in its turn
        for (const q of this.rooms) {
            q.tail.run(out, this.basis); const spill = q.gap * .3 * q.tail.norm, T = q.tail.out; for (let i = 0; i < N; i++) {a[i] += T[i] * spill; b[i] -= T[i] * spill}
        }
        this.main.run(out, this.basis)
        if (scope) {if (scope.id === "*") {scope.buf.set(out[0].subarray(0, N), scope.at)} scope.at += N; if (scope.at === 1024) {scope.at = 0; if (this.playing) {const x = scope.buf.slice(); this.port.postMessage({type: "scope", x}, [x.buffer])}}}
        if (this.scrub && !this.playing) {
            // the tape catches up with where it is being pulled to, as reels do: fast when far behind, coasting to a stop
            const err = this.target - this.frame, want = clamp(err / (this.sr * .07), -4, 4); this.rate += (want - this.rate) * .45
            if (Math.abs(err) < 2 && Math.abs(this.rate) < .02) {this.rate = 0} this.frame = Math.max(0, this.frame + this.rate * N)
        }
        if (this.playing) {
            this.frame += N
            if (this.loop && this.frame >= this.to && this.frame - N < this.to) {this.frame = this.from + (this.frame - this.to) % Math.max(N, this.to - this.from)}
            else if (!this.offline && this.frame >= Math.max(this.length, this.loop ? this.to : 0)) {
                if (this.loop) {this.frame = this.from} else {this.playing = false; this.frame = 0; this.port.postMessage({type: "ended"})}}
        }
        // one look at one sound every few blocks, so watching costs next to nothing
        if (this.study && this.playing && ++this.glance % 2 === 0) {
            this.lens ??= new Lens(this.sr, pole(SPLIT, this.sr)); const all = [...this.voices.values()], v = all[(this.glance >> 1) % all.length]
            if (v) {const s = this.study[v.o.id] ??= {n: 0, p: new Float64Array(BANDS)}; s.n++; if (v.ring && v.idle < 40) {const x = this.lens.look(v, this.basis); for (let b = 0; b < BANDS; b++) {s.p[b] += x[BANDS * 2 + b] + x[BANDS * 3 + b]}}}
        } else if (!this.study && this.watch && this.playing && ++this.glance % (this.eco ? 9 : 6) === 0) {
            const seen = [...this.voices.values()].filter(v => v.ring && v.idle < 40); this.lens ??= new Lens(this.sr, pole(SPLIT, this.sr))
            if (seen.length) {const main = this.focus && (this.flip = !this.flip) ? seen.find(q => q.o.id === this.focus) : null, v = main ?? seen[this.nextLook = ((this.nextLook ?? 0) + 1) % seen.length]; (this.looks ??= {})[v.o.id] = this.lens.look(v, this.basis)}
        }
        if (this.study && !this.told && this.frame >= this.length - N * 2) {this.told = true; this.port.postMessage({type: "study", heard: Object.fromEntries(Object.entries(this.study).map(([id, s]) => [id, Array.from(s.p, v => v / Math.max(1, s.n))]))})}
        if (this.offline) {if (++this.blocks % 750 === 0) {this.port.postMessage({type: "progress", seconds: this.frame / this.sr})}}
        else if (++this.tick % 10 === 0) {
            const voices = {}
            for (const [id, v] of this.voices) {const sm = v.strip?.meter; voices[id] = [v.level, v.gr + v.push, v.gate, v.peak, v.gr, v.push, v.top ?? 0, v.out ?? 0, v.caught ?? 0, v.hushed ?? 0, v.fx?.pressDb.map(q => Math.round(q * 10) / 10) ?? [], v.swarm ? Array.from(v.swarm.power, (q, k) => Math.sqrt(q) * v.swarm.duty[k]) : null, v.swarm?.thrown ?? 0, v.o.troupe && v.company ? v.company.heard.map(q => Math.round(q * 1e4) / 1e4) : null, sm ? [sm.in, sm.out, sm.gr, sm.lamp, sm.mem, sm.bus, sm.air ?? 0] : null]; v.top = v.out = v.caught = v.hushed = 0}
            const looks = this.looks; this.looks = null
            this.port.postMessage({type: "state", load: this.load ?? 0, t: this.frame / this.sr, playing: this.playing, voices, looks, rooms: Object.fromEntries(this.rooms.map(q => [q.p.id, q.tail.level]))})
        }
        return true
    }
}
registerProcessor("field", Field)

const NIL = new Float32Array(N), sound = b => {let e = 0; for (let i = 0; i < N; i++) {e += Math.abs(b[i])} return e < 1e6}
// where the strips come together: crosstalk, summing amplifiers, tape
class Glue extends AudioWorkletProcessor {
    constructor({processorOptions: opt = {}}) {super(); this.k = 0; this.gr = 0; this.bus = new Tape(sampleRate); this.desk = opt.desk ?? newDesk(); this.port.onmessage = ({data}) => {this.desk = data}}
    process([input], [out]) {
        if (!input || input.length === 0 || out.length < 2) {return true}
        const A = input[0], B = input[1] ?? A; out[0].set(sound(A) ? A : NIL); out[1].set(sound(B) ? B : NIL)
        try {this.bus.process(out[0], out[1], N, this.desk)} catch {this.bus = new Tape(sampleRate); out[0].fill(0); out[1].fill(0)}
        // the master section: one leveller, compressor or limiter on both sides at once, so the picture holds still
        const M = this.desk.master; if (M) {const dyn = this.dyn ??= new Dynamics(sampleRate); this.gr = dyn.process(out, 2, N, M.kind, M.amount, .5, 4); if (++this.k % 12 === 0) {this.port.postMessage({gr: this.gr, lamp: dyn.lamp})}}
        if (!sound(out[0]) || !sound(out[1])) {this.bus = new Tape(sampleRate); out[0].fill(0); out[1].fill(0)}
        return true
    }
}
registerProcessor("glue", Glue)

// the desk's last stop: openDAW's limiter, so nothing you build can hurt your ears, and the two big meters
class Desk extends AudioWorkletProcessor {
    constructor() {super(); this.bus = new Bus(2); this.limiter = new SimpleLimiter(sampleRate); this.peak = [0, 0]; this.rms = [0, 0]; this.k = 0}
    process([input], [out]) {
        if (!input || input.length === 0) {return true}
        const [L, R] = this.bus.channels()
        const A = input[0], B = input[1] ?? A; L.set(sound(A) ? A : NIL); R.set(sound(B) ? B : NIL)
        this.limiter.replace(this.bus, 0, N); if (!sound(L) || !sound(R)) {this.limiter = new SimpleLimiter(sampleRate); L.fill(0); R.fill(0); this.rms = [0, 0]}
        ;[L, R].forEach((c, k) => {let e = 0; for (let i = 0; i < N; i++) {const s = Math.max(-1, Math.min(1, c[i])); c[i] = s; e += s * s; this.peak[k] = Math.max(this.peak[k], Math.abs(s))} this.rms[k] += (Math.sqrt(e / N) - this.rms[k]) * .02})
        // K-14: an average (RMS) meter over about 300 ms where 0 is 14 dB under full scale, sine-calibrated as AES17 asks.
        // Correlation: +1 both sides the same (mono), 0 unrelated, -1 opposite (it cancels when summed to mono).
        let lr = 0, ll = 0, rr = 0, sq = 0; for (let i = 0; i < N; i++) {const l = L[i], r = R[i]; lr += l * r; ll += l * l; rr += r * r; sq += (l * l + r * r) * .5}
        const a = 1 - Math.exp(-N / sampleRate / .3); this.kp = (this.kp ?? 0) + (sq / N - (this.kp ?? 0)) * a; this.xlr = (this.xlr ?? 0) + (lr / N - (this.xlr ?? 0)) * a; this.xll = (this.xll ?? 0) + (ll / N - (this.xll ?? 0)) * a; this.xrr = (this.xrr ?? 0) + (rr / N - (this.xrr ?? 0)) * a
        out[0].set(L); out[1]?.set(R)
        if (++this.k % 12 === 0) {const k14 = 10 * Math.log10(this.kp + 1e-12) + 3.01 + 14, corr = this.xll * this.xrr > 1e-12 ? this.xlr / Math.sqrt(this.xll * this.xrr) : 1; this.port.postMessage([this.rms[0], this.rms[1], this.peak[0], this.peak[1], k14, corr]); this.peak = [0, 0]}
        return true
    }
}
registerProcessor("desk", Desk)
