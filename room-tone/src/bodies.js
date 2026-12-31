// What sounds, obstacles and spaces look like.
import * as T from "three"
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js"
import {PROPS, SPACES, LININGS, TIP, clamp} from "./field.js"
import {instrument, kindOf, orbMaterial, drawPicture} from "./instruments.js"
import {canvasTexture, rnd, wood, FONT} from "./studio.js"
import {LINES} from "./guide.js"

const lump = (x, y, z) => Math.sin(x * 2.1 + 1.3) * Math.cos(y * 2.7 + .4) * .5 + Math.sin(z * 4.3 + x * 1.7) * .3 + Math.sin(y * 7.1 + z * 5.3 + x * 6.2) * .2
const bend = (g, f) => {const p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) {v.fromBufferAttribute(p, i); f(v, i); p.setXYZ(i, v.x, v.y, v.z)} g.computeVertexNormals(); return g}
const tube = (points, r, seg = 90) => new T.TubeGeometry(new T.CatmullRomCurve3(points), seg, r, 10)

// every body fits the box -1..1 and faces +z
export const bodyGeometry = o => {
    switch (o.shape) {
        case "Column": return bend(new T.CylinderGeometry(.9, 1, 2, 40, 1), v => {const a = Math.atan2(v.z, v.x), k = 1 - .07 * (.5 + .5 * Math.cos(a * 10)); v.x *= k; v.z *= k})
        case "Sheet": return bend(new T.BoxGeometry(2, 2, 1.2, 30, 8, 1), v => {v.z = v.z * .5 + Math.sin(v.x * 7) * .4})
        case "Horn": return new T.LatheGeometry(Array.from({length: 18}, (_, i) => {const u = i / 17; return new T.Vector2(.14 + .86 * Math.pow(u, 2.6), -1 + 2 * u)}), 40).rotateX(Math.PI / 2)
        case "Ring": return new T.TorusGeometry(.84, .16, 16, 56)
        case "Zigzag": {
            const n = clamp(Math.round(o.folds) + 1, 3, 13), parts = [], b = .13
            for (let i = 0; i < n - 1; i++) {
                const x0 = -1 + 2 * i / (n - 1), x1 = -1 + 2 * (i + 1) / (n - 1), y0 = i % 2 ? .86 : -.86, y1 = -y0, len = Math.hypot(x1 - x0, y1 - y0)
                parts.push(new T.BoxGeometry(b * Math.min(1.2, 9 / n), len + b * .7, 1.5).rotateZ(-Math.atan2(x1 - x0, y1 - y0)).translate((x0 + x1) / 2, 0, 0))
            }
            return mergeGeometries(parts)
        }
        case "Spiral": {const turns = clamp(o.folds / 3, .7, 4); return tube(Array.from({length: 70}, (_, i) => {const u = i / 69, a = u * Math.PI * 2 * turns; return new T.Vector3(Math.cos(a) * (.22 + .68 * u), -.9 + 1.8 * u, Math.sin(a) * (.22 + .68 * u))}), .1, 160)}
        case "Mountain": return bend(new T.ConeGeometry(1, 2, 56, 22), v => {const r = 1 - (v.y + 1) / 2, k = 1 + .32 * lump(v.x * 2, v.y * 2, v.z * 2) * r; v.x *= k; v.z *= k; v.y += .16 * lump(v.z * 4, v.x * 4, 1) * r})
        case "Cloud": return mergeGeometries([[-.5, .1, 0, .5], [.45, -.05, -.2, .52], [0, .4, .1, .48], [-.1, -.25, .3, .5], [.6, .3, .3, .34], [-.7, -.2, -.2, .32], [.1, .05, -.5, .45]].map(([x, y, z, r]) => new T.IcosahedronGeometry(r, 3).translate(x, y, z)))
        default: return new T.IcosahedronGeometry(1, 5)
    }
}
const bumps = {}
const bumpFor = name => bumps[name] ??= canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#808080"; g.fillRect(0, 0, w, h)
    const dots = (n, r, soft) => {for (let i = 0; i < n; i++) {const k = rnd() * 255 | 0; g.fillStyle = `rgba(${k},${k},${k},${soft})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, r * (.4 + rnd()), 0, 7); g.fill()}}
    if (name === "Grain") {dots(9000, 1, .8)} else if (name === "Gravel") {dots(420, 11, .75)} else if (name === "Rust") {dots(1400, 4, .45); dots(3000, 1, .8)}
    else if (name === "Fur") {for (let i = 0; i < 5000; i++) {const x = rnd() * w, y = rnd() * h, k = rnd() * 255 | 0; g.strokeStyle = `rgba(${k},${k},${k},.6)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 6 - 3, y + 9); g.stroke()}}
    else if (name === "Liquid") {for (let y = 0; y < h; y++) {for (let x = 0; x < w; x += 2) {const k = 128 + 90 * Math.sin(x * .098 + Math.sin(y * .049) * 2) * Math.cos(y * .073) | 0; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x, y, 2, 1)}}}
    else if (name === "Frost") {for (let i = 0; i < 260; i++) {let x = rnd() * w, y = rnd() * h; const a = rnd() * 7; g.strokeStyle = rnd() > .5 ? "#fff" : "#333"; g.beginPath(); for (let k = 0; k < 6; k++) {g.moveTo(x, y); g.lineTo(x + Math.cos(a + k * 1.047) * 12, y + Math.sin(a + k * 1.047) * 12)} g.stroke()}}
}, {repeat: [3, 3], srgb: false})
const SKIN = {
    Air: [null, .45, 0, .82], Felt: ["#7d7468", 1, 0], Wood: ["#9a6234", .55, 0], Steel: ["#c3cacd", .22, .95], Glass: ["#bfe3e6", .05, .1, .42],
    Stone: ["#77736b", .95, 0], Skin: ["#dcc6a0", .7, 0], Paper: ["#f2ecdc", .95, 0]
}
let woodMap
export const dress = (material, o) => {
    const [tint, rough, metal, alpha = 1] = SKIN[o.material] ?? SKIN.Air
    const base = new T.Color(o.color)
    material.color.copy(tint ? new T.Color(tint).lerp(base, .32) : base)
    material.roughness = rough; material.metalness = metal; material.opacity = alpha; material.transparent = alpha < 1
    material.map = o.material === "Wood" ? (woodMap ??= canvasTexture(256, 256, wood("#ffffff", "#5a3216", 1), {repeat: [1.5, 1]})) : null
    const bump = o.texture === "Smooth" || o.rough === 0 ? null : bumpFor(o.texture)
    material.bumpMap = bump; material.bumpScale = 9 * o.rough
    if (o.texture === "Rust" && o.rough > 0) {material.color.lerp(new T.Color("#8c3f1c"), o.rough * .8); material.metalness = Math.min(material.metalness, .4)}
    if (o.texture === "Frost" && o.rough > 0) {material.color.lerp(new T.Color("#e6f6ff"), o.rough * .7)}
    material.emissive.copy(base); material.side = T.DoubleSide
    material.needsUpdate = true
}
const plain = (color, roughness = .8, metalness = 0, more = {}) => new T.MeshStandardMaterial({color, roughness, metalness, ...more})
const slab = (w, h, d, m, x = 0, y = 0, z = 0) => {const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b}

