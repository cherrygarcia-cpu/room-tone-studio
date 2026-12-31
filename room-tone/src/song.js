// Time: which pieces of which recording play when, and how a sound's place changes through the song.
// A clip is {id, src, at, from, len, fi, fo, gain}: where it sits, where in the recording it starts, how long, fades, dB.
// A lane is a list of [time, value], held flat before the first point and after the last.
import {SEAT, clamp, yawTimes, uid, ground} from "./field.js"

export const LANES = {
    near: {name: "Near or far", min: .4, max: 300, log: 1, flip: 1, tol: .008},
    around: {name: "Around", min: -180, max: 180, tol: .7, turn: 1},
    up: {name: "Height", min: .05, max: 60, curve: 2.6, tol: .004},
    face: {name: "Turned", min: -180, max: 180, tol: .9, turn: 1},
    size: {name: "Size", min: .04, max: 200, log: 1, tol: .008},
    level: {name: "Strength", min: -40, max: 18, tol: .15},
    hole: {name: "Porthole", min: 20, max: 8000, log: 1, flip: 1, tol: .008},
    cover: {name: "Blanket", min: 120, max: 20000, log: 1, tol: .008}
}
export const laneUnit = (L, v) => {let u = L.log ? Math.log(v / L.min) / Math.log(L.max / L.min) : (v - L.min) / (L.max - L.min); if (L.curve) {u = Math.pow(clamp(u), 1 / L.curve)} return L.flip ? 1 - u : u}
export const laneValue = (L, u) => {if (L.flip) {u = 1 - u} if (L.curve) {u = Math.pow(clamp(u), L.curve)} return L.log ? L.min * Math.pow(L.max / L.min, u) : L.min + (L.max - L.min) * u}
export const sample = (keys, t, log) => {
    const n = keys.length
    if (t <= keys[0][0]) {return keys[0][1]}
    if (t >= keys[n - 1][0]) {return keys[n - 1][1]}
    let a = 0, b = n - 1
    while (b - a > 1) {const m = (a + b) >> 1; if (keys[m][0] <= t) {a = m} else {b = m}}
    const [t0, v0] = keys[a], [t1, v1] = keys[b], u = t1 > t0 ? (t - t0) / (t1 - t0) : 1
    return log ? v0 * Math.pow(v1 / v0, u) : v0 + (v1 - v0) * u
}
export const distanceOf = o => Math.hypot(o.pos[0] - SEAT[0], o.pos[1] - SEAT[1], o.pos[2] - SEAT[2])
export const azimuthOf = o => Math.atan2(o.pos[0], -o.pos[2]) * 180 / Math.PI
export const facingOf = o => {const [x, y, z, w] = o.rot; return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) * 180 / Math.PI}
export const wrap180 = a => ((a + 180) % 360 + 360) % 360 - 180
export const facingYou = o => wrap180(facingOf(o) + azimuthOf(o))
export const meanSize = o => Math.cbrt(o.size[0] * o.size[1] * o.size[2])
export const readLanes = o => ({near: distanceOf(o), around: azimuthOf(o), up: o.pos[1], face: facingYou(o), size: meanSize(o), level: o.level, hole: Math.max(20, o.fx?.cut || 20), cover: o.fx?.top || 20000})
export const hasMoves = o => !!o.auto && Object.values(o.auto).some(keys => keys?.length)

// Where the object is before its own motion is added. A hand on it (o.live) always wins over what was recorded.
export const automated = (o, t) => {
    if (o.live || !hasMoves(o)) {return {pos: o.pos, rot: o.rot, grow: 1, level: o.level, cut: o.fx?.cut || 20, top: o.fx?.top || 20000}}
    const a = o.auto, get = k => a[k]?.length ? sample(a[k], t, LANES[k].log) : undefined
    const near = get("near"), around = get("around"), up = get("up"), face = get("face"), size = get("size"), level = get("level")
    let {pos, rot} = o; const az0 = azimuthOf(o)
    if (near !== undefined || around !== undefined || up !== undefined) {
        const az = around ?? az0, d0 = distanceOf(o); let y = up ?? pos[1], flat
        if (near === undefined) {flat = Math.hypot(pos[0], pos[2])}
        else {if (up === undefined) {y = Math.max(ground.y + .05, SEAT[1] + (pos[1] - SEAT[1]) * near / Math.max(.05, d0))} flat = Math.sqrt(Math.max(.0004, near * near - (y - SEAT[1]) ** 2))}
        const r = az * Math.PI / 180; pos = [Math.sin(r) * flat, y, -Math.cos(r) * flat]
        if (around !== undefined) {rot = yawTimes((az0 - az) * Math.PI / 180, rot)}
    }
    if (face !== undefined) {rot = yawTimes((face - facingYou(o)) * Math.PI / 180, rot)}
    return {pos, rot, grow: size === undefined ? 1 : size / meanSize(o), level: level ?? o.level, cut: get("hole") ?? (o.fx?.cut || 20), top: get("cover") ?? (o.fx?.top || 20000)}
}

