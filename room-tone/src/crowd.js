// The copies of a sound as they are seen: pale orbs where each one stands, or boards where the sound is thrown back, each lit by what it is saying.
import * as T from "three"
import {SEAT} from "./field.js"
import {cast, drift, TROUPES} from "./troupe.js"
import {label} from "./guide.js"
const TINT = ["#ffd9a0", "#f3b27a", "#d98a66", "#b5695a", "#8f5a52", "#bfe3f2", "#e6d58a", "#a9c7a0", "#9b8fc7", "#e8b34a", "#f2d24a", "#c98a3a"]
export class Crowds {
    constructor() {this.group = new T.Group(); this.sets = new Map(); this.ball = new T.SphereGeometry(1, 14, 10); this.slab = new T.BoxGeometry(1, 1.25, .07)}
    drop(s) {for (const m of [s.m, ...s.tags]) {m.removeFromParent()} s.m.material.dispose(); s.m.dispose(); s.tags.forEach(t => {t.material.map.dispose(); t.material.dispose()})}
    show(t, scene, pose, voices, eye, chosen) {
        for (const [id, s] of this.sets) {const o = scene.objects.find(o => o.id === id); if (!o?.troupe || s.kind !== o.troupe.kind) {this.drop(s); this.sets.delete(id)}}
        const M = this.M ??= new T.Matrix4(), Q = this.Q ??= new T.Quaternion(), p = this.p ??= new T.Vector3(), k = this.k ??= new T.Vector3(), c = this.c ??= new T.Color(), pale = this.pale ??= new T.Color("#fffaf0"), up = new T.Vector3(0, 1, 0), z = new T.Vector3(0, 0, 1)
        for (const o of scene.objects) {
            if (!o.troupe) {continue} const P = pose(o), key = JSON.stringify(o.troupe) + P.pos.map(v => v.toFixed(2)).join(); let s = this.sets.get(o.id)
            if (!s) {const board = TROUPES[o.troupe.kind].group === "Boards", m = new T.InstancedMesh(board ? this.slab : this.ball, board ? new T.MeshStandardMaterial({color: "#ffffff", roughness: .6, transparent: true, opacity: .93}) : new T.MeshBasicMaterial({transparent: true, opacity: .8, depthWrite: false, toneMapped: false}), 48); m.frustumCulled = false; m.renderOrder = 6; this.group.add(m); this.sets.set(o.id, s = {m, kind: o.troupe.kind, tags: [], glow: new Float32Array(48), board})}
            if (s.key !== key) {
                s.key = key; s.list = cast(o, P.pos); const parts = new Map(); for (const q of s.list) {if (q.name) {const g = parts.get(q.name) ?? {n: 0, at: [0, 0, 0]}; g.n++; q.pos.forEach((v, i) => {g.at[i] += v}); parts.set(q.name, g)}}
                if (s.tags.length !== parts.size) {s.tags.forEach(t => {t.removeFromParent(); t.material.map.dispose(); t.material.dispose()}); s.tags = [...parts.keys()].map(n => {const t = label(n, "#fff3cf"); this.group.add(t); return t})} [...parts.values()].forEach((g, i) => s.tags[i].position.set(g.at[0] / g.n, g.at[1] / g.n + .55, g.at[2] / g.n))
            }
            const heard = voices[o.id]?.[13] ?? []; s.m.count = s.list.length; s.tags.forEach(t => {t.visible = o.id === chosen})
            s.list.forEach((q, i) => {
                const now = Math.min(1, (heard[i] ?? 0) * 7 / Math.max(.15, Math.sqrt(q.loud) * 1.6)); s.glow[i] += (now - s.glow[i]) * .4; const g = s.glow[i], d = drift(q.i, t, o.troupe.loose) * 14; p.set(q.pos[0] + d, q.pos[1] + d * .6, q.pos[2]); const far = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z)
                if (s.board) {const a = new T.Vector3(...P.pos).sub(p).normalize().add(new T.Vector3(...SEAT).sub(p).normalize()); Q.setFromUnitVectors(z, a.setY(a.y * .5).normalize()); k.setScalar(Math.max(1, far * .13)); c.set("#7d4f28").lerp(pale, g * .7)}
                else {Q.identity(); k.setScalar(Math.max(q.part >= 0 ? .1 : .07, far * .013) * (1 + g * .9)); c.set(q.part >= 0 ? TINT[q.part % TINT.length] : o.color).lerp(pale, g * .75).multiplyScalar(.45 + g * .75)}
                M.compose(p, Q, k); s.m.setMatrixAt(i, M); s.m.setColorAt(i, c)
            }); s.m.material.opacity = o.mute ? .2 : s.board ? .93 : .8; s.m.instanceMatrix.needsUpdate = true; if (s.m.instanceColor) {s.m.instanceColor.needsUpdate = true}
        }
    }
}
