// The listening chain: field (16 ambisonic channels) -> head, UHJ or microphone pair -> desk limiter -> ears.
import {HEAD} from "./head.js"
import {WavFile} from "@opendaw/lib-dsp"
import {RING, decoder, alone, path, axml, wrap, Loudness} from "./atmos.js"

export const LISTEN = {
    uhj: {name: "UHJ stereo", say: "for any stereo, with the surround kept inside"},
    binaural: {name: "Headphones", say: "binaural, full sphere, follows your head"},
    ms: {name: "Mid-side", say: "plain stereo with a width control, solid in mono"},
    pair: {name: "Mic pair", say: "plain stereo, two mics at the chair"}
}
export const EXPORTS = {
    uhj: {name: "UHJ stereo", say: "recommended for standard stereo and music releases; a UHJ decoder opens it back into surround", channels: 2},
    atmos: {name: "Dolby Atmos master (ADM)", say: "a 7.1.2 bed and moving objects in one ADM WAV, 48 kHz, 24 bit, at -18 LUFS", channels: 16},
    binaural: {name: "Binaural stereo", say: "for headphones, height and depth intact", channels: 2},
    ms: {name: "Mid-side stereo", say: "plain two-channel with a width control; in mono the sides vanish and the middle is untouched", channels: 2},
    pair: {name: "Mic pair stereo", say: "plain two-channel", channels: 2},
    foa: {name: "Ambisonic, 4 channels", say: "first order, AmbiX (ACN, SN3D)", channels: 4},
    toa: {name: "Ambisonic, 16 channels", say: "third order, AmbiX (ACN, SN3D)", channels: 16}
}
const bytesOf = text => Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer
let headBuffers = null
const headFor = async context => {
    // read from the WAV bytes directly, so that every browser gets the same filters
    const data = headBuffers ??= HEAD.map(text => WavFile.decodeFloats(bytesOf(text)))
    return data.map(({frames, numberOfFrames, sampleRate}) => {
        const buffer = context.createBuffer(2, numberOfFrames, sampleRate)
        frames.forEach((plane, c) => buffer.copyToChannel(new Float32Array(plane), c))
        return buffer
    })
}
export const matrix = (context, source, inputs, gains) => {
    // gains[out][in] from a splitter to a merger
    const merger = context.createChannelMerger(gains.length)
    gains.forEach((row, o) => row.forEach((g, i) => {
        if (g === 0) {return}
        const node = context.createGain(); node.gain.value = g
        source.connect(node, i); node.connect(merger, 0, o)
    }))
    return merger
}
const binaural = async (context, splitter) => {
    const buffers = await headFor(context), sum = context.createGain(), side = context.createGain(), flip = context.createGain(), out = context.createChannelMerger(2)
    flip.gain.value = -1
    for (let s = 0; s < 8; s++) {
        const pack = context.createChannelMerger(2), conv = context.createConvolver(), open = context.createChannelSplitter(2)
        conv.normalize = false; conv.buffer = buffers[s]
        splitter.connect(pack, s * 2, 0); splitter.connect(pack, s * 2 + 1, 1)
        pack.connect(conv).connect(open)
        for (let k = 0; k < 2; k++) {const acn = s * 2 + k, l = Math.floor(Math.sqrt(acn)), m = acn - l * l - l; open.connect(m >= 0 ? sum : side, k)}
    }
    sum.connect(out, 0, 0); sum.connect(out, 0, 1); side.connect(out, 0, 0); side.connect(flip); flip.connect(out, 0, 1)
    return out
}
// Two-channel UHJ (Gerzon). j is a broadband +90 degree turn: minus the Hilbert transform.
export const UHJ_TAPS = 2047
export const UHJ_DELAY = (UHJ_TAPS - 1) / 2
const uhj = (context, splitter) => {
    const turn = context.createBuffer(1, UHJ_TAPS, context.sampleRate), wait = context.createBuffer(1, UHJ_TAPS, context.sampleRate)
    const h = turn.getChannelData(0), M = UHJ_DELAY
    wait.getChannelData(0)[M] = 1
    for (let n = 0; n < UHJ_TAPS; n++) {const k = n - M; if (k & 1) {h[n] = -2 / (Math.PI * k) * (.42 + .5 * Math.cos(Math.PI * k / M) + .08 * Math.cos(2 * Math.PI * k / M))}}
    const conv = buffer => {const node = context.createConvolver(); node.normalize = false; node.channelCount = 1; node.channelCountMode = "explicit"; node.buffer = buffer; return node}
    const W = Math.SQRT1_2, sum = matrix(context, splitter, 4, [[.9396926 * W, 0, 0, .1855740]]), front = matrix(context, splitter, 4, [[-.3420201 * W, 0, 0, .5098604]]), left = matrix(context, splitter, 4, [[0, .6554516, 0, 0]])
    const S = conv(wait), D1 = conv(turn), D2 = conv(wait), minus = context.createGain(), D = context.createGain(), out = context.createChannelMerger(2)
    minus.gain.value = -1
    sum.connect(S); front.connect(D1).connect(D); left.connect(D2).connect(D)
    S.connect(out, 0, 0); S.connect(out, 0, 1); D.connect(out, 0, 0); D.connect(minus).connect(out, 0, 1)
    return out
}
const pair = (context, splitter) => {
    const a = .4, c = Math.cos(55 * Math.PI / 180) * (1 - a), s = Math.sin(55 * Math.PI / 180) * (1 - a)
    return matrix(context, splitter, 4, [[a, s, 0, c], [a, -s, 0, c]])
}
const LOUD = {binaural: 1, uhj: 1.15, ms: 1.1, pair: 1.1}
// Mid: all round, leaning ahead, so what is behind you stays about 10 dB down. Side: left against right, as wide as you like.
const midSide = (context, splitter, width) => {
    const mid = matrix(context, splitter, 4, [[.5, 0, 0, .25]]), side = context.createGain(), flip = context.createGain(), out = context.createChannelMerger(2); side.gain.value = width * .6; flip.gain.value = -1; splitter.connect(side, 1)
    mid.connect(out, 0, 0); mid.connect(out, 0, 1); side.connect(out, 0, 0); side.connect(flip).connect(out, 0, 1); out.side = side.gain; return out
}
export const buildChain = async (context, field, mode, width = .8) => {
    const splitter = context.createChannelSplitter(16)
    field.connect(splitter)
    const out = context.createGain()
    out.gain.value = LOUD[mode] * .5
    const last = mode === "binaural" ? await binaural(context, splitter) : mode === "uhj" ? uhj(context, splitter) : mode === "ms" ? midSide(context, splitter, width) : pair(context, splitter)
    last.connect(out)
    return {out, side: last.side, stop: () => {field.disconnect(splitter); out.disconnect()}}
}

