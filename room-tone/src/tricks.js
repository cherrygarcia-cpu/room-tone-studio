// Ordinary effects done with things. A small hole stops long waves, so shrinking the porthole in front of a sound is a high pass; each blanket
// thrown over it halves the treble that gets out, which is a low pass. The rest are boards, fans, cliffs and doubles.
import * as T from "three"
import {SEAT, newObject, newProp, clamp, uid, ground} from "./field.js"
import {NONE} from "./effects.js"
const LOW = 20, HIGH = 8000, DARK = 120, CLEAR = 20000, RAD = Math.PI / 180
export const holeOf = hz => 201 / Math.max(LOW, hz), layersOver = hz => Math.log2(CLEAR / clamp(hz, DARK, CLEAR))
export const sayHole = hz => {if (hz <= 21) {return "wide open"} const d = holeOf(hz); return `${d >= 1 ? d.toFixed(1) + " m" : Math.round(d * 100) + " cm"} hole, ${hz < 1000 ? Math.round(hz) + " Hz" : (hz / 1000).toFixed(1) + " kHz"}`}
export const sayCover = hz => {if (hz >= 19500) {return "nothing over it"} const n = layersOver(hz); return `${n.toFixed(1).replace(/\.0$/, "")} blanket${n > 1.04 ? "s" : ""}, ${hz < 1000 ? Math.round(hz) + " Hz" : (hz / 1000).toFixed(1) + " kHz"}`}
const openness = {hole: hz => 1 - Math.log(clamp(hz, LOW, HIGH) / LOW) / Math.log(HIGH / LOW), cover: hz => Math.log(clamp(hz, DARK, CLEAR) / DARK) / Math.log(CLEAR / DARK)}
const hertz = {hole: u => LOW * Math.pow(HIGH / LOW, 1 - clamp(u)), cover: u => DARK * Math.pow(CLEAR / DARK, clamp(u))}
export const setHole = (o, hz) => {o.fx ??= {...NONE}; o.fx.cut = hz <= 21 ? 0 : Math.round(hz)}, setCover = (o, hz) => {o.fx ??= {...NONE}; o.fx.top = hz >= 19500 ? 0 : Math.round(hz)}