// a cabinet in the same -1..1 box
let grille
const cabinet = o => {
    const g = new T.Group(), tolex = plain("#1d1a18", .85)
    grille ??= canvasTexture(256, 256, (c, w, h) => {c.fillStyle = "#a08b63"; c.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) {c.fillStyle = i % 2 ? "#6f5d3c" : "#c2ae84"; c.globalAlpha = .55; c.fillRect(i * 4, 0, 2, h); c.fillRect(0, i * 4, w, 2)}}, {repeat: [2, 2]})
    g.add(slab(2, 2, 2, tolex), slab(1.84, 1.46, .02, plain("#ffffff", .95, 0, {map: grille}), 0, -.18, 1.0), slab(1.84, .24, .03, plain("#c9c2ae", .4, .5), 0, .78, 1.0))
    const cones = [[-.46, .16], [.46, .16], [-.46, -.54], [.46, -.54]], paper = plain("#2c2622", .9), moving = []
    for (const [x, y] of cones) {const c = new T.Mesh(new T.CircleGeometry(.3, 28), new T.MeshStandardMaterial({color: "#2c2622", transparent: true, opacity: .5, roughness: .9})); c.position.set(x, y, 1.015); g.add(c); const d = new T.Mesh(new T.SphereGeometry(.11, 16, 10), paper); d.position.set(x, y, 1.0); d.scale.z = .4; g.add(d); moving.push(d)}
    for (let i = 0; i < 6; i++) {const k = new T.Mesh(new T.CylinderGeometry(.05, .05, .05, 14).rotateX(Math.PI / 2), plain("#17191b", .4)); k.position.set(-.7 + i * .22, .78, 1.03); g.add(k)}
    const lamp = new T.Mesh(new T.SphereGeometry(.05, 12, 8), new T.MeshBasicMaterial({color: o.color})); lamp.position.set(.76, .78, 1.02); g.add(lamp)
    g.userData = {moving, lamp}
    return g
}
export const nameTag = () => {
    const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 112
    const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace
    const sprite = new T.Sprite(new T.SpriteMaterial({map: texture, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false})); sprite.renderOrder = 20
    sprite.userData.write = (name, sub, color, on, kind) => {
        const key = name + sub + color + on + kind; if (sprite.userData.key === key) {return} sprite.userData.key = key
        const g = canvas.getContext("2d"); g.clearRect(0, 0, 512, 112); g.textAlign = "center"
        g.font = `600 42px ${FONT}`; const w = Math.min(506, Math.max(g.measureText(name).width, 40) + 112), left = 256 - w / 2
        g.fillStyle = on ? "#ece6d4" : "rgba(18,23,26,.78)"; g.beginPath(); g.roundRect(left, 4, w, 68, 10); g.fill(); g.fillStyle = color; g.fillRect(left + 8, 66, w - 16, 6); drawPicture(g, kind, left + 6, 2, 66)
        g.fillStyle = on ? "#15191b" : "#f4efe2"; g.fillText(name, left + 74 + (w - 92) / 2, 52, w - 92)
        g.font = `400 28px ${FONT}`; g.fillStyle = "#f4efe2"; g.shadowColor = "#000"; g.shadowBlur = 8; g.fillText(sub, 256, 102); g.shadowBlur = 0
        texture.needsUpdate = true
    }
    return sprite
}
const ORB = new T.SphereGeometry(1, 48, 32)
export class Body {
    constructor() {
        this.group = new T.Group(); this.turn = new T.Group(); this.group.add(this.turn)
        this.material = plain("#fff", .5, 0, {emissiveIntensity: .2})
        this.mesh = new T.Mesh(new T.BufferGeometry(), this.material); this.turn.add(this.mesh)
        this.halo = new T.Mesh(this.mesh.geometry, new T.MeshBasicMaterial({transparent: true, opacity: .12, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide})); this.turn.add(this.halo)
        // what is playing, with a clear orb round it. Both stay true to where the sound is, but never shrink too small to find.
        this.actor = new T.Group(); this.orb = new T.Mesh(ORB, orbMaterial("#fff")); this.orb.renderOrder = 5
        // the way it faces: a cone of light out of its front
        this.beam = new T.Mesh(new T.ConeGeometry(1, 1, 28, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})); this.turn.add(this.beam)
        const doorM = plain("#5b3a24", .6), hinge = plain("#c9a24a", .3, .9)
        this.doors = [slab(1, 2.1, .06, doorM), slab(1, 2.1, .06, doorM)]; this.doors.forEach((d, i) => {d.add(slab(.05, .3, .1, hinge, i ? -.4 : .4, 0, 0)); this.turn.add(d)})
        // everything in world units hangs outside the scaled group
        this.world = new T.Group()
        this.drop = new T.Line(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(6), 3)), new T.LineBasicMaterial({transparent: true, opacity: .3}))
        this.foot = new T.Mesh(new T.RingGeometry(.12, .14, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false}))
        this.coil = new T.Line(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(3 * 90), 3)), new T.LineBasicMaterial({color: "#e8e2d2"}))
        this.trail = new T.Line(new T.BufferGeometry(), new T.LineDashedMaterial({transparent: true, opacity: .55, dashSize: .12, gapSize: .08}))
        this.tag = nameTag(); this.coil.frustumCulled = this.drop.frustumCulled = this.trail.frustumCulled = false
        this.world.add(this.actor, this.orb, this.drop, this.foot, this.coil, this.trail, this.tag)
    }
    shape(o) {
        const key = [o.shape, o.amp, o.shape === "Zigzag" || o.shape === "Spiral" ? Math.round(o.folds) : 0].join()
        if (key !== this.key) {
            this.key = key; this.mesh.geometry.dispose()
            this.mesh.geometry = o.amp ? new T.BoxGeometry(2, 2, 2) : bodyGeometry(o); this.halo.geometry = this.mesh.geometry
            if (this.cab) {this.turn.remove(this.cab); this.cab = null}
            if (o.amp) {this.cab = cabinet(o); this.turn.add(this.cab)}
            this.mesh.visible = !o.amp
        }
        const kind = kindOf(o); if (kind !== this.kind) {this.kind = kind; this.actor.clear(); this.actor.add(instrument(kind))}
        const look = [o.material, o.texture, o.rough, o.color].join()
        if (look !== this.look) {this.look = look; dress(this.material, o); this.orb.material.uniforms.color.value.set(o.color); this.solid = this.material.opacity; for (const m of [this.halo, this.beam, this.foot, this.drop, this.trail]) {m.material.color.set(o.color)} if (this.cab) {this.cab.userData.lamp.material.color.set(o.color)}}
        if (o.motion === "Drawn" && o.path !== this.path) {this.path = o.path; this.trail.geometry.dispose(); this.trail.geometry = new T.BufferGeometry().setFromPoints((o.path ?? []).map(p => new T.Vector3(...p))); this.trail.computeLineDistances()}
    }
    dispose() {this.group.removeFromParent(); this.world.removeFromParent(); this.mesh.geometry.dispose(); this.orb.material.dispose()}
}