// Pages are allowed to load worklets in different ways in different places, so try each in turn and never wait forever on one.
let route = 0
const addWorklet = async (context, code) => {
    if (!context.audioWorklet) {throw new Error("this browser has no audio engine here. Chrome, Edge, Firefox or Safari 14.1 and later will do, on an https page or a file on your disk")}
    const ways = [() => URL.createObjectURL(new Blob([code], {type: "text/javascript"})), () => "assets/worklet.js", () => "data:text/javascript;charset=utf-8," + encodeURIComponent(code)]
    let last
    for (; route < ways.length; route++) {
        try {await Promise.race([context.audioWorklet.addModule(ways[route]()), new Promise((_, no) => setTimeout(no, 12000, new Error("the audio engine took too long to load")))]); return}
        catch (error) {last = error}
    }
    route = 0
    throw last
}
const GLUE = {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: "explicit"}
const FIELD = {numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [16]}
// ear.basis is three rows: the listener's right, up and back in world space
export const basisOf = q => {
    const [x, y, z, w] = q
    return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]
}

export class Sound {
    constructor(workletCode) {
        this.code = workletCode; this.tracks = new Map(); this.mode = "uhj"; this.seconds = 1; this.loop = true
        this.state = {t: 0, playing: false, voices: {}}; this.master = [0, 0, 0, 0]; this.onEnd = () => {}
    }
    async start() {
        // the browser only lets sound start inside the click itself, so this comes before any waiting
        if (!this.context) {const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext; this.context = new Context({latencyHint: "playback", sampleRate: 48000})}
        this.context.resume().catch(() => {})
        if (this.field) {return}
        await this.wire(); this.guard()
    }
    async wire() {
        await addWorklet(this.context, this.code)
        const field = new AudioWorkletNode(this.context, "field", FIELD)
        this.glue = new AudioWorkletNode(this.context, "glue", GLUE); this.glue.port.onmessage = ({data}) => {this.masterDyn = data}
        this.desk = new AudioWorkletNode(this.context, "desk", {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: "explicit"})
        this.volume = this.context.createGain()
        this.field = field; this.glue.connect(this.desk)
        this.desk.connect(this.volume).connect(this.context.destination)
        this.field.port.onmessage = ({data}) => {if (data.type === "state") {this.heard = performance.now(); this.state = data; this.onState?.(data)} else if (data.type === "scope") {this.onScope?.(data.x)} else if (data.type === "ended") {this.onEnd()} else if (data.type === "healed") {this.falls = (this.falls ?? 0) + 1; console.warn(`Earlifter restarted ${data.who ?? "the engine"} (${data.why}) ${data.error ?? ""}`)} else if (data.type === "eased") {this.eco = data.level; this.onEased?.(data.level)}}
        for (const n of [this.field, this.glue, this.desk]) {n.onprocessorerror = () => this.rebuild("the engine stopped")}
        this.desk.port.onmessage = ({data}) => {this.master = data}
        await this.listen(this.mode)
    }
    // ---- never lose the sound: it is watched once a second, and whatever stops it is put right
    guard() {
        const nudge = () => {if (this.context.state !== "running" && this.context.state !== "closed") {this.context.resume().catch(() => {})}}; this.context.onstatechange = nudge
        if (this.guarding) {return} globalThis.navigator?.mediaDevices?.addEventListener?.("devicechange", () => {setTimeout(nudge, 300); this.fresh = 0})
        this.guarding = setInterval(() => {
            const {context} = this, now = performance.now(), gap = now - (this.looked ?? now); this.looked = now; if (this.building) {return}
            // the page itself was asleep or busy: nothing can be told from this second
            if (gap > 2600) {this.stuck = this.mute = 0; this.clock = context.currentTime; this.heard = now; return}
            if (context.state === "closed") {this.rebuild("the audio device closed"); return} if (context.state !== "running") {nudge(); this.held = (this.held ?? 0) + 1; if (this.held === 3) {this.onHeld?.()} return} this.held = 0
            this.stuck = context.currentTime === this.clock || now - (this.heard ?? now) > 2500 ? (this.stuck ?? 0) + 1 : 0; this.clock = context.currentTime
            // sounds are sounding, and nothing at all is coming out
            const inside = Object.values(this.state.voices ?? {}).some(v => v[0] > .01), out = this.master[0] + this.master[1] + this.master[2] + this.master[3]
            this.mute = this.state.playing && inside && !(out > 1e-7) ? (this.mute ?? 0) + 1 : 0
            if (this.stuck >= 4) {this.rebuild("the audio device stalled")} else if (this.mute >= 4) {this.rebuild("nothing was coming out")}
        }, 1000)
    }
    // a new engine in place of a dead one, with the same sounds, at the same place in the song
    async rebuild(why) {
        const now = performance.now(); if (this.building || now - (this.built ?? -1e9) < Math.min(60000, 4000 * (this.rebuilds ?? 0))) {return} this.building = true; this.built = now; this.rebuilds = (this.rebuilds ?? 0) + 1; console.warn(`Earlifter rebuilt its sound: ${why}`); const at = {...this.state}, volume = this.volume.gain.value
        try {
            const old = this.context; this.field = null; this.chain = null; old.onstatechange = null; old.close?.().catch(() => {}); const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext; this.context = new Context({latencyHint: "playback", sampleRate: 48000}); this.context.resume().catch(() => {}); route = 0
            await this.wire(); this.volume.gain.value = volume; for (const id of this.tracks.keys()) {const planes = await this.planes(id); this.send({type: "track", id, planes}, planes.map(p => p.buffer))} if (this.eco) {this.send({type: "eco", on: this.eco})}
            this.onRebuilt?.(at, why); this.guard()
        } catch (error) {console.error(error); this.built = performance.now()} finally {this.building = false; this.stuck = this.mute = 0; this.heard = performance.now()}
        if (!this.field) {setTimeout(() => this.rebuild("the last try failed"), 5000 * this.rebuilds)}
    }
    setWidth(v) {this.width = v; this.chain?.side?.setTargetAtTime(v * .6, this.context.currentTime, .02)}
    async listen(mode) {
        this.mode = mode
        if (!this.field) {return}
        const turn = this.turn = (this.turn ?? 0) + 1, next = await buildChain(this.context, this.field, mode, this.width); if (turn !== this.turn) {next.stop(); return}
        this.chain?.stop(); this.chain = next
        next.out.connect(this.glue)
    }
    send(message, transfer) {this.field?.port.postMessage(message, transfer ?? [])}
    // The audio thread owns the working copy. A Blob keeps the original out of memory for saving and exporting.
    addTrack(id, planes) {
        this.tracks.set(id, {blob: new Blob(planes), channels: planes.length, frames: planes[0].length, float: planes[0] instanceof Float32Array, peaks: peaksOf(planes)})
        this.send({type: "track", id, planes}, planes.map(p => p.buffer))
    }
    dropTrack(id) {this.tracks.delete(id); this.send({type: "drop", id})}
    // a few seconds out of a recording, without unpacking the rest
    async piece(id, from, len) {
        const {blob, channels, frames, float} = this.tracks.get(id), size = float ? 4 : 2, a = Math.max(0, Math.min(frames, Math.floor(from))), b = Math.max(a, Math.min(frames, Math.ceil(from + len))), Kind = float ? Float32Array : Int16Array
        return Promise.all(Array.from({length: channels}, async (_, c) => new Kind(await blob.slice((c * frames + a) * size, (c * frames + b) * size).arrayBuffer())))
    }
    async planes(id) {
        return unpack(this.tracks.get(id))
    }
    // some channels of one pass through the engine, each handed over as soon as it is done
    async pass(scene, tracks, ear, seconds, gains) {
        const C = gains.length, tail = Math.min(9, 1 + tailOf(scene)), context = new OfflineAudioContext(C, Math.ceil((seconds + tail) * 48000), 48000); await addWorklet(context, this.code); const field = new AudioWorkletNode(context, "field", {...FIELD, processorOptions: {offline: true, scene, tracks, ear, length: Math.ceil(seconds * 48000)}}), split = context.createChannelSplitter(16); field.connect(split)
        const merger = context.createChannelMerger(C); gains.forEach((row, c) => row.forEach((g, i) => {if (Math.abs(g) > 1e-6) {const n = context.createGain(); n.gain.value = g; split.connect(n, i); n.connect(merger, 0, c)}})); merger.connect(context.destination); context.destination.channelInterpretation = "discrete"; return context.startRendering()
    }
    async atmos(scene, {ear, seconds, title = "Earlifter", onProgress = () => {}}) {
        const loud = scene.objects.some(o => o.solo), heard = scene.objects.filter(o => !o.mute && (!loud || o.solo)), singles = heard.filter(alone).slice(0, 112), used = new Set(heard.flatMap(o => o.clips.map(c => c.src))), tracks = []; for (const id of used) {if (this.tracks.has(id)) {tracks.push({id, planes: await this.planes(id)})}}
        const M = decoder(), out = [], meter = new Loudness(), keep = (buffer, c, w) => {const x = buffer.getChannelData(c); meter.add(x, w); out.push(new Blob([x])); return x.length}; let frames = 0; const bed = {...scene, objects: scene.objects.map(o => singles.some(s => s.id === o.id) ? {...o, ghost: true} : o)}, needed = heard.length > singles.length || scene.props.length || !SPACES[scene.space].dry, steps = (needed ? 4 : 0) + Math.ceil(singles.length / 8) + 1; let at = 0
        for (let g = 0; g < 16; g += 4) {const rows = [0, 1, 2, 3].map(k => RING[g + k][1] === null ? Array(16).fill(0) : M[g + k]); if (!needed) {for (let k = 0; k < 4; k++) {out.push(null)} continue} onProgress(at++ / steps, "Atmos: the bed"); const b = await this.pass(bed, tracks, ear, seconds, rows); for (let k = 0; k < 4; k++) {const a = Math.abs(RING[g + k][1] ?? 0), e = RING[g + k][2]; frames = keep(b, k, a >= 60 && a <= 120 && e < 30 ? 1.41 : 1)}}
        for (let g = 0; g < singles.length; g += 8) {onProgress(at++ / steps, "Atmos: the objects"); const some = singles.slice(g, g + 8), b = await this.pass({...scene, split: true, objects: scene.objects.map(o => {const k = some.findIndex(s => s.id === o.id); return k < 0 ? o : {...o, slot: k}})}, tracks, ear, seconds, some.map((_, k) => Array.from({length: 16}, (_, i) => i === k ? 1 : 0))); some.forEach((o, k) => {frames = keep(b, k, Math.abs(o.pos[0]) > Math.abs(o.pos[2]) ? 1.41 : 1)})}
        if (!(meter.peak > 1e-6)) {throw new Error("nothing is sounding, so there is nothing to print")} const lufs = meter.lufs, want = Math.pow(10, (-18 - lufs) / 20), gain = Math.min(want, Math.pow(10, -1.5 / 20) / Math.max(1e-6, meter.peak)), long = frames / 48000, sheet = axml(singles.map(o => ({name: o.name, blocks: path(o, long)})), long, title); onProgress(at / steps, "Atmos: writing the file"); const blob = await wrap(out, frames, gain, sheet, u => onProgress((at + u) / steps)); return {blob, lufs: lufs + 20 * Math.log10(gain), peak: 20 * Math.log10(meter.peak * gain), objects: singles.length}
    }
    async render(scene, format, {ear, seconds, bits = 24, normalise = true, study = false, only = null, onProgress = () => {}}) {
        const {channels} = EXPORTS[format], sr = 48000, tail = Math.min(9, 1 + tailOf(scene)), latency = format === "uhj" ? UHJ_DELAY : 0
        const frames = Math.ceil((seconds + tail) * sr) + latency
        const context = new OfflineAudioContext(channels, frames, sr)
        await addWorklet(context, this.code)
        const used = new Set(scene.objects.filter(o => !o.mute).flatMap(o => o.clips.map(c => c.src))), tracks = only ? [...only] : []
        for (const id of only ? [] : used) {if (this.tracks.has(id)) {tracks.push({id, planes: await this.planes(id)})}}
        const field = new AudioWorkletNode(context, "field", {...FIELD, processorOptions: {offline: true, study, scene, tracks, ear, length: Math.ceil(seconds * sr)}})
        let found = null; const studied = new Promise(done => {found = done})
        field.port.onmessage = ({data}) => {if (data.type === "study") {found(data.heard)} else if (data.type === "progress") {onProgress(data.seconds / (seconds + tail))}}
        if (channels === 2) {const glue = new AudioWorkletNode(context, "glue", {...GLUE, processorOptions: {desk: scene.desk}}); (await buildChain(context, field, format, scene.width ?? .8)).out.connect(glue); glue.connect(context.destination)}
        else {
            const splitter = context.createChannelSplitter(16), merger = context.createChannelMerger(channels), trim = context.createGain()
            trim.channelCount = channels; trim.channelCountMode = "explicit"; trim.channelInterpretation = "discrete"; trim.gain.value = .5
            context.destination.channelInterpretation = "discrete"
            field.connect(splitter)
            for (let c = 0; c < channels; c++) {splitter.connect(merger, c, c)}
            merger.connect(trim).connect(context.destination)
        }
        const buffer = await context.startRendering()
        const planes = Array.from({length: channels}, (_, c) => buffer.getChannelData(c).subarray(latency))
        let peak = 0
        for (const plane of planes) {for (let i = 0; i < plane.length; i++) {const a = Math.abs(plane[i]); if (a > peak) {peak = a}}}
        const k = normalise ? .891 / Math.max(peak, 1e-5) : Math.min(1, .999 / Math.max(peak, 1e-5))
        for (const plane of planes) {for (let i = 0; i < plane.length; i++) {plane[i] *= k}}
        const audio = {sampleRate: sr, numberOfFrames: planes[0].length, numberOfChannels: channels, frames: planes}
        onProgress(1); if (study) {return {peak, planes, study: await Promise.race([studied, new Promise((_, no) => setTimeout(no, 8000, new Error("no study came back")))])}}
        return {peak, planes, wav: bits === 32 ? WavFile.encodeFloats(audio) : bits === 16 ? WavFile.encodeInts16(audio) : WavFile.encodeInts24(audio)}
    }
}
import {SPACES, roomTail} from "./field.js"
const tailOf = scene => Math.max(...scene.objects.map(o => o.fx?.echo > 0 && !o.fx.off ? Math.min(8, o.fx.beat * 60 / (scene.bpm || 120) * (1 + 3 / Math.max(.25, -Math.log10(o.fx.again + .01) * 1.6))) : 0), SPACES[scene.space].wet === 0 ? 1 : SPACES[scene.space].rt * scene.roomSize * Math.pow(2, (.5 - scene.softness) * 3), ...scene.props.filter(p => p.room).map(p => roomTail(p, scene.props).rt))

