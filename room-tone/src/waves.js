// The sound, made visible. What every track sounds like from the chair, folded to UHJ; who is standing on whom; and what
// the springs, doors and shoves are really doing. In the room itself each sound sends out waves in its own colour.
import * as T from "three"
import {BANDS, bandHz} from "./lens.js"
import {encode, label, LINES, place, reading} from "./guide.js"
import {SEAT, clamp, objectPose, propPose, emitters, ground} from "./field.js"
import {chart, route, wallsOf} from "./routes.js"
import {kindOf} from "./instruments.js"
import {FONT} from "./studio.js"
import {layersOf, ratio, PARTS} from "./squeeze.js"
import {hasMoves} from "./song.js"

const dB = p => 10 * Math.log10(p + 1e-12), INK = "#ece6d4", DIM = "#a9b8ba", WELL = "#141c20", RED = "#ff5a46"
const HZ = Array.from({length: BANDS}, (_, b) => bandHz(b)), tint = (hex, a) => {const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`}
export const WORDS = [[40, "rumble"], [90, "boom"], [260, "warmth"], [1000, "voice"], [3300, "bite"], [10000, "sparkle"]]
// Drums shove, a Bass shoves
const many = name => /[^su]s$/i.test(name), is = name => many(name) ? "are" : "is"
const HITS = new Set(["kick", "snare", "drums", "toms", "hand", "kettle", "clap", "block"])
const wordAt = hz => hz < 55 ? "in the rumble" : hz < 160 ? "in the boom" : hz < 500 ? "in the warm low middle" : hz < 2000 ? "in the middle, where voices live" : hz < 6000 ? "in the bite" : "in the sparkle"
export const pitch = hz => hz < 1000 ? `${Math.round(hz / 5) * 5} Hz` : `${(hz / 1000).toFixed(hz < 3000 ? 1 : 0)} kHz`
// how loud a band seems, not how strong it is: the ear is dull at the bottom, and doubling the loudness takes ten times the power
const EAR = HZ.map(f => {const k = f * f; return Math.pow(10, .3 * ((20 * Math.log10(148693636 * k * k / ((k + 424.36) * Math.sqrt((k + 11599.29) * (k + 544496.41)) * (k + 148693636))) + 2) * .5) / 10)}), seem = (p, b) => Math.pow(p, .3) * EAR[b]
const PULL = {kick: 5, bass: 5, synthbass: 5, upright: 5, voice: 6, spoken: 6, snare: 4, drums: 4}
export class Waves {
    constructor(app) {
        this.app = app; this.on = false; this.data = new Map(); this.pairs = new Map(); this.issues = []; this.pick = 0; this.canvas = document.createElement("canvas"); this.w = 0; this.h = 0; this.pane = "all"; this.clock = 0
        this.group = new T.Group(); this.lines = new Map(); this.links = []
    }
    forget() {this.data.clear(); this.pairs.clear(); this.issues = []; this.pick = 0}
    // ---- listening
    take(state) {
        if (!this.on) {return} const now = performance.now(), objects = this.app.scene.objects
        for (const [id, v] of Object.entries(state.voices)) {
            let d = this.data.get(id); if (!d) {this.data.set(id, d = {seen: 0, before: new Float32Array(BANDS), after: new Float32Array(BANDS), L: new Float32Array(BANDS), R: new Float32Array(BANDS), now: new Float32Array(BANDS), tone: [.34, .33, .33], hist: []})}
            if (state.playing) {d.hist.push({top: v[6], out: v[7], gr: v[4], push: v[5], gate: v[2], level: v[0], caught: v[8] ?? 0, hushed: v[9] ?? 0, press: v[10] ?? []}); if (d.hist.length > 320) {d.hist.shift()}}
        }
        for (const id of this.data.keys()) {if (!state.voices[id]) {this.data.delete(id); for (const k of this.pairs.keys()) {if (k.includes(id)) {this.pairs.delete(k)}}}}
        for (const [id, x] of Object.entries(state.looks ?? {})) {
            const d = this.data.get(id); if (!d) {continue} this.app.loom.take(id, x)
            // remember about three seconds: long enough to be steady, short enough to follow the hand
            const k = d.seen ? 1 - Math.exp(-(now - d.seen) / 3000) : 1; d.seen = now; let low = 0, mid = 0, high = 0
            for (let b = 0; b < BANDS; b++) {
                d.before[b] += (x[b] - d.before[b]) * k; d.after[b] += (x[BANDS + b] - d.after[b]) * k; d.L[b] += (x[BANDS * 2 + b] - d.L[b]) * k; d.R[b] += (x[BANDS * 3 + b] - d.R[b]) * k; d.now[b] = x[BANDS * 2 + b] + x[BANDS * 3 + b]
                const s = seem(d.now[b], b); if (HZ[b] < 220) {low += s} else if (HZ[b] < 2200) {mid += s} else {high += s}
            }
            const all = low + mid + high; if (all > 1e-6) {d.tone = d.tone.map((t, i) => t + ([low, mid, high][i] / all - t) * .4)}
            // its usual loudness, leaving out the silences between phrases
            let whole = 0; for (let b = 0; b < BANDS; b++) {whole += x[BANDS + b]} d.most = Math.max((d.most ?? 0) * .995, whole); if (whole > d.most * .02 && whole > 1e-6) {const q = d.body ? k * .7 : 1; d.body ??= new Float32Array(BANDS); for (let b = 0; b < BANDS; b++) {d.body[b] += (x[BANDS + b] - d.body[b]) * q}}
            // two sounds only fight when they sound at the same moment, so count what they share moment by moment
            for (const [other, e] of this.data) {
                if (other === id || !e.seen) {continue} const key = id < other ? id + "|" + other : other + "|" + id; let p = this.pairs.get(key); if (!p) {this.pairs.set(key, p = new Float32Array(BANDS))}
                const fresh = now - e.seen < 700; for (let b = 0; b < BANDS; b++) {p[b] += ((fresh ? Math.min(d.now[b], e.now[b]) : 0) - p[b]) * k * .5}
            }
        }
        if (now - this.clock > 500 && state.playing) {this.clock = now; this.judge(objects)}
    }
    heard(d) {let L = 0, R = 0, all = 0, s = 0; for (let b = 0; b < BANDS; b++) {L += d.L[b]; R += d.R[b]; const v = seem(d.L[b] + d.R[b], b); all += v} s = clamp((L - R) / (L + R + 1e-12), -1, 1); return {L, R, all, lean: s, dB: dB(L + R)}}
    // how much two sounds stand on each other. Low notes have no direction worth speaking of, so only the rest can be saved by moving apart.
    shared(a, b, leanA, leanB, both) {
        const apart = Math.abs(leanA - leanB), out = new Float32Array(BANDS); let sum = 0, A = 0, B = 0
        for (let i = 0; i < BANDS; i++) {
            const pa = a.L[i] + a.R[i], pb = b.L[i] + b.R[i]; A += seem(pa, i); B += seem(pb, i); if (pa < 1e-9 || pb < 1e-9) {continue}
            const near = HZ[i] < 160 ? 1 : 1 - .82 * clamp(apart / (HZ[i] < 400 ? 1.4 : 1)), ratio = Math.min(pa, pb) / Math.max(pa, pb); out[i] = seem(Math.min(both[i], pa, pb), i) * near * (ratio < .02 ? ratio / .02 : 1); sum += out[i]
        }
        return {part: sum / (Math.min(A, B) + 1e-9), bands: out, A, B}
    }
    judge(objects) {
        const list = objects.filter(o => {const d = this.data.get(o.id); return d?.seen && !o.mute}).map(o => ({o, d: this.data.get(o.id), h: this.heard(this.data.get(o.id))})), loudest = Math.max(-90, ...list.map(q => q.h.dB)), found = []
        for (let i = 0; i < list.length; i++) {for (let k = 0; k < i; k++) {
            const a = list[i], b = list[k]; if (a.h.dB < loudest - 32 || b.h.dB < loudest - 32) {continue}
            const both = this.pairs.get(a.o.id < b.o.id ? a.o.id + "|" + b.o.id : b.o.id + "|" + a.o.id); if (!both) {continue}
            const s = this.shared(a.d, b.d, a.h.lean, b.h.lean, both), key = [a.o.id, b.o.id].sort().join("|"), was = this.issues.find(q => q.key === key), limit = was ? .42 : .5
            if (s.part < limit) {continue} const [strong, weak] = a.h.all > b.h.all ? [a, b] : [b, a], buried = weak.h.all < strong.h.all * .5
            // something faint behind something loud is background, not a fight, unless it is a voice that should be heard
            if (weak.h.all < strong.h.all * .33 && !["voice", "spoken"].includes(kindOf(weak.o))) {continue}
            // where most of it happens: grow outward from the worst band
            let top = 0; for (let n = 1; n < BANDS; n++) {if (s.bands[n] > s.bands[top]) {top = n}} let lo = top, hi = top; while (lo > 0 && s.bands[lo - 1] > s.bands[top] * .55) {lo--} while (hi < BANDS - 1 && s.bands[hi + 1] > s.bands[top] * .55) {hi++}
            found.push({key, kind: "clash", a: a.o, b: b.o, part: s.part, top, lo, hi, buried, strong: strong.o, weak: weak.o, score: s.part * (1 + Math.min(a.h.all, b.h.all) / (Math.max(...list.map(q => q.h.all)) + 1e-9)), text: this.words(strong, weak, HZ[top], HZ[lo], HZ[hi], buried), cures: this.cures(a, b, HZ[top], list, buried ? weak : null), since: was?.since ?? performance.now()})
        }}
        // what UHJ itself asks: the lowest sounds belong in the middle, where both channels carry them together
        for (const {o, d, h} of list) {
            let low = 0, all = 0; for (let b = 0; b < BANDS; b++) {const s = d.L[b] + d.R[b]; all += s; if (HZ[b] < 130) {low += s}}
            const r = h.dB > loudest - 14 && low > all * .6 && !hasMoves(o) && !["voice", "spoken", "choir"].includes(kindOf(o)) ? reading({...o, ...objectPose(o, this.app.now())}) : null
            if (r && (Math.abs(r.side) > 7 || r.step > 95)) {found.push({key: "low" + o.id, kind: "low", a: o, score: .5, text: `${o.name} ${is(o.name)} mostly low notes, but ${many(o.name) ? "stand" : "stands"} ${r.step > 95 ? "behind you, where the two speakers pull against each other" : "far to one side"}. In UHJ, lows are strongest in the centre.`, cures: [{name: "Bring it to the centre", do: () => this.move(o, 0, 1)}]})}
        }
        const chosen = this.issues[this.pick]?.key, first = this.issues[0]
        // news stays up long enough to read, and the worst one keeps its place until another is clearly worse
        for (const q of this.issues) {if (q.since && performance.now() - q.since < 2500 && !found.some(f => f.key === q.key) && objects.includes(q.a) && (!q.b || objects.includes(q.b))) {found.push(q)}}
        this.count = found.length; this.issues = found.sort((x, y) => y.score * (y.key === first?.key ? 1.25 : 1) - x.score * (x.key === first?.key ? 1.25 : 1)).slice(0, 5); const at = this.issues.findIndex(q => q.key === chosen); this.pick = at >= 0 && this.held ? at : 0; this.app.paneStale = true; this.app.slate.stale = true
    }
    words(strong, weak, hz, lo, hi, buried) {const where = hi / lo < 1.6 ? `around ${pitch(hz)}` : `from ${pitch(lo)} to ${pitch(hi)}`; return buried ? `Clashing: ${strong.o.name} ${is(strong.o.name)} covering ${weak.o.name} ${where}, ${wordAt(hz)}.` : `Clashing: ${strong.o.name} and ${weak.o.name} are fighting ${where}, ${wordAt(hz)}.`}
    // what would help, in this room, with these sounds
    cures(a, b, hz, list, weak) {
        const pull = q => (PULL[kindOf(q.o)] ?? 1) + q.h.all / 1e3, [stay, go] = pull(a) >= pull(b) ? [a, b] : [b, a], out = [], app = this.app, free = o => !hasMoves(o) && !["Orbit", "Fly past", "Spiral", "Wander"].includes(o.motion)
        if (hz < 160) {
            // the short, hitting one pushes the long one aside
            const punch = q => {const h = q.d.hist.slice(-160), m = Math.max(...h.map(x => x.out), 1e-6); return h.reduce((s, x) => s + x.out, 0) / (h.length || 1) / m}, [hit, long] = punch(a) < punch(b) ? [a, b] : [b, a]
            if (HITS.has(kindOf(hit.o)) && !HITS.has(kindOf(long.o)) && long.o.shovedBy !== hit.o.id && hit.o.shovedBy !== long.o.id) {out.push({name: `Let ${hit.o.name} push ${long.o.name} aside`, do: () => {app.mark(); long.o.shovedBy = hit.o.id; long.o.shove = Math.max(.5, long.o.shove ?? .5); app.select(long.o.id); this.say(`${long.o.name} now ${many(long.o.name) ? "duck" : "ducks"} each time ${hit.o.name} ${many(hit.o.name) ? "hit" : "hits"}. Watch it squeeze.`)}})}
        } else if (free(go.o)) {
            const flat = Math.hypot(go.o.pos[0], go.o.pos[2]), h = go.o.pos[1] - SEAT[1]; let best = null
            for (const i of [1, 2, 4]) {for (const side of [-1, 1]) {
                const angle = LINES[i].a * side * Math.PI / 180, e = encode(Math.sin(angle) * flat, h, -Math.cos(angle) * flat), L = e.l[0] ** 2 + e.l[1] ** 2, R = e.r[0] ** 2 + e.r[1] ** 2, lean = (L - R) / (L + R); let load = i === 4 ? .06 : 0
                for (const q of list) {if (q === go) {continue} const both = this.pairs.get(go.o.id < q.o.id ? go.o.id + "|" + q.o.id : q.o.id + "|" + go.o.id); if (both) {const p = this.shared(go.d, q.d, lean, q.h.lean, both).part; load += p * p}}
                if (!best || load < best.load) {best = {load, i, side, lean}}
            }}
            if (best && Math.abs(best.lean - stay.h.lean) > Math.abs(go.h.lean - stay.h.lean) + .15) {out.push({name: `Move ${go.o.name} to the ${best.side < 0 ? "left" : "right"}`, do: () => this.move(go.o, best.i, best.side)})}
        }
        // a buried sound comes forward, or what buries it goes back; pushing the buried one further off would only lose it
        if (weak && free(weak.o) && Math.hypot(...weak.o.pos.map((v, i) => v - SEAT[i])) > 1.6) {out.push({name: `Bring ${weak.o.name} nearer`, do: () => {app.mark(); const o = weak.o, k = .68; o.pos = [o.pos[0] * k, SEAT[1] + (o.pos[1] - SEAT[1]) * k, o.pos[2] * k]; app.select(o.id); this.say(`${o.name} ${is(o.name)} closer now, and clearer.`)}})}
        const back = weak ? (weak === a ? b : a) : go
        if (free(back.o)) {out.push({name: `Step ${back.o.name} back`, do: () => {app.mark(); const o = back.o, k = 1.55; o.pos = [o.pos[0] * k, Math.max(ground.y + .2, SEAT[1] + (o.pos[1] - SEAT[1]) * k), o.pos[2] * k]; app.select(o.id); this.say(`${o.name} ${is(o.name)} further off now, and softer.`)}})}
        return out.slice(0, 2)
    }
    move(o, line, side) {const app = this.app, was = Math.atan2(o.pos[0], -o.pos[2]); app.mark(); app.guide.put(o, line, side); const a = (was - Math.atan2(o.pos[0], -o.pos[2])) / 2, [x, y, z, w] = o.rot, s = Math.sin(a), c = Math.cos(a); o.rot = [c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y]; app.select(o.id); this.say(`${o.name} ${is(o.name)} on the ${LINES[line].name.toLowerCase()} line now. Give it a few seconds to settle.`)}
    say(text) {this.app.touch(true); this.app.say(text)}
    get worst() {return this.issues[this.pick] ?? null}
    summary() {if (!this.app.isPlaying && !this.data.size) {return "Press play to see the waves."} const w = this.worst; return w ? w.text : [...this.data.values()].some(d => d.seen) ? "Nothing is clashing. Every sound has room of its own." : "Listening..."}
    // what the forces did to one sound over the last eight seconds, in words
    squeeze(o) {
        const h = this.data.get(o.id)?.hist ?? []; if (h.length < 40) {return "Listening..."} const live = h.filter(x => x.top > .002); if (live.length < 12) {return `${o.name} ${is(o.name)} silent just now.`}
        const most = k => Math.max(...live.map(k)), share = f => live.filter(f).length / live.length, bully = this.app.scene.objects.find(q => q.id === o.shovedBy), out = [], gr = most(x => x.gr), push = most(x => x.push), shut = share(x => x.gate < .5)
        const swing = k => {const s = live.map(k).map(v => 20 * Math.log10(v + 1e-6)).sort((a, b) => a - b); return s[Math.floor(s.length * .95)] - s[Math.floor(s.length * .3)]}
        if (gr > .7) {const a = swing(x => x.top), b = swing(x => x.out); out.push(`The spring holds the loud parts down by up to ${gr.toFixed(0)} dB, ${Math.round(share(x => x.gr > .7) * 100)}% of the time.${a - b > .8 ? ` Loud and quiet were ${a.toFixed(0)} dB apart; now ${b.toFixed(0)}.` : ""}${gr > 14 ? " That is squashing it flat." : gr > 7 ? " Firm, and you can hear it work." : " Gentle."}`)}
        else if (o.spring > 0) {out.push("The spring is on, but nothing is loud enough to press it.")}
        if (push > .7 && bully) {out.push(`${bully.name} ${many(bully.name) ? "shove" : "shoves"} it down by up to ${push.toFixed(0)} dB.`)}
        if (o.door > 0) {out.push(shut > .02 ? `The door is shut ${Math.round(shut * 100)}% of the time.` : "The door never needs to shut.")}
        const hit = most(x => x.caught), soft = most(x => x.hushed); if (hit > .5) {out.push(`The limiter catches ${hit.toFixed(0)} dB off the worst peak.`)} else if (o.fx?.limit < 0) {out.push("The limiter is on, but nothing reaches its ceiling.")} if (soft > 1) {out.push(`The de-esser softens the S sounds by up to ${soft.toFixed(0)} dB.`)}
        if (layersOf(o).length) {out.unshift(this.app.squeeze.notes(o))}
        if (o.fx?.off) {return `${o.name}: effects are switched off, so you hear it plain.`}
        return out.length ? out.join(" ") : `Nothing is holding ${o.name} down. Take hold of its wave and press it toward the middle, or pull it outward.`
    }

    peakOf(o) {const h = this.data.get(o.id)?.hist; return h?.length > 40 ? Math.max(...h.map(q => q.out)) : 0}
    // everything between the recording and the ears, read as if it were four knobs on an EQ
    tone(o) {
        const d = this.data.get(o.id); if (!d?.seen) {return "Play a part where it is heard, and I will show you the EQ its body and the room are giving it."}
        const parts = [["boom", 40, 160], ["warmth", 160, 600], ["voice", 600, 2500], ["bite", 2500, 12000]].map(([name, a, b]) => {let was = 0, now = 0; for (let i = 0; i < BANDS; i++) {if (HZ[i] >= a && HZ[i] < b) {was += d.before[i]; now += d.L[i] + d.R[i]}} return {name, was, now}})
        const all = parts.reduce((s, p) => s + p.was, 0) + 1e-12, real = parts.filter(p => p.was > all * .002 && p.now > 0); if (real.length < 2) {return "This sound lives in one narrow part, so there is little for the room to tilt."}
        const mid = real.reduce((s, p) => s + dB(p.now / p.was), 0) / real.length
        return `The EQ its body and place give it now: ${real.map(p => {const v = Math.round(dB(p.now / p.was) - mid); return `${p.name} ${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}`}).join(", ")} dB.`
    }
    // what an engineer would notice in this sound, from its own recording and nothing else
    diagnose(o) {
        const d = this.data.get(o.id), h = d?.hist ?? []; if (!this.on) {return null} if (!d?.seen || h.length < 120) {return "Listening. Play a part where it is heard."}
        const kind = kindOf(o), low = ["kick", "bass", "synthbass", "upright", "drums", "toms", "kettle", "synth", "hand", "organ", "piano", "cello"].includes(kind), sum = (a, b) => {let s = 0; for (let i = 0; i < BANDS; i++) {if (HZ[i] >= a && HZ[i] < b) {s += d.before[i]}} return s}, all = sum(20, 21000) + 1e-12, out = [], tops = h.map(q => 20 * Math.log10(q.top + 1e-6)).sort((a, b) => a - b), at = q => tops[Math.floor((tops.length - 1) * q)], loud = at(.95)
        if (loud < -58) {return `${o.name} ${is(o.name)} silent here. Play a part where it is heard.`}
        if (!low && dB(sum(20, 70) / all) > -16) {out.push("rumble under it (try Low cut)")} if (!low && dB(sum(180, 420) / all) > -2.2) {out.push("a lot of low middle, which can sound muddy")}
        if (at(.12) > loud - 48 && at(.12) < loud - 24 && at(.12) > -75) {out.push("noise between the notes (try Noise gate)")} if (["voice", "spoken", "choir"].includes(kind) && sum(5000, 10500) > sum(900, 3000) * .5) {out.push("sharp S sounds (try De-esser)")}
        if (at(1) > at(.9) + 9) {out.push("a few hits much louder than the rest (try Limiter)")} else if (["voice", "spoken", "bass", "upright", "acoustic", "guitar"].includes(kind) && at(.95) - at(.6) > 14) {out.push("loud and quiet moments far apart (try Compressor)")}
        return out.length ? `I hear ${out.join(", and ")}. Trust your ears over mine.` : "I hear nothing that needs an effect. Place it well and leave it alone."
    }

    // is this point on the wave that can be squeezed? Gives how far from its middle line, 0 to 1.
    grip(px, py, loose = false) {const P = this.pad; if (!P || !loose && (this.pane !== "all" && this.pane !== "press" || px < P.x || px > P.x + P.w || py < P.y + 24 || py > P.y + P.h - 58)) {return null} const wave = P.h - 30 - 56 - 8; return Math.abs(py - (P.y + 30 + wave / 2)) / (wave / 2)}
    // ---- the picture
    size(w, h, dpr) {if (w === this.w && h === this.h && dpr === this.dpr) {return} this.w = w; this.h = h; this.dpr = dpr; this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.canvas.style.width = w + "px"; this.canvas.style.height = h + "px"}
    paint() {
        const g = this.canvas.getContext("2d"), {w, h} = this; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, w, h); if (!w) {return}
        const all = this.app.scene.objects.filter(o => this.data.get(o.id)?.seen && !o.mute), wide = this.pane === "all" && w > 780
        this.top = Math.max(-60, ...all.map(o => {const d = this.data.get(o.id); let m = -90; for (let b = 0; b < BANDS; b++) {m = Math.max(m, dB(d.L[b] + d.R[b]), o === this.app.selected ? dB(d.before[b]) - 8 : -90)} return m})) + 5; this.ceil = this.ceil === undefined ? this.top : this.ceil + (this.top - this.ceil) * .08
        if (wide) {const a = Math.round(w * .44), b = Math.round(w * .22); this.spectrum(g, 0, 0, a - 6, h, all); this.map(g, a + 4, 0, b - 8, h, all); this.press(g, a + b + 4, 0, w - a - b - 4, h)}
        else if (this.pane === "map") {this.map(g, 0, 0, w, h, all)} else if (this.pane === "press") {this.press(g, 0, 0, w, h)} else {this.spectrum(g, 0, 0, w, h, all)}
    }
    frame(g, x, y, w, h, title) {g.fillStyle = WELL; g.beginPath(); g.roundRect(x, y, w, h, 7); g.fill(); g.font = `600 14px ${FONT}`; g.textAlign = "left"; g.fillStyle = INK; g.fillText(title, x + 11, y + 19)}
    curve(g, pts) {g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) {const [x, y] = pts[i], [u, v] = pts[i + 1]; g.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2)} g.lineTo(...pts.at(-1))}
    spectrum(g, x, y, w, h, all) {
        const sel = this.app.selected, now = this.worst, X = b => x + 10 + (w - 20) * (b + .5) / BANDS, base = y + h - 34, tall = h - 34 - 30, Y = p => base - tall * clamp((dB(p) - this.ceil + 54) / 54), at = hz => X(3 * Math.log2(hz / HZ[0])); this.frame(g, x, y, w, h, "How loud, low notes to high")
        g.save(); g.beginPath(); g.rect(x, y + 24, w, h - 24); g.clip()
        g.textAlign = "center"; for (const [hz, word] of WORDS) {const u = at(hz); g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 1; g.beginPath(); g.moveTo(u, y + 28); g.lineTo(u, base); g.stroke(); g.fillStyle = INK; g.font = `600 13px ${FONT}`; g.fillText(word, u, base + 15); g.fillStyle = DIM; g.font = `400 12px ${FONT}`; g.fillText(pitch(hz), u, base + 28)}
        for (const o of [...all].sort((a, b) => (a === sel) - (b === sel))) {
            const d = this.data.get(o.id), pts = HZ.map((_, b) => [X(b), Y(d.L[b] + d.R[b])]); pts.unshift([x + 10, pts[0][1]]); pts.push([x + w - 10, pts.at(-1)[1]])
            const faded = sel && o !== sel && now?.a !== o && now?.b !== o; this.curve(g, pts); g.strokeStyle = tint(o.color, faded ? .5 : 1); g.lineWidth = o === sel ? 3 : 1.8; g.stroke(); g.lineTo(x + w - 10, base); g.lineTo(x + 10, base); g.closePath(); g.fillStyle = tint(o.color, o === sel ? .3 : faded ? .05 : .13); g.fill()
        }
        if (sel && this.data.get(sel.id)?.seen) {const d = this.data.get(sel.id), pts = HZ.map((_, b) => [X(b), Y(d.before[b])]); this.curve(g, pts); g.setLineDash([5, 5]); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.5; g.stroke(); g.setLineDash([])}
        if (now?.kind === "clash") {
            const u0 = X(now.lo) - (w - 20) / BANDS / 2, u1 = X(now.hi) + (w - 20) / BANDS / 2; g.fillStyle = "rgba(255,90,70,.17)"; g.fillRect(u0, y + 26, u1 - u0, base - y - 26); g.strokeStyle = RED; g.lineWidth = 1.5; g.strokeRect(u0, y + 26, u1 - u0, base - y - 26)
            g.font = `600 14px ${FONT}`; const mid = clamp((u0 + u1) / 2, x + 46, x + w - 46); g.fillStyle = RED; g.beginPath(); g.roundRect(mid - 37, y + 30, 74, 20, 4); g.fill(); g.fillStyle = "#1a0d0a"; g.textAlign = "center"; g.fillText("Clashing", mid, y + 45)
        }
        g.restore()
        if (sel && w > 330) {g.textAlign = "right"; g.font = `400 13px ${FONT}`; g.fillStyle = DIM; g.fillText(`dashed: ${sel.name} as recorded`, x + w - 11, y + 19)}
    }
    map(g, x, y, w, h, all) {
        const sel = this.app.selected, now = this.worst, base = y + h - 24, tall = h - 24 - 30, Y = b => base - tall * (b + .5) / BANDS, half = w / 2 - 26, mid = x + w / 2; this.frame(g, x, y, w, h, "Left to right, in the UHJ print"); g.save(); g.beginPath(); g.rect(x, y + 24, w, h - 24); g.clip()
        g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; for (const k of [-1, 0, 1]) {g.beginPath(); g.moveTo(mid + k * half, y + 28); g.lineTo(mid + k * half, base); g.stroke()} g.font = `400 12px ${FONT}`; g.fillStyle = DIM; g.textAlign = "left"; g.fillText("left", x + 9, base + 15); g.textAlign = "right"; g.fillText("right", x + w - 9, base + 15); g.textAlign = "center"; g.fillText("centre", mid, base + 15)
        for (const o of [...all].sort((a, b) => (a === sel) - (b === sel))) {
            const d = this.data.get(o.id); let most = 0; const s = HZ.map((_, b) => {const v = seem(d.L[b] + d.R[b], b); most = Math.max(most, v); return v}), room = Math.max(...all.map(q => {const e = this.data.get(q.id); return Math.max(...HZ.map((_, b) => seem(e.L[b] + e.R[b], b)))}), 1e-6), out = [], back = []
            for (let b = 0; b < BANDS; b++) {const side = clamp((dB(d.L[b]) - dB(d.R[b])) / 18, -1, 1), wide = s[b] > most * .06 ? 1 + 21 * s[b] / room : 0, u = mid - side * half; out.push([u - wide, Y(b)]); back.push([u + wide, Y(b)])}
            const float = reading({...o, ...objectPose(this.app.seen(o), this.app.now())}).step > 95; g.fillStyle = tint(o.color, o === sel ? .75 : float ? .12 : .42); g.strokeStyle = tint(o.color, .95); g.lineWidth = o === sel ? 2.2 : 1.2; if (float) {g.setLineDash([3, 3])}
            for (let b = 0; b < BANDS; b++) {if (s[b] <= most * .12) {continue} let e = b; while (e < BANDS - 1 && s[e + 1] > most * .12) {e++} const l = out.slice(b, e + 1), r = back.slice(b, e + 1); if (l.length === 1) {l.push([l[0][0], l[0][1] - 5]); r.push([r[0][0], r[0][1] - 5])} this.curve(g, [...l, ...r.reverse()]); g.closePath(); g.fill(); g.stroke(); b = e}
            g.setLineDash([])
        }
        if (now?.kind === "clash") {const a = this.data.get(now.a.id), b = this.data.get(now.b.id); if (a && b) {const u = d => mid - clamp((dB(d.L[now.top]) - dB(d.R[now.top])) / 18, -1, 1) * half, p = u(a), q = u(b); g.strokeStyle = RED; g.lineWidth = 2.5; g.beginPath(); g.ellipse((p + q) / 2, (Y(now.lo) + Y(now.hi)) / 2, Math.abs(p - q) / 2 + 26, Math.max(12, (Y(now.lo) - Y(now.hi)) / 2 + 9), 0, 0, 7); g.stroke()}}
        g.restore()
    }
    press(g, x, y, w, h) {
        const o = this.app.selected ?? this.app.scene.objects.find(q => q.id === this.app.lastSound); this.frame(g, x, y, w, h, o ? `${o.name}: press it flat, or pull it open` : "Choose a sound to squeeze it"); if (!o) {return} this.pad = {x, y, w, h}
        const hand = q => q.press.reduce((s, v) => s + Math.max(0, -v), 0), H = this.data.get(o.id)?.hist ?? [], n = 320, foot = 56, wave = h - 30 - foot - 8, mid = y + 30 + wave / 2, X = i => x + 10 + (w - 20) * (i + n - H.length) / n, big = Math.max(.02, ...H.map(q => Math.max(q.top, q.out))), S = v => Math.pow(v / big, .6) * wave / 2, line = (k, s) => {g.beginPath(); H.forEach((q, i) => g[i ? "lineTo" : "moveTo"](X(i), mid - S(k(q)) * s))}
        if (H.length > 2) {
            const band = k => {g.beginPath(); H.forEach((q, i) => g[i ? "lineTo" : "moveTo"](X(i), mid - S(k(q)))); for (let i = H.length - 1; i >= 0; i--) {g.lineTo(X(i), mid + S(k(H[i])))} g.closePath()}
            band(q => q.top); g.fillStyle = "rgba(255,90,70,.34)"; g.fill(); band(q => q.out); g.fillStyle = WELL; g.fill(); g.fillStyle = tint(o.color, .85); g.fill(); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1; for (const s of [-1, 1]) {line(q => q.top, s); g.stroke()}
            // the hands on the wave, and the ratio they have it at
            const K = this.app.squeeze, p = K.now(o), amount = p?.amount ?? 0, grip = wave / 2 * (amount > 0 ? 1 - .8 * amount : 1), holding = K.drag?.o === o; g.strokeStyle = holding ? "#fff4dc" : "rgba(255,244,220,.6)"; g.lineWidth = holding ? 3 : 2; for (const s of [-1, 1]) {const u = x + w / 2, v = mid + s * grip; g.beginPath(); g.moveTo(u - 34, v); g.lineTo(u + 34, v); g.moveTo(u - 7, v - s * 11); g.lineTo(u, v - s * 4); g.lineTo(u + 7, v - s * 11); g.stroke()}
            if (Math.abs(amount) > .02) {g.fillStyle = "rgba(15,22,26,.72)"; g.beginPath(); g.roundRect(x + 6, y + 27, 78, 45, 6); g.fill(); g.font = `600 24px ${FONT}`; g.textAlign = "left"; g.fillStyle = INK; g.fillText(ratio(amount), x + 12, y + 50); g.font = `400 13px ${FONT}`; g.fillText(PARTS[p.band][0].toLowerCase(), x + 12, y + 66)}
            // how far each force has it held down, hanging from the line
            const top = y + h - foot, deep = Math.max(12, ...H.map(q => q.gr + q.push + q.caught + hand(q))), D = v => top + (foot - 8) * clamp(v / deep), bully = this.app.scene.objects.find(q => q.id === o.shovedBy); g.strokeStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.moveTo(x + 10, top); g.lineTo(x + w - 10, top); g.stroke()
            const hang = (from, to, color) => {g.beginPath(); H.forEach((q, i) => g[i ? "lineTo" : "moveTo"](X(i), D(from(q)))); for (let i = H.length - 1; i >= 0; i--) {g.lineTo(X(i), D(to(H[i])))} g.closePath(); g.fillStyle = color; g.fill()}
            hang(() => 0, q => Math.max(0, q.gr), "rgba(255,90,70,.85)"); if (bully) {hang(q => Math.max(0, q.gr), q => Math.max(0, q.gr) + q.push, bully.color)} hang(q => Math.max(0, q.gr) + q.push, q => Math.max(0, q.gr) + q.push + q.caught, "#ffe08a"); hang(q => Math.max(0, q.gr) + q.push + q.caught, q => Math.max(0, q.gr) + q.push + q.caught + hand(q), "#fff4dc"); if (o.door > 0) {hang(() => 0, q => (1 - q.gate) * deep, "rgba(140,170,200,.4)")}
            g.font = `600 13px ${FONT}`; g.fillStyle = INK; g.textAlign = "right"; const last = H.at(-1), down = last.gr + last.push + last.caught + hand(last); g.fillText(last.gate < .5 && o.door > 0 ? "door shut" : down > .5 ? `down ${down.toFixed(0)} dB` : "free", x + w - 11, y + 19)
        }
    }

    // ---- in the room: every sound's own wave, going the way the sound goes. Slowed about fifty times, or it would be a blur.
    show(t, camera, above) {
        this.group.visible = this.on; if (!this.on) {return} const {scene} = this.app, objects = scene.objects, clock = performance.now() / 1000, end = above ? [SEAT[0], SEAT[1] - .1, SEAT[2]] : [0, 1.08, -.95]; this.turn = (this.turn ?? 0) + 1
        if (this.turn % 12 === 1) {this.poses = scene.props.map(p => propPose(p, t)); const w = wallsOf(scene.props, this.poses, null); this.plan = w.length ? chart(w) : null}
        for (const [id, l] of this.lines) {if (!objects.some(o => o.id === id)) {l.removeFromParent(); l.geometry.dispose(); l.material.dispose(); this.lines.delete(id)}}
        const cam = camera.getWorldPosition(this.cam ??= new T.Vector3()), P = new T.Vector3(), N = new T.Vector3(), W = new T.Vector3(), mids = this.mids ??= new Float32Array(291), swell = this.swell ??= new Float32Array(97)
        objects.forEach((o, index) => {
            const d = this.data.get(o.id), H = d?.hist; let l = this.lines.get(o.id)
            if (!l) {const g = new T.BufferGeometry(), n = 97; g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 6), 3)); const idx = []; for (let i = 1; i < n; i++) {const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k)} g.setIndex(idx); l = new T.Mesh(g, new T.MeshBasicMaterial({transparent: true, opacity: .92, side: T.DoubleSide, depthWrite: false, toneMapped: false})); l.frustumCulled = false; l.renderOrder = 12; this.group.add(l); this.lines.set(o.id, l)}
            l.material.color.set(o.color); const loud = H?.length ? Math.max(...H.slice(-30).map(q => q.out)) : 0; l.visible = !!H?.length && !o.mute && (loud > .003 || !this.app.isPlaying); if (!l.visible) {return}
            const from = objectPose(this.app.seen(o), t).pos; if ((this.turn + index) % 12 === 0 || !l.userData.bend) {l.userData.bend = this.plan ? route(this.plan, from, SEAT)?.points ?? [] : []}
            const road = [from, ...l.userData.bend, end], legs = road.slice(1).map((p, i) => Math.hypot(p[0] - road[i][0], p[1] - road[i][1], p[2] - road[i][2])), whole = legs.reduce((a, b) => a + b, 0) || 1
            const h = this.heard(d); let made = 0; for (let b = 0; b < BANDS; b++) {made += d.after[b]} const left = clamp(Math.sqrt((h.L + h.R) / (made + 1e-12)) * (whole + .5) / 2.2, .1, 1), big = Math.min(.5, .1 + whole * .045), speed = Math.max(5, whole / 1.4), pos = l.geometry.attributes.position, [lo, me, hi] = d.tone
            for (let i = 0; i < 97; i++) {
                const u = i / 96; let s = u * whole, k = 0; while (k < legs.length - 1 && s > legs[k]) {s -= legs[k++]} const a = road[k], b = road[k + 1], q = clamp(s / (legs[k] || 1)); P.set(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q); N.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
                // the swell travels out from the sound; low notes make long waves and high ones ripples
                const ago = u * whole / speed / .0267, rec = H[Math.max(0, H.length - 1 - Math.round(ago))], amp = big * Math.pow(clamp(rec.out * 1.6), .55) * (1 - (1 - left) * u) * Math.min(1, u * 9) * Math.min(1, (1 - u) * 7 + .15), x = u * whole
                const y = lo * Math.sin(x * 2.6 - clock * 5) * 1.5 + me * Math.sin(x * 9 - clock * 11 + index) + hi * Math.sin(x * 27 - clock * 19 + index) * .75
                // it swings across your line of sight, so that even one coming straight at you can be seen to move
                W.copy(cam).sub(P).cross(N).normalize(); P.addScaledVector(W, amp * y); mids[i * 3] = P.x; mids[i * 3 + 1] = P.y; mids[i * 3 + 2] = P.z; swell[i] = amp / big
            }
            for (let i = 0; i < 97; i++) {
                const p = Math.max(0, i - 1) * 3, q = Math.min(96, i + 1) * 3; P.fromArray(mids, i * 3); N.set(mids[q] - mids[p], mids[q + 1] - mids[p + 1], mids[q + 2] - mids[p + 2]); const near = cam.distanceTo(P)
                W.copy(cam).sub(P).cross(N).normalize().multiplyScalar(near * .0021 * (o === this.app.selected ? 1.8 : 1) * (.5 + swell[i])); pos.setXYZ(i * 2, P.x + W.x, P.y + W.y, P.z + W.z); pos.setXYZ(i * 2 + 1, P.x - W.x, P.y - W.y, P.z - W.z)
            }
            pos.needsUpdate = true
        })
        // a jagged red line between two sounds that are fighting
        const fights = this.issues.filter(q => q.kind === "clash").slice(0, 3)
        for (let i = 0; i < 3; i++) {
            let k = this.links[i]; if (!k) {k = this.links[i] = new T.Line(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(75), 3)), new T.LineBasicMaterial({color: RED, transparent: true, depthTest: false, toneMapped: false})); k.renderOrder = 20; k.frustumCulled = false; k.tag = label("Clashing", RED); this.group.add(k, k.tag)}
            const q = fights[i]; k.visible = k.tag.visible = !!q; if (!q) {continue} const a = objectPose(this.app.seen(q.a), t).pos, b = objectPose(this.app.seen(q.b), t).pos, p = k.geometry.attributes.position, beat = .5 + .5 * Math.sin(clock * 7); k.material.opacity = .45 + .55 * beat
            for (let n = 0; n < 25; n++) {const u = n / 24, z = n % 2 ? .09 : -.09; p.setXYZ(n, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + z * Math.sin(u * Math.PI) * (1 + beat), a[2] + (b[2] - a[2]) * u)} p.needsUpdate = true; k.tag.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .28, (a[2] + b[2]) / 2)
        }
    }
}
