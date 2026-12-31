// The specks as they are seen: dark and warm for the low notes, pale for the high, each glowing with its own part of the sound.
import * as T from "three"
import {Apart, speck, sliceOf, specksOf, lit, SLICES} from "./swarm.js"
export class Clouds {
    constructor() {this.group = new T.Group(); this.sets = new Map(); this.geo = new T.IcosahedronGeometry(1, 1); this.apart = new Apart(); this.slip = new Map(); this.turn = 0}
    // the speck a pointing ray passes nearest to, if it is near enough
    pick(ray, within = .022) {
        let best = within, got = null; const p = this.q ??= new T.Vector3(), M = this.m2 ??= new T.Matrix4(); for (const [id, m] of this.sets) {for (let i = 0; i < m.count; i++) {m.getMatrixAt(i, M); p.setFromMatrixPosition(M); const d = p.distanceTo(ray.ray.origin), a = ray.ray.distanceToPoint(p) / Math.max(.3, d); if (a < best) {best = a; got = {item: id, speck: i, distance: d, point: p.clone(), near: a}}}} return got
    }
    show(t, scene, pose, voices, eye, chosen) {
        for (const [id, m] of this.sets) {if (!scene.objects.some(o => o.id === id && o.swarm)) {m.removeFromParent(); m.material.dispose(); m.dispose(); this.sets.delete(id)}}
        const clock = performance.now(); if (clock > (this.next ?? 0)) {if (this.apart.update(scene.objects, pose, scene.apart !== false)) {this.send?.([...this.apart.kept].map(([id, k]) => [id, {n: k.n, d: k.d.slice(), room: k.room.slice()}]))} const spent = performance.now() - clock; this.next = clock + Math.max(60, spent * 12)}
        const M = this.m ??= new T.Matrix4(), at = this.at ??= [0, 0, 0], c = this.c ??= new T.Color(), pale = this.pale ??= new T.Color("#fffaf0"), dark = this.dark ??= new T.Color("#5a1f12"), base = this.base ??= new T.Color()
        for (const o of scene.objects) {
            if (!o.swarm) {continue} let m = this.sets.get(o.id); if (!m) {m = new T.InstancedMesh(this.geo, new T.MeshBasicMaterial({transparent: true, depthWrite: false, fog: false, toneMapped: false}), 160); m.frustumCulled = false; m.renderOrder = 6; this.sets.set(o.id, m); this.group.add(m)}
            const n = Math.round(o.swarm.n), blast = voices[o.id]?.[12] ?? 0, open = this.open ??= new Map(), was = open.get(o.id) ?? 0, now = was + (blast - was) * .5, q = {...o, swarm: {...o.swarm, n, thrown: now}}, spark = now * (o.swarm.burst ?? 0), K = this.apart.kept.get(o.id); let kept = null; if (K?.n === n) {kept = this.slip.get(o.id); if (!kept || kept.n !== n) {kept = {n, d: K.d.slice(), room: K.room.slice()}; this.slip.set(o.id, kept)} else {for (let i = 0; i < K.d.length; i++) {kept.d[i] += (K.d[i] - kept.d[i]) * .25} for (let i = 0; i < n; i++) {kept.room[i] += (K.room[i] - kept.room[i]) * .25}}} open.set(o.id, now); const P = pose(o), power = voices[o.id]?.[11] ?? []; m.count = n; m.material.opacity = o.mute ? .25 : .92; base.set(o.color)
            for (let i = 0; i < n; i++) {
                speck(q, P, i, t, at, kept); const b = sliceOf(i, n), S = specksOf(b, n), on = S.length < 2 || lit(o, b, 0, t, S.length) === S.indexOf(i) || lit(o, b, 1, t, S.length) === S.indexOf(i), glow = Math.min(1, Math.pow(power[b] ?? 0, .5) * 2.6) * (on ? 1 : .35), far = Math.hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z), k = (.0062 + .0125 * glow + .03 * spark * (.35 + 1.3 * ((i * 7919 % 97) / 97))) * Math.max(.5, far) * (o.id === chosen ? 1.25 : 1)
                M.makeScale(k, k, k).setPosition(at[0], at[1], at[2]); m.setMatrixAt(i, M); const u = b / (SLICES - 1); c.copy(base); u < .5 ? c.lerp(dark, .6 - u * 1.2) : c.lerp(pale, (u - .5) * .9); c.lerp(pale, Math.min(1, glow * .25 + spark * 1.4)); m.setColorAt(i, c)
            } m.instanceMatrix.needsUpdate = true; if (m.instanceColor) {m.instanceColor.needsUpdate = true}
        }
    }
}
