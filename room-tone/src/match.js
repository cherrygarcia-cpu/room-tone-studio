// Matching a mix you like. Both are heard the same way (thirds of an octave, left against right), and the difference is closed by moving,
// turning and re-bodying the sounds in the room first. EQ is offered only for what is left over.
import * as T from "three"
import {BiquadCoeff} from "@opendaw/lib-dsp"
import {Lens, BANDS, SIZE, bandHz} from "./lens.js"
import {SEAT, MATERIALS, clamp, ground} from "./field.js"
import {encode, label} from "./guide.js"
import {familyOf} from "./compose.js"
import {NONE, filters} from "./effects.js"
import {FONT} from "./studio.js"
const RAD = Math.PI / 180, SR = 48000, dB = x => 10 * Math.log10(x + 1e-14), HZ = Array.from({length: BANDS}, (_, b) => bandHz(b)), WEIGHT = HZ.map(f => f < 36 || f > 15000 ? 0 : f < 50 || f > 11000 ? .5 : 1)
export const GROUPS = [["rumble", 0, 55], ["boom", 55, 160], ["warmth", 160, 500], ["middle", 500, 2000], ["bite", 2000, 6000], ["sparkle", 6000, 16000]]
const groupOf = b => GROUPS.findIndex(([, a, z]) => HZ[b] >= a && HZ[b] < z)
// ---- listening
const lens = new Lens(SR, .06)
export const listen = async (L, R, onStep) => {
    const n = L.length, count = Math.min(1400, Math.floor(n / SIZE)), sum = {l: new Float64Array(BANDS), r: new Float64Array(BANDS), x: new Float64Array(BANDS)}; if (count < 8) {throw new Error("That is too short to listen to. Use at least a few seconds.")}
    for (let i = 0; i < count; i++) {lens.pair(L, R, Math.floor(i * (n - SIZE) / Math.max(1, count - 1)), sum); if (i % 120 === 119) {onStep?.(i / count); await new Promise(r => setTimeout(r))}} return sum
}
const soften = v => {const k = [1, 2, 3, 2, 1]; return v.map((_, i) => {let s = 0, w = 0; k.forEach((q, j) => {const n = i + j - 2; if (n >= 0 && n < BANDS) {s += v[n] * q; w += q}}); return s / w})}
// tone: how loud each band is against the whole. width: sides against middle. lean: left against right. All in decibels.
export const shapeOf = ({l, r, x}) => {
    const t = soften(Array.from(l, (v, b) => dB(v + r[b]))), W = WEIGHT.reduce((a, b) => a + b), mean = t.reduce((s, v, b) => s + v * WEIGHT[b], 0) / W
    return {tone: t.map(v => v - mean), width: soften(Array.from(l, (v, b) => clamp(dB(v + r[b] - 2 * x[b]) - dB(v + r[b] + 2 * x[b]), -20, 6))), lean: soften(Array.from(l, (v, b) => clamp(dB(v) - dB(r[b]), -12, 12)))}
}
// a plain, common balance for when there is no song to match: full at the bottom, falling gently to the top, narrow lows and wider highs
export const EVERYDAY = (() => {const tone = HZ.map(f => {const o = Math.log2(f / 100); return f < 60 ? -14 * Math.log2(60 / f) : o < 0 ? 0 : o < 4.5 ? -2.6 * o : -11.7 - 4.2 * (o - 4.5)}), W = WEIGHT.reduce((a, b) => a + b), mean = tone.reduce((s, v, b) => s + v * WEIGHT[b], 0) / W; return {tone: tone.map(v => v - mean), width: HZ.map(f => f < 120 ? -19 : f < 400 ? -14 : f < 2000 ? -10 : -8), lean: HZ.map(() => 0)}})()
export const apart = (a, b) => {let t = 0, w = 0, n = 0; for (let i = 0; i < BANDS; i++) {t += WEIGHT[i] * (a.tone[i] - b.tone[i]) ** 2; w += WEIGHT[i] * (a.width[i] - b.width[i]) ** 2; n += WEIGHT[i]} return {tone: Math.sqrt(t / n), width: Math.sqrt(w / n)}}

