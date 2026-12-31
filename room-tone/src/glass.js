// Glass all round the desk. Every sound is a light on it, in the direction you hear it from, so a far or hidden sound is as easy to take hold of
// as a near one. Along the top of the front pane runs a mirror that shows what is behind you.
import * as T from "three"
import {SEAT, objectPose, clamp, ground} from "./field.js"
import {label, LINES} from "./guide.js"
const R = 1.9, LOW = .78, HIGH = 2.75, RAD = Math.PI / 180, MIRROR = {y: 2.0, z: -1.72, w: .4, h: .055}
export class Glass {
    constructor(app) {
        this.app = app; this.on = true; const G = this.group = new T.Group(); this.lights = new Map(); this.drag = null
        const pane = (a, b, color, o) => {const m = new T.Mesh(new T.CylinderGeometry(R, R, HIGH - LOW, 32, 1, true, Math.PI - b * RAD, (b - a) * RAD), new T.MeshBasicMaterial({color, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, fog: false})); m.position.y = (HIGH + LOW) / 2; m.renderOrder = 6; G.add(m); return m}
        pane(-90, 90, "#fff0cf", .045); pane(90, 270, "#7fa6d8", .1)
        const rim = new T.MeshStandardMaterial({color: "#6b4a2c", roughness: .35, metalness: .5}); for (const y of [LOW, HIGH]) {const t = new T.Mesh(new T.TorusGeometry(R, .014, 8, 120).rotateX(Math.PI / 2), rim); t.position.y = y; G.add(t)} for (const a of [-90, 90, -150, 150]) {const p = new T.Mesh(new T.CylinderGeometry(.01, .01, HIGH - LOW, 8), rim); p.position.set(Math.sin(a * RAD) * R, (HIGH + LOW) / 2, -Math.cos(a * RAD) * R); G.add(p)}
        // etched into the glass: ear height, and the UHJ bearings
        const etch = (pts, o) => {const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({color: "#ffffff", transparent: true, opacity: o, depthWrite: false, fog: false})); l.renderOrder = 7; G.add(l)}, on = (a, y) => new T.Vector3(Math.sin(a * RAD) * R, y, -Math.cos(a * RAD) * R)
        etch(Array.from({length: 121}, (_, i) => on(i * 3, SEAT[1])), .3); for (const {a} of LINES) {for (const s of a % 180 ? [-1, 1] : [1]) {etch([on(a * s, SEAT[1] - .07), on(a * s, SEAT[1] + .07)], .75)}}
        this.behind = []; for (const [a, word] of [[90, "Right"], [-90, "Left"], [180, "Behind you"]]) {const l = label(word, "#dce8ff"); l.position.copy(on(a, HIGH - .16)); l.scale.multiplyScalar(.8); G.add(l)}
        const M = this.mirror = new T.Group(); M.position.set(0, MIRROR.y, MIRROR.z); M.rotation.x = .3; G.add(M)
        this.face = new T.Mesh(new T.PlaneGeometry(MIRROR.w * 2.08, MIRROR.h * 2.3), new T.MeshBasicMaterial({color: "#31455f", transparent: true, opacity: .86, depthWrite: false, fog: false, toneMapped: false})); this.face.renderOrder = 13; M.add(this.face)
        const word = label("Behind you", "#c9dcff"); word.scale.multiplyScalar(.62); word.position.set(-MIRROR.w * 1.04 - .1, 0, 0); M.add(word)
        const mid = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, -MIRROR.h, .002), new T.Vector3(0, MIRROR.h, .002)]), new T.LineBasicMaterial({color: "#ffffff", transparent: true, opacity: .25, depthWrite: false, fog: false})); mid.renderOrder = 14; M.add(mid)
        this.dot = new T.SphereGeometry(1, 20, 14)
    }
    toggle(on = !this.on) {this.on = on}
    show(t, above) {
        this.group.visible = this.on; if (!this.on) {return} const {scene, selectedId} = this.app, voices = this.app.sound.state.voices, xr = this.app.renderer.xr.isPresenting; this.loose = above || xr
        this.mirror.visible = !above
        for (const [id, l] of this.lights) {if (!scene.objects.some(o => o.id === id)) {l.front.removeFromParent(); l.rear.removeFromParent(); this.lights.delete(id)}}
        for (const o of scene.objects) {
            let l = this.lights.get(o.id); if (!l) {const make = rear => {const m = new T.Mesh(this.dot, new T.MeshBasicMaterial({color: o.color, transparent: true, depthTest: !rear, depthWrite: false, fog: false, toneMapped: false})); m.renderOrder = rear ? 15 : 9; m.userData.light = o.id; m.userData.rear = rear; return m}; l = {front: make(false), rear: make(true)}; this.lights.set(o.id, l); this.group.add(l.front); this.mirror.add(l.rear)}
            const {pos} = objectPose(this.app.seen(o), t), x = pos[0] - SEAT[0], y = pos[1] - SEAT[1], z = pos[2] - SEAT[2], flat = Math.hypot(x, z) || .01, a = Math.atan2(x, -z) / RAD, up = Math.atan2(y, flat), loud = Math.min(1, (voices[o.id]?.[0] ?? 0) * 4), on = o.id === selectedId
            const size = (.022 + .03 * loud) * (on ? 1.5 : 1); for (const m of [l.front, l.rear]) {m.material.color.set(o.color); m.material.opacity = o.mute ? .25 : .55 + .45 * loud}
            // near sounds stand inside the glass, and need no light on it from the chair
            l.front.visible = above || xr || flat > R * 1.6 || Math.abs(a) > 60; l.front.scale.setScalar(size); l.front.position.set(x / flat * R, clamp(SEAT[1] + Math.tan(clamp(up, -1.3, 1.3)) * R, LOW + .04, HIGH - .04), z / flat * R)
            l.rear.visible = Math.abs(a) > 88; l.rear.scale.set(size * .5, size * .5, .002); l.rear.position.set(Math.sign(a) * (180 - Math.abs(a)) / 90 * MIRROR.w, clamp(up / 60 / RAD, -1, 1) * MIRROR.h * .85, .004)
        }
    }
    pick(ray) {
        if (!this.on) {return null} const list = []; for (const l of this.lights.values()) {if (l.front.visible && this.loose) {list.push(l.front)} if (l.rear.visible && this.mirror.visible) {list.push(l.rear)}} if (!list.length) {return null}
        // a light is small, so a near miss still takes it
        let got = null, best = 1.6 * RAD; const v = new T.Vector3(); for (const m of list) {const p = m.getWorldPosition(v).sub(ray.ray.origin), a = p.angleTo(ray.ray.direction); if (a < best) {best = a; got = {light: m.userData.light, rear: m.userData.rear, distance: p.length(), point: m.getWorldPosition(new T.Vector3())}}} return got
    }
    // the light follows the pointer round the glass; the sound turns with it and stays as far away as it was
    carry(o, rear, ray) {
        const far = Math.hypot(...o.pos.map((v, i) => v - SEAT[i])); let a, up
        if (rear) {const h = ray.intersectObject(this.face, false)[0]; if (!h) {return false} const p = this.mirror.worldToLocal(h.point.clone()); a = (p.x < 0 ? -1 : 1) * (180 - clamp(Math.abs(p.x) / MIRROR.w) * 90) * RAD; up = clamp(p.y / MIRROR.h / .85, -1, 1) * 60 * RAD}
        else {const s = new T.Ray(ray.ray.origin.clone(), ray.ray.direction), A = s.direction.x ** 2 + s.direction.z ** 2, ox = s.origin.x, oz = s.origin.z, B = 2 * (ox * s.direction.x + oz * s.direction.z), C = ox * ox + oz * oz - R * R, D = B * B - 4 * A * C; if (A < 1e-6 || D < 0) {return false} const q = Math.sqrt(D), k = C > 0 && this.app.view === "above" && !this.near ? (-B - q) / 2 / A : (-B + q) / 2 / A, x = ox + s.direction.x * k, y = s.origin.y + s.direction.y * k, z = oz + s.direction.z * k; a = Math.atan2(x, -z); up = Math.atan2(clamp(y, LOW, HIGH) - SEAT[1], R)}
        o.pos = [SEAT[0] + Math.sin(a) * Math.cos(up) * far, Math.max(ground.y + .05, SEAT[1] + Math.sin(up) * far), SEAT[2] - Math.cos(a) * Math.cos(up) * far]; return true
    }
}