// highest and lowest of every 256 samples, then of every 2048, to draw from
const peaksOf = planes => {
    const k16 = planes[0] instanceof Float32Array ? 32767 : 1, n = Math.ceil(planes[0].length / 256), fine = new Int16Array(n * 2), wide = new Int16Array(Math.ceil(n / 8) * 2)
    for (let i = 0; i < n; i++) {let lo = 0, hi = 0; for (const p of planes) {for (let k = i * 256, e = Math.min(p.length, k + 256); k < e; k += 2) {const s = p[k]; if (s < lo) {lo = s} if (s > hi) {hi = s}}} lo = Math.max(-32768, lo * k16); hi = Math.min(32767, hi * k16); fine[i * 2] = lo; fine[i * 2 + 1] = hi; const w = i >> 3; if (lo < wide[w * 2]) {wide[w * 2] = lo} if (hi > wide[w * 2 + 1]) {wide[w * 2 + 1] = hi}}
    return {fine, wide}
}
// Sound is held as 32-bit float, which carries every bit of a 24-bit recording and anything over full scale.
// A recording that only ever had 16 bits is held in 16: nothing is lost and it takes half the room.
export const hold = planes => {
    // browsers differ in how they stretch the positive half of 16 bits, so both ways count
    for (const top of [32768, 32767]) {
        const whole = s => {const v = s * (s > 0 ? top : 32768); return v <= 32767 && v >= -32768 && Math.abs(v - Math.round(v)) < .001}
        if (planes.every(p => p.every(whole))) {return planes.map(p => Int16Array.from(p, s => Math.round(s * (s > 0 ? top : 32768))))}
    }
    return planes.map(p => new Float32Array(p))
}
// back from the one block of bytes it is stored as
export const unpack = async ({blob, channels, frames, float}) => {const bytes = await blob.arrayBuffer(), Kind = float ? Float32Array : Int16Array, step = frames * Kind.BYTES_PER_ELEMENT; return Array.from({length: channels}, (_, c) => new Kind(bytes.slice(c * step, (c + 1) * step)))}
export const toInt16 = plane => {
    const out = new Int16Array(plane.length)
    for (let i = 0; i < plane.length; i++) {const s = plane[i]; out[i] = s >= 1 ? 32767 : s <= -1 ? -32768 : Math.round(s * 32767)}
    return out
}
