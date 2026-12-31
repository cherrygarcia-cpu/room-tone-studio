// One sound made many. Copies of it stand at worked-out places and speak at worked-out moments: close enough in time to fuse with it and thicken it,
// spaced out so that it seems to travel, thrown back off boards or the walls of a hall, or played again by an orchestra on the same notes.
// The engine and the picture both read cast(), so a copy is heard from where it is drawn.
import {SEAT, clamp, ground} from "./field.js"
const RAD = Math.PI / 180, C = 343, G = .6180339887
const hash = (a, b = 0) => {let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296}
const mix = (a, b, u) => a + (b - a) * u, frac = x => x - Math.floor(x)
export const MOST = 48, LEAD = 3
// a = degrees round from the sound itself, d = metres from the chair, h = height, ms = after the sound (before it, if below nought), loud = against the sound
const T = (group, say, n, seat, more = {}) => ({group, say, n, seat, ...more})
// off a board standing at a, d: the path is sound to board to chair, and the lateness is what that adds
const board = (a, d, h, D, H, keep = .82) => {d *= a > 0 ? 1.17 : .94; const bx = Math.sin(a * RAD) * d, bz = -Math.cos(a * RAD) * d, leg = Math.hypot(bx, h - H, bz + D), out = Math.hypot(d, h - SEAT[1]), way = leg + out, straight = Math.max(.4, Math.hypot(D, H - SEAT[1])); return {a, d, h, ms: Math.max(.4, (way - straight) / C * 1000), loud: keep * straight / way, dull: 9500, board: 1}}
// the walls of a box of a hall answer from the places you would see the sound in them if they were mirrors
const hall = ([w, H, front, back], keep, dull, rt) => ({hall: rt, raw: 1, walls: 1, all(D, h, w0) {
    const s = w0.spread, X = w * s / 2, off = X * .22, Y = H * s, Z0 = -Math.max(front * s, D + 1.5), Z1 = back * s, r = [], L = Z1 - Z0, straight = Math.max(.4, D)
    for (let i = -2; i <= 2; i++) {for (let j = -1; j <= 2; j++) {for (let k = -2; k <= 2; k++) {const n = Math.abs(i) + Math.abs(j) + Math.abs(k); if (!n || n > 2) {continue}
        const x = i % 2 === 0 ? i * 2 * X : 2 * (i > 0 ? X + off : -X + off) * Math.abs(i), y = j === 0 ? h : j === -1 ? -h : j === 1 ? 2 * Y - h : 2 * Y + h, z = k % 2 === 0 ? -D + k * L : 2 * (k > 0 ? Z1 : Z0) + D, d = Math.hypot(x, y - SEAT[1], z); r.push({a: Math.atan2(x, -z) / RAD, d: Math.hypot(x, z) + .01, h: y, ms: Math.max(1, (d - straight) / C * 1000), loud: Math.pow(keep, n) * Math.pow(straight / d, .72), dull: dull * Math.pow(.72, n - 1), up: 1})}}}
    return r.sort((p, q) => q.loud - p.loud)
}})
const trail = (say, at, more = {}) => T("Trails", say, [10, 3, 20], null, {raw: 1, quiet: -5, gap: .12, ahead: 1, path: at, ...more})
export const TROUPES = {
    "Pair": T("Thicken", "one each side, a hair late: the classic double", [2, 2, 2], i => ({a: i ? 30 : -30, ms: i ? 21 : 13, m: 1.05})),
    "Four": T("Thicken", "two close in, two at the edges, each later than the last", [4, 4, 4], i => ({a: [-30, 30, -61.7, 61.7][i], ms: [13, 19, 27, 34][i], m: i > 1 ? 1.2 : 1.05, loud: i > 1 ? .8 : 1})),
    "Arc": T("Thicken", "a half circle of them, shoulder to shoulder", [8, 3, 24], (i, n) => ({a: mix(-80, 80, n > 1 ? i / (n - 1) : .5), ms: 11 + 27 * frac((i + 1) * G), m: 1.1})),
    "Golden scatter": T("Thicken", "no two alike in place or time, so no notch lines up", [13, 5, 34], (i, n) => ({a: mix(-75, 75, frac((i + .5) * G)), dh: mix(-.5, 2.2, frac(i * .7548 + .2)), ms: 10 + 30 * frac(i * .5698 + .1), m: mix(1, 1.5, frac(i * .3247))})),
    "Stack": T("Thicken", "straight up, one above another. Best in a headset", [6, 3, 16], (i, n) => ({a: (i % 2 ? 1 : -1) * mix(4, 14, i / n), dh: .5 + 4.5 * (i + 1) / n, ms: 9 + 24 * frac((i + 1) * G), m: 1})),
    "Whispers": T("Thicken", "a ring of them close about your head", [10, 4, 24], (i, n) => ({a: (i + .5) / n * 360, d: .85, h: SEAT[1] + .25 * Math.sin(i * 2.4), ms: 9 + 22 * frac((i + 1) * G), loud: .8})),
    "Wall of them": T("Thicken", "three ranks deep behind the sound", [27, 9, 48], (i, n) => {const r = i % 3, k = Math.floor(i / 3), m = Math.ceil(n / 3); return {a: mix(-55, 55, m > 1 ? (k + (r - 1) * .33 + .5) / m : .5), m: 1.3 + r * .55, dh: .1 + r * .9, ms: 10 + r * 9 + 9 * frac((i + 1) * G), loud: 1 - r * .22}}),
    "Whole sky": T("Thicken", "all round and overhead, as many as there is room for", [48, 12, 48], (i, n) => {const y = mix(-.1, .95, (i + .5) / n), d = 6; return {a: frac(i * G) * 360, d: Math.sqrt(1 - y * y) * d, h: SEAT[1] + y * d, ms: 12 + 44 * frac(i * .7548), loud: 1}}),
    "Stadium": T("Thicken", "a crowd in the stands, the far rows late by their real distance", [48, 16, 48], (i, n) => {const r = i % 4, d = 14 + r * 13; return {a: mix(-125, 125, frac((i + .5) * G)), d, h: 1.5 + r * 3.2, ms: d / C * 1000 + 25 * hash(i, 3), loud: 1 / (1 + r * .35), dull: 9000 / (1 + r * .4)}}),
    "Two boards": T("Boards", "a pair angled behind the sound", [2, 2, 2], (i, n, D, H) => board(i ? 34 : -34, D + 1.2, H, D, H, .95), {raw: 1}),
    "Half circle of boards": T("Boards", "wrapped round the back of the sound", [7, 3, 15], (i, n, D, H) => board(mix(-72, 72, i / (n - 1)), D * 1.1 + 1.4, H, D, H, .9), {raw: 1}),
    "Corridor of boards": T("Boards", "a row down each side, running away", [12, 4, 24], (i, n, D, H) => {const s = i % 2 ? 1 : -1, z = mix(.6, D + 9, Math.floor(i / 2) / Math.max(1, n / 2 - 1)), x = 2.4; return board(s * Math.atan2(x, z) / RAD, Math.hypot(x, z), H, D, H, .9)}, {raw: 1}),
    "Boxed in": T("Boards", "one on every side of you, and one overhead", [6, 6, 6], (i, n, D, H) => i < 5 ? board([-90, 90, -140, 140, 180][i], 2.6, H, D, H, .95) : board(0, .7, 3.4, D, H, .95), {raw: 1}),
    "Scattered blocks": T("Boards", "small blocks at odd distances, so the echo breaks up smooth", [20, 8, 40], (i, n, D, H) => board(mix(-150, 150, frac((i + .5) * G)), 2 + 9 * frac(i * .7548), H * mix(.5, 2.4, frac(i * .5698)), D, H, .8), {raw: 1}),
    "Coming toward you": trail("first far off, each one nearer, until it is here", (u, D, i) => ({a: 0, d: D * Math.pow(Math.max(45, D * 6) / D, 1 - u)})),
    "Down from the sky": trail("begins high overhead and lands on the sound", (u, D) => ({a: 0, d: mix(D * .8, D, u), h: 1.5 + 34 * Math.pow(1 - u, 1.6)})),
    "Over your head": trail("comes up from behind and passes above you", (u, D) => {const s = mix(-26, D, Math.pow(u, .8)); return {a: s < 0 ? 180 : 0, d: Math.max(.5, Math.abs(s)), h: 1.5 + 2.6 * Math.exp(-s * s / 30) * (1 - u)}}),
    "Winding in": trail("circles you twice, closing", (u, D) => ({a: -720 * (1 - u), d: D * Math.pow(Math.max(22, D * 3) / D, 1 - u)})),
    "From both sides": trail("left, right, left, right, meeting in the middle", (u, D, i) => ({a: (i % 2 ? 1 : -1) * 95 * (1 - u), d: D * Math.pow(Math.max(18, D * 3) / D, 1 - u)})),
    "Passing by": trail("in from the left, out to the right; the sound itself is the nearest", (u, D) => {const x = (u - 1) * 22, r = Math.hypot(x, D); return {a: Math.atan2(x, D) / RAD, d: r}}, {both: 1}),
    "Going away": trail("the sound first, then each one further off", (u, D) => ({a: 0, d: D * Math.pow(Math.max(45, D * 6) / D, 1 - u)}), {ahead: 0}),
    "Chamber": T("Halls", "a wooden room, close walls", [24, 6, 48], null, hall([9, 5, 7, 6], .72, 9000, 1)),
    "Concert hall": T("Halls", "side walls first, then a long warm tail", [24, 6, 48], null, hall([24, 17, 16, 28], .8, 7000, 2.1)),
    "Church": T("Halls", "high, slow and grand", [24, 6, 48], null, hall([28, 30, 45, 30], .86, 5200, 5.5)),
    "Swimming bath": T("Halls", "hard tile: every wall answers sharply", [24, 6, 48], null, hall([18, 8, 14, 16], .93, 12000, 3.2)),
    "Arena": T("Halls", "far concrete, answers you can count", [24, 6, 48], null, hall([75, 32, 50, 65], .85, 4800, 3.6)),
    "String orchestra": T("Orchestras", "violins to basses", [36, 10, 48], null, {parts: [["First violins", "violin", 10, 1, [-62, -28], [3.6, 6], 1], ["Second violins", "violin", 8, 0, [-26, -4], [4.2, 6.4], .85], ["Violas", "viola", 7, 0, [2, 26], [4.2, 6.4], .85], ["Cellos", "cello", 7, -1, [28, 60], [3.8, 6], 1], ["Double basses", "bass", 4, -2, [52, 72], [6.4, 7.6], .9]]}),
    "Full orchestra": T("Orchestras", "strings in front, winds behind, brass at the back", [44, 16, 48], null, {parts: [["First violins", "violin", 8, 1, [-64, -30], [3.6, 5.8], 1], ["Second violins", "violin", 6, 0, [-28, -8], [4, 6], .85], ["Violas", "viola", 5, 0, [6, 26], [4, 6], .8], ["Cellos", "cello", 5, -1, [30, 60], [3.8, 6], 1], ["Double basses", "bass", 3, -2, [56, 74], [6.4, 7.6], .9], ["Flutes", "flute", 3, 1, [-16, -3], [7.4, 8], .7], ["Oboes", "oboe", 2, 1, [3, 12], [7.4, 8], .5], ["Clarinets", "clarinet", 3, 0, [-17, -4], [8.8, 9.4], .6], ["Bassoons", "bassoon", 2, -1, [4, 13], [8.8, 9.4], .6], ["Horns", "horn", 3, 0, [-44, -28], [10, 11.5], .8], ["Trumpets", "trumpet", 2, 1, [16, 26], [11, 12], .6], ["Trombones and tuba", "trombone", 2, -1, [28, 40], [11, 12.5], .75]]}),
    "Woodwind": T("Orchestras", "flutes, oboes, clarinets, bassoons", [14, 7, 28], null, {parts: [["Flutes", "flute", 4, 1, [-46, -20], [3.4, 4], 1], ["Oboes", "oboe", 3, 0, [6, 28], [3.4, 4], .7], ["Clarinets", "clarinet", 4, 0, [-36, -8], [4.8, 5.4], .9], ["Bassoons", "bassoon", 3, -1, [12, 42], [4.8, 5.4], 1]]}),
    "Brass band": T("Orchestras", "horns, trumpets, trombones, tuba", [16, 8, 32], null, {parts: [["Trumpets", "trumpet", 5, 0, [-52, -18], [4, 4.8], .8], ["Horns", "horn", 4, 0, [-14, 14], [4.6, 5.4], 1], ["Trombones", "trombone", 4, -1, [18, 44], [4, 4.8], 1], ["Tubas", "tuba", 3, -2, [48, 64], [5, 5.6], 1]]}),
    "Choir": T("Orchestras", "sopranos, altos, tenors and basses on ah", [32, 8, 48], null, {parts: [["Sopranos", "soprano", 9, 1, [-58, -24], [4.4, 6], .85], ["Altos", "alto", 8, 0, [-22, -2], [4.8, 6.4], .9], ["Tenors", "tenor", 7, 0, [2, 22], [4.8, 6.4], .9], ["Basses", "basso", 8, -1, [24, 58], [4.4, 6], 1]]}),
    "Four players": T("Orchestras", "a string quartet", [4, 4, 4], null, {parts: [["First violin", "violin", 1, 1, [-42, -42], [2.4, 2.4], 1], ["Second violin", "violin", 1, 0, [-15, -15], [2.8, 2.8], .9], ["Viola", "viola", 1, 0, [15, 15], [2.8, 2.8], .9], ["Cello", "cello", 1, -1, [42, 42], [2.4, 2.4], 1]]})
}
// Real instruments, roughly: how fast the harmonics fall away, where the body or bell rings [hertz, decibels, octaves wide], what is missing, the range,
// how far and how fast the pitch shakes, how quickly it speaks, and the highest it reaches.
const V = (fall, rings, lo, hi, vib, rate, attack, top, more) => ({fall, rings, lo, hi, vib, rate, attack, top, ...more})
export const PLAYERS = {
    violin: V(1, [[285, 5, .4], [480, 5, .4], [1100, 2, .5], [2700, 8, .9]], 190, 2600, 14, 5.8, .07, 12000), viola: V(1, [[220, 5, .4], [380, 5, .4], [1500, 4, .8]], 125, 1300, 13, 5.4, .08, 9000),
    cello: V(1, [[105, 4, .4], [190, 5, .4], [550, 3, .5], [1700, 5, .8]], 62, 800, 12, 5.1, .09, 7500), bass: V(1.15, [[62, 4, .4], [105, 4, .4], [650, 3, .8]], 38, 300, 7, 4.8, .11, 4200),
    flute: V(2.4, [[800, 3, 1]], 250, 2500, 11, 5.2, .06, 8000, {air: .05}), oboe: V(.75, [[1450, 11, .5], [3000, 7, .5]], 230, 1600, 8, 5.4, .04, 9000, {thin: 1}), clarinet: V(1.05, [[1500, 3, .6], [3700, 3, .4]], 140, 1600, 2, 4.5, .045, 7500, {odd: .07}), bassoon: V(.95, [[480, 9, .6], [1200, 3, .5]], 56, 620, 6, 5, .05, 5500, {thin: .4}),
    horn: V(1.35, [[340, 6, .7], [750, 3, .5]], 60, 900, 3, 4.8, .05, 3400, {swell: 1}), trumpet: V(.65, [[1250, 7, .7], [2500, 5, .7]], 160, 1200, 5, 5.2, .03, 11000, {swell: 1}), trombone: V(.75, [[520, 7, .7], [1500, 3, .7]], 78, 600, 3, 4.8, .04, 7000, {swell: 1}), tuba: V(1.3, [[230, 6, .8]], 34, 320, 2, 4.6, .06, 2600, {swell: 1}),
    soprano: V(1.3, [[850, 10, .4], [1250, 8, .35], [2900, 12, .35]], 240, 1150, 26, 5.7, .07, 9000), alto: V(1.3, [[780, 10, .4], [1150, 8, .35], [2800, 10, .35]], 160, 760, 22, 5.5, .07, 8500), tenor: V(1.2, [[650, 10, .4], [1080, 8, .35], [2650, 13, .35]], 120, 560, 20, 5.4, .07, 8000), basso: V(1.2, [[600, 10, .4], [1040, 7, .35], [2250, 11, .35]], 72, 360, 16, 5.1, .08, 7500)
}
export const groupsOf = () => ["Thicken", "Trails", "Boards", "Halls", "Orchestras"]
export const newTroupe = kind => {const K = TROUPES[kind]; return {kind, n: K.n[0], loud: K.group === "Thicken" ? 0 : K.group === "Orchestras" ? 0 : K.quiet ?? 0, spread: 1, late: 1, gap: K.gap ?? 0, loose: K.group === "Thicken" ? .5 : K.group === "Orchestras" ? .55 : 0, hall: K.hall ? .5 : K.group === "Orchestras" ? .3 : 0, fresh: K.parts ? .75 : 0, only: false}}
export const leadOf = w => {const K = w && TROUPES[w.kind]; if (!K) {return 0} if (K.parts) {return .07} if (!K.ahead) {return 0} const n = Math.round(w.n); return Math.min(LEAD, (K.both ? Math.ceil(n / 2) : n) * w.gap)}
// who stands where, and when each speaks
export const cast = (o, pos) => {
    const w = o.troupe, K = TROUPES[w.kind], n = Math.min(MOST, Math.round(w.n)), D = Math.max(.5, Math.hypot(pos[0] - SEAT[0], pos[2] - SEAT[2])), H = pos[1], turn = Math.atan2(pos[0] - SEAT[0], -(pos[2] - SEAT[2])) / RAD, amount = Math.pow(10, w.loud / 20); let list
    if (K.parts) {
        const all = K.parts.reduce((s, p) => s + p[2], 0); let count = K.parts.map(p => Math.max(1, Math.round(p[2] * n / all))); while (count.reduce((a, b) => a + b) > MOST) {count[count.indexOf(Math.max(...count))]--}
        list = K.parts.flatMap(([name, voice, , up, [a0, a1], [d0, d1], loud], part) => Array.from({length: count[part]}, (_, i) => {const m = count[part], rows = m > 5 ? 2 : 1, row = i % rows, k = Math.floor(i / rows), per = Math.ceil(m / rows); return {part, name, voice, up, a: mix(a0, a1, per > 1 ? (k + (row ? .5 : 0)) / (per - .5 * (rows - 1) || 1) : .5), d: mix(d0, d1, rows > 1 ? row : hash(i, part)), h: 1.25 + Math.max(0, mix(d0, d1, .5) - 6) * .16, ms: -15 + 30 * hash(i, 11 + part) + (mix(d0, d1, .5) - 3) * 2.2, loud: loud / Math.sqrt(m), top: PLAYERS[voice].top}}))
    } else if (K.all) {list = K.all(D, H, w).slice(0, n)}
    else if (K.path) {
        const half = K.both ? Math.ceil(n / 2) : n; list = Array.from({length: n}, (_, i) => {const u = K.both ? (i < half ? i / half : 1 + (i - half + 1) / half) : i / n, p = K.path(u, D, i), step = K.both ? (i < half ? i - half : i - half + 1) : i - n; return {h: mix(Math.max(1.6, H), H, Math.min(1, u)), ...p, ms: (K.ahead ? step : n - i) * w.gap * 1000, far: 1}})
        for (const p of list) {const r = Math.hypot(p.d, (p.h ?? H) - SEAT[1]); p.loud = Math.min(1.1, Math.pow(Math.max(.6, Math.hypot(D, H - SEAT[1])) / Math.max(.6, r), .8)); p.dull = 20000 / (1 + r * .11)}
    } else {list = Array.from({length: n}, (_, i) => ({loud: 1, ...K.seat(i, n, D, H)}))}
    let k = amount; if (!K.raw) {k /= Math.sqrt(list.reduce((s, p) => s + (p.loud ?? 1) ** 2, 0)) || 1}
    const lead = leadOf(w) * 1000
    return list.map((p, i) => {
        const wide = K.walls ? 1 : w.spread, a = (turn + (p.a > 175 || p.a < -175 || K.path ? p.a : p.a * (Math.abs(p.a) * wide > 175 ? 175 / Math.abs(p.a) : wide))) * RAD, d = K.path || K.walls ? p.d : p.d !== undefined ? p.d * (K.parts || p.board ? 1 : Math.sqrt(wide)) : D * (p.m ?? 1), y = p.h ?? H + (p.dh ?? 0) * wide
        return {pos: [SEAT[0] + Math.sin(a) * d, p.up !== undefined && K.walls ? y : Math.max(ground.y + .1, y), SEAT[2] - Math.cos(a) * d], ms: Math.max(0, lead + (p.ms > 0 && !K.path ? p.ms * (K.raw ? 1 : w.late) : p.ms)), loud: (p.loud ?? 1) * k, dull: Math.min(p.dull ?? 20000, p.top ?? 20000), board: !!p.board, part: p.part ?? -1, name: p.name, voice: p.voice, up: p.up ?? 0, i}
    })
}
// no two people keep perfect time or perfect pitch. Each copy's lateness drifts by a few thousandths, slowly, and its pitch bends with it
export const drift = (i, t, loose) => loose <= 0 ? 0 : loose * (.0042 * Math.sin(6.2832 * (.13 + .16 * hash(i, 1)) * t + 6.2832 * hash(i, 2)) + .0011 * Math.sin(6.2832 * (.41 + .3 * hash(i, 4)) * t + 6.2832 * hash(i, 5)))

