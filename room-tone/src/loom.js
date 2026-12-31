// The weave: a sound spread out as thirty threads, low on the left and high on the right, running away from you into the last few seconds.
// Take a thread and pull it up, and that pitch is gone from the sound. Sweep sideways to pull several. Press a pulled thread to put it back.
import * as T from "three"
import {BANDS, bandHz} from "./lens.js"
import {NONE} from "./effects.js"
import {clamp} from "./field.js"
import {label} from "./guide.js"
const W = 1.7, DEEP = 1.15, STEPS = 60, dB = x => 10 * Math.log10(x + 1e-12)
export const threadsOf = o => o.fx?.threads ?? {}
export const nameOf = b => {const f = bandHz(b); return `${f < 55 ? "rumble" : f < 160 ? "boom" : f < 500 ? "warmth" : f < 2000 ? "voice" : f < 6000 ? "bite" : "sparkle"}, ${f < 1000 ? Math.round(f / 5) * 5 + " Hz" : (f / 1000).toFixed(1) + " kHz"}`}
export class Loom {
    constructor(app) {
        this.app = app; this.on = false; this.hist = new Float32Array(BANDS * STEPS); this.raw = new Float32Array(BANDS); this.lifted = new Float32Array(BANDS); this.over = -1; this.drag = null; this.id = null; this.top = -20
        const G = this.group = new T.Group(); G.position.set(-.1, 1.0, -1.0); G.rotation.x = .5; G.visible = false
        this.plate = new T.Mesh(new T.PlaneGeometry(W + .1, DEEP + .12).rotateX(-Math.PI / 2).translate(0, -.012, -DEEP / 2), new T.MeshBasicMaterial({color: "#0f171b", transparent: true, opacity: .84, depthTest: false, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false})); this.plate.renderOrder = 21; G.add(this.plate)
        const n = BANDS * STEPS, pos = this.pos = new Float32Array(n * 6), col = this.col = new Float32Array(n * 6), idx = []
        // far rows first, so near ones lie over them
        for (let s = STEPS - 2; s >= 0; s--) {for (let b = 0; b < BANDS; b++) {const a = (b * STEPS + s) * 2, c = a + 2; idx.push(a, a + 1, c, c, a + 1, c + 1)}}
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setIndex(idx); this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false})); this.mesh.frustumCulled = false; this.mesh.renderOrder = 22; G.add(this.mesh)
        for (const [b, word] of [[2, "rumble"], [6, "boom"], [10, "warmth"], [16, "voice"], [21, "bite"], [26, "sparkle"]]) {const l = label(word, "#dfe7e2"); l.scale.multiplyScalar(.75); l.position.set(this.x(b), .27, -DEEP - .05); l.renderOrder = 24; G.add(l)}
        this.tag = null; this.words = ""; this.color = new T.Color(); this.dark = new T.Color("#1c2a30"); this.pale = new T.Color("#fff4dc"); this.red = new T.Color("#ff5a46"); this.mix = new T.Color()
    }
    x(b) {return -W / 2 + W * (b + .5) / BANDS}
    toggle(on = !this.on) {this.on = on; this.group.visible = on; this.over = -1; this.drag = null}
    // a fresh look at the chosen sound
    take(id, look) {
        if (!this.on || id !== this.app.selected?.id) {return} if (id !== this.id) {this.id = id; this.hist.fill(0); this.top = -30}
        const H = this.hist; for (let b = 0; b < BANDS; b++) {H.copyWithin(b * STEPS + 1, b * STEPS, b * STEPS + STEPS - 1); const v = threadsOf(this.app.selected)[b] ? look[b] : look[BANDS + b]; H[b * STEPS] = v; this.raw[b] = look[b]; this.top = Math.max(this.top - .02, dB(v))}
    }
    // where a pointing ray meets the weave: which thread, and how high the pointer is above it
    hit(ray) {if (!this.on || !this.group.visible) {return null} const h = ray.intersectObject(this.plate, false)[0]; if (!h) {return null} const p = this.group.worldToLocal(h.point.clone()), b = Math.floor((p.x + W / 2) / W * BANDS); return b >= 0 && b < BANDS ? {band: b, distance: h.distance, point: h.point} : null}
    set(o, b, v) {o.fx ??= {...NONE}; const t = {...threadsOf(o)}; if (v < .04) {delete t[b]} else {t[b] = Math.round(v * 100) / 100} o.fx.threads = t}
    grab(band) {const o = this.app.selected; if (!o) {return} this.app.mark(); if (o.fx) {o.fx.off = false} this.drag = {o, last: band, back: (threadsOf(o)[band] ?? 0) > .5, start: {...threadsOf(o)}, moved: false}}
    // by is how far the hand has lifted, 0 to 1; band is the thread now under it
    pull(by, band) {const d = this.drag; if (!d) {return} if (band === null) {band = d.last} if (Math.abs(by) > .06 || band !== d.last) {d.moved = true} for (let b = Math.min(d.last, band); b <= Math.max(d.last, band); b++) {this.set(d.o, b, clamp((d.start[b] ?? 0) + by * 1.15))} d.last = band; this.over = band; this.app.touch()}
    done() {const d = this.drag; if (!d) {return} this.drag = null; if (!d.moved) {this.set(d.o, d.last, d.back ? 0 : 1); this.app.say(d.back ? `Put back: ${nameOf(d.last)}.` : `Pulled out: ${nameOf(d.last)}.`)} this.app.touch(true)}
    notes(o) {
        const t = Object.entries(threadsOf(o)).map(([b, v]) => [+b, v]); if (!t.length) {return "Pull a thread up to take that pitch out. Sweep sideways to take several. A quick press takes one out whole."}
        const gone = t.filter(([, v]) => v > .75).map(([b]) => b), thin = t.length - gone.length, runs = []; for (const b of gone) {const r = runs.at(-1); if (r && r[1] === b - 1) {r[1] = b} else {runs.push([b, b])}}
        const hz = b => {const f = bandHz(b); return f < 1000 ? `${Math.round(f / 5) * 5} Hz` : `${(f / 1000).toFixed(1)} kHz`}, raw = this.app.waves.data.get(o.id)?.before ?? this.raw, all = raw.reduce((s, v) => s + v, 0) + 1e-12, lost = t.reduce((s, [b, v]) => s + raw[b] * v, 0) / all
        return `${gone.length ? `Pulled out: ${runs.map(([a, b]) => a === b ? hz(a) : `${hz(a)} to ${hz(b)}`).join(", ")}.` : ""}${thin ? ` ${thin} thinned.` : ""} ${lost > .5 ? "That was most of this sound. It will be thin and quiet now." : lost > .15 ? "A good part of its body lived there, so listen for what went with it." : lost > .02 ? "A small part of the sound. The rest is untouched." : "There was hardly anything there, so nothing is lost."}`.trim()
    }
    show(camera) {
        const o = this.app.selected; this.group.visible = this.on && !!o; if (!this.group.visible) {return}
        const {pos, col, hist, mix} = this, cut = threadsOf(o), fight = this.app.waves.issues.find(q => q.kind === "clash" && (q.a === o || q.b === o)); this.color.set(o.color)
        for (let b = 0; b < BANDS; b++) {
            const want = cut[b] ?? 0, lift = this.lifted[b] += (want - this.lifted[b]) * .22, x = this.x(b), w = W / BANDS * (.41 - .2 * lift), hot = b === this.over, bad = fight && b >= fight.lo && b <= fight.hi
            for (let s = 0; s < STEPS; s++) {
                const i = (b * STEPS + s) * 6, v = clamp((dB(hist[b * STEPS + s]) - this.top + 48) / 48), u = s / (STEPS - 1), z = -u * DEEP, sag = lift * (.34 - .16 * Math.sin(u * Math.PI)) + lift * .012 * Math.sin(u * 9 + b), y = Math.pow(v, 1.6) * .2 * (1 - lift * .8) + sag, side = lift * .02 * Math.sin(u * 7 + b * 2)
                pos[i] = x - w + side; pos[i + 1] = y; pos[i + 2] = z; pos[i + 3] = x + w + side; pos[i + 4] = y; pos[i + 5] = z
                mix.copy(this.dark).lerp(bad && lift < .5 ? this.red : this.color, .12 + .88 * Math.min(1, v * 1.25)).lerp(this.pale, v > .8 ? (v - .8) * 2.4 : 0); if (lift > .02) {mix.lerp(this.pale, lift * .25)} if (hot) {mix.lerp(this.pale, .55)} mix.multiplyScalar(1 - u * .35); for (const k of [0, 3]) {col[i + k] = mix.r; col[i + k + 1] = mix.g; col[i + k + 2] = mix.b}
            }
        }
        this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true
        const words = this.over < 0 ? "" : `${nameOf(this.over)}${cut[this.over] ? cut[this.over] > .95 ? ", out" : `, down ${Math.round(cut[this.over] * 30)} dB` : ""}`
        if (words !== this.words) {this.words = words; if (this.tag) {this.tag.removeFromParent(); this.tag.material.map.dispose(); this.tag.material.dispose(); this.tag = null} if (words) {this.tag = label(words, "#fff4dc"); this.tag.renderOrder = 26; this.group.add(this.tag)}} if (this.tag) {this.tag.position.set(clamp(this.x(this.over), -.65, .65), .3 + this.lifted[this.over] * .3, -.1)}
    }
}