// ---- things that keep their place beside a sound
export const ride = scene => {
    let any = false; if (scene.props.some(p => p.ride && !scene.objects.some(q => q.id === p.ride.id))) {scene.props = scene.props.filter(p => !p.ride || scene.objects.some(q => q.id === p.ride.id)); any = true} for (const p of scene.props) {
        if (!p.ride) {continue} const o = scene.objects.find(q => q.id === p.ride.id); if (!o) {continue} const x = o.pos[0] - SEAT[0], y = o.pos[1] - SEAT[1], z = o.pos[2] - SEAT[2], d = Math.hypot(x, y, z) || 1, k = 1 + (p.ride.part ? p.ride.part - 1 : p.ride.along / d), a = Math.atan2(x, -z), out = p.ride.side ?? 0, pos = [SEAT[0] + x * k + Math.cos(a) * out, Math.max(ground.y + .05, SEAT[1] + y * k), SEAT[2] + z * k + Math.sin(a) * out]
        if (Math.hypot(pos[0] - p.pos[0], pos[1] - p.pos[1], pos[2] - p.pos[2]) > 1e-3) {p.pos = pos; p.rot = [0, Math.sin(-a / 2), 0, Math.cos(a / 2)]; any = true}
    } return any
}
const put = (app, o, type, job, more) => {const p = {...newProp(type), only: [o.id], job, ...more}; app.scene.props.push(p); ride(app.scene); return p}
export const jobOf = (app, o, job) => app.scene.props.find(p => p.job === job && p.only?.includes(o.id)), quit = (app, o, job) => {app.scene.props = app.scene.props.filter(p => !(p.job === job && p.only?.includes(o.id)))}
const away = o => Math.hypot(...o.pos.map((v, i) => v - SEAT[i])), beat = app => 60 / (app.scene.bpm || 120)
export const flange = (app, o) => {const s = Math.max(1.2, Math.min(4, (o.size[0] + o.size[1]) * .9)); put(app, o, "Reflector", "flange", {size: [s, s, .06], ride: {id: o.id, along: .3}, push: .24, pace: .15})}
export const chop = (app, o, beats = .5) => {const s = clamp(away(o) * .7, .8, 4); put(app, o, "Great fan", "chop", {size: [s, s, .12], ride: {id: o.id, part: .55, side: s * .27}, beats, density: 1, spin: 1 / (beat(app) * beats) / 3})}
export const cliff = (app, o, beats = 1) => {quit(app, o, "cliff"); const D = away(o) + 343 * beat(app) * beats / 2; put(app, o, "Cliff face", "cliff", {ride: {id: o.id, along: D - away(o)}, beats, loud: .19 * (2 * D - away(o)) / away(o), size: [Math.max(70, D), Math.max(45, D * .6), 6]})}
export const twins = (app, o) => app.scene.objects.filter(q => q.twin === o.id)
export const double = (app, o, on = true) => {
    app.scene.objects = app.scene.objects.filter(q => q.twin !== o.id); if (!on) {return}
    for (const [i, s] of [-1, 1].entries()) {const {id, ...rest} = structuredClone(o), a = Math.atan2(o.pos[0], -o.pos[2]) + s * 26 * RAD, f = Math.hypot(o.pos[0], o.pos[2]) * 1.15, q = newObject(`${o.name} double ${i + 1}`, {...rest, twin: o.id, auto: null, pos: [Math.sin(a) * f, o.pos[1] + .1, -Math.cos(a) * f], troupe: null, level: o.level - 5, motion: "Wander", speed: .7 + i * .13, reach: .3}); delete q.live; q.clips = o.clips.map(c => ({...c, id: uid("c"), at: c.at + .017 + i * .009})); app.scene.objects.splice(app.scene.objects.indexOf(o) + 1 + i, 0, q)}
}
export const rotary = (o, rate) => {if (!rate) {Object.assign(o, {motion: "Still", spin: 0, focus: .3}); return} Object.assign(o, {motion: "Circle", reach: .28, speed: rate, spin: rate, focus: .75})}