// ------------------------------------------------------------------ things in the way
const maps = {}
const brickMap = () => maps.brick ??= canvasTexture(512, 512, (g, w, h) => {g.fillStyle = "#8e8478"; g.fillRect(0, 0, w, h); for (let r = 0; r < 12; r++) {for (let c = -1; c < 6; c++) {const k = rnd() * 40; g.fillStyle = `rgb(${142 + k},${62 + k * .6},${44 + k * .5})`; g.fillRect(c * 88 + (r % 2 ? 44 : 0) + 3, r * 43 + 3, 82, 37)}}})
const rock = (g, amount) => bend(g, v => {const n = lump(v.x * 1.1, v.y * 1.1, v.z * 1.1); v.addScaledVector(v.clone().normalize(), n * amount)})
const linings = {}
const lining = room => linings[room] ??= canvasTexture(256, 256, (g, w, h) => {
    const base = LININGS[room].color; g.fillStyle = base; g.fillRect(0, 0, w, h); const shade = (a, k) => {g.fillStyle = k > 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`}
    if (room === "Padded") {for (let y = 0; y < 8; y++) {for (let x = 0; x < 8; x++) {const q = g.createRadialGradient(x * 32 + 12, y * 32 + 12, 2, x * 32 + 16, y * 32 + 16, 20); q.addColorStop(0, "rgba(255,255,255,.2)"); q.addColorStop(1, "rgba(0,0,0,.4)"); g.fillStyle = q; g.fillRect(x * 32, y * 32, 32, 32)}}}
    else if (room === "Wood") {wood("#a5673a", "#3b1d0c", 6)(g, w, h)}
    else if (room === "Stone") {for (let y = 0; y < 8; y++) {for (let x = -1; x < 5; x++) {shade(rnd() * .14, rnd() - .5); g.fillRect(x * 64 + (y % 2 ? 32 : 0) + 1, y * 32 + 1, 62, 30)} shade(.3, -1); g.fillRect(0, y * 32, w, 1.5)}}
    else if (room === "Tile") {for (let y = 0; y < 16; y++) {for (let x = 0; x < 8; x++) {shade(rnd() * .2, 1); g.fillRect(x * 32 + 1.5, y * 16 + 1.5, 29, 13)}} shade(.25, -1); for (let y = 0; y < 16; y++) {g.fillRect(0, y * 16, w, 1.5)} for (let x = 0; x < 8; x++) {g.fillRect(x * 32, 0, 1.5, h)}}
    else if (room === "Rock") {for (let i = 0; i < 420; i++) {shade(rnd() * .16, rnd() - .55); g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 26, 3 + rnd() * 12, rnd() * 3, 0, 7); g.fill()}}
    else if (room === "Steel") {for (let i = 0; i < 500; i++) {shade(rnd() * .1, rnd() - .5); g.fillRect(0, rnd() * h, w, 1)} shade(.45, -1); for (let y = 0; y < 256; y += 128) {g.fillRect(0, y, w, 2); for (let x = 8; x < w; x += 16) {g.beginPath(); g.arc(x, y + 8, 2.4, 0, 7); g.fill()}}}
    else if (room === "Glass") {shade(.35, -1); for (let k = 0; k < 256; k += 64) {g.fillRect(k, 0, 4, h); g.fillRect(0, k, w, 4)} shade(.25, 1); for (let k = 0; k < 6; k++) {g.save(); g.translate(k * 50, 0); g.transform(1, 0, -.6, 1, 0, 0); g.fillRect(0, 0, 9, h); g.restore()}}
    else {for (let i = 0; i < 300; i++) {shade(rnd() * .12, rnd() - .6); g.beginPath(); g.arc(rnd() * w, rnd() * h, rnd() * 20, 0, 7); g.fill()} shade(.5, -1); for (let x = 0; x < 256; x += 64) {g.fillRect(x, 0, 2, h); for (let y = 6; y < h; y += 16) {g.beginPath(); g.arc(x + 9, y, 2.6, 0, 7); g.fill()}}}
}, {repeat: [2, 2]})
// a room of its own, in any of its shapes, with a way in as wide as it stands open
const HARD = {Tile: [.2, 0], Iron: [.4, .6], Steel: [.22, .85], Glass: [.08, .1]}
const pocket = p => {
    const g = new T.Group(), solid = p.density, shape = p.shape ?? "Box", [rough, metal] = HARD[p.room] ?? [.9, 0], color = LININGS[p.room].color, t = .012, half = p.open / 2
    const m = new T.MeshStandardMaterial({map: lining(p.room), roughness: rough, metalness: metal, envMapIntensity: metal > .5 ? 2.2 : 1, transparent: true, opacity: (.1 + solid * .62) * (p.room === "Glass" ? .5 : 1), side: T.DoubleSide, depthWrite: solid > .6 && p.room !== "Glass"})
    const wall = (w, h, d, x, y, z) => {if (w > .001 && h > .001) {g.add(slab(w, h, d, m, x, y, z))}}, put = geometry => g.add(new T.Mesh(geometry, m)), lines = geometry => g.add(new T.LineSegments(geometry, new T.LineBasicMaterial({color, transparent: true, opacity: .8})))
    const hoop = (r, z, up = false, y = 0) => {const pts = Array.from({length: 49}, (_, i) => {const a = i / 48 * Math.PI * 2; return up ? new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r) : new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, z)}); g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({color, transparent: true, opacity: .8})))}
    let round = null, floor = true
    if (shape === "Cone" || shape === "Pipe") {
        const tip = shape === "Cone" ? TIP / 2 : .5; floor = false; round = new T.CylinderGeometry(.5, tip, 1, 48, 1, true).rotateX(Math.PI / 2)
        if (solid > .02) {put(round); if (shape === "Cone") {put(new T.CircleGeometry(tip, 24).translate(0, 0, -.5))} if (p.open < .97) {for (const z of shape === "Pipe" ? [-.5, .5] : [.5]) {put(new T.RingGeometry(half, .5, 48).translate(0, 0, z))}}}
        for (const u of [0, .25, .5, .75, 1]) {hoop(tip + (.5 - tip) * u, u - .5)}
        if (solid > .02) {const rim = new T.Mesh(new T.TorusGeometry(.5, .012, 8, 60).translate(0, 0, .5), plain(color, .3, .8)); g.add(rim)}
    } else if (shape === "Dome" || shape === "Tower") {
        // the wedge left out in front is the doorway, up to half way
        const s = Math.asin(clamp(p.open * .7, .001, .95)), open = p.open > .02
        if (shape === "Dome") {
            const cap = Math.acos(.5); round = new T.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(.5, 1, .5).translate(0, -.5, 0)
            if (solid > .02) {put(new T.SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0, cap).scale(.5, 1, .5).translate(0, -.5, 0)); put(new T.SphereGeometry(1, 48, 8, open ? Math.PI / 2 + s : 0, open ? Math.PI * 2 - 2 * s : Math.PI * 2, cap, Math.PI / 2 - cap).scale(.5, 1, .5).translate(0, -.5, 0))}
            hoop(.5, 0, true, -.495); hoop(.5 * Math.sin(cap), 0, true, 0); hoop(.5 * Math.sin(Math.acos(.85)), 0, true, .35)
        } else {
            round = new T.CylinderGeometry(.5, .5, 1, 48, 1, true)
            if (solid > .02) {put(new T.CylinderGeometry(.5, .5, .5, 48, 1, true).translate(0, .25, 0)); put(new T.CylinderGeometry(.5, .5, .5, 48, 1, true, open ? s : 0, open ? Math.PI * 2 - 2 * s : Math.PI * 2).translate(0, -.25, 0)); const lid = new T.Mesh(new T.CircleGeometry(.5, 48).rotateX(-Math.PI / 2).translate(0, .5, 0), m.clone()); lid.material.opacity *= .3; lid.material.depthWrite = false; g.add(lid)}
            for (const y of [-.495, -.25, 0, .25, .5]) {hoop(.5, 0, true, y)}
        }
    } else {
        if (solid > .02) {
            wall(t, 1, 1, -.5, 0, 0); wall(t, 1, 1, .5, 0, 0); wall(1, 1, t, 0, 0, -.5); wall(.5 - half, 1, t, -(half + .5) / 2, 0, .5); wall(.5 - half, 1, t, (half + .5) / 2, 0, .5); if (p.open < .97) {wall(p.open, .12, t, 0, .44, .5)}
            const lid = slab(1, t, 1, m.clone(), 0, .5, 0); lid.material.opacity *= .3; lid.material.depthWrite = false; g.add(lid)
        }
        lines(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)))
    }
    if (floor) {const disc = new T.Mesh((round ? new T.CircleGeometry(.5, 48) : new T.PlaneGeometry(1, 1)).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({map: lining(p.room), roughness: .8, transparent: true, opacity: .75})); disc.position.y = -.492; g.add(disc)}
    // baffles: felt fins hung from above, more of them the more it is baffled
    const fins = Math.round((p.baffles ?? 0) * 16)
    if (fins) {
        const felt = plain("#31383c", 1), edge = plain("#d08a3a", .8)
        for (let i = 0; i < fins; i++) {
            const z = -.4 + .8 * (i + .5) / fins, wide = shape === "Cone" ? .1 + .72 * (z + .5) : shape === "Pipe" ? .74 : shape === "Box" ? .8 : Math.sqrt(Math.max(.04, .2 - z * z)) * 1.35, side = i % 2 ? 1 : -1, tall = shape === "Cone" ? wide * .42 : shape === "Dome" ? wide * .5 : .4, y = shape === "Cone" ? wide * .2 : shape === "Pipe" ? .16 : shape === "Dome" ? -.32 + wide * .5 : .26
            for (const [w, h, d, mat, dy] of [[wide * .46, tall, .016, felt, 0], [wide * .46, .012, .02, edge, -tall / 2]]) {const f = slab(w, h, d, mat, side * wide * .24, y + dy, z); f.rotation.y = side * .5; g.add(f)}
        }
    }
    // the air inside glows with its own tail
    const air = new T.Mesh((round ? round.clone() : new T.BoxGeometry(1, 1, 1)).scale(.985, .98, .985), new T.MeshBasicMaterial({color, transparent: true, opacity: .05, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide})); g.add(air); g.userData.air = air
    return g
}
export const propKey = p => PROPS[p.type].kind === "pocket" ? [p.type, p.room, p.shape, Math.round((p.baffles ?? 0) * 16), p.open.toFixed(2), p.density.toFixed(2)].join() : p.type
// An element hanging or blowing in the air: grains drawn as points in the prop's own box, moved every frame by its form.
const DOT = canvasTexture(64, 64, (c, w, h) => {const r = c.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.55, "rgba(255,255,255,.6)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, w, h)})
const frac = x => x - Math.floor(x)
const driftCloud = (p, g) => {
    const P = PROPS[p.type], n = P.soft ? 500 : 1600, seeds = new Float32Array(n * 4), at = new Float32Array(n * 3)
    for (let i = 0; i < n * 4; i++) {seeds[i] = rnd()}
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(at, 3))
    const mat = new T.PointsMaterial({color: P.color, size: P.grain, map: DOT, transparent: true, opacity: P.soft ? .22 : P.glint ? .95 : .85, depthWrite: false, sizeAttenuation: true, blending: P.glint ? T.AdditiveBlending : T.NormalBlending})
    const pts = new T.Points(geo, mat); pts.frustumCulled = false
    const TAU = Math.PI * 2
    g.userData.drift = (q, t) => {
        // the grains live in a unit box; the box is the prop, scaled to its size
        const sc = q.scatter ?? .5, wind = q.wind ?? .4, blow = q.form === "Blowing", pat = q.pattern ?? (blow ? "Drift" : "Cloud"), shown = Math.max(40, Math.round(n * Math.min(1, .15 + (q.density ?? .6) * .85)))
        geo.setDrawRange(0, shown); mat.size = P.grain * 1.6
        for (let i = 0; i < shown; i++) {
            const u = seeds[i * 4], v = seeds[i * 4 + 1], w = seeds[i * 4 + 2], z = seeds[i * 4 + 3], j = (z - .5) * sc
            let x = 0, y = 0, d = 0
            if (!blow) {
                const breathe = Math.sin(t * .6 + u * TAU) * .012
                if (pat === "Ring") {const a = u * TAU + t * .03, r = .36 + j * .25; x = Math.cos(a) * r; d = Math.sin(a) * r; y = (v - .5) * .08 * (1 + sc * 4)}
                else if (pat === "Spiral") {const a = u * TAU * 3 + t * .05, r = .12 + u * .28; x = Math.cos(a) * r; d = Math.sin(a) * r; y = u - .5}
                else if (pat === "Sheet") {x = u - .5; y = (v - .5) * .9; d = Math.sin(u * 9 + t * .4) * .05 + j * .3}
                else if (pat === "Column") {const a = u * TAU, r = Math.sqrt(v) * (.08 + sc * .3); x = Math.cos(a) * r; d = Math.sin(a) * r; y = w - .5}
                else if (pat === "Waves") {x = u - .5; d = v - .5; y = Math.sin(u * 12 + t * .8) * Math.cos(v * 9 + t * .5) * .18 + j * .2}
                else {const r = Math.cbrt(v) * (.18 + sc * .32), a = u * TAU, b = Math.acos(2 * w - 1); x = r * Math.sin(b) * Math.cos(a); y = r * Math.cos(b); d = r * Math.sin(b) * Math.sin(a)}
                x += breathe; y += breathe * .6
            } else {
                const go = t * wind
                if (pat === "Swirl") {const r = .05 + v * .42, a = u * TAU + go * 1.2 / (r + .15); x = Math.cos(a) * r; d = Math.sin(a) * r; y = (w - .5) * .9 + Math.sin(a * 2) * .04}
                else if (pat === "Gusts") {const s = frac(u + go * .12 + .08 * Math.pow(Math.sin(go * 1.3 + v * 2), 3)); x = s - .5; y = (v - .5) * .8 + Math.sin(s * 9 + go) * .05; d = (w - .5) * .9}
                else if (pat === "Figure eight") {const s = (u + go * .05) * TAU, k = 1 / (1 + Math.sin(s) ** 2); x = .42 * Math.cos(s) * k; d = .42 * Math.sin(s) * Math.cos(s) * k; y = (v - .5) * .5}
                else if (pat === "Rising") {y = frac(v + go * .08) - .5; const a = u * TAU + y * 6; x = Math.cos(a) * (.1 + w * .3); d = Math.sin(a) * (.1 + w * .3)}
                else if (pat === "Falling") {y = .5 - frac(v + go * .06); x = u - .5 + Math.sin(go * .7 + w * 9) * .05; d = w - .5}
                else {x = frac(u + go * .1) - .5; y = (v - .5) * .8 + Math.sin(go * .9 + u * 14) * .05; d = (w - .5) * .9 + Math.cos(go * .6 + v * 11) * .05}
                x += j * .3; y += (frac(z * 7.3) - .5) * sc * .25; d += (frac(z * 3.1) - .5) * sc * .3
            }
            at[i * 3] = x; at[i * 3 + 1] = y; at[i * 3 + 2] = d
        }
        geo.attributes.position.needsUpdate = true
    }
    g.userData.drift(p, 0)
    return pts
}
export const buildProp = p => {
    const type = p.type, g = new T.Group(), P = PROPS[type]
    const add = (...m) => g.add(...m)
    switch (type) {
        case "Soundproof wall": {
            const m = plain("#56656c", .98), parts = []; for (let i = 0; i < 9; i++) {for (let j = 0; j < 7; j++) {const q = new T.CylinderGeometry(0, .5, 1, 4, 1); if ((i + j) % 2) {q.rotateY(Math.PI / 4).scale(1 / 9 * 1.38, .34, 1 / 7 * 1.38)} else {q.rotateY(Math.PI / 4).scale(1 / 9 * 1.38, .34, 1 / 7 * 1.38)} parts.push(q.rotateX(Math.PI / 2).translate(-.5 + (i + .5) / 9, -.5 + (j + .5) / 7, .33))}}
            const face = mergeGeometries(parts); add(new T.Mesh(face, m)); const rear = new T.Mesh(face, m); rear.rotation.y = Math.PI; add(rear, slab(1.0, 1.0, .34, plain("#7a4a28", .6))); break
        }
        case "Diffuser": {const parts = []; for (let i = 0; i < 9; i++) {for (let j = 0; j < 10; j++) {const deep = .25 + .75 * ((i * i + j * j * 3 + i * j) % 7) / 6; parts.push(new T.BoxGeometry(1 / 9 * .97, 1 / 10 * .97, deep).translate(-.5 + (i + .5) / 9, -.5 + (j + .5) / 10, -.5 + deep / 2))}} add(new T.Mesh(mergeGeometries(parts), plain("#b98550", .65))); break}
        case "Reflector": {const dish = new T.Mesh(bend(new T.CylinderGeometry(.5, .5, .12, 56, 1).rotateX(Math.PI / 2), v => {const r = Math.hypot(v.x, v.y); v.z = v.z * 1.2 + r * r * 1.6 - .1}), plain("#dfe5e6", .08, .95, {side: T.DoubleSide, envMapIntensity: 3})); add(dish, new T.Mesh(new T.TorusGeometry(.5, .02, 8, 50).translate(0, 0, .3), plain("#c9a24a", .3, .9))); break}
        case "Speaking tube": {const m = plain("#d9a441", .28, .9, {side: T.DoubleSide, envMapIntensity: 2.4}); add(new T.Mesh(new T.LatheGeometry(Array.from({length: 16}, (_, i) => {const u = i / 15; return new T.Vector2(.14 + .36 * u ** 2.6, -.5 + u)}), 36).rotateX(Math.PI / 2), m), new T.Mesh(new T.TorusGeometry(.5, .025, 8, 40).translate(0, 0, .5), m)); break}
        case "Hush": {const m = new T.MeshStandardMaterial({color: "#cfd6dc", roughness: 1, transparent: true, opacity: .2, depthWrite: false}); for (let i = 0; i < 26; i++) {const b = new T.Mesh(new T.IcosahedronGeometry(.13 + rnd() * .12, 2), m), a = rnd() * 6.283, y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y) * .34 * Math.cbrt(rnd()); b.position.set(Math.cos(a) * r, y * .33, Math.sin(a) * r); add(b)} g.userData.cloud = true; break}
        case "Quiet booth": case "Side chapel": case "Grotto": case "Tiled passage": case "Iron chamber": case "Open pocket": case "Metal cone": case "Whisper dome": case "Steel pipe": case "Silo": case "Glass house": {const room = pocket(p); add(room); g.userData.air = room.userData.air; break}
        case "Sand": case "Snow": case "Mist": case "Spray": case "Leaves": case "Feathers": case "Glass dust": case "Ash": add(driftCloud(p, g)); break
        case "Brick wall": add(slab(1, 1, 1, plain("#fff", .95, 0, {map: brickMap()}))); break
        case "Curtain": {
            const m = plain("#8a1c22", .95, 0, {side: T.DoubleSide}), sheet = new T.Mesh(bend(new T.PlaneGeometry(1, 1, 90, 1), v => {v.z = Math.sin(v.x * 46) * .34 + Math.sin(v.x * 19) * .16}), m); add(sheet, slab(1.05, .02, .5, plain("#c9a24a", .3, .9), 0, .51, 0)); break
        }
        case "Glass pane": add(slab(1, 1, 1, plain("#a9dadf", .04, .1, {transparent: true, opacity: .24})), slab(1.02, .03, 2, plain("#22282b", .5, .5), 0, .5, 0), slab(1.02, .03, 2, plain("#22282b", .5, .5), 0, -.5, 0)); break
        case "Foam baffle": {const m = plain("#2c3134", .98), parts = []; for (let i = 0; i < 12; i++) {parts.push(new T.CylinderGeometry(.0, .5, 1, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1 / 8, 1 / 12, .55).translate(0, -.5 + (i + .5) / 12, .28))} const col = mergeGeometries(parts); for (let i = 0; i < 6; i++) {const c = new T.Mesh(col, m); c.scale.x = 1.33; c.position.x = -.5 + (i + .5) / 6; add(c)} add(slab(1, 1, .4, plain("#5b3a24", .7), 0, 0, -.1)); break}
        case "Waterfall": {
            const t = canvasTexture(128, 256, (c, w, h) => {c.clearRect(0, 0, w, h); for (let i = 0; i < 460; i++) {c.fillStyle = `rgba(${200 + rnd() * 55 | 0},${225 + rnd() * 30 | 0},255,${rnd() * .4})`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 14 + rnd() * 60)}}, {repeat: [2, 1]})
            const m = new T.MeshBasicMaterial({map: t, transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false}); for (const z of [-.3, .3]) {const p = new T.Mesh(new T.PlaneGeometry(1, 1), m); p.position.z = z; add(p)} add(slab(1.05, .03, 1.4, plain("#66625a", .95), 0, .51, 0), slab(1.1, .02, 2, plain("#cfe9ff", .2, 0, {transparent: true, opacity: .4}), 0, -.5, 0)); g.userData.flow = t; break
        }
        case "Shutters": {const m = plain("#d8d2c0", .55); g.userData.slats = Array.from({length: 9}, (_, i) => {const s = slab(1 / 9 * 1.04, .94, .25, m, -.5 + (i + .5) / 9, 0, 0); add(s); return s}); for (const y of [-.49, .49]) {add(slab(1.03, .03, 1.2, plain("#4a2f1c", .6), 0, y, 0))} break}
        case "Pillar": {const m = plain("#a59d8d", .9); add(new T.Mesh(bend(new T.CylinderGeometry(.42, .46, .88, 40, 1), v => {const a = Math.atan2(v.z, v.x), k = 1 - .05 * (.5 + .5 * Math.cos(a * 16)); v.x *= k; v.z *= k}), m), slab(1, .06, 1, m, 0, .47, 0), slab(1, .06, 1, m, 0, -.47, 0)); break}
        case "Boulder": {add(new T.Mesh(rock(new T.IcosahedronGeometry(.47, 5), .055), plain("#6f675c", .95))); const c = new T.Mesh(new T.CylinderGeometry(.012, .012, 6, 6).translate(0, 3.4, 0), plain("#33383b", .4, .9)); add(c); break}
        case "Revolving door": {const w = plain("#5a3018", .45), glass = plain("#bfe0e0", .05, 0, {transparent: true, opacity: .25}); for (const r of [0, Math.PI / 2]) {const leaf = new T.Group(); leaf.add(slab(1, .94, .008, glass), slab(1, .16, .03, w, 0, -.4, 0), slab(1, .05, .03, w, 0, .45, 0), slab(.04, .96, .04, w, -.48, 0, 0), slab(.04, .96, .04, w, .48, 0, 0)); leaf.rotation.y = r; add(leaf)} add(new T.Mesh(new T.CylinderGeometry(.03, .03, 1, 12), plain("#c9a24a", .3, .9))); break}
        case "Great fan": {
            const m = plain("#8b9599", .35, .8), s = new T.Shape(); s.moveTo(.04, -.03); s.bezierCurveTo(.2, -.16, .42, -.2, .47, -.06); s.bezierCurveTo(.5, .08, .4, .22, .26, .2); s.lineTo(.04, .04)
            const hub = new T.Group(), blade = new T.ExtrudeGeometry(s, {depth: .1, bevelEnabled: false, curveSegments: 10}); for (let i = 0; i < 3; i++) {const b = new T.Mesh(blade, m); b.rotation.z = i * Math.PI * 2 / 3 + Math.PI / 6 - .05; hub.add(b)}
            hub.add(new T.Mesh(new T.CylinderGeometry(.08, .08, .9, 20).rotateX(Math.PI / 2), plain("#22282b", .4, .6))); add(hub, new T.Mesh(new T.TorusGeometry(.5, .022, 10, 60), plain("#22282b", .4, .6))); g.userData.hub = hub; break
        }
        case "Cliff face": add(new T.Mesh(bend(new T.BoxGeometry(1, 1, 1, 46, 30, 3), v => {if (v.z > 0) {v.z += .9 * lump(v.x * 9, v.y * 7, 2) + .5 * lump(v.x * 23, v.y * 19, 5)} if (v.y > .45) {v.y += .1 * lump(v.x * 14, 3, v.z)}}), plain("#7a6350", 1, 0, {flatShading: true})))
    }
    const frame = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.02, 1.02, 1.02)), new T.LineBasicMaterial({color: "#ece6d4"})); frame.visible = false; g.add(frame); g.userData.frame = frame
    g.traverse(m => {m.userData.root = g})
    return g
}

// ------------------------------------------------------------------ the world past the walls
// a great paved square with the UHJ map inlaid: warm on the stage side, cool behind, tiles running to a vanishing point
// the floor you stand on: glass, with the UHJ map drawn on it. pale is for dark places
export const guideFloor = pale => {
    const g = new T.Group()
    const RAD = Math.PI / 180, at = (a, r, y = 0) => new T.Vector3(Math.sin(a * RAD) * r, y, -Math.cos(a * RAD) * r), inlay = (geo, color, opacity, y, order) => {const m = new T.Mesh(geo, new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -order})); m.position.y = y; m.renderOrder = order - 9; m.userData = {solid: opacity, line: order > 1}; g.add(m); return m}
    inlay(new T.CircleGeometry(64, 96).rotateX(-Math.PI / 2), pale ? "#9fd3e6" : "#ffffff", .12, -.1, 1)
    const wedge = (a, b, r0, r1) => new T.RingGeometry(r0, r1, 64, 1, Math.PI / 2 - b * RAD, (b - a) * RAD).rotateX(-Math.PI / 2)
    inlay(wedge(-90, 90, 2.5, 64), "#ffe2a0", .2, -.09, 1); inlay(wedge(90, 270, 2.5, 64), "#4a6488", .34, -.09, 1)
    for (const r of [4, 8, 16, 32, 64]) {inlay(new T.RingGeometry(r * .994, r * 1.006, 128).rotateX(-Math.PI / 2), "#fff8e6", .85, -.08, 2)}
    // each line widens as it goes, so it looks the same width all the way out
    for (const {a, cone, name} of LINES) {for (const s of a % 180 ? [-1, 1] : [1]) {
        const w = cone || a === 0 ? .42 : .22, dark = a > 90; inlay(wedge(a * s - w, a * s + w, 2.5, 64), cone ? "#2f8f62" : dark ? "#d3e2ff" : pale ? "#ffb48c" : "#7a2f1c", .9, -.075, 3)
        const words = canvasTexture(768, 160, (c, W, H) => {c.clearRect(0, 0, W, H); c.textAlign = "center"; c.fillStyle = dark ? "#eaf1ff" : pale ? "#ffe9c9" : "#4a1d10"; c.font = `600 74px ${FONT}`; c.fillText(name, W / 2, 72); c.font = `500 56px ${FONT}`; c.fillText(a % 180 ? `${Math.round(a)}\u00b0 ${s < 0 ? "left" : "right"}` : `${a}\u00b0`, W / 2, 138)}, {}), tag = inlay(new T.PlaneGeometry(3.1, .65).rotateX(-Math.PI / 2), "#ffffff", 1, -.065, 4); tag.material.map = words; tag.position.copy(at(a * s, 9.1, -.065)); tag.rotation.y = -a * s * RAD
    }}
    for (const r of [4, 8, 16, 32, 64]) {const words = canvasTexture(256, 96, (c, W, H) => {c.clearRect(0, 0, W, H); c.textAlign = "center"; c.fillStyle = pale ? "#ffe9c9" : "#4a1d10"; c.font = `600 70px ${FONT}`; c.fillText(`${r} m`, W / 2, 72)}, {}), k = r * .07, tag = inlay(new T.PlaneGeometry(k * 2.67, k).rotateX(-Math.PI / 2), "#ffffff", 1, -.065, 4); tag.material.map = words; tag.position.copy(at(5.5, r * 1.05, -.065)); tag.rotation.y = -5.5 * RAD}
    return g
}
const openGround = (g, look) => {
    const RAD = Math.PI / 180, at = (a, r, y = 0) => new T.Vector3(Math.sin(a * RAD) * r, y, -Math.cos(a * RAD) * r), inlay = (geo, color, opacity, y, order) => {const m = new T.Mesh(geo, new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -order})); m.position.y = y; m.renderOrder = order - 9; g.add(m); return m}
    const tiles = canvasTexture(512, 512, (c, W, H) => {for (let y = 0; y < 2; y++) {for (let x = 0; x < 2; x++) {c.fillStyle = (x + y) % 2 ? "#c9b596" : "#b98f6e"; c.fillRect(x * 256, y * 256, 256, 256); for (let i = 0; i < 260; i++) {c.fillStyle = rnd() > .5 ? "rgba(255,246,226,.05)" : "rgba(70,40,24,.05)"; c.fillRect(x * 256 + rnd() * 240, y * 256 + rnd() * 240, 6 + rnd() * 22, 2 + rnd() * 9)} c.strokeStyle = "rgba(92,70,52,.55)"; c.lineWidth = 3; c.strokeRect(x * 256, y * 256, 256, 256)}}}, {repeat: [200, 200]})
    tiles.anisotropy = 16; const floor = new T.Mesh(new T.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), plain("#fff", .9, 0, {map: tiles})); floor.position.y = -12.1; floor.receiveShadow = true; g.add(floor)
    // three rows of hills, each paler than the last: distance as painters show it
    for (const [r, h, color, seed] of [[260, 16, "#8a9c86", 1], [330, 30, "#a3b5bd", 5], [400, 52, "#bccbd8", 9]]) {
        const n = 180, v = [], idx = []; for (let i = 0; i <= n; i++) {const a = i / n * Math.PI * 2, y = h * (.45 + .55 * Math.abs(lump(Math.cos(a) * 3, seed, Math.sin(a) * 3)) + .16 * lump(Math.cos(a) * 11, seed, Math.sin(a) * 11)); v.push(Math.cos(a) * r, -14, Math.sin(a) * r, Math.cos(a) * r, y, Math.sin(a) * r); if (i) {const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1)}}
        const geo = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(v, 3)); geo.setIndex(idx); g.add(new T.Mesh(geo, new T.MeshBasicMaterial({color, side: T.DoubleSide, fog: false, toneMapped: false})))
    }
    const dome = new T.SphereGeometry(560, 64, 48), c = new Float32Array(dome.attributes.position.count * 3), col = new T.Color(); for (let i = 0; i < c.length / 3; i++) {const y = clamp(dome.attributes.position.getY(i) / 560), front = clamp(.5 - dome.attributes.position.getZ(i) / 1120); col.set("#f6e3c4").lerp(new T.Color("#cfdbe2"), 1 - front).lerp(new T.Color("#4d86bd"), Math.pow(y, .6)); c.set([col.r, col.g, col.b], i * 3)}
    dome.setAttribute("color", new T.BufferAttribute(c, 3)); const sky = new T.Mesh(dome, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false})); sky.renderOrder = -20; g.add(sky)
    look.sky = "#c9d6de"; look.fog = ["#d4d3c6", 60, 420]; look.hemi = ["#dfeaf2", "#8a6a4c", .95]; look.sun = ["#ffe9c4", 2.2, [-14, 20, -8]]
}
export const buildSpace = name => {
    const g = new T.Group(), S = SPACES[name], [w, h, f, b] = S.box, D = f + b, cz = (b - f) / 2
    const inside = (m, W = w * 2, H = h, L = D) => {const r = new T.Mesh(new T.BoxGeometry(W, H, L).translate(0, H / 2, cz), m); m.side = T.BackSide; return r}
    const look = {fog: null, sky: "#0a0d0f", hemi: ["#8fa6b0", "#2a2018", .5], sun: ["#fff0d8", 1.4, [4, 9, 3]]}
    const stars = (n, r, y = 0) => {const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) {const a = rnd() * 6.283, e = Math.asin(rnd() * .98 + .02); p.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r + y, Math.sin(a) * Math.cos(e) * r], i * 3)} return new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(p, 3)), new T.PointsMaterial({color: "#dfe9ff", size: 1.7, sizeAttenuation: false, transparent: true, opacity: .9, fog: false}))}
    if (name === "Open ground") {openGround(g, look)}
    else if (name === "Tiled stairwell") {
        const t = canvasTexture(256, 256, (c, W, H) => {c.fillStyle = "#6f7f7a"; c.fillRect(0, 0, W, H); for (let y = 0; y < 8; y++) {for (let x = 0; x < 4; x++) {const k = rnd() * 22; c.fillStyle = `rgb(${206 + k},${222 + k},${210 + k})`; c.fillRect(x * 64 + (y % 2 ? 32 : 0) + 2, y * 32 + 2, 60, 28)}}}, {repeat: [5, 9]})
        g.add(inside(plain("#fff", .14, .05, {map: t})))
        const step = plain("#4a4f4d", .5); for (let i = 0; i < 26; i++) {const a = i * .32; const s = slab(1.1, .06, .42, step, Math.cos(a) * 1.65, i * .26 + .02, Math.sin(a) * 1.8); s.rotation.y = -a; g.add(s)}
        look.hemi = ["#e9fff4", "#6b7a72", 1.1]; look.sky = "#5f6f69"
    } else if (name === "Cathedral") {
        const stone = canvasTexture(512, 512, (c, W, H) => {c.fillStyle = "#5d564b"; c.fillRect(0, 0, W, H); for (let y = 0; y < 8; y++) {for (let x = -1; x < 5; x++) {const k = rnd() * 26; c.fillStyle = `rgb(${128 + k},${118 + k},${100 + k})`; c.fillRect(x * 128 + (y % 2 ? 64 : 0) + 2, y * 64 + 2, 124, 60)}}}, {repeat: [14, 8]}), m = plain("#fff", .95, 0, {map: stone})
        g.add(inside(m))
        const col = bend(new T.CylinderGeometry(.75, .85, 15, 32, 1), v => {const a = Math.atan2(v.z, v.x), k = 1 - .14 * (.5 + .5 * Math.cos(a * 8)); v.x *= k; v.z *= k}), arch = new T.TorusGeometry(3.6, .42, 8, 24, Math.PI), cols = [], arcs = [], ribs = [], pane = [], o = new T.Object3D()
        const put = (list, x, y, z, ry = 0, s = 1) => {o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix(); list.push(o.matrix.clone())}
        for (let i = 0; i < 9; i++) {const z = 17 - i * 7.4; for (const x of [-7.5, 7.5]) {put(cols, x, 7.5, z); if (i < 8) {put(arcs, x, 15, z - 3.7, Math.PI / 2)} if (i < 8) {put(pane, x * 1.86, 13, z - 3.7, x > 0 ? -Math.PI / 2 : Math.PI / 2)}} put(ribs, 0, 15.2, z, 0, 2.08)}
        const many = (geo, mt, list) => {const q = new T.InstancedMesh(geo, mt, list.length); list.forEach((mx, i) => q.setMatrixAt(i, mx)); q.frustumCulled = false; return q}
        const pillarM = plain("#a59a86", .9)
        g.add(many(col, pillarM, cols), many(arch, pillarM, arcs), many(arch, pillarM, ribs))
        const lancet = new T.Shape(); lancet.moveTo(-1.1, -5); lancet.lineTo(1.1, -5); lancet.lineTo(1.1, 3); lancet.quadraticCurveTo(1.1, 5, 0, 6.4); lancet.quadraticCurveTo(-1.1, 5, -1.1, 3)
        const glass = canvasTexture(256, 512, (c, W, H) => {const cs = ["#1f4fae", "#b3261b", "#e0a52c", "#2a7a4a", "#6b2f8e", "#2f7fb8"]; for (let y = 0; y < 26; y++) {for (let x = 0; x < 9; x++) {c.fillStyle = cs[(rnd() * 6) | 0]; c.fillRect(x * 29, y * 20, 27, 18)}} c.strokeStyle = "#0b0a0c"; c.lineWidth = 5; for (let y = 60; y < H; y += 90) {c.beginPath(); c.arc(W / 2, y, 40, 0, 7); c.stroke()}})
        const sg = new T.ShapeGeometry(lancet); const uv = sg.attributes.uv, ps = sg.attributes.position; for (let i = 0; i < uv.count; i++) {uv.setXY(i, ps.getX(i) / 2.2 + .5, (ps.getY(i) + 5) / 11.4)}
        g.add(many(sg, new T.MeshBasicMaterial({map: glass, side: T.DoubleSide, color: "#d9d9ff"}), pane))
        const rose = new T.Mesh(new T.CircleGeometry(4.4, 40), new T.MeshBasicMaterial({map: glass})); rose.position.set(0, 17, -f + .3); g.add(rose)
        const shaft = new T.MeshBasicMaterial({color: "#ffdfa6", transparent: true, opacity: .045, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide}); for (let i = 0; i < 7; i++) {const s = new T.Mesh(new T.PlaneGeometry(2.4, 26), shaft); s.position.set(6.5, 8, 13 - i * 7.4); s.rotation.set(0, 0, -.85); g.add(s)}
        look.fog = ["#2a241d", 14, 95]; look.hemi = ["#a8976f", "#1c1610", .42]; look.sun = ["#ffd9a0", 1.6, [10, 16, 2]]
    } else if (name === "Cave") {
        const m = plain("#5d5248", .75, .05, {side: T.BackSide, flatShading: true}); g.add(new T.Mesh(bend(new T.IcosahedronGeometry(1, 24), v => {const n = 1 + .3 * lump(v.x * 3, v.y * 3, v.z * 3) + .1 * lump(v.x * 9, v.y * 9, v.z * 9); v.multiplyScalar(n); v.x *= w; v.z = v.z * D / 2 + cz; v.y = v.y * h * .8 + 2.2; if (v.y < -.08) {v.y = -.08 + .12 * lump(v.x, v.z, 1)}}), m))
        const spike = plain("#76695a", .6), o = []; for (let i = 0; i < 70; i++) {const a = rnd() * 6.283, r = 3.2 + rnd() * 6, L = .4 + rnd() * 2.2; const up = rnd() > .6, s = new T.ConeGeometry(.08 + rnd() * .2, L, 7); if (!up) {s.rotateX(Math.PI)} s.translate(Math.cos(a) * r, up ? L / 2 - .1 : 6.6 - r * .28 - L / 2, Math.sin(a) * r + cz * .6); o.push(s)} g.add(new T.Mesh(mergeGeometries(o), spike))
        const pool = new T.Mesh(new T.CircleGeometry(3, 40).rotateX(-Math.PI / 2), plain("#1c5a63", .04, .5, {emissive: "#0c4a50", emissiveIntensity: .7})); pool.position.set(-4.5, .02, -7); g.add(pool)
        look.fog = ["#0a0c0d", 5, 30]; look.hemi = ["#6fb8bd", "#3a2414", .5]; look.sun = ["#ffb060", 1.6, [3, 4, 2]]
    } else if (name === "Canyon" || name === "Open plain") {
        const canyon = name === "Canyon", land = new T.PlaneGeometry(420, 420, 110, 110).rotateX(-Math.PI / 2)
        bend(land, v => {
            const r = Math.hypot(v.x, v.z), n = lump(v.x * .05, 1, v.z * .05)
            if (canyon) {const wall = Math.max(clamp((Math.abs(v.x + 9 * Math.sin(v.z * .03)) - 44) / 20), clamp((-v.z - 82) / 22), clamp((v.z - 104) / 22)); v.y = -.1 + wall * wall * (3 - 2 * wall) * (46 + 16 * n) + n * 1.6 * clamp((r - 12) / 30)}
            else {v.y = -.1 + clamp((r - 14) / 60) * n * 1.4 + clamp((r - 120) / 90) * (12 + 14 * n)}
        })
        const c = new Float32Array(land.attributes.position.count * 3), col = new T.Color(); for (let i = 0; i < c.length / 3; i++) {const y = land.attributes.position.getY(i); if (canyon) {col.set(Math.sin(y * .85) > .2 ? "#b5613a" : "#8d4a30").lerp(new T.Color("#d9a066"), clamp(y / 70) * .6)} else {col.set("#3f4a2c").lerp(new T.Color("#20293a"), clamp(y / 14))} c.set([col.r, col.g, col.b], i * 3)}
        land.setAttribute("color", new T.BufferAttribute(c, 3)); g.add(new T.Mesh(land, plain("#fff", 1, 0, {vertexColors: true, flatShading: canyon})))
        if (!canyon) {const blade = new T.ConeGeometry(.012, .34, 3).translate(0, .15, 0), q = new T.InstancedMesh(blade, plain("#6d7a42", 1), 5000), o = new T.Object3D(); for (let i = 0; i < 5000; i++) {const a = rnd() * 6.283, r = 2.6 + Math.pow(rnd(), .6) * 26; o.position.set(Math.cos(a) * r, -.1, Math.sin(a) * r); o.rotation.set(rnd() * .5 - .25, 0, rnd() * .5 - .25); o.scale.set(1, .5 + rnd() * 1.3, 1); o.updateMatrix(); q.setMatrixAt(i, o.matrix)} q.frustumCulled = false; g.add(q); const moon = new T.Mesh(new T.CircleGeometry(9, 40), new T.MeshBasicMaterial({color: "#fff6df", fog: false})); moon.position.set(-90, 70, -150); moon.lookAt(0, 0, 0); g.add(moon)}
        g.add(stars(canyon ? 500 : 1800, 260))
        look.sky = canyon ? "#e0a27c" : "#0d1524"; look.fog = canyon ? ["#d99a76", 40, 260] : ["#121b2b", 30, 230]
        look.hemi = canyon ? ["#ffd8b8", "#8a4a30", 1.15] : ["#9db7e6", "#20261a", .55]; look.sun = canyon ? ["#ffcf94", 2.6, [-30, 24, 12]] : ["#cfdcff", 1.1, [-12, 10, -20]]
    } else if (name === "Iron tank") {
        const rust = canvasTexture(512, 512, (c, W, H) => {c.fillStyle = "#4b3a31"; c.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) {c.fillStyle = ["#7a3f22", "#33302e", "#5e6266", "#93512b"][i % 4]; c.globalAlpha = .22; c.beginPath(); c.arc(rnd() * W, rnd() * H, 3 + rnd() * 26, 0, 7); c.fill()} c.globalAlpha = 1; c.fillStyle = "#1c1816"; for (let x = 0; x < W; x += 128) {c.fillRect(x, 0, 3, H); for (let y = 8; y < H; y += 21) {c.beginPath(); c.arc(x + 12, y, 3.4, 0, 7); c.fill()}}}, {repeat: [6, 1]})
        const m = plain("#fff", .42, .75, {map: rust, side: T.BackSide}); g.add(new T.Mesh(new T.CylinderGeometry(w * 1.6, w * 1.6, h, 48, 1).translate(0, h / 2 - .1, 0), m)); for (let i = 0; i < 4; i++) {const r = new T.Mesh(new T.TorusGeometry(w * 1.6 - .06, .07, 6, 60).rotateX(Math.PI / 2), plain("#33302e", .4, .8)); r.position.y = .1 + i * 1.6; g.add(r)}
        const hatch = new T.Mesh(new T.CircleGeometry(.7, 30).rotateX(Math.PI / 2), new T.MeshBasicMaterial({color: "#dff0ff"})); hatch.position.set(1.6, h - .12, -1.6); g.add(hatch); look.hemi = ["#c8d6de", "#54301c", .7]; look.sun = ["#e8f4ff", 2, [1.6, 5, -1.6]]
    } else if (name === "Deep water") {
        const bed = bend(new T.PlaneGeometry(120, 120, 60, 60).rotateX(-Math.PI / 2), v => {v.y = -.1 + 1.2 * lump(v.x * .18, 1, v.z * .18) * clamp((Math.hypot(v.x, v.z) - 4) / 10)}); g.add(new T.Mesh(bed, plain("#4f8f93", 1)))
        const n = 1400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) {p.set([(rnd() - .5) * 40, rnd() * 14, (rnd() - .5) * 40], i * 3)} const motes = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(p, 3)), new T.PointsMaterial({color: "#bff6ff", size: .035, transparent: true, opacity: .6, depthWrite: false})); g.add(motes); g.userData.motes = motes
        for (let i = 0; i < 40; i++) {const a = rnd() * 6.283, r = 4 + rnd() * 12, L = 2 + rnd() * 5; const k = new T.Mesh(bend(new T.PlaneGeometry(.22, L, 1, 14).translate(0, L / 2, 0), v => {v.x += Math.sin(v.y * 1.6 + a) * .25}), plain("#1f6b4a", .9, 0, {side: T.DoubleSide})); k.position.set(Math.cos(a) * r, -.1, Math.sin(a) * r); k.rotation.y = a; g.add(k)}
        const beam = new T.MeshBasicMaterial({color: "#8fe9ff", transparent: true, opacity: .05, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide}); for (let i = 0; i < 12; i++) {const s = new T.Mesh(new T.PlaneGeometry(1.6, 26), beam); s.position.set((rnd() - .5) * 24, 10, -4 - rnd() * 14); s.rotation.z = -.35; g.add(s)}
        look.sky = "#0d4f66"; look.fog = ["#0d4f66", 2, 30]; look.hemi = ["#8fe9ff", "#0e3b44", 1]; look.sun = ["#b9f4ff", 1.3, [3, 12, -2]]
    }
    if (name !== "Open ground") {g.position.y = -(S.deep ?? 0)}
    g.userData.look = look
    return g
}