// keep only the points that a straight line would miss
const thin = (pts, L) => {
    if (pts.length < 3) {return pts}
    const y = v => L.turn || !(L.log || L.curve) ? v : laneUnit(L, clamp(v, L.min, L.max)), keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]]; keep[0] = keep[pts.length - 1] = 1
    while (stack.length) {
        const [a, b] = stack.pop(); let worst = L.tol, at = -1
        for (let i = a + 1; i < b; i++) {const u = (pts[i][0] - pts[a][0]) / (pts[b][0] - pts[a][0]), e = Math.abs(y(pts[i][1]) - (y(pts[a][1]) + (y(pts[b][1]) - y(pts[a][1])) * u)); if (e > worst) {worst = e; at = i}}
        if (at > 0) {keep[at] = 1; stack.push([a, at], [at, b])}
    }
    return pts.filter((_, i) => keep[i])
}
const near360 = (v, ref) => v + 360 * Math.round((ref - v) / 360)
// Write a passage over a lane: it replaces what was there for as long as it lasted, then hands back.
export const writeLane = (o, key, pts) => {
    const L = LANES[key], old = o.auto?.[key] ?? []
    if (L.turn) {let ref = old.length ? sample(old, pts[0][0]) : pts[0][1]; pts = pts.map(([t, v]) => [t, ref = near360(v, ref)])}
    const t0 = pts[0][0], t1 = pts.at(-1)[0], out = [...old.filter(k => k[0] < t0 - .001)]
    if (old.length && t0 > .03) {out.push([t0 - .02, sample(old, t0 - .02, L.log)])}
    out.push(...thin(pts, L))
    const later = old.filter(k => k[0] > t1 + .3)
    if (later.length) {const back = sample(old, t1 + .3, L.log); out.push([t1 + .3, L.turn ? near360(back, pts.at(-1)[1]) : back]); if (L.turn) {const shift = out.at(-1)[1] - back; later.forEach(k => out.push([k[0], k[1] + shift]))} else {out.push(...later)}}
    o.auto = {...o.auto, [key]: out.map(([t, v]) => [+t.toFixed(3), +v.toFixed(4)])}
}
export const putPoint = (o, key, t, v) => {
    const L = LANES[key], keys = [...o.auto?.[key] ?? []]
    if (L.turn && keys.length) {v = near360(v, sample(keys, t))}
    const kept = keys.filter(k => Math.abs(k[0] - t) > .04); kept.push([+t.toFixed(3), +v.toFixed(4)]); kept.sort((a, b) => a[0] - b[0]); o.auto = {...o.auto, [key]: kept}
}

// ---- cutting
export const wholeClip = (src, len) => ({id: uid("c"), src, at: 0, from: 0, len, fi: 0, fo: 0, gain: 0})
export const splitClip = (o, id, t) => {
    const i = o.clips.findIndex(c => c.id === id), c = o.clips[i]; if (!c || t <= c.at + .01 || t >= c.at + c.len - .01) {return null}
    const cut = t - c.at, right = {...c, id: uid("c"), at: t, from: c.from + cut, len: c.len - cut, fi: 0, fo: Math.min(c.fo, c.len - cut)}
    o.clips.splice(i, 1, {...c, len: cut, fi: Math.min(c.fi, cut), fo: 0}, right); return right
}
export const songEnd = scene => scene.objects.reduce((end, o) => Math.max(end, (o.synth?.passes ?? []).reduce((e, p) => Math.max(e, (p.at(-1)?.[0] ?? -1) + 1), 0), o.clips.reduce((e, c) => Math.max(e, c.at + c.len), 0)), 0)