// ---- what a change would do, worked out from the same physics the engine uses
const at = Float32Array.from(HZ, f => Math.min(.49, f / SR)), mag = new Float32Array(BANDS), ph = new Float32Array(BANDS)
const through = make => {const out = new Float64Array(BANDS).fill(1); make(f => {const c = new BiquadCoeff(); f(c); c.getFrequencyResponse(at, mag, ph); for (let b = 0; b < BANDS; b++) {out[b] *= mag[b] * mag[b]}}); return out}
const bodies = new Map(), bodyTone = (material, body, mean) => {
    const key = `${material}|${body}|${mean.toFixed(2)}`; if (!bodies.has(key)) {const m = MATERIALS[material] ?? {}, pitch = clamp(Math.pow(.35 / Math.max(.05, mean), .75), .06, 5); bodies.set(key, through(add => {if (m.hi) {add(c => c.setHighShelfParams((m.at ?? 4000) / SR, m.hi * body))} if (m.low) {add(c => c.setLowShelfParams(300 / SR, m.low * body))} for (const [hz, q, g] of m.modes ?? []) {add(c => c.setPeakingParams(clamp(hz * pitch, 28, 14000) / SR, Math.min(q, 40) * .35, g * 17 * body))}}))} return bodies.get(key)
}
const eqs = new Map(), eqTone = fx => {const key = [fx.low, fx.mid, fx.midHz, fx.high].join(); if (!eqs.has(key)) {eqs.set(key, through(add => filters({...fx, cut: 0, threads: null}, add, SR)))} return eqs.get(key)}
const HIGH = HZ.map(f => {const q = f / 520; return q ** 4 / (1 + q * q) ** 2})
const gainOf = (s, o) => {
    const mean = (o.size[0] + o.size[1] + o.size[2]) / 3, k = .5 + .5 * Math.cos(s.turn * RAD), beam = clamp(s.focus + (o.amp ? .35 : 0) + (o.shape === "Horn" ? .25 : 0)), hi = (1 - beam * (1 - Math.max(.015, Math.pow(k, 1 + beam * 2.2)))) * (1 - (1 - beam) * .28 * (1 - k)), lo = 1 - (.12 + .5 * clamp(mean / 1.2) * beam) * beam * (1 - k), near = 1 / (s.d + .35 + mean / 2), body = bodyTone(s.material, s.body, mean), eq = eqTone(s.fx)
    return HZ.map((_, b) => (near * (lo + (hi - lo) * HIGH[b])) ** 2 * body[b] * eq[b])
}
const heading = (a, up) => {const e = encode(Math.sin(a * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), -Math.cos(a * RAD) * Math.cos(up * RAD)), l = e.l[0] ** 2 + e.l[1] ** 2, r = e.r[0] ** 2 + e.r[1] ** 2, x = e.l[0] * e.r[0] + e.l[1] * e.r[1]; return {l, r, x, all: l + r}}
const wrap = a => ((a + 540) % 360) - 180
export const stateOf = o => {
    const x = o.pos[0] - SEAT[0], y = o.pos[1] - SEAT[1], z = o.pos[2] - SEAT[2], d = Math.hypot(x, y, z) || .01, a = Math.atan2(x, -z) / RAD, [qx, qy, qz, qw] = o.rot, fx = 2 * (qx * qz + qw * qy), fy = 2 * (qy * qz - qw * qx), fz = 1 - 2 * (qx * qx + qy * qy), cos = -(fx * x + fy * y + fz * z) / d
    return {a, up: Math.asin(clamp(y / d, -1, 1)) / RAD, d, turn: Math.acos(clamp(cos, -1, 1)) / RAD, focus: o.focus, material: o.material, body: o.body, fx: {low: o.fx?.low ?? 0, mid: o.fx?.mid ?? 0, midHz: o.fx?.midHz ?? 400, high: o.fx?.high ?? 0}}
}
const ANGLES = [0, 14, 27, 45, 61.7, 71.6, 90]
const ways = (q, eq) => {
    const {s, o} = q, out = [], put = (kind, f) => out.push({kind, s: {...s, ...f}})
    if (eq) {for (const v of [-3, -1.5, 1.5, 3]) {put("eq", {fx: {...s.fx, low: clamp(s.fx.low + v, -6, 6)}}); put("eq", {fx: {...s.fx, high: clamp(s.fx.high + v, -6, 6)}}); for (const hz of s.fx.mid ? [s.fx.midHz] : [250, 800, 2800]) {put("eq", {fx: {...s.fx, mid: clamp(s.fx.mid + v, -6, 6), midHz: hz}})}} return out}
    if (!q.fixed) {
        for (const k of [.6, .8, .92, 1.09, 1.25, 1.6]) {const d = clamp(s.d * k, 1.1, 40); if (Math.abs(d - s.d) > .02) {put("move", {d})}}
        if (o.motion === "Still") {for (const a of ANGLES) {for (const v of a ? [a, -a] : [0]) {if (Math.abs(wrap(v - s.a)) > 4) {put("round", {a: v})}}} if (Math.abs(s.a) > 8 && Math.abs(s.a) < 172) {put("round", {a: -s.a})}}
    }
    if (o.shape !== "Ring") {for (const t of [0, 60, 120, 180]) {if (Math.abs(t - s.turn) > 25) {put("turn", {turn: t}); if (t && s.focus < .55) {put("turn", {turn: t, focus: .6})}}}}
    for (const [m, b] of [["Air", 0], ["Paper", .6], ["Paper", .3], ["Felt", .6], ["Felt", .3], ["Skin", .35], ["Steel", .3], ["Glass", .3], ["Wood", .3]]) {if (m !== s.material || Math.abs(b - s.body) > .05 && m !== "Air") {put("body", {material: m, body: m === "Air" ? s.body : b})}}
    return out
}
const total = list => {const l = new Float64Array(BANDS), r = new Float64Array(BANDS), x = new Float64Array(BANDS); for (const {p, h} of list) {for (let b = 0; b < BANDS; b++) {l[b] += p[b] * h.l; r[b] += p[b] * h.r; x[b] += p[b] * h.x}} return {l, r, x}}
const costOf = (shape, want) => {let c = 0; for (let b = 0; b < BANDS; b++) {c += WEIGHT[b] * ((shape.tone[b] - want.tone[b] - (shape.off?.[b] ?? 0)) ** 2 + (want.free && HZ[b] > 160 ? 0 : .22) * (shape.width[b] - want.width[b]) ** 2 + .12 * (shape.lean[b] - want.lean[b]) ** 2)} return c}
// what it costs to disturb the song: the lead and the low notes stay ahead, nobody is buried, and small moves are better than great ones
const fuss = q => {const {s, s0, f} = q, a = Math.abs(s.a), change = q.all0 ? dB(q.p.reduce((x, v) => x + v * q.h.all, 0)) - dB(q.all0) : 0; return 5 * Math.abs(Math.log(s.d / s0.d)) + Math.abs(wrap(s.a - s0.a)) * .035 + (Math.abs(s.turn - s0.turn) > 5 ? 4 : 0) + (s.material !== s0.material || Math.abs(s.body - s0.body) > .05 ? 5 : 0) + (f === "voice" && a > 16 && Math.abs(s0.a) < 16 ? 60 : 0) + (f === "low" && a > 16 ? 90 : 0) + (a > 95 && Math.abs(s0.a) < 95 ? 40 : 0) + (f === "voice" ? .9 : .22) * change * change + (Math.abs(s.fx.low - s0.fx.low) + Math.abs(s.fx.mid - s0.fx.mid) + Math.abs(s.fx.high - s0.fx.high)) * .7}
const place = (q, s) => {const g = gainOf(s, q.o), h = heading(s.a, s.up); return {...q, s, h, p: q.base.map((v, b) => v * g[b])}}
// heard: for each sound, the power that reaches the chair in every band as things stand
export const plan = (objects, heard, mix, want, eq = false) => {
    let list = objects.filter(o => heard[o.id] && !o.mute).map(o => {const s = stateOf(o), g = gainOf(s, o), h = heading(s.a, s.up), base = Array.from(heard[o.id], (v, b) => v / h.all / g[b]), q = {o, s, s0: s, h, f: familyOf(o), fixed: !!o.auto && Object.values(o.auto).some(k => k?.length), base}; q.p = base.map((v, b) => v * g[b]); q.all0 = q.p.reduce((x, v) => x + v * h.all, 0); return q}).filter(q => q.all0 > 1e-9)
    // the echo of the place is in the real mix but not in the sum of the sounds, so their difference is carried along
    const model = shapeOf(total(list)), miss = {tone: mix.tone.map((v, b) => clamp(v - model.tone[b], -9, 9)), width: mix.width.map((v, b) => v - model.width[b]), lean: mix.lean.map((v, b) => v - model.lean[b])}
    const see = l => {const s = shapeOf(total(l)); return {tone: s.tone.map((v, b) => v + miss.tone[b]), width: s.width.map((v, b) => clamp(v + miss.width[b], -20, 6)), lean: s.lean.map((v, b) => v + miss.lean[b])}}, crowd = l => {let c = 0; for (let i = 0; i < l.length; i++) {for (let j = 0; j < i; j++) {const a = l[i].s, b = l[j].s, A = l[i].s0, B = l[j].s0, near = (p, q) => Math.abs(wrap(p.a - q.a)) < 11 && Math.abs(Math.log(p.d / q.d)) < .3; if (near(a, b) && !near(A, B)) {c += 14}}} return c}, score = l => costOf(see(l), want) + crowd(l) + l.reduce((s, q) => s + fuss(q), 0)
    const start = list; let now = score(list)
    for (let n = 0; n < 40; n++) {let best = now * .992 - .05, take = null; for (let i = 0; i < list.length; i++) {for (const w of ways(list[i], eq)) {const l = list.slice(); l[i] = place(list[i], w.s); const c = score(l); if (c < best) {best = c; take = l}}} if (!take) {break} list = take; now = best}
    const before = see(start), after = see(list), steps = []
    for (const [i, q] of list.entries()) {
        const {s, s0, o} = q; if (s === s0) {continue} const l = list.slice(); l[i] = start[i]; const without = see(l); let top = 0, why = null
        for (const [g, [word]] of GROUPS.entries()) {let t = 0, w = 0, n = 0, dt = 0, dw = 0; for (let b = 0; b < BANDS; b++) {if (groupOf(b) !== g || !WEIGHT[b]) {continue} n++; t += (without.tone[b] - want.tone[b]) ** 2 - (after.tone[b] - want.tone[b]) ** 2; w += (want.free && HZ[b] > 160 ? 0 : .22) * ((without.width[b] - want.width[b]) ** 2 - (after.width[b] - want.width[b]) ** 2); dt += before.tone[b] - want.tone[b]; dw += before.width[b] - want.width[b]} if (!n) {continue} dt /= n; dw /= n; if (t > top && Math.abs(dt) > .7) {top = t; why = `your ${word} is ${Math.abs(dt).toFixed(0)} dB ${dt > 0 ? "over" : "short"}`} if (w > top && Math.abs(dw) > 1.5) {top = w; why = `your ${word} is too ${dw > 0 ? "wide" : "narrow"}`}}
        steps.push({id: o.id, name: o.name, from: s0, to: s, gain: score(l) - now, why: why ?? "it balances the other moves", does: told(s0, s, eq), done: false})
    }
    steps.sort((a, b) => b.gain - a.gain); return {steps, before, after}
}
const metres = v => v < 10 ? `${v.toFixed(1)} m` : `${Math.round(v)} m`, side = a => Math.abs(a) < 5 ? "straight ahead" : Math.abs(a) > 175 ? "right behind" : `${Math.round(Math.abs(a))}° ${a < 0 ? "left" : "right"}`
const told = (a, b, eq) => {
    const out = []; if (eq) {for (const [k, word] of [["low", "low"], ["mid", ""], ["high", "high"]]) {const v = b.fx[k]; if (v !== a.fx[k]) {out.push(`${v > a.fx[k] ? "raise" : "lower"} ${word ? `the ${word}s` : `${b.fx.midHz < 500 ? "the warmth" : b.fx.midHz < 1500 ? "the middle" : "the bite"}`} to ${v > 0 ? "+" : ""}${v} dB`)}} return out.join(", ")}
    if (Math.abs(b.d - a.d) > .02) {out.push(`${b.d < a.d ? "bring it nearer" : "push it back"}, ${metres(a.d)} to ${metres(b.d)}`)} if (Math.abs(wrap(b.a - a.a)) > 1) {out.push(Math.abs(b.a + a.a) < 2 ? `flip it across to ${side(b.a)}` : `move it round to ${side(b.a)}`)}
    if (Math.abs(b.turn - a.turn) > 5) {out.push(b.turn < 10 ? "turn it to face you" : b.turn > 170 ? "spin it round, back to you" : `turn it ${Math.round(b.turn)}° away`)} if (b.focus !== a.focus) {out.push("aim it")} if (b.material !== a.material || Math.abs(b.body - a.body) > .05) {out.push(b.material === "Air" ? "take off its body" : `give it a ${b.material === "Air" ? "" : b.material.toLowerCase()} body`)} return out.join(", ")
}

