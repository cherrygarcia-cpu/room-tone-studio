// Squeezing a sound by hand. Each squeeze pushes loud and quiet toward one line, or pulls them away from it. They stack.
import {NONE} from "./effects.js"
import {clamp} from "./field.js"
import {BANDS, bandHz} from "./lens.js"
export const PARTS = {all: ["Whole sound", 0, 24000], low: ["Boom", 0, 180], mid: ["Middle", 180, 2800], high: ["Bite", 2800, 24000]}
export const CATCH = [["Hits", 0, "single hits and clicks"], ["Words", .5, "notes and words"], ["Phrases", 1, "slow swells"]]
export const layersOf = o => o.fx?.press ?? []
export const ratio = a => a > .97 ? "flat" : a > .02 ? `${(1 / (1 - a)).toFixed(1).replace(/\.0$/, "")}:1` : a < -.02 ? `1:${(1 - a).toFixed(1).replace(/\.0$/, "")}` : "untouched"
export class Squeeze {
    constructor(app) {this.app = app; this.at = 0; this.drag = null}
    now(o) {const L = layersOf(o); this.at = Math.min(this.at, Math.max(0, L.length - 1)); return L[this.at] ?? null}
    // the line it squeezes toward: how loud that part of the sound usually is, taken from what is being heard
    line(o, band) {const d = this.app.waves.data.get(o.id); if (!d?.body) {return -24} let s = 0; for (let b = 0; b < BANDS; b++) {const f = bandHz(b); if (f >= PARTS[band][1] && f < PARTS[band][2]) {s += d.body[b]}} return Math.round(clamp(10 * Math.log10(s + 1e-9), -60, -3) * 10) / 10}
    add(o, amount = 0, band = null) {
        // a clash says which part needs holding, so a new squeeze starts there
        if (!band) {const w = this.app.waves.issues.find(q => q.kind === "clash" && (q.a === o || q.b === o)), hz = w ? bandHz(w.top ?? w.lo) : 0; band = !hz || !layersOf(o).length ? "all" : hz < 180 ? "low" : hz < 2800 ? "mid" : "high"}
        o.fx ??= {...NONE}; o.fx.press = [...layersOf(o), {band, amount, speed: .5, line: this.line(o, band)}]; o.fx.off = false; this.at = o.fx.press.length - 1; return o.fx.press[this.at]
    }
    drop(o) {o.fx.press = layersOf(o).filter((_, i) => i !== this.at); this.at = Math.max(0, this.at - 1)}
    // one hard squeeze into two gentle ones that come to the same: the first quick, the second slow
    split(o) {const p = this.now(o), a = 1 - Math.sqrt(1 - Math.min(.97, p.amount)), q = {...p, amount: a, speed: Math.min(1, p.speed + .5)}; p.amount = a; p.speed = Math.max(0, p.speed - .5); const L = [...layersOf(o)]; L.splice(this.at + 1, 0, q); o.fx.press = L}
    // hold is where the hand took the wave, as a part of its half height; toward the middle presses, away opens
    grab(o, part) {this.app.mark(); const p = this.now(o) ?? this.add(o); if (this.app.waves.data.get(o.id)?.body && Math.abs(p.amount) < .03) {p.line = this.line(o, p.band)} this.drag = {o, p, part: Math.max(.25, part), from: p.amount}; o.fx.off = false}
    pull(part) {const d = this.drag; if (!d) {return} const k = part < d.part ? (d.part - part) / d.part : -(part - d.part) / Math.max(.35, 1.1 - d.part); let a = clamp(k > 0 ? d.from + (1 - d.from) * k : d.from + (1 + d.from) * k, -1, 1); if (Math.abs(a) < .04) {a = 0} d.p.amount = Math.round(a * 100) / 100; this.app.touch()}
    done() {this.drag = null; this.app.paneStale = true}
    // what it is doing, in plain words
    notes(o) {
        const L = layersOf(o), p = this.now(o); if (!p) {return "Take hold of the wave. Press it toward the middle to flatten it, pull it outward to open it up."} if (Math.abs(p.amount) < .02) {return "Not squeezing yet. Press the wave toward the middle, or pull it outward."}
        const h = (this.app.waves.data.get(o.id)?.hist ?? []).filter(q => q.top > .002), i = this.at, down = -Math.min(0, ...h.map(q => q.press[i] ?? 0)), up = Math.max(0, ...h.map(q => q.press[i] ?? 0)), a = p.amount, out = [], what = p.band === "all" ? "" : ` Only the ${PARTS[p.band][0].toLowerCase()} is held; the rest is left alone.`
        if (h.length > 12) {out.push(`${a > 0 ? "Loud moments come down" : "Quiet moments go down"} ${down.toFixed(0)} dB and ${a > 0 ? "quiet ones come up" : "loud ones go up"} ${up.toFixed(0)}.${what}`)}
        out.push(a > .9 ? "It is flat: every moment is as loud as the next, and it has stopped breathing." : a > .7 ? "Hard. It sounds close and pushy, and it tires the ear." : a > .4 ? "Firm. Steady and up front." : a > 0 ? "Gentle. You notice it only when it is gone." : a > -.4 ? "A little more life between loud and soft." : "Wide open. Quiet words may be lost under the band.")
        if (a > .3 && up > 6) {out.push("Breaths and room noise come up too.")} if (a > .3 && p.speed < .2) {out.push("Catching hits this fast takes the snap off them.")}
        if (L.length > 1) {const all = h.length ? Math.max(...h.map(q => -(q.press ?? []).reduce((s, v) => s + Math.min(0, v), 0))) : 0; out.push(`All ${L.length} squeezes together: up to ${all.toFixed(0)} dB.`)} else if (a > .75) {out.push("Two gentle squeezes sound more natural than one this hard.")}
        return out.join(" ")
    }
    rows(o) {
        const L = layersOf(o), p = this.now(o), rows = []; if (L.length > 1) {rows.push({t: "choice", label: "Squeezes, in order", get: () => this.at, set: v => {this.at = v}, opts: L.map((q, i) => ({v: i, name: `${i + 1}. ${PARTS[q.band][0]} ${ratio(q.amount)}`}))})}
        if (p) {rows.push({t: "slider", k: "fxsq" + this.at, label: "Squeeze or open", min: -1, max: 1, get: () => p.amount, set: v => {p.amount = Math.abs(v) < .03 ? 0 : Math.round(v * 100) / 100}, fmt: ratio, mid: 1, ends: ["wide open", "flat"]},
            {t: "choice", label: "Which part", get: () => p.band, set: v => {p.band = v; p.line = this.line(o, v)}, opts: Object.entries(PARTS).map(([v, [name]]) => ({v, name}))}, {t: "choice", label: "What it catches", get: () => p.speed < .25 ? 0 : p.speed > .75 ? 1 : .5, set: v => {p.speed = v}, opts: CATCH.map(([name, v, say]) => ({v, name, say}))}, {t: "read", label: "squeezenotes", get: () => this.notes(o)})}
        rows.push({t: "buttons", opts: [{name: L.length ? "Add another squeeze" : "Start squeezing", do: () => this.add(o, L.length ? .25 : .5)}, ...(p ? [{name: "Take this one off", do: () => this.drop(o)}] : [])]}); if (p?.amount > .6) {rows.push({t: "buttons", opts: [{name: "Split into two gentle ones", do: () => this.split(o)}]})} return rows
    }
}