// ---- one cycle of each instrument at each octave, with only as many harmonics as will fit under the top of hearing
const SIZE = 1024, OCT = 8, tables = new Map()
export const harmonicsOf = (voice, f, top = 15000) => {
    const P = PLAYERS[voice], r = []; for (let h = 1; h <= 60 && h * f < Math.min(top, P.top * 1.3); h++) {let g = -20 * P.fall * Math.log10(h); for (const [hz, db, wide] of P.rings) {const x = Math.log2(h * f / hz) / wide; g += db * Math.exp(-x * x * 2.2)} if (h * f > P.top * .6) {g -= 14 * Math.log2(h * f / (P.top * .6))} if (h * f < P.lo) {g -= 6 * Math.log2(P.lo / (h * f))} let a = Math.pow(10, g / 20); if (P.odd && h % 2 === 0) {a *= Math.min(1, P.odd * h)} if (P.thin && h === 1) {a *= 1 - .6 * P.thin} r.push(a)} return r
}
const tableOf = voice => {
    let t = tables.get(voice); if (t) {return t} t = []; for (let m = 0; m < OCT; m++) {
        const f = 32.7 * Math.pow(2, m), amp = harmonicsOf(voice, f, 15000 / 2), b = new Float32Array(SIZE + 1); let e = 0
        amp.forEach((a, k) => {const w = 2 * Math.PI * (k + 1) / SIZE, p = 6.2832 * hash(k, 21), c = 2 * Math.cos(w); let y1 = Math.sin(p - w), y2 = Math.sin(p - 2 * w); for (let i = 0; i < SIZE; i++) {const y = c * y1 - y2; y2 = y1; y1 = y; b[i] += a * y}}); for (let i = 0; i < SIZE; i++) {e += b[i] * b[i]} e = 1 / Math.sqrt(e / SIZE + 1e-12); for (let i = 0; i < SIZE; i++) {b[i] *= e} b[SIZE] = b[0]; t.push(b)
    } tables.set(voice, t); return t
}
// ---- which note is being played. Looks for the shortest stretch of the wave that repeats (the YIN method), a hundred times a second
const HOP = 512, SPAN = 400, LONG = 226
export class Pitch {
    constructor(sr) {this.sr = sr; this.rate = sr / 4; this.buf = new Float32Array(1024); this.n = 0; this.a = 0; this.b = 0; this.k = 1 - Math.exp(-2 * Math.PI * 1500 / sr); this.x = new Float32Array(SPAN + LONG); this.d = new Float32Array(LONG); this.f = new Float32Array(1024); this.sure = new Float32Array(1024); this.hops = 0; this.since = 0; this.last = [0, 0, 0]; this.lag = 1250 + HOP}
    feed(x) {
        for (let i = 0; i < x.length; i++) {this.a += (x[i] - this.a) * this.k; this.b += (this.a - this.b) * this.k; if ((this.n++ & 3) === 0) {this.buf[(this.n >> 2) & 1023] = this.b}}
        this.since += x.length; if (this.since >= HOP) {this.since -= HOP; this.look()}
    }
    look() {
        const {x, d} = this, end = this.n - 1 >> 2; let e = 0; for (let i = 0; i < SPAN + LONG; i++) {x[i] = this.buf[(end - SPAN - LONG + 1 + i) & 1023]; e += x[i] * x[i]} let f = 0, sure = 0
        if (e / (SPAN + LONG) > 2e-7) {
            let sum = 0, best = 0, low = 1; d[0] = 1; for (let k = 1; k < LONG; k++) {let s = 0; for (let j = 0; j < SPAN; j++) {const q = x[j] - x[j + k]; s += q * q} sum += s; d[k] = sum > 0 ? s * k / sum : 1; if (k > 9 && d[k] < low) {low = d[k]; best = k}}
            for (let k = 10; k < LONG - 1; k++) {if (d[k] < Math.max(.12, low * 1.35 + .02) && d[k] <= d[k + 1]) {best = k; break}}
            if (best > 9 && best < LONG - 1 && d[best] < .45) {const a = d[best - 1], b = d[best], c = d[best + 1], q = a - 2 * b + c, u = q > 1e-9 ? clamp((a - c) / (2 * q), -.5, .5) : 0; f = this.rate / (best + u); sure = clamp((.34 - b) / .2)}
        }
        const L = this.last; L.shift(); L.push(f); const m = [...L].sort((a, b) => a - b)[1], at = this.hops++ & 1023; this.f[at] = m || f; this.sure[at] = m ? sure : 0
    }
    // the note at a moment some samples ago
    at(ago) {return Math.max(0, this.hops - 1 - Math.max(0, Math.floor((ago - this.lag + this.since) / HOP))) & 1023}
}
// ---- the players themselves, in the engine
const RING = 1 << 18, RM = RING - 1, SHORT = 1 << 15, SM = SHORT - 1, N = 128, SHIFT = 2900
export class Company {
    constructor(sr, parts) {
        this.sr = sr; this.L = new Float32Array(RING); this.R = null; this.w = 0; this.env = new Float32Array(2048); this.b = 0; this.gate = 0; this.p = new Float32Array(N); this.mid = new Float32Array(N); this.list = []; this.men = []; this.kind = ""; this.at = [1e9, 0, 0]; this.sum = 0; this.turn = 0; this.heard = []; this.sections = null; this.pitch = null
        this.a = new Float32Array(N); this.c = new Float32Array(N)
    }
    flush() {this.L.fill(0); this.R?.fill(0); this.env.fill(0); this.sections?.forEach(s => s.ring.fill(0)); this.gate = 0}
    // take in a block, as it will be: up to three seconds before anybody hears it
    hear(x, chans) {
        const {L, w, mid} = this; if (chans > 1) {this.R ??= new Float32Array(RING)} let e = 0; for (let i = 0; i < N; i++) {const at = w + i & RM, l = x[0][i], r = chans > 1 ? x[1][i] : l; L[at] = l; if (this.R) {this.R[at] = r} const m = chans > 1 ? (l + r) * .6 : l; mid[i] = m; e += m * m}
        this.env[this.b++ & 2047] = Math.sqrt(e / N); if (this.pitch) {this.pitch.feed(mid); this.colour(w)} this.w = w + N
    }
    // the sound itself, held back so that those ahead of it can come first
    hold(x, chans, lead, gain, only) {const d = Math.round(lead * this.sr), g = only ? 0 : gain; for (let c = 0; c < chans; c++) {const from = c ? this.R ?? this.L : this.L, b = x[c]; for (let i = 0; i < N; i++) {b[i] = from[this.w - N + i - d & RM] * g}}}
    // each section's own colour on the recording, moved by whole octaves where the section plays higher or lower
    colour(w) {
        for (const s of this.sections) {
            const {P, up, ring, m} = s, r = Math.pow(2, up); for (let i = 0; i < N; i++) {
                let y; if (up === 0) {y = this.mid[i]} else {s.ph = frac(s.ph + (1 - r) / SHIFT); y = 0; for (let k = 0; k < 2; k++) {const u = frac(s.ph + k * .5), d = u * SHIFT, q = Math.floor(d), f = d - q, at = w + i - q, g = Math.sin(Math.PI * u); y += (this.at2(at) * (1 - f) + this.at2(at - 1) * f) * g * g}}
                // body resonances, then the top of its reach
                let z = y; for (let k = 0; k < s.f.length; k++) {const F = s.f[k], v3 = y - m[k * 2 + 1], v1 = F.a1 * m[k * 2] + F.a2 * v3, v2 = m[k * 2 + 1] + F.a2 * m[k * 2] + F.a3 * v3; m[k * 2] = 2 * v1 - m[k * 2]; m[k * 2 + 1] = 2 * v2 - m[k * 2 + 1]; z += v1 * F.g} s.lp += (z - s.lp) * s.k; s.hp += (s.lp - s.hp) * s.kl; ring[w + i & SM] = (s.lp - s.hp) * .62 + 1e-20
            }
        }
    }
    at2(i) {return this.R ? (this.L[i & RM] + this.R[i & RM]) * .6 : this.L[i & RM]}
    aim(o, pose, e, basis, harmonics, ref, shade) {
        const w = o.troupe, key = JSON.stringify(w), far = Math.abs(pose.pos[0] - this.at[0]) + Math.abs(pose.pos[1] - this.at[1]) + Math.abs(pose.pos[2] - this.at[2]); this.turn++
        if (key !== this.key || far > .01) {
            this.list = cast(o, pose.pos); this.key = key; this.at = [...pose.pos]; if (w.kind !== this.kind) {
                this.kind = w.kind; const K = TROUPES[w.kind]; for (const m of this.men) {m.want.fill(0)}
                if (K.parts) {this.pitch ??= new Pitch(this.sr); this.sections = K.parts.map(([, v, , up]) => {const P = PLAYERS[v], sr = this.sr; return {P, up, ring: new Float32Array(SHORT), ph: 0, lp: 0, hp: 0, k: 1 - Math.exp(-2 * Math.PI * P.top * .7 / sr), kl: 1 - Math.exp(-2 * Math.PI * P.lo * .6 / sr), m: new Float64Array(P.rings.length * 2), f: P.rings.map(([hz, db, wide]) => {const g = Math.tan(Math.PI * hz / sr), k = wide * .9, a1 = 1 / (1 + g * (g + k)); return {a1, a2: g * a1, a3: g * g * a1, g: k * (Math.pow(10, db / 20) - 1)}})}})} else {this.pitch = this.sections = null}
            }
            while (this.men.length < this.list.length) {this.men.push({g: new Float32Array(16), want: new Float32Array(16), delay: -1, lp: 0, a: 1, low: 1, phase: hash(this.men.length, 40), amp: 0, sure: 0, f: 0, oct: 0, loud: 0})} this.fresh = this.men.length
        }
        const many = this.list.length; for (let i = 0; i < this.men.length; i++) {
            const m = this.men[i], p = this.list[i]; if (!p) {m.want.fill(0); continue} if (!this.fresh && (this.turn + i) % 4) {continue}
            const x = p.pos[0] - e[0], y = p.pos[1] - e[1], z = p.pos[2] - e[2], d = Math.hypot(x, y, z) + 1e-3, d0 = Math.hypot(p.pos[0] - SEAT[0], p.pos[1] - SEAT[1], p.pos[2] - SEAT[2]); let g = ref * p.loud * (d0 + .5) / (d + .5), hz = p.dull; if (shade && (this.fresh || (this.turn + i) % 16 < 4)) {m.shade = shade(p.pos)} if (m.shade) {g *= .5 * (m.shade.low + m.shade.high); hz *= Math.max(.06, m.shade.high / Math.max(.05, m.shade.low))} if (!shade) {m.shade = null}
            harmonics(basis, x, y, z, g, m.want, 0, 3); m.loud = g; m.aTo = hz > 17500 ? 1 : 1 - Math.exp(-2 * Math.PI * Math.min(hz, 20000) / this.sr); if (m.delay < 0) {m.a = m.aTo}
        } this.fresh = 0; this.many = many
    }
    run(o, t, on, out, a, b, send, tail) {
        const w = o.troupe, p = this.p, sr = this.sr, step = (on ? 1 : 0) - this.gate, g0 = this.gate; this.gate += clamp(step, -.12, .12); const g1 = this.gate, chans = this.list.length > 26 ? 9 : 16, lead = leadOf(w)
        for (let i = 0; i < this.men.length; i++) {
            const m = this.men[i], q = this.list[i]; if (!q && Math.abs(m.g[0]) < 1e-6) {if (i === this.men.length - 1) {this.men.pop()} continue}
            const ms = q?.ms ?? 0, want = clamp((ms / 1000 + (q ? drift(q.i, t, w.loose) : 0)) * sr, 3, RING - 4 * N); if (m.delay < 0 || Math.abs(want - m.delay) > sr * .5) {m.delay = want} const slip = clamp((want - m.delay) / N * .25, -.35, .35), base = this.w - N, player = q?.voice && this.sections; let sum = 0
            const src = player ? this.sections[q.part]?.ring ?? this.L : this.R && i & 1 ? this.R : this.L, mask = player ? SM : RM; let d = m.delay, k = 1
            if (player) {const P = PLAYERS[q.voice], at = this.pitch.at(d), f = this.pitch.f[at], s = this.pitch.sure[at]; m.sure += (s * (f > 0 ? 1 : 0) - m.sure) * .22; if (f > 0 && s > .15) {let o2 = m.oct, F = f * Math.pow(2, o2); if (!m.f || F < P.lo * .87 || F > P.hi * 1.15) {o2 = q.up; F = f * Math.pow(2, o2); while (F < P.lo) {F *= 2; o2++} while (F > P.hi) {F /= 2; o2--} m.oct = o2} m.f = !m.f || Math.abs(Math.log2(F / m.f)) > .7 ? F : m.f * Math.pow(F / m.f, .22)} k = 1 - w.fresh * m.sure * .88}
            // four-point curve between samples, so a drifting copy keeps its treble
            for (let j = 0; j < N; j++) {const x = base + j - d, n = Math.floor(x), u = x - n, y0 = src[n - 1 & mask], y1 = src[n & mask], y2 = src[n + 1 & mask], y3 = src[n + 2 & mask]; p[j] = (y1 + .5 * u * (y2 - y0 + u * (2 * y0 - 5 * y1 + 4 * y2 - y3 + u * (3 * (y1 - y2) + y3 - y0)))) * k; d += slip}
            if (player && m.f > 0 && w.fresh > 0) {
                const P = PLAYERS[q.voice], T = tableOf(q.voice), e = this.env[Math.max(0, this.b - 1 - Math.floor(m.delay / N)) & 2047], up = 1 - Math.exp(-N / sr / P.attack), aim = e * m.sure * w.fresh * 1.05, amp0 = m.amp; m.amp += (aim - amp0) * (aim > amp0 ? up : .16)
                if (amp0 > 1e-6 || m.amp > 1e-6) {const v = P.vib * w.loose * 1.8 * Math.sin(6.2832 * (P.rate + .7 * (hash(i, 31) - .5)) * t + 6.2832 * hash(i, 32)) + (hash(i, 33) - .5) * 16 * w.loose, f = m.f * Math.pow(2, v / 1200), df = ((m.now ??= f), (f - m.now) / N), o1 = clamp(Math.log2(f / 32.7), 0, OCT - 1.001), n = Math.floor(o1), u = o1 - n, A = T[n], B = T[n + 1], da = (m.amp - amp0) / N, w1 = SIZE / sr; let ph = m.phase * SIZE, fr = m.now, am = amp0; for (let j = 0; j < N; j++) {const z = Math.floor(ph), r = ph - z, s1 = A[z] + (A[z + 1] - A[z]) * r, s2 = B[z] + (B[z + 1] - B[z]) * r; p[j] += (s1 + (s2 - s1) * u) * am; ph += fr * w1; while (ph >= SIZE) {ph -= SIZE} fr += df; am += da} m.phase = ph / SIZE; m.now = f}
                // brass opens up as it gets louder
                if (P.swell) {m.aTo = 1 - Math.exp(-2 * Math.PI * Math.min(P.top, 700 + P.top * 3.2 * Math.sqrt(e)) / sr)}
            }
            const to = m.aTo ?? 1, sa = (to - m.a) / N, s0 = clamp(send, 0, 3) * m.loud * .5, room = i & 1 ? b : a, own = tail ? i & 1 ? tail.b : tail.a : null; let lp = m.lp, al = m.a, gg = g0; const dg = (g1 - g0) / N
            for (let j = 0; j < N; j++) {lp += (p[j] - lp) * al; al += sa; const y = lp * gg; gg += dg; p[j] = y; sum += y * y; room[j] += y * s0; if (own) {own[j] += y * m.loud * .8}} m.lp = lp + 1e-20; m.a = to; m.delay = d
            for (let c = 0; c < 16; c++) {const from = m.g[c], next = c < chans ? from + (m.want[c] - from) * .14 : from * .8; if (Math.abs(from) + Math.abs(next) < 1e-7) {m.g[c] = next; continue} const s = (next - from) / N, O = out[c]; let g = from; for (let j = 0; j < N; j++) {g += s; O[j] += p[j] * g} m.g[c] = next}
            this.heard[i] = Math.max((this.heard[i] ?? 0) * .9, Math.sqrt(sum / N))
        }
        this.heard.length = this.men.length; return lead
    }
}