export class Match {
    constructor(app) {this.app = app; this.want = null; this.name = ""; this.mine = null; this.first = null; this.steps = []; this.eq = false; this.busy = ""; this.group = new T.Group(); this.key = ""; this.planes = null; this.player = null; this.glides = []}
    get ref() {return this.app.scene.wish ?? null}
    async open(files) {
        const file = files?.[0]; if (!file) {return} const app = this.app; this.hush(); try {app.progress(0, `Listening to ${file.name}`); const b = await app.sound.context.decodeAudioData(await file.arrayBuffer()), L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L; this.buffer = b; const s = shapeOf(await listen(L, R, u => app.progress(u))); app.mark(); app.scene.wish = {name: file.name.replace(/\.[^.]+$/, "").slice(0, 40), ...round(s)}; this.reset(); app.touch(true)} catch (error) {console.warn(error); app.say(/too short/.test(error.message) ? error.message : `${file.name} could not be read as sound.`)} finally {app.progress(null)}
    }
    plain() {this.app.mark(); this.buffer = null; this.hush(); this.app.scene.wish = {name: "an everyday balance", free: true, ...round(EVERYDAY)}; this.reset(); this.app.touch(true)}
    reset() {this.steps = []; this.mine = this.first = null; this.eq = false}
    // the busiest half minute of the song, played through the real engine into UHJ, keeping count of what each sound brings
    async hear() {
        const {app} = this, S = JSON.parse(JSON.stringify(app.scene, (k, v) => k === "live" ? undefined : v)), len = Math.min(30, app.seconds); let t0 = 0
        if (app.seconds > len + 2) {const n = Math.ceil(app.seconds), sum = new Float64Array(n); for (const o of S.objects) {if (o.mute) {continue} for (const c of o.clips) {const w = app.sound.tracks.get(c.src)?.peaks.wide; if (!w) {continue} let big = 1; const v = Array.from({length: n}, (_, i) => {if (i < c.at || i > c.at + c.len) {return 0} const k = Math.floor((c.from + i - c.at) * SR / 2048) * 2; let m = 0; for (let j = k; j < k + 46 && j < w.length; j++) {m = Math.max(m, Math.abs(w[j]))} big = Math.max(big, m); return m}); v.forEach((m, i) => {sum[i] += m / big})}} let best = -1; for (let i = 0; i + len <= n; i++) {let s = 0; for (let j = i; j < i + len; j++) {s += sum[j]} if (s > best) {best = s; t0 = i}}}
        for (const o of S.objects) {o.clips = o.clips.flatMap(c => {const a = Math.max(c.at, t0), z = Math.min(c.at + c.len, t0 + len); return z - a > .01 ? [{...c, at: a - t0, from: c.from + a - c.at, len: z - a}] : []}); if (o.auto) {for (const k of Object.keys(o.auto)) {o.auto[k] = o.auto[k]?.map(p => [p[0] - t0, ...p.slice(1)])}}}
        const {planes, study} = await app.sound.render(S, "uhj", {ear: {pos: SEAT, basis: [1, 0, 0, 0, 1, 0, 0, 0, 1]}, seconds: len, normalise: false, study: true, onProgress: u => app.progress(u * .9, "Listening to your mix")}); const all = await listen(planes[0], planes[1]); return {shape: shapeOf(all), heard: study}
    }
    async compare(eq = false) {
        const {app} = this; if (!this.ref || app.working) {return} if (!app.scene.objects.length) {app.say("There is no mix to match yet."); return} const was = app.isPlaying; app.play(false); this.hush()
        try {app.working = true; const {shape, heard} = await this.hear(); this.mine = shape; this.first ??= shape; this.eq = eq; this.steps = plan(app.scene.objects, heard, shape, this.ref, eq).steps; const n = this.steps.length; app.say(n ? `${n} thing${n > 1 ? "s" : ""} to do. The arrows show where.` : eq ? "Nothing left that EQ would help." : "The room has done what it can.")} catch (error) {console.warn(error); app.say("The mix could not be heard just now. Try again.")} finally {app.working = false; app.progress(null); if (was) {app.play(true)} app.touch(true)}
    }
    target(step) {const o = this.app.scene.objects.find(q => q.id === step.id), {to, from} = step; if (!o) {return null} const c = Math.cos(to.up * RAD) * to.d, pos = [SEAT[0] + Math.sin(to.a * RAD) * c, Math.max(.05, SEAT[1] + Math.sin(to.up * RAD) * to.d), SEAT[2] - Math.cos(to.a * RAD) * c]; const yaw = v => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), v * RAD); let rot = yaw(from.a - to.a).multiply(new T.Quaternion(...o.rot)); if (Math.abs(to.turn - from.turn) > 5) {rot = yaw(-to.a + (to.a < 0 ? -1 : 1) * to.turn)} return {o, pos, rot}}
    // it goes there by itself, so you see and hear what was done
    act(step, wait = 0) {const g = this.target(step); step.done = true; if (!g) {return} const {o} = g, {to} = step; if (this.eq) {o.fx = {...(o.fx ?? NONE), ...to.fx, off: false}; this.app.touch(true); return} this.glides.push({o, wait, u: 0, p0: [...o.pos], p1: g.pos, q0: new T.Quaternion(...o.rot), q1: g.rot, end: () => {o.focus = to.focus; o.material = to.material; o.body = to.body; o.lift = o.from = 0}})}
    one(step) {this.app.mark(); this.act(step)}
    all() {this.app.mark(); this.steps.filter(s => !s.done).forEach((s, i) => this.act(s, i * .28)); this.then = !this.eq}
    glide(dt) {
        if (!this.glides.length) {if (this.then && !this.app.working) {this.then = false; this.compare()} return} for (const g of this.glides) {if ((g.wait -= dt) > 0) {continue} g.u = Math.min(1, g.u + dt / 1.1); const e = g.u * g.u * (3 - 2 * g.u), arc = (p, i) => p[i] - SEAT[i], ra = Math.hypot(...[0, 1, 2].map(i => arc(g.p0, i))), rb = Math.hypot(...[0, 1, 2].map(i => arc(g.p1, i))), a0 = Math.atan2(arc(g.p0, 0), -arc(g.p0, 2)), a1 = a0 + wrap((Math.atan2(arc(g.p1, 0), -arc(g.p1, 2)) - a0) / RAD) * RAD, up0 = Math.asin(clamp(arc(g.p0, 1) / (ra || 1), -1, 1)), up1 = Math.asin(clamp(arc(g.p1, 1) / (rb || 1), -1, 1)), r = ra + (rb - ra) * e, a = a0 + (a1 - a0) * e, up = up0 + (up1 - up0) * e
            g.o.pos = g.u === 1 ? [...g.p1] : [SEAT[0] + Math.sin(a) * Math.cos(up) * r, Math.max(ground.y + .05, SEAT[1] + Math.sin(up) * r), SEAT[2] - Math.cos(a) * Math.cos(up) * r]; g.o.rot = g.q0.clone().slerp(g.q1, e).toArray(); if (g.u === 1) {g.end()}}
        this.glides = this.glides.filter(g => g.u < 1); this.app.touch(!this.glides.length)
    }
    hush() {if (this.player) {try {this.player.stop()} catch {} this.player = null}}
    play() {if (this.player) {this.hush(); return} const c = this.app.sound.context; if (!this.buffer) {return} this.app.play(false); const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buffer; g.gain.value = .5; s.connect(g).connect(c.destination); s.start(0, Math.min(this.buffer.duration * .35, 60)); s.onended = () => {if (this.player === s) {this.player = null; this.app.paneStale = true}}; this.player = s}
    // where everything is asked to go
    show() {
        const open = this.app.mode === "match", list = open && !this.eq ? this.steps.filter(s => !s.done) : []; this.group.visible = list.length > 0; const key = list.map(s => { const o = this.app.scene.objects.find(q => q.id === s.id); return s.id + (o?.pos.map(v => v.toFixed(1)).join() ?? "")}).join("|"); if (key === this.key) {return} this.key = key; for (const c of [...this.group.children]) {c.removeFromParent(); c.geometry?.dispose?.(); c.material.map?.dispose(); c.material.dispose()}
        list.forEach((s, i) => {const g = this.target(s); if (!g) {return} const a = new T.Vector3(...g.o.pos), b = new T.Vector3(...g.pos), far = b.distanceTo(new T.Vector3(...SEAT)), color = g.o.color, L = a.distanceTo(b), k = Math.max(.09, far * .03), mat = o => new T.MeshBasicMaterial({color, transparent: true, opacity: o, depthTest: false, depthWrite: false, fog: false, toneMapped: false}), add = m => {m.renderOrder = 18; this.group.add(m); return m}
            const ring = add(new T.Mesh(new T.TorusGeometry(k, k * .12, 8, 36), mat(.95))); ring.position.copy(b); ring.lookAt(...SEAT); if (L > .1) {const rod = add(new T.Mesh(new T.CylinderGeometry(k * .06, k * .06, L, 6), mat(.7))); rod.position.copy(a).add(b).multiplyScalar(.5); rod.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); const tip = add(new T.Mesh(new T.ConeGeometry(k * .3, k * .8, 12), mat(1))); tip.position.copy(b).addScaledVector(b.clone().sub(a).normalize(), -k * .4); tip.quaternion.copy(rod.quaternion)}
            const word = add(label(`${this.steps.indexOf(s) + 1}. ${g.o.name}`, color)); word.position.copy(b); word.position.y += k * 1.4 + far * .035})
    }
    // two lines, low notes to high: the wished-for mix and yours
    draw(g, w, h) {
        g.fillStyle = "#151f24"; g.beginPath(); g.roundRect(0, 0, w, h, 8); g.fill(); const R = this.ref; if (!R) {return} const M = this.mine, X = b => 12 + (w - 24) * b / (BANDS - 1), Y = v => h * .43 - v * h * .0165, curve = (v, color, wide, dash = []) => {g.setLineDash(dash); g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); v.forEach((q, b) => g[b ? "lineTo" : "moveTo"](X(b), clamp(Y(q), 6, h - 26))); g.stroke(); g.setLineDash([])}
        if (M) {for (let b = 1; b < BANDS; b++) {const d = (M.tone[b] - R.tone[b] + M.tone[b - 1] - R.tone[b - 1]) / 2; g.fillStyle = Math.abs(d) < 1.5 ? "rgba(143,224,173,.35)" : Math.abs(d) < 4 ? "rgba(255,216,115,.35)" : "rgba(255,90,70,.4)"; g.beginPath(); g.moveTo(X(b - 1), Y(M.tone[b - 1])); g.lineTo(X(b), Y(M.tone[b])); g.lineTo(X(b), Y(R.tone[b])); g.lineTo(X(b - 1), Y(R.tone[b - 1])); g.fill()} if (this.first && this.first !== M) {curve(this.first.tone, "rgba(255,255,255,.3)", 1.5, [4, 4])} curve(M.tone, "#efe9d8", 2.5)} curve(R.tone, "#ffb84d", 2.5)
        g.font = `600 13px ${FONT}`; g.textAlign = "center"; g.fillStyle = "#a9b8ba"; for (const [word, a, z] of GROUPS) {const f = Math.sqrt(Math.max(28, a) * z); g.fillText(word, clamp(X(3 * Math.log2(f / 25)), 28, w - 30), h - 9)} g.textAlign = "left"; g.fillStyle = "#ffb84d"; g.fillText(R.name, 12, 18); if (M) {g.fillStyle = "#efe9d8"; g.textAlign = "right"; g.fillText("yours", w - 12, 18)}
    }
    words() {
        const {ref: R, mine: M, first: F} = this; if (!R) {return "Give it a finished song whose sound you like."} if (!M) {return `Ready to compare your mix with ${R.name}.`} const n = apart(M, R), f = F && F !== M ? apart(F, R) : null
        return `Tone is ${n.tone.toFixed(1)} dB away on average${f ? `, from ${f.tone.toFixed(1)}` : ""}. ${R.free ? "" : `Width is ${n.width.toFixed(1)} dB away${f ? `, from ${f.width.toFixed(1)}` : ""}. `}${n.tone < 2 ? "That is close." : n.tone < 3.5 ? "In the same family." : "Clearly different."}`
    }
}
const round = s => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.map(q => Math.round(q * 100) / 100)]))
