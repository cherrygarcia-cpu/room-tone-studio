// Where to put things so that a UHJ print holds up in plain stereo and still opens out in surround.
// Everything here comes from the encoder's own equations (audio.js), not from a table.
import * as T from "three"
import {SEAT, emitters, rotate, clamp, ground} from "./field.js"
import {FONT} from "./studio.js"

const RAD = Math.PI / 180, ROOT = Math.SQRT1_2
// the two channels for a sound in direction x (right), y (up), z (behind): real and quadrature parts
export const encode = (x, y, z) => {
    const d = Math.hypot(x, y, z) || 1, X = -z / d, Y = -x / d, S = .9396926 * ROOT + .185574 * X, q = -.3420201 * ROOT + .5098604 * X, D = .6554516 * Y
    return {S, l: [(S + D) / 2, q / 2], r: [(S - D) / 2, -q / 2]}
}
const FRONT = encode(0, 0, -1).S
// the quadrature part vanishes where X takes this value: a cone round straight ahead, 61.7 degrees wide at ear height
export const CLEAN = .3420201 * ROOT / .5098604
export const LINES = [
    {a: 0, name: "Centre", say: "kick, bass, lead voice: strongest, and safest in mono"},
    {a: 27, name: "Halfway", say: "halfway to the speaker"},
    {a: Math.acos(CLEAN) / RAD, cone: 1, name: "Clean edge", say: "hard to one side with both speakers exactly in step"},
    {a: 71.6, name: "Widest", say: "the most left against right that UHJ can give"},
    {a: 90, name: "Past the speaker", say: "wide and a little unreal: doubles, synths, percussion"},
    {a: 135, name: "Behind", say: "pads, echoes and rooms: soft and wrapped round"},
    {a: 180, name: "Straight behind", say: "air only: hollow in stereo and 5 dB down in mono"}
]
const ZONES = [[0, LINES[2].a, "#7fd6a2"], [LINES[2].a, 110, "#ffc766"], [110, 180, "#8fb4ff"]]
// the clean edge bends inward as a sound rises; above about 62 degrees up there is none
const bearing = (line, flat, h) => {if (!line.cone) {return line.a} const c = CLEAN * Math.hypot(flat, h) / Math.max(1e-6, flat); return c >= 1 ? null : Math.acos(c) / RAD}
export const place = (o, a, flat) => {o.pos[0] = Math.sin(a * RAD) * flat; o.pos[2] = -Math.cos(a * RAD) * flat}
const measure = o => ({flat: Math.hypot(o.pos[0], o.pos[2]), h: o.pos[1] - SEAT[1], a: Math.atan2(o.pos[0], -o.pos[2]) / RAD})

// what a listener with two speakers gets from this object, whole body included
export const reading = (o, from = null) => {
    const size = (o.size[0] + o.size[1] + o.size[2]) / 3, points = from ? [from] : emitters(o, size).map(e => rotate(o.rot, e[0] * o.size[0] / 2, e[1] * o.size[1] / 2, e[2] * o.size[2] / 2, [0, 0, 0]).map((v, i) => v + o.pos[i]))
    let L = 0, R = 0, S = 0, re = 0, im = 0, all = 0
    for (const p of points) {
        const x = p[0] - SEAT[0], y = p[1] - SEAT[1], z = p[2] - SEAT[2], w = 1 / (x * x + y * y + z * z + .05), e = encode(x, y, z), [a, b] = e.l, [c, d] = e.r
        L += w * (a * a + b * b); R += w * (c * c + d * d); S += w * e.S * e.S; re += w * (a * c + b * d); im += w * (b * c - a * d); all += w
    }
    return {side: 10 * Math.log10(L / R), step: Math.abs(Math.atan2(im, re)) / RAD, mono: 10 * Math.log10(S / all) - 20 * Math.log10(FRONT)}
}
export const inWords = ({side, step, mono}, bent) => {
    const n = Math.abs(side), where = n < 1.5 ? "in the middle" : `${n.toFixed(1)} dB to the ${side > 0 ? "left" : "right"}`, time = step < 12 ? "both speakers in step" : step < 45 ? "speakers nearly in step" : step < 95 ? "partly out of step" : "mostly out of step, so it floats"
    return `${bent ? "Reaches you round a corner. " : ""}In plain stereo: ${where}, ${time}. ${mono > -.3 ? "Full strength in mono." : `${(-mono).toFixed(1)} dB weaker in mono.`}`
}