export const troupeRows = (app, o) => {
    const w = o.troupe, K = w && TROUPES[w.kind], S = (k, label, min, max, fmt, more) => ({t: "slider", k: "tr" + k, label, min, max, get: () => w[k], set: v => {w[k] = v}, fmt, ...more}), pct = v => `${Math.round(v * 100)}%`
    const set = v => {if (w?.kind === v) {o.troupe = null; return} const next = newTroupe(v); if (w && TROUPES[v].group === K.group) {for (const k of ["loud", "loose", "hall", "fresh", "only", "gap"]) {next[k] = w[k]}} o.troupe = next}
    const rows = [{t: "note", text: w ? `${K.say[0].toUpperCase()}${K.say.slice(1)}.` : "Copies of this sound, each with its own place and moment. Press one; press it again to send them home."}]
    if (w) {
        const beat = 60 / (app.scene.bpm || 120)
        rows.push(S("loud", "How loud they are", -24, 12, v => v < -23.5 ? "barely there" : Math.abs(v) < .3 ? K.raw ? "as they would be" : "together, as loud as the sound" : `${v > 0 ? "+" : ""}${v.toFixed(1)} dB`, {mid: 1})); if (K.n[1] !== K.n[2]) {rows.push(S("n", K.walls ? "How many bounces" : "How many", K.n[1], K.n[2], v => `${Math.round(v)}`))}
        if (K.path) {rows.push(S("gap", "Time between them", .02, .5, v => `${Math.round(v * 1000)} ms`, {log: 1}), {t: "buttons", opts: [["1/32", .125], ["1/16", .25], ["1/8", .5], ["1/4", 1]].filter(([, k]) => beat * k <= .5).map(([name, k]) => ({name, on: Math.abs(w.gap - beat * k) < .002, do: () => {w.gap = beat * k}}))}, {t: "read", label: "trail", get: () => {const s = w.gap * Math.round(w.n), l = leadOf(w); return K.ahead ? `Begins ${l.toFixed(1)} s early, so the near one still lands on the beat.${s * (K.both ? .5 : 1) > LEAD + .01 ? ` ${LEAD} s is the most it can begin early; the first ones share a start.` : ""}` : `Dies away over ${s.toFixed(1)} s.`}})}
        else {if (!K.raw) {rows.push(S("spread", "How spread out", .2, 1.6, pct))} if (K.walls) {rows.push(S("spread", "Size of the hall", .4, 1.8, v => v < .7 ? "small" : v < 1.2 ? "as built" : "huge"))} if (K.group === "Thicken") {rows.push(S("late", "How late they are", .3, 3, v => `${Math.round(12 * v)} to ${Math.round(36 * v)} ms${v > 1.6 ? ", heard as separate" : ""}`, {log: 1}))}}
        if (!K.raw) {rows.push(S("loose", "How loosely they play", 0, 1, v => v < .02 ? "exact, and hollow for it" : v < .35 ? "well drilled" : v < .7 ? "like people" : "ragged"))}
        if (K.parts) {rows.push(S("fresh", "Made from", 0, 1, v => v < .03 ? "the recording, recoloured" : v > .97 ? "instruments, played afresh" : `${Math.round(v * 100)}% played afresh`, {ends: ["the recording", "new players"]}))}
        rows.push(S("hall", K.walls ? "The tail after the bounces" : "A hall behind them", 0, 1, v => v < .02 ? "none" : pct(v)), {t: "toggle", label: "Hide the original", say: K.parts ? "only the players are heard" : "only the copies are heard", get: () => w.only, set: v => {w.only = v}})
    }
    const heads = {Thicken: "Thicken it", Trails: "Trails", Boards: "Baffles that throw it back", Halls: "Close, with a hall answering", Orchestras: "Turn it into an ensemble"}
    rows.push(...groupsOf().map(g => ({t: "choice", label: heads[g], get: () => w?.kind ?? null, set, opts: Object.entries(TROUPES).filter(([, k]) => k.group === g).map(([v, k]) => ({v, name: v, say: `${k.say[0].toUpperCase()}${k.say.slice(1)}.`}))})))
    rows.push({t: "note", text: K?.parts ? "Works best on one line at a time: a voice, a bass, a lead. The note is followed and each player sounds it with the harmonics of their own instrument. Chords and drums cannot be followed, so those are recoloured instead." : "Move the sound and its copies move with it. Walls and curtains you build work on every copy. In UHJ and stereo, height folds away, so choose ones that also spread sideways."})
    return rows
}
