// How sound gets round what stands in its way. Walls are drawn as lines on the floor plan. Sound bends at their ends
// and through doorways, takes the shortest way that is open, and loses treble at every corner. What arrives, arrives
// from the last corner it turned, which is why you hear a voice "in the doorway".
import {PROPS, TIP, clamp, rotate} from "./field.js"

const LIMIT = 44, OFF = .16
const cross = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
// the wall lines of a scene at one moment
export const wallsOf = (props, poses, only) => {
    const out = [], line = (p, pose, x0, z0, x1, z1, top) => {const a = rotate(pose.rot, x0, 0, z0, [0, 0, 0]), b = rotate(pose.rot, x1, 0, z1, [0, 0, 0]); out.push({ax: a[0] + pose.pos[0], az: a[2] + pose.pos[2], bx: b[0] + pose.pos[0], bz: b[2] + pose.pos[2], top, id: p.id})}
    props.forEach((p, i) => {
        const T = PROPS[p.type], pose = poses[i], [w, h, d] = p.size, top = pose.pos[1] + h / 2
        if (p.density < .3 || (p.only?.length && !p.only.includes(only))) {return}
        if (T.kind === "panel" && T.h < .3 && pose.pos[1] - h / 2 < 1.3) {line(p, pose, -w / 2, 0, w / 2, 0, top)}
        else if (T.kind === "pocket") {
            const x = w / 2, z = d / 2, g = x * p.open, shape = p.shape ?? "Box"
            if (shape === "Cone" || shape === "Pipe") {
                const t = shape === "Cone" ? x * TIP : x; line(p, pose, -x, z, -t, -z, 1e3); line(p, pose, t, -z, x, z, 1e3)
                if (shape === "Cone") {line(p, pose, -t, -z, t, -z, 1e3)} else if (p.open < .98) {line(p, pose, -x, -z, -g, -z, 1e3); line(p, pose, g, -z, x, -z, 1e3)}
                if (p.open < .98) {line(p, pose, -x, z, -g, z, 1e3); line(p, pose, g, z, x, z, 1e3)}
                return
            }
            if (shape === "Dome" || shape === "Tower") {
                // seven sides of a ring, from one door post round the back to the other
                const s = Math.asin(clamp(p.open * .7, .001, .95)), at = i => {const a = s + (2 * Math.PI - 2 * s) * i / 7; return [Math.sin(a) * x, Math.cos(a) * z]}
                for (let i = 0; i < 7; i++) {line(p, pose, ...at(i), ...at(i + 1), 1e3)} return
            }
            line(p, pose, -x, z, -x, -z, 1e3); line(p, pose, -x, -z, x, -z, 1e3); line(p, pose, x, -z, x, z, 1e3)
            if (p.open < .98) {line(p, pose, -x, z, -g, z, 1e3); line(p, pose, g, z, x, z, 1e3)}
        }
    })
    return out
}
const blocked = (W, ax, az, bx, bz) => {
    for (const w of W) {
        const a = cross(ax, az, bx, bz, w.ax, w.az), b = cross(ax, az, bx, bz, w.bx, w.bz); if (a * b >= 0) {continue}
        if (cross(w.ax, w.az, w.bx, w.bz, ax, az) * cross(w.ax, w.az, w.bx, w.bz, bx, bz) < 0) {return true}
    }
    return false
}
export const chart = walls => {
    const nodes = []
    for (const w of walls) {
        const L = Math.hypot(w.bx - w.ax, w.bz - w.az) || 1, ux = (w.bx - w.ax) / L * OFF, uz = (w.bz - w.az) / L * OFF
        // both sides of each end, just clear of it, so that corners where two walls meet still have a way round
        for (const [x, z, s] of [[w.ax, w.az, -1], [w.bx, w.bz, 1]]) {for (const n of [-1, 1]) {if (nodes.length < LIMIT * 2) {nodes.push([x + ux * s - uz * n * .5, z + uz * s + ux * n * .5])}}}
    }
    const keep = nodes.filter((a, i) => !nodes.some((b, k) => k < i && Math.hypot(a[0] - b[0], a[1] - b[1]) < .07)).slice(0, LIMIT)
    const n = keep.length, D = new Float64Array(n * n).fill(1e9), next = new Int16Array(n * n).fill(-1)
    for (let i = 0; i < n; i++) {D[i * n + i] = 0; for (let k = 0; k < i; k++) {if (!blocked(walls, ...keep[i], ...keep[k])) {D[i * n + k] = D[k * n + i] = Math.hypot(keep[i][0] - keep[k][0], keep[i][1] - keep[k][1]); next[i * n + k] = k; next[k * n + i] = i}}}
    for (let m = 0; m < n; m++) {for (let i = 0; i < n; i++) {const a = D[i * n + m]; if (a > 1e8) {continue} for (let k = 0; k < n; k++) {const d = a + D[m * n + k]; if (d < D[i * n + k] - 1e-9) {D[i * n + k] = d; next[i * n + k] = next[i * n + m]}}}}
    return {walls, nodes: keep, n, D, next}
}
const sight = (map, x, z) => map.nodes.map(([a, b]) => blocked(map.walls, x, z, a, b) ? 1e9 : Math.hypot(a - x, b - z))
// null when nothing is in the way or no way exists; otherwise the corners, the whole length, and what is left of it
export const route = (map, s, l, seen = null) => {
    if (map.n === 0 || !blocked(map.walls, s[0], s[2], l[0], l[2])) {return null}
    const {n, D, next, nodes} = map, from = sight(map, s[0], s[2]), to = seen ?? sight(map, l[0], l[2])
    let best = 1e8, a = -1, b = -1
    for (let i = 0; i < n; i++) {if (from[i] > 1e8) {continue} for (let k = 0; k < n; k++) {const d = from[i] + D[i * n + k] + to[k]; if (d < best) {best = d; a = i; b = k}}}
    // or straight over the top, when a single wall of modest height is all there is
    const over = map.walls.filter(w => blocked([w], s[0], s[2], l[0], l[2])); let top = null
    if (over.length === 1 && over[0].top < 100) {
        const w = over[0], p = cross(w.ax, w.az, w.bx, w.bz, s[0], s[2]), q = cross(w.ax, w.az, w.bx, w.bz, l[0], l[2]), u = p / (p - q), x = s[0] + (l[0] - s[0]) * u, z = s[2] + (l[2] - s[2]) * u, y = w.top + .1
        const len = Math.hypot(x - s[0], y - s[1], z - s[2]) + Math.hypot(l[0] - x, l[1] - y, l[2] - z); if (len < best) {top = {points: [[x, y, z]], length: len}}
    }
    let points, length
    if (top) {({points, length} = top)} else {
        if (a < 0) {return null}
        const ids = [a]; let i = a; while (i !== b && ids.length < 12) {i = next[i * n + b]; if (i < 0) {break} ids.push(i)}
        length = Math.hypot(best, s[1] - l[1]); let gone = from[a]; points = ids.map((id, k) => {if (k) {gone += Math.hypot(nodes[id][0] - nodes[ids[k - 1]][0], nodes[id][1] - nodes[ids[k - 1]][1])} return [nodes[id][0], s[1] + (l[1] - s[1]) * gone / best, nodes[id][1]]})
    }
    let low = 1, high = 1; const all = [s, ...points, l]
    for (let i = 1; i < all.length - 1; i++) {
        const u = all[i].map((v, c) => v - all[i - 1][c]), v = all[i + 1].map((q, c) => q - all[i][c]), turn = Math.acos(clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) + 1e-9), -1, 1))
        low /= 1 + turn * .55; high /= 1 + Math.pow(turn / .3, 1.25)
    }
    return {points, length, low, high}
}