// ---- the porthole and the blanket, drawn round the sound and pulled by hand
export class Tricks {
    constructor(app) {this.app = app; this.group = new T.Group(); this.sets = new Map(); this.drag = null; this.cloth = new T.MeshStandardMaterial({color: "#8a5a3c", roughness: 1, side: T.DoubleSide, transparent: true, opacity: .86})}
    make() {
        const G = new T.Group(), brass = new T.MeshStandardMaterial({color: "#c9a24a", metalness: .85, roughness: .3, transparent: true}), plate = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({color: "#39454b", metalness: .6, roughness: .45, side: T.DoubleSide, transparent: true, opacity: .62})), rim = new T.Mesh(new T.TorusGeometry(1, .045, 10, 64), brass), hem = new T.Mesh(new T.TorusGeometry(1, .035, 10, 64).rotateX(Math.PI / 2), new T.MeshStandardMaterial({color: "#e9d3a4", roughness: .8, transparent: true})), quilt = new T.Mesh(new T.BufferGeometry(), this.cloth), eye = new T.Group()
        eye.add(plate, rim); G.add(eye, hem, quilt); rim.renderOrder = hem.renderOrder = 8; plate.renderOrder = quilt.renderOrder = 7; this.group.add(G); return {G, eye, plate, rim, hem, quilt, key: ""}
    }
    show(t, pose, scale) {
        const {app} = this, want = app.mode === "sound" && app.tab === "Effects" && !($("pane")?.hidden)
        for (const [id, s] of this.sets) {if (!app.scene.objects.some(o => o.id === id)) {s.G.removeFromParent(); s.G.traverse(m => m.geometry?.dispose()); this.sets.delete(id)}}
        for (const o of app.scene.objects) {
            const {pos, cut, top} = pose(o), ready = want && o.id === app.selectedId || this.drag?.o === o, hole = cut > 21, cover = top < 19500, off = o.fx?.off; let s = this.sets.get(o.id); if (!hole && !cover && !ready || off) {if (s) {s.G.visible = false} continue}
            s ??= this.sets.set(o.id, this.make()).get(o.id); s.G.visible = true; const R = scale(o) * 1.12, a = openness.hole(cut), b = openness.cover(top); s.R = R; s.G.position.set(...pos)
            const key = `${R.toFixed(2)}|${a.toFixed(3)}|${b.toFixed(3)}`; if (key !== s.key) {
                s.key = key; const r = R * (.07 + .9 * a), th = Math.PI * (.12 + .84 * (1 - b)); s.plate.geometry.dispose(); s.plate.geometry = new T.RingGeometry(r, R * 1.06, 48, 1); s.rim.scale.set(r, r, R); s.quilt.geometry.dispose(); s.quilt.geometry = new T.SphereGeometry(R * 1.03, 40, 20, 0, Math.PI * 2, 0, th)
                const q = s.quilt.geometry.attributes.position; for (let i = 0; i < q.count; i++) {const y = q.getY(i) / R, f = 1 + .022 * Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 11) * (1 - y); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f)} s.quilt.geometry.computeVertexNormals(); s.hem.scale.setScalar(Math.max(.05, Math.sin(th)) * R * 1.03); s.hem.position.y = Math.cos(th) * R * 1.03
            }
            const e = new T.Vector3(SEAT[0] - pos[0], SEAT[1] - pos[1], SEAT[2] - pos[2]).normalize(); s.eye.position.copy(e).multiplyScalar(R * 1.08); s.eye.lookAt(...SEAT); s.plate.visible = hole || this.drag?.kind === "hole"; s.quilt.visible = cover || this.drag?.kind === "cover"; s.rim.visible = hole || ready; s.hem.visible = cover || ready; s.rim.material.opacity = hole ? 1 : .55; s.hem.material.opacity = cover ? 1 : .55
        }
    }
    // the rim of the hole or the hem of the blanket, if a pointing ray passes near enough to it
    pick(ray) {
        let got = null; const inv = new T.Matrix4(), at = new T.Vector3(), q = new T.Vector3(); for (const [id, s] of this.sets) {
            if (!s.G.visible) {continue} for (const [kind, m] of [["hole", s.rim], ["cover", s.hem]]) {if (!m.visible) {continue} m.updateWorldMatrix(true, false); const r = m.scale.y, n = new T.Vector3(...(kind === "hole" ? [0, 0, 1] : [0, 1, 0])).transformDirection(m.matrixWorld); m.getWorldPosition(at)
                // nearest approach of the ray to the ring, tested at points round it
                const u = new T.Vector3(1, 0, 0).transformDirection(m.matrixWorld), v = n.clone().cross(u); let best = 1e9, where = null; for (let i = 0; i < 40; i++) {const a = i / 40 * Math.PI * 2; q.copy(at).addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r); const d = ray.ray.distanceToPoint(q), far = q.distanceTo(ray.ray.origin); if (d / far < best) {best = d / far; where = [q.clone(), far]}}
                if (best < .022 && (!got || best < got.near)) {got = {trick: kind, id, near: best, distance: where[1], point: where[0]}}}
        } return got
    }
    grab(o, kind) {o.fx ??= {...NONE}; o.fx.off = false; this.drag = {o, kind}; this.drag.from = this.value()}
    value(d = this.drag) {return d ? d.kind === "hole" ? d.o.fx.cut || LOW : d.o.fx.top || CLEAR : 0}
    pull(ray) {
        const d = this.drag, s = d && this.sets.get(d.o.id); if (!s) {return} const c = s.G.position, n = ray.ray.origin.clone().sub(c).normalize(), p = ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(n, c), new T.Vector3()); if (!p) {return} p.sub(c); const up = new T.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize()
        if (d.kind === "hole") {setHole(d.o, hertz.hole((p.length() / s.R - .07) / .9))} else {setCover(d.o, hertz.cover(1 - (Math.acos(clamp(p.dot(up) / s.R, -1, 1)) / Math.PI - .12) / .84))} this.app.touch()
    }
    done() {this.drag = null}
}
const $ = id => document.getElementById(id)
