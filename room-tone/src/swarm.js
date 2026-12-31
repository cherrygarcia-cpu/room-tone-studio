// A sound broken into specks. It is cut into sixteen bands of pitch that add up again to exactly what went in, and every band lives in specks of
// its own. Where a band has several specks it hops between them, a little like dithering: no one speck has it all, the cloud does.
// The engine and the picture both work from the functions here, so what glows is what sounds.
import {SEAT, clamp, smooth, rotate, ground} from "./field.js"
import {GAITS} from "./gaits.js"
export const CUTS = Array.from({length: 15}, (_, k) => 90 * Math.pow(2, k * .47)), SLICES = 16
export const bandAt = hz => clamp(Math.log2(hz / 90) / .47 + .5, 0, SLICES - 1)
export const ARRANGE = {Cloud: "scattered every way", Rainbow: "low notes left, high notes right", Tower: "low notes at your feet, high notes overhead", Ring: "a hoop of specks", Wall: "flat, like a screen"}
export const GRIPS = {whole: "the whole cloud", handful: "a handful", pitch: "one pitch", speck: "one speck"}
export const newSwarm = () => ({n: 48, shape: "Cloud", buzz: .35, pace: 1, flicker: 6, low: true, round: false})
const hash = (a, b = 0) => {let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296}
export const sliceOf = (i, n) => n >= SLICES ? i % SLICES : Math.floor((i + .5) * SLICES / n)
export const specksOf = (band, n) => n < SLICES ? [Math.floor(band * n / SLICES)] : Array.from({length: Math.ceil((n - band) / SLICES)}, (_, k) => band + k * SLICES)
// where speck i has its home, before anything moves
export const home = (o, pose, i, out) => {
    const w = o.swarm, n = w.n, b = sliceOf(i, n), u = b / (SLICES - 1), r1 = hash(i, 1) * 2 - 1, r2 = hash(i, 2) * 2 - 1, r3 = hash(i, 3) * 2 - 1; let x, y, z
    if (w.shape === "Rainbow") {x = u * 2 - 1 + r1 * .1; y = r2 * .45; z = r3 * .45} else if (w.shape === "Tower") {x = r1 * .45; y = u * 2 - 1 + r2 * .1; z = r3 * .45}
    else if (w.shape === "Ring") {const a = i * 2.39996; x = Math.cos(a); z = Math.sin(a); y = r2 * .12} else if (w.shape === "Wall") {x = r1; y = r2; z = 0}
    else {const l = Math.hypot(r1, r2, r3) || 1, k = Math.cbrt(hash(i, 4)) / l; x = r1 * k; y = r2 * k; z = r3 * k}
    // deep notes have no place of their own to speak of, and scattering them only thins them
    const k = w.low ? .2 + .8 * smooth(1, 5, b) : 1, g = pose.grow * k / 2; const m = w.moved?.[i], G = pose.grow / 2; rotate(pose.rot, (x * g + (m ? m[0] * G : 0)) * o.size[0], (y * g + (m ? m[1] * G : 0)) * o.size[1], (z * g + (m ? m[2] * G : 0)) * o.size[2], out); const c = w.round ? SEAT : pose.pos; out[0] += c[0]; out[1] = Math.max(ground.y + .03, out[1] + c[1]); out[2] += c[2]; return out
}
const roomFor = (o, pose) => o.swarm.buzz * (1 / Math.cbrt(o.swarm.n) + .05) * (o.size[0] + o.size[1] + o.size[2]) / 6 * pose.grow
// how far a hit throws the cloud open: everything moves out from the middle together, so no two specks ever come nearer for it. Those below the middle
// are only let down as far as the ground.
export const BLASTS = [[0, "None"], [.12, "Glow"], [.3, "Sparks"], [.5, "Crackle"], [.75, "Firework"], [1, "Explosion"]]
const thrown = (o, pose, out) => {const w = o.swarm, k = Math.pow(w.burst ?? 0, 1.4) * 7 * (w.thrown ?? 0); if (k < 1e-3) {return} const c = w.round ? SEAT : pose.pos, down = Math.max(1, Math.min(1 + k, (c[1] - ground.y - .03) / (o.size[1] * pose.grow * .62 + .01))); out[0] = c[0] + (out[0] - c[0]) * (1 + k); out[2] = c[2] + (out[2] - c[2]) * (1 + k); out[1] = c[1] + (out[1] - c[1]) * (out[1] > c[1] ? 1 + k : down); if (w.moved && out[1] < ground.y + .03) {out[1] = ground.y + .03}}
// where it is at time t. Each holds a small space of its own and swirls in it, like an insect kept on a thread.
export const speck = (o, pose, i, t, out, kept = null) => {
    const w = o.swarm; home(o, pose, i, out); if (kept) {for (let k = 0; k < 3; k++) {out[k] += kept.d[i * 3 + k]}} thrown(o, pose, out)
    const room = (kept ? kept.room[i] : roomFor(o, pose)) / 1.733, f = w.pace * (.7 + 1.6 * hash(i, 5)) * 6.283, p = hash(i, 6) * 6.283
    // moving like something alive, each inside its own space and never past the edge of it; sync brings them into step
    const way = GAITS[w.gait]; if (way) {const g = way.at(t * w.pace + (1 - (w.sync ?? 0)) * hash(i, 6) * 97), l = Math.max(1, Math.hypot(g[0], g[1], g[2])), k = room * 1.733 / l; out[0] += g[0] * k; out[1] += g[1] * k; out[2] += g[2] * k; return out}
    out[0] += room * (Math.sin(f * t + p) * .7 + .3 * Math.sin(f * 2.31 * t + p * 2)); out[1] += room * (Math.sin(f * 1.17 * t + p * 1.7) * .7 + .3 * Math.sin(f * 2.77 * t + p)); out[2] += room * (Math.cos(f * .93 * t + p * 1.3) * .7 + .3 * Math.sin(f * 1.9 * t + p * 3)); return out
}
// Room for every speck. All the split sounds are looked at together: specks that crowd are eased apart, two sounds' specks of the same pitch are
// kept out of each other's direction from the chair, and last of all each one's swirl is held inside half the way to its nearest neighbour. That
// last step is what makes it certain: no two can ever touch, however full the air is.
export class Apart {
    constructor() {this.kept = new Map(); this.was = []; this.count = 0; this.gap = 0; this.fits = true}
    // looks again only when something has moved or changed
    update(objects, poseOf, on) {
        const now = [on ? 1 : 0], list = []; for (const o of objects) {if (!o.swarm) {continue} const p = poseOf(o), w = o.swarm; if (!p) {continue} list.push([o, p]); now.push(...p.rot, p.grow, ...o.size, w.n, w.buzz, w.low ? 1 : 0, w.round ? 1 : 0, Object.keys(ARRANGE).indexOf(w.shape)); if (w.moved) {for (const [i, m] of Object.entries(w.moved)) {now.push(+i, ...m)}}}
        // one cloud on its own keeps its spacing wherever it is carried, except that the ground may press on it
        if (list.length > 1 || list[0]?.[0].swarm.round) {for (const [, p] of list) {now.push(...p.pos)}} else if (list.length) {now.push(Math.min(list[0][1].pos[1] - ground.y, list[0][0].size[1] * .7 + .1))}
        if (now.length === this.was.length && now.every((v, i) => Math.abs(v - this.was[i]) < 2e-3)) {return false} this.was = now; this.kept.clear(); this.count = list.reduce((s, [o]) => s + Math.round(o.swarm.n), 0); if (on && this.count) {this.settle(list)} return true
    }
    settle(list) {
        const n = this.count, H = new Float32Array(n * 3), P = new Float32Array(n * 3), r = new Float32Array(n), band = new Uint8Array(n), who = new Uint16Array(n), at = [0, 0, 0]; let k = 0
        list.forEach(([o, p], s) => {const m = Math.round(o.swarm.n), q = {...o, swarm: {...o.swarm, n: m}}, room = Math.max(.02, roomFor(o, p)); for (let i = 0; i < m; i++, k++) {home(q, p, i, at); H.set(at, k * 3); r[k] = room; band[k] = sliceOf(i, m); who[k] = s}}); P.set(H)
        const cell = Math.max(.05, 2 * Math.min(1.5, r.reduce((a, b) => Math.max(a, b), 0))), key = (x, y, z) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0 & 4095, head = new Int32Array(4096), next = new Int32Array(n)
        const grid = () => {head.fill(-1); for (let i = 0; i < n; i++) {const h = key(Math.floor(P[i * 3] / cell), Math.floor(P[i * 3 + 1] / cell), Math.floor(P[i * 3 + 2] / cell)); next[i] = head[h]; head[h] = i}}, near = (i, f) => {const X = Math.floor(P[i * 3] / cell), Y = Math.floor(P[i * 3 + 1] / cell), Z = Math.floor(P[i * 3 + 2] / cell), seen = this.seen ??= []; seen.length = 0; for (let x = X - 1; x <= X + 1; x++) {for (let y = Y - 1; y <= Y + 1; y++) {for (let z = Z - 1; z <= Z + 1; z++) {const h = key(x, y, z); if (seen.includes(h)) {continue} seen.push(h); for (let j = head[h]; j >= 0; j = next[j]) {if (j !== i) {f(j)}}}}}}
        let calm = false; for (let turn = 0; turn < 14 && !calm; turn++) {
            calm = true
            // same pitch, different sounds: at least seven degrees between them as heard from the chair
            if (n <= 700 && turn < 9) {for (let i = 0; i < n; i++) {for (let j = i + 1; j < n; j++) {if (band[i] !== band[j] || who[i] === who[j]) {continue} const a = i * 3, b = j * 3, ax = P[a] - SEAT[0], ay = P[a + 1] - SEAT[1], az = P[a + 2] - SEAT[2], bx = P[b] - SEAT[0], by = P[b + 1] - SEAT[1], bz = P[b + 2] - SEAT[2], A = Math.hypot(ax, ay, az) || .01, B = Math.hypot(bx, by, bz) || .01; let ux = ax / A - bx / B, uy = ay / A - by / B, uz = az / A - bz / B, d = Math.hypot(ux, uy, uz); if (d > .122) {continue} calm = false; if (d < 1e-4) {ux = Math.cos(i); uy = .2; uz = Math.sin(i); d = 1.02} const g = (.128 - Math.min(d, .122)) * .5 / d; P[a] += ux * g * A; P[a + 1] += uy * g * A; P[a + 2] += uz * g * A; P[b] -= ux * g * B; P[b + 1] -= uy * g * B; P[b + 2] -= uz * g * B}}}
            grid(); for (let i = 0; i < n; i++) {near(i, j => {if (j < i) {return} const a = i * 3, b = j * 3, want = (r[i] + r[j]) * 1.02; let x = P[a] - P[b], y = P[a + 1] - P[b + 1], z = P[a + 2] - P[b + 2], d = Math.hypot(x, y, z); if (d >= want) {return} calm = false; if (d < 1e-5) {x = Math.cos(i * 2.4); y = Math.sin(i * 1.7); z = Math.sin(i * 2.4); d = Math.hypot(x, y, z)} const g = (want - Math.min(d, want)) * .5 / d; P[a] += x * g; P[a + 1] += y * g; P[a + 2] += z * g; P[b] -= x * g; P[b + 1] -= y * g; P[b + 2] -= z * g})}
            for (let i = 0; i < n; i++) {if (P[i * 3 + 1] < ground.y + .03) {P[i * 3 + 1] = ground.y + .03 + (i % 7) * .004}}
        }
        // the certain part
        grid(); const own = new Float32Array(n).fill(1e9); this.gap = 1e9; for (let i = 0; i < n; i++) {near(i, j => {const d = Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]); if (d < own[i]) {own[i] = d}}); this.gap = Math.min(this.gap, own[i])} this.fits = this.gap > .01
        k = 0; for (const [o] of list) {const m = Math.round(o.swarm.n), d = new Float32Array(m * 3), room = new Float32Array(m), most = roomFor(o, list.find(q => q[0] === o)[1]); for (let i = 0; i < m; i++, k++) {for (let c = 0; c < 3; c++) {d[i * 3 + c] = P[k * 3 + c] - H[k * 3 + c]} room[i] = Math.min(most, own[k] * .49)} this.kept.set(o.id, {d, room, n: m})}
    }
}
// which of its specks a band is in at this moment; -1 when it is in all of them at once
export const lit = (o, band, feed, t, many) => many < 2 ? 0 : o.swarm.flicker < .3 ? -1 : Math.floor(hash(Math.floor(t * o.swarm.flicker * (.8 + .4 * hash(band, 9)) + hash(band, 8 + feed) * 10), band * 2 + feed) * many)
// taking hold of some of the specks: who comes along, and by how much
export const gather = (o, pose, i, mode, reach) => {
    const n = Math.round(o.swarm.n), a = home(o, pose, i, [0, 0, 0]), b = [0, 0, 0], R = Math.max(.12, reach ?? (o.size[0] + o.size[1] + o.size[2]) / 6 * .55), r = []; for (let j = 0; j < n; j++) {
        let k = 0; if (mode === "speck") {k = j === i ? 1 : 0} else if (mode === "pitch") {k = sliceOf(j, n) === sliceOf(i, n) ? 1 : 0} else {home(o, pose, j, b); const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / R; k = Math.exp(-d * d)} if (k > .03) {r.push([j, k, [...(o.swarm.moved?.[j] ?? [0, 0, 0])]])}
    } return r
}
export const haul = (o, pose, held, dx, dy, dz) => {const v = rotate([-pose.rot[0], -pose.rot[1], -pose.rot[2], pose.rot[3]], dx, dy, dz, [0, 0, 0]).map((q, c) => q * 2 / pose.grow / Math.max(.01, o.size[c])), moved = {...o.swarm.moved}; for (const [j, k, was] of held) {moved[j] = was.map((q, c) => Math.round((q + v[c] * k) * 1e3) / 1e3)} o.swarm.moved = moved}
export const split = (o, on = true) => {if (on && !o.swarm) {o.swarm = newSwarm(); o.unsplit = [...o.size]; const m = Math.cbrt(o.size[0] * o.size[1] * o.size[2]); if (m < 2.2) {o.size = o.size.map(v => v * 2.2 / m)}} else if (!on && o.swarm) {o.swarm = null; if (o.unsplit) {o.size = [...o.unsplit]} o.unsplit = null}}
// every sound at once. Coming back, each is whole again at the size it had, wherever it stands; the cloud it was is remembered for the next time
export const splitAll = (scene, on) => {const all = scene.objects, n = Math.round(clamp(640 / Math.max(1, all.length), 16, 48)); for (const o of all) {
    if (on && !o.swarm) {const was = o.rested; split(o); if (was) {o.swarm = structuredClone(was.swarm); o.size = [...was.size]} else {o.swarm.n = n} o.rested = null}
    else if (!on && o.swarm) {o.rested = {swarm: structuredClone(o.swarm), size: [...o.size]}; split(o, false)}
}}
export const allSplit = scene => scene.objects.length > 0 && scene.objects.every(o => o.swarm)
// No two sounds in the same slice of pitch at the same moment. In each slice the one that is louder at the chair holds it, and the others step back until it
// lets go. To take a slice over, a sound has to be clearly louder, or the holder gone quiet, so they do not flutter.
export const STEP_BACK = .03
export class Turns {
    constructor() {this.owner = Array(SLICES).fill(null); this.since = new Float32Array(SLICES)}
    // list: the split sounds, each with heard (how loud each slice is at the chair) and duty (how far open it is, where it is heading in dutyTo)
    settle(list, on, dt) {
        for (let k = 0; k < SLICES; k++) {
            let best = null, top = 1e-9, held = null; for (const s of list) {if (s.heard[k] > top) {top = s.heard[k]; best = s} if (s === this.owner[k]) {held = s}}
            this.since[k] += dt; if (!held || held.heard[k] < 1e-9 || best !== held && this.since[k] > .045 && top > held.heard[k] * 1.6) {if (best !== held) {this.since[k] = 0} this.owner[k] = best}
            for (const s of list) {s.dutyTo[k] = on && this.owner[k] && s !== this.owner[k] ? STEP_BACK : 1}
        }
    }
}
export const swarmRows = (app, o) => {
    const w = o.swarm, S = (k, label, min, max, fmt, more) => ({t: "slider", k: "sw" + k, label, min, max, get: () => w[k], set: v => {w[k] = v}, fmt, ...more}), wide = () => Math.cbrt(o.size[0] * o.size[1] * o.size[2]); if (!w) {return []}
    return [{t: "toggle", label: "Particles never overlap", say: "for every split sound at once", get: () => app.scene.apart !== false, set: v => {app.scene.apart = v}}, {t: "toggle", label: "No clashing pitches", say: "no two split sounds hold the same pitch at once: the stronger has it, the other steps back until it is free", get: () => !!app.scene.clear, set: v => {app.scene.clear = v}}, {t: "slider", k: "swwide", label: "Compact or wide", min: .15, max: 60, log: 1, get: wide, set: v => {const k = v / wide(); o.size = o.size.map(q => q * k)}, fmt: v => v < 1 ? `${Math.round(v * 100)} cm across` : `${v.toFixed(1)} m across`, ends: ["a pinch", "the whole sky"]}, S("n", "How many specks", 4, 160, v => `${Math.round(v)}`, {log: 1}), {t: "choice", label: "Set out as", get: () => w.shape, set: v => {w.shape = v}, opts: Object.entries(ARRANGE).map(([v, say]) => ({v, name: v, say}))},
        S("buzz", "Swirl on the spot", 0, 1, v => v < .02 ? "perfectly still" : `${Math.round(v * 100)}%`), S("pace", "How fast they buzz", .1, 8, v => v < .5 ? "drifting" : v < 2 ? "hovering" : v < 5 ? "buzzing" : "frantic", {log: 1}), S("flicker", "Hopping between specks", 0, 40, v => v < .3 ? "each note in all its specks" : `${v.toFixed(0)} times a second`),
        ...(w.gait ? [S("sync", "In step with each other", 0, 1, v => v < .05 ? "each to its own" : v > .95 ? "as one" : `${Math.round(v * 100)}%`)] : []), {t: "choice", label: "Each speck moves like", get: () => !w.gait && w.buzz < .02 && !w.burst ? "still" : w.gait ?? "", set: v => {if (v === "still") {w.gait = ""; w.buzz = 0; w.burst = 0; return} w.gait = v; w.sync ??= 0; w.buzz = Math.max(w.buzz, v ? .6 : .3)}, opts: [{v: "still", name: "Not at all", say: "every speck holds still where it is: no swirl, no bursts"}, {v: "", name: "An insect on a thread", say: "the plain swirl"}, ...Object.entries(GAITS).map(([v, g]) => ({v, name: v, say: g.say}))]},
        {t: "choice", label: "Burst on every hit", get: () => BLASTS.reduce((a, b) => Math.abs(b[0] - (w.burst ?? 0)) < Math.abs(a[0] - (w.burst ?? 0)) ? b : a)[0], set: v => {w.burst = v}, opts: BLASTS.map(([v, name]) => ({v, name, say: v ? "loud moments throw the specks out, and they settle back" : null}))}, ...(w.burst ? [S("burst", "Size of the burst", .05, 1, v => `up to ${(1 + Math.pow(v, 1.4) * 7).toFixed(1)} times as wide`)] : []), {t: "choice", label: "Taking hold of a speck moves", get: () => w.grip ?? "whole", set: v => {w.grip = v}, opts: Object.entries(GRIPS).map(([v, name]) => ({v, name: name[0].toUpperCase() + name.slice(1), say: v === "handful" ? "those near it follow, less the further they are" : v === "pitch" ? "every speck carrying the same notes" : null}))}, ...(w.moved ? [{t: "buttons", opts: [{name: "Put the specks back", do: () => {w.moved = null}}]}] : []), {t: "toggle", label: "Keep the low notes together", say: "scattered low notes go thin", get: () => w.low, set: v => {w.low = v}}, {t: "toggle", label: "All round me", say: "the cloud is centred on your chair", get: () => w.round, set: v => {w.round = v}}, {t: "note", text: "Stretch it with the Stretch tool, or with both hands in a headset, to blow the cloud up or pack it in. Hold still first and the change is recorded."}]
}