export const label = (text, color) => {
    const c = document.createElement("canvas"); c.width = 384; c.height = 64; const g = c.getContext("2d"); g.font = `600 34px ${FONT}`; const w = Math.min(380, g.measureText(text).width + 28)
    g.fillStyle = "rgba(18,23,26,.8)"; g.beginPath(); g.roundRect(192 - w / 2, 6, w, 50, 8); g.fill(); g.fillStyle = color; g.textAlign = "center"; g.fillText(text, 192, 43)
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({map, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false})); s.scale.set(.216, .036, 1); s.renderOrder = 19; return s
}
export class Guide {
    constructor() {this.group = new T.Group(); this.group.visible = true; this.on = true; this.catch = true; this.keep = false; this.far = null; this.held = null; this.key = ""; this.labels = new Map()}
    // the line a sound is on now, as "index and side", or null
    lineOf(o, within = .6) {
        const {flat, h, a} = measure(o); if (flat < .2) {return null} let best = within, got = null
        LINES.forEach((line, i) => {const b = bearing(line, flat, h); if (b === null) {return} for (const s of line.a % 180 ? [-1, 1] : [1]) {const d = Math.abs(((a - b * s + 540) % 360) - 180); if (d < best) {best = d; got = {i, s, a: b * s}}}}); return got
    }
    // called while a sound is carried. A line takes hold within 3 degrees and lets go after 6, so you can run along it.
    draw(o, free) {
        const was = this.held; this.held = null; if (!this.on || free) {return false}
        if (this.keep && this.far) {const d = Math.hypot(o.pos[0], o.pos[1] - SEAT[1], o.pos[2]) || 1, k = this.far / d; o.pos = [o.pos[0] * k, Math.max(ground.y + .05, SEAT[1] + (o.pos[1] - SEAT[1]) * k), o.pos[2] * k]}
        if (!this.catch) {return false}
        let got = this.lineOf(o, 3); if (!got && was) {const near = this.lineOf(o, 6); if (near && near.i === was.i && near.s === was.s) {got = near}} else if (got && was && (got.i !== was.i || got.s !== was.s)) {const line = LINES[was.i], m = measure(o), b = bearing(line, m.flat, m.h); if (b !== null && Math.abs(((m.a - b * was.s + 540) % 360) - 180) < 4.5) {got = {i: was.i, s: was.s, a: b * was.s}}}
        if (!got) {return false} place(o, got.a, measure(o).flat); this.held = got; return !was || was.i !== got.i || was.s !== got.s
    }
    put(o, i, side) {
        const {flat, h, a} = measure(o), line = LINES[i], s = side ?? (a < 0 ? -1 : 1); let b = bearing(line, Math.max(.3, flat), h)
        // too high for the clean edge: bring it down until there is one
        if (b === null) {o.pos[1] = SEAT[1] + Math.sign(h) * Math.max(.3, flat) * 1.2; b = bearing(line, Math.max(.3, flat), o.pos[1] - SEAT[1])}
        place(o, b * s, Math.max(.3, flat))
    }
    show(o, above) {
        this.group.visible = this.on && this.lines !== false; if (!this.group.visible) {return}
        const m = o ? measure(o) : {flat: 3, h: 0}, reach = Math.pow(1.5, Math.ceil(Math.log(Math.max(4, m.flat * 1.35)) / Math.log(1.5))), at = o && m.flat > .2 ? this.lineOf(o) : null, h = o ? m.h : 0, key = [reach.toFixed(1), h.toFixed(2), m.flat.toFixed(2), at?.i, at?.s, above].join(); if (key === this.key) {return} this.key = key
        for (const c of [...this.group.children]) {c.removeFromParent(); if (!c.isSprite) {c.geometry.dispose(); c.material.dispose()}}
        const colour = a => ZONES.find(z => a <= z[1] + .01)[2], floor = .015, dir = (a, r, y) => new T.Vector3(Math.sin(a * RAD) * r, y, -Math.cos(a * RAD) * r)
        for (const [from, to, color] of ZONES) {for (const s of [-1, 1]) {
            const shape = new T.RingGeometry(.9, reach, 48, 1, Math.PI / 2 - (s > 0 ? to : -from) * RAD, (to - from) * RAD).rotateX(-Math.PI / 2)
            const fan = new T.Mesh(shape, new T.MeshBasicMaterial({color, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide})); fan.position.y = floor; fan.renderOrder = 2; this.group.add(fan)
            // the arc through the chosen sound: go round on this and it stays as far away as it is
            if (o && m.flat > .3) {const pts = Array.from({length: 40}, (_, i) => dir(s * (from + (to - from) * i / 39), m.flat, o.pos[1])); this.group.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({color, transparent: true, opacity: .45, depthWrite: false})))}
        }}
        LINES.forEach((line, i) => {for (const s of line.a % 180 ? [-1, 1] : [1]) {
            const on = at?.i === i && at?.s === s, color = on ? "#ffffff" : colour(line.a), floorPts = [], post = []
            for (let k = 0; k <= 30; k++) {const r = .9 + (reach - .9) * k / 30, b = bearing(line, r, h); if (b !== null) {floorPts.push(dir(b * s, r, floor + .005))}}
            // seen from the chair, each line stands up like a post. The clean edge leans, because it is a cone.
            for (let k = 0; k <= 24; k++) {const y = -SEAT[1] + (reach * .75 + SEAT[1]) * k / 24, b = bearing(line, reach, y); if (b !== null) {post.push(dir(b * s, reach, y + SEAT[1]))}}
            const mat = () => new T.LineBasicMaterial({color, transparent: true, opacity: on ? 1 : line.cone ? .95 : .55, depthTest: false, depthWrite: false})
            for (const pts of [floorPts, above ? [] : post]) {if (pts.length > 1) {const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), mat()); l.renderOrder = on ? 17 : 16; this.group.add(l)}}
            // a ribbon on the floor for the one that matters most, and for the one in hand
            if ((on || line.cone) && floorPts.length > 1) {const w = reach * (on ? .008 : .005), v = [], idx = []; floorPts.forEach((p, k) => {const q = floorPts[Math.min(k + 1, floorPts.length - 1)], b = floorPts[Math.max(0, k - 1)], dx = q.x - b.x, dz = q.z - b.z, L = Math.hypot(dx, dz) || 1; v.push(p.x - dz / L * w, p.y, p.z + dx / L * w, p.x + dz / L * w, p.y, p.z - dx / L * w); if (k) {const n = k * 2; idx.push(n - 2, n - 1, n, n - 1, n + 1, n)}}); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); const r = new T.Mesh(g, new T.MeshBasicMaterial({color, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false})); r.renderOrder = 3; this.group.add(r)}
            const id = line.name + color; let tag = this.labels.get(id + s); if (!tag) {this.labels.set(id + s, tag = label(line.name, color))}
            const y = above ? .1 : SEAT[1] + reach * (i % 2 ? .3 : .4), b = bearing(line, reach, above ? h : y - SEAT[1]); if (b !== null) {tag.position.copy(dir(b * s, reach * (above ? i % 2 ? 1.12 : 1.03 : 1), y)); this.group.add(tag)}
        }})
    }
}
