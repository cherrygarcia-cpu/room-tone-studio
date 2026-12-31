import {GAITS} from "./gaits.js"
import {NONE} from "./effects.js"
// The sound field: what an object, an obstacle and a space ARE, and where they are at time t.
// The audio engine, the 3D view and the exporter all read these same functions, so what is seen is what is heard.
// World axes: x right, y up, -z ahead of the chair. An object's own front is +z, so unturned it faces you. Metres and seconds. Quaternions are [x, y, z, w].

import {newDesk} from "./console.js"
import {automated} from "./song.js"

export const SEAT = [0, 1.48, 0]
export const LIMIT = 300
// how far down things may go: the true floor lies well below the see-through one at your feet, so sound can be placed under you
export const ground = {y: -12}
export const setGround = scene => {ground.y = -(SPACES[scene.space].deep ?? 0); return ground.y}

export const SHAPES = {
    Sphere: "even in every direction", Column: "tall, highs above and lows below", Sheet: "a wide flat wall of sound",
    Horn: "narrow throat, wide mouth", Ring: "a hoop you can put your head through", Zigzag: "folded, arrives in steps",
    Spiral: "wound up, arrives turning", Mountain: "broad base, small peak", Cloud: "scattered, no edges"
}
export const MATERIALS = {
    Air: {}, Felt: {hi: -14, at: 1800}, Wood: {modes: [[210, 9, .9], [430, 11, .6], [870, 12, .4]], hi: -4, at: 5000},
    Steel: {modes: [[523, 60, .8], [1413, 80, .7], [2764, 90, .6]], hi: 4, at: 4000}, Glass: {modes: [[1230, 70, .6], [3120, 90, .7], [5200, 90, .5]], hi: 5, at: 5500},
    Stone: {modes: [[95, 5, .8], [260, 6, .4]], hi: -7, at: 3200}, Skin: {modes: [[110, 14, 1], [175, 12, .7], [236, 12, .5]], hi: -6, at: 3000}, Paper: {modes: [[1900, 3, .35], [3400, 4, .3]], hi: 3, at: 3500, low: -10}
}
export const TEXTURES = {
    Smooth: "untouched", Grain: "fine sand, a shiver on the surface", Gravel: "coarse, the sound breaks up as it turns over",
    Fur: "soft, swallows its own edges", Liquid: "ripples, the pitch leans", Rust: "corroded, bites when pushed", Frost: "brittle sparkle on top"
}
export const MOTIONS = {
    Still: "stays where you put it", Orbit: "circles you", Circle: "circles its own spot", Swing: "a pendulum, side to side", "Figure eight": "crosses itself",
    "Fly past": "rushes by and returns", Bounce: "drops and springs back", Spiral: "winds outward and up", Wander: "a moth, never the same twice", Breathe: "comes near, draws away", Drawn: "the flight you recorded"
}
// Transmission for low and high band, how much is thrown back, default size, what it does.
export const PROPS = {
    "Soundproof wall": {l: .05, h: .002, back: .05, size: [3, 2.8, .35], kind: "panel", group: "wall", say: "almost nothing gets through, so sound has to go round"},
    "Reflector": {l: .3, h: .01, back: .98, throw: 2.4, size: [1.8, 1.8, .2], kind: "panel", group: "steer", say: "hard and smooth: angle it and it throws the sound where you want"},
    "Speaking tube": {l: 1, h: 1, back: 0, size: [.5, .5, .5], kind: "tube", group: "steer", say: "what goes in at one mouth comes out at the other, however far"},
    "Hush": {l: 1, h: 1, back: 0, size: [2.4, 2.4, 2.4], kind: "hush", group: "steer", say: "a cloud that swallows sound: the deeper in, the quieter"},
    "Quiet booth": {l: .04, h: .002, back: 0, size: [2, 2.4, 2], kind: "pocket", group: "room", room: "Padded", open: .3, say: "a padded box with a door: shut it and the sound is gone"},
    "Side chapel": {l: .1, h: .006, back: 0, size: [7, 9, 9], kind: "pocket", group: "room", room: "Stone", open: .5, say: "a tall stone room off the big one"},
    "Grotto": {l: .1, h: .006, back: 0, size: [6, 4, 7], kind: "pocket", group: "room", room: "Rock", open: .45, say: "a low cave with a dark tail"},
    "Tiled passage": {l: .12, h: .01, back: 0, size: [3, 3, 10], kind: "pocket", group: "room", room: "Tile", open: .8, say: "long, hard and bright"},
    "Iron chamber": {l: .08, h: .004, back: 0, size: [4, 4, 4], kind: "pocket", group: "room", room: "Iron", open: .4, say: "a ringing metal room"},
    "Open pocket": {l: .3, h: .1, back: 0, size: [8, 6, 8], kind: "pocket", group: "room", room: "Stone", open: 1, solid: 0, say: "no walls at all, only a place where the air rings differently"},
    "Metal cone": {l: .08, h: .004, back: 0, size: [5, 5, 8], kind: "pocket", group: "built", room: "Steel", shape: "Cone", open: 1, say: "a horn as big as a house: throws its echo out of the mouth"},
    "Whisper dome": {l: .1, h: .006, back: 0, size: [9, 6, 9], kind: "pocket", group: "built", room: "Stone", shape: "Dome", open: .4, say: "a round shell that gathers every echo back to the middle"},
    "Steel pipe": {l: .08, h: .004, back: 0, size: [2.6, 2.6, 14], kind: "pocket", group: "built", room: "Steel", shape: "Pipe", open: 1, say: "open at both ends; sound runs up and down it"},
    "Silo": {l: .08, h: .004, back: 0, size: [5, 14, 5], kind: "pocket", group: "built", room: "Iron", shape: "Tower", open: .35, say: "tall, round and iron: a long column of ringing"},
    "Glass house": {l: .4, h: .2, back: 0, size: [5, 3.5, 6], kind: "pocket", group: "built", room: "Glass", open: .4, say: "thin and glittering, and it leaks"},
    "Diffuser": {l: .35, h: .06, back: .55, scatter: 1.6, size: [1.8, 2, .3], kind: "panel", group: "wall", say: "wooden blocks that break an echo into a smooth tail"},
    "Brick wall": {l: .42, h: .03, back: .75, size: [3, 2.6, .3], kind: "panel", say: "blocks the highs, throws them back"},
    "Curtain": {l: .95, h: .2, back: 0, size: [2.6, 2.8, .1], kind: "panel", say: "soaks up the highs"},
    "Glass pane": {l: .5, h: .34, back: .55, size: [2, 2.2, .04], kind: "panel", say: "thins what passes"},
    "Foam baffle": {l: .72, h: .05, back: 0, size: [1.4, 1.9, .25], kind: "panel", say: "deadens, gives nothing back"},
    "Waterfall": {l: .92, h: .42, back: .1, size: [3.4, 4, .3], kind: "panel", say: "a hissing veil", flutter: 1},
    "Shutters": {l: .5, h: .02, back: .3, size: [2.4, 2.4, .1], kind: "shutter", spin: .6, say: "open and close in time"},
    "Pillar": {l: .7, h: .04, back: .3, size: [.9, 5, .9], kind: "pillar", say: "a shadow you can lean around"},
    "Boulder": {l: .3, h: .02, back: .4, size: [1.8, 1.8, 1.8], kind: "ball", slide: 2.4, spin: .25, say: "swings through the path"},
    "Revolving door": {l: .45, h: .04, back: .35, size: [2.2, 2.6, 2.2], kind: "door", spin: .35, say: "opens and shuts as it turns"},
    "Great fan": {l: .5, h: .05, back: .2, size: [3, 3, .3], kind: "fan", spin: 1.6, say: "chops the sound with its blades"},
    "Cliff face": {l: .1, h: .01, back: .95, size: [70, 45, 6], kind: "panel", far: 1, say: "answers with an echo"},
    // Elements in the air: a cloud of grains. Each grain is far smaller than most of a sound's waves, so it lets the lows by
    // and catches the highs, the smaller the more so: what passes is duller, and what comes back is a bright, scattered hiss
    // from all of it at once. l and h: what passes, low and high; backL and backH: what it throws back.
    "Sand": {l: .96, h: .5, back: 0, backL: .04, backH: .55, size: [3, 2.4, 3], kind: "drift", group: "air", color: "#d8b779", grain: .03, say: "throws back a bright, dry hiss and dulls what passes through"},
    "Snow": {l: .9, h: .28, back: 0, backL: .02, backH: .07, size: [4, 3, 4], kind: "drift", group: "air", color: "#f4f8ff", grain: .045, say: "the hush of a snowfall: swallows the top and gives almost nothing back"},
    "Mist": {l: .99, h: .82, back: 0, backL: .01, backH: .06, size: [5, 2.6, 5], kind: "drift", group: "air", color: "#cfdde4", grain: .16, soft: 1, say: "barely there: a faint softening of the top"},
    "Spray": {l: .93, h: .48, back: 0, backL: .05, backH: .4, size: [2.4, 2.6, 2.4], kind: "drift", group: "air", color: "#bfe6ff", grain: .025, say: "water in the air: a wet, glittering wash of highs"},
    "Leaves": {l: .84, h: .58, back: 0, backL: .14, backH: .3, size: [3.4, 3, 3.4], kind: "drift", group: "air", color: "#b5652c", grain: .07, flat: 1, say: "big flat flakes: they catch the middle too, and rustle what they throw back"},
    "Feathers": {l: .8, h: .34, back: 0, backL: .03, backH: .05, size: [3, 2.6, 3], kind: "drift", group: "air", color: "#f1ece2", grain: .08, flat: 1, say: "soft and slow: soaks up the highs, gives back nothing"},
    "Glass dust": {l: .97, h: .72, back: 0, backL: .1, backH: .85, size: [2.6, 2.4, 2.6], kind: "drift", group: "air", color: "#e8fbff", grain: .018, glint: 1, say: "hard little mirrors: a shimmering glint thrown back from everywhere in it"},
    "Ash": {l: .86, h: .3, back: 0, backL: .02, backH: .06, size: [3.4, 3, 3.4], kind: "drift", group: "air", color: "#6e6a66", grain: .03, say: "dark and dry: takes the air out of the top"},
    // water: a body of it to put a sound in, its currents moving through it. It swallows the top far more than air does and
    // gives back a soft, wet reflection from its surface; bubbles in it throw back a bright, glassy wash
    "Water": {l: .82, h: .1, back: 0, backL: .1, backH: .18, size: [3, 2.4, 3], kind: "drift", group: "air", color: "#4fa3d6", grain: .14, soft: 1, wet: 1, say: "a body of water: what passes is deep and muffled, and its surface gives back a soft, wet ring"},
    "Bubbles": {l: .92, h: .45, back: 0, backL: .05, backH: .5, size: [2.6, 2.6, 2.6], kind: "drift", group: "air", color: "#cfeefd", grain: .05, glint: 1, wet: 1, say: "rising bubbles: each a tiny wobbling mirror, a bright, glassy wash thrown back"}
}
// How a cloud of an element can hang or move. Hanging shapes stay put and breathe; blowing ones move with the wind.
export const DRIFT_FORMS = {
    Hanging: ["Cloud", "Ring", "Spiral", "Sheet", "Column", "Waves"],
    Blowing: ["Drift", "Swirl", "Gusts", "Figure eight", "Rising", "Falling"]
}
// What a pocket of space is lined with: how long a middling room of it rings, how bright, how strongly.
export const LININGS = {
    Padded: {rt: .12, bright: 2600, wet: .25, color: "#59666c", say: "swallows its own echo"}, Wood: {rt: .7, bright: 6500, wet: .7, color: "#a5673a", say: "warm and quick"}, Stone: {rt: 3.6, bright: 5200, wet: 1, color: "#b8ab92", say: "slow and grand"},
    Rock: {rt: 2.6, bright: 2700, wet: 1, color: "#6f6254", say: "dark and close"}, Tile: {rt: 1.7, bright: 11000, wet: 1, color: "#cfe3d8", say: "bright and slappy"}, Iron: {rt: 5, bright: 9000, wet: 1.05, color: "#8b5a3c", say: "rings on one note after another"},
    Steel: {rt: 4.2, bright: 15000, wet: 1.1, color: "#aeb8bf", say: "long, bright and cold"}, Glass: {rt: 1.9, bright: 16000, wet: .8, color: "#a9d8dc", say: "thin and glittering"}
}
// What a room of its own can be shaped like: how much of its box it fills, how much skin it has, and how its echoes are spaced.
// Close together they pile up and flutter; far apart they smear; in simple steps they repeat.
export const TIP = .12
export const ROOMS = {
    Box: {full: 1, skin: 1, steps: [.61, .73, .87, 1, 1.13, 1.29, 1.43, 1.61], say: "an even tail"},
    Cone: {full: .37, skin: .56, steps: [.16, .27, .43, .66, .98, 1.4, 1.93, 2.6], say: "a horn: smears the echo and throws it out of its mouth"},
    Dome: {full: .52, skin: .62, steps: [.93, .955, .98, 1, 1.02, 1.045, 1.07, 1.1], say: "gathers the echo into beats"},
    Pipe: {full: .785, skin: .8, along: 1, steps: [1, .502, .334, .251, .998, .499, .751, .2], say: "repeats from end to end; small ones hum a note"},
    Tower: {full: .785, skin: .8, steps: [.42, .45, .49, .53, 1.55, 1.72, 1.9, 2.1], say: "close walls and a long way up"}
}
// box = [halfWidth, height, front, back]; soft = absorption low, high; rt = tail in seconds; wet = strength of the tail.
export const SPACES = {
    "Open ground": {box: [60, 40, 60, 60], soft: [.35, .55], rt: 1.5, wet: 0, c: 343, dark: 5200, open: 1, floorOnly: 1, dry: 1, deep: 12, say: "adds nothing of its own: you hear the sounds, the air between, and whatever you build"},
    "Control room": {box: [3.6, 3.1, 2.9, 3.7], soft: [.45, .8], rt: .22, wet: .16, c: 343, say: "treated and dry"},
    "Big studio": {box: [11, 8, 17, 8], soft: [.25, .4], rt: 1.15, wet: .3, c: 343, say: "the hall around the booth"},
    "Tiled stairwell": {box: [2.2, 7, 2.6, 2.4], soft: [.08, .07], rt: 2.3, wet: .42, c: 343, deep: 2.8, say: "hard, bright, close"},
    "Cathedral": {box: [14, 26, 46, 22], soft: [.12, .22], rt: 6.4, wet: .42, c: 343, deep: 10, say: "stone and height"},
    "Cave": {box: [9, 7, 16, 8], soft: [.1, .3], rt: 3.4, wet: .46, c: 343, deep: 2.8, dark: 3800, say: "wet rock, dark tail"},
    "Canyon": {box: [62, 0, 95, 120], soft: [.15, .35], rt: 2.6, wet: .1, c: 343, open: 1, deep: 12, say: "far walls that answer"},
    "Open plain": {box: [0, 0, 0, 0], soft: [.4, .75], rt: .1, wet: 0, c: 343, open: 1, floorOnly: 1, deep: 12, say: "only the ground answers, far below"},
    "Iron tank": {box: [3, 5, 5, 5], soft: [.03, .04], rt: 8, wet: .8, c: 343, deep: 2, say: "it will not stop ringing"},
    "Deep water": {box: [30, 30, 40, 40], soft: [.3, .6], rt: 3, wet: .3, c: 1480, deep: 10, dark: 1500, cap: 2400, say: "slow, blue and muffled"}
}
export const PALETTE = ["#e2543b", "#f0a63a", "#f3dc7b", "#8fc26b", "#3fae9a", "#4d9fd6", "#6f7fe0", "#b07cd8", "#e07aa8", "#c9b8a0", "#7fd0c8", "#d9d4c5", "#e88f6a", "#9ab6e8", "#c6d86a", "#d86a6a"]

let counter = 0
export const uid = prefix => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`
export const newObject = (name, extra = {}) => ({
    id: uid("o"), name, color: "#d9d4c5", pos: [0, 1.4, -2.5], rot: [0, 0, 0, 1], size: [.35, .35, .35], shape: "Sphere", folds: 5,
    look: "", level: 0, hot: 0, focus: .3, run: 0, material: "Air", body: .5, texture: "Smooth", rough: .5, amp: false, ampSize: 1, drive: .3,
    spring: 0, weight: .3, door: 0, shovedBy: "", shove: .5, motion: "Still", speed: .1, reach: 1, spin: 0, path: null, clips: [], auto: null, mute: false, solo: false, fx: {...NONE}, ...extra
})
export const newProp = (type, extra = {}) => ({
    id: uid("p"), type, pos: [0, 1.4, -1.4], rot: [0, 0, 0, 1], size: [...PROPS[type].size], density: PROPS[type].solid ?? 1, only: [], ...(PROPS[type].kind === "drift" ? {form: "Hanging", pattern: "Cloud", scatter: .5, wind: .4, density: .6} : {}), ...(PROPS[type].kind === "pocket" ? {open: PROPS[type].open, room: PROPS[type].room, shape: PROPS[type].shape ?? "Box", baffles: 0, tail: 1, wet: .6} : {}), spin: PROPS[type].spin ?? 0, slide: PROPS[type].slide ?? 0, ...extra
})
export const newScene = () => ({version: 1, space: "Open ground", picture: null, apart: true, clear: true, roomSize: 1, softness: .5, answer: .5, air: .25, keepTime: true, bpm: 120, loop: null, desk: newDesk(), objects: [], props: []})

// --- small vector kit
export const clamp = (x, lo = 0, hi = 1) => x < lo ? lo : x > hi ? hi : x
export const smooth = (a, b, x) => {const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u)}
export const rotate = (q, x, y, z, out) => {
    const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x)
    out[0] = x + w * tx + b * tz - c * ty; out[1] = y + w * ty + c * tx - a * tz; out[2] = z + w * tz + a * ty - b * tx
    return out
}
export const unrotate = (q, x, y, z, out) => rotate([-q[0], -q[1], -q[2], q[3]], x, y, z, out)
export const yawTimes = (angle, q) => {
    const s = Math.sin(angle / 2), c = Math.cos(angle / 2), [x, y, z, w] = q
    return [c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y]
}

// --- where things are at time t
const TAU = Math.PI * 2
export const objectPose = (o, t) => {
    const base = automated(o, t)
    let [x, y, z] = base.pos
    const a = TAU * o.speed * t, r = o.reach
    let yaw = TAU * o.spin * t
    switch (o.motion) {
        case "Orbit": {const c = Math.cos(a), s = Math.sin(a), dx = x - SEAT[0], dz = z - SEAT[2]; x = SEAT[0] + dx * c - dz * s; z = SEAT[2] + dx * s + dz * c; yaw -= a; break}
        case "Circle": x += Math.sin(a) * r; z += (1 - Math.cos(a)) * r; break
        case "Swing": {const k = Math.sin(a); x += k * r; y += k * k * r * .25; break}
        case "Figure eight": x += Math.sin(a) * r; z += Math.sin(a * 2) * r * .5; break
        case "Fly past": {const k = Math.sin(a); x += k * r * 1.6 * (1.6 - .6 * k * k); break}
        case "Bounce": y += Math.abs(Math.sin(a)) * r; break
        case "Spiral": {const k = .5 - .5 * Math.cos(a * .25); x += Math.cos(a) * r * k; z += Math.sin(a) * r * k; y += k * r * .8; break}
        case "Wander": x += r * (.6 * Math.sin(a * .73 + 1) + .4 * Math.sin(a * 1.91)); y += r * .35 * Math.sin(a * 1.37 + 2); z += r * (.6 * Math.sin(a * .59 + 4) + .4 * Math.sin(a * 1.63 + 1)); break
        case "Breathe": {const k = Math.pow(2, Math.sin(a) * clamp(r / 3, 0, 3)); x = SEAT[0] + (x - SEAT[0]) * k; z = SEAT[2] + (z - SEAT[2]) * k; break}
        case "Drawn": if (o.path && o.path.length > 1) {
            // points are [x, y, z] twenty times a second, relative to the resting place; speed .1 is as recorded
            const n = o.path.length, f = ((t * 20 * o.speed / .1) % n + n) % n, i = Math.floor(f), u = f - i, p = o.path[i], q = o.path[(i + 1) % n]
            x += p[0] + (q[0] - p[0]) * u; y += p[1] + (q[1] - p[1]) * u; z += p[2] + (q[2] - p[2]) * u
        }
    }
    const way = GAITS[o.motion]; if (way) {
        const q = t * o.speed / .1, d = way.at(q); x += d[0] * r; y += d[1] * r; z += d[2] * r
        // it can look where it is going: its heading a moment either side, held when it stands still
        if (o.heads) {const b = way.at(q - .12), c = way.at(q + .12), dx = c[0] - b[0], dz = c[2] - b[2], k = Math.hypot(dx, dz); if (k > 1e-4) {yaw += Math.atan2(dx, dz) * clamp(k * 25)}}
    }
    return {pos: [x, Math.max(ground.y + .02, y), z], rot: yaw === 0 ? base.rot : yawTimes(yaw, base.rot), grow: base.grow, level: base.level, rest: base.pos, cut: base.cut, top: base.top}
}
export const propPose = (p, t) => {
    const kind = PROPS[p.type].kind, turns = kind === "door" || kind === "panel" || kind === "pillar"
    const s = p.slide === 0 ? 0 : Math.sin(TAU * (kind === "ball" ? p.spin || .25 : .12) * t) * p.slide
    const d = rotate(p.rot, s, 0, p.push ? Math.sin(TAU * p.pace * t) * p.push : 0, [0, 0, 0])
    return {pos: [p.pos[0] + d[0], p.pos[1] + d[1] + (kind === "ball" ? s * s * .12 : 0), p.pos[2] + d[2]], rot: turns && p.spin !== 0 ? yawTimes(TAU * p.spin * t, p.rot) : p.rot, phase: TAU * p.spin * t}
}

// --- where on its body an object lets sound out: [x, y, z, height -1..1, side -1..1, along 0..1], in half-sizes
export const emitters = (o, meanSize) => {
    if (meanSize < .09) {return [[0, 0, 0, 0, 0, 0]]}
    const p = (x, y, z, along = 0) => [x, y, z, clamp(y, -1, 1), clamp(x, -1, 1), along]
    switch (o.shape) {
        case "Column": return [-1, -.6, -.2, .2, .6, 1].map((y, i) => p(i % 2 ? .5 : -.5, y, 0, i / 5))
        case "Sheet": return [p(-.95, -.7, 0), p(-.35, .7, 0, .3), p(.35, -.7, 0, .6), p(.95, .7, 0, .9), p(-.95, .7, 0, .1), p(.95, -.7, 0, 1)]
        case "Horn": return [p(0, 0, -.9, 0), p(-.8, -.3, .9, 1), p(.8, -.3, .9, 1), p(0, .85, .9, 1)]
        case "Ring": return Array.from({length: 6}, (_, i) => p(Math.cos(i / 6 * TAU + .5), Math.sin(i / 6 * TAU + .5), 0, i / 6))
        case "Zigzag": {const n = clamp(Math.round(o.folds) + 1, 3, 8); return Array.from({length: n}, (_, i) => p(-1 + 2 * i / (n - 1), i % 2 ? .9 : -.9, i % 2 ? .4 : -.4, i / (n - 1)))}
        case "Spiral": return Array.from({length: 7}, (_, i) => {const u = i / 6, a = u * TAU * clamp(o.folds / 3, .7, 4); return p(Math.cos(a) * (.25 + .75 * u), -1 + 2 * u, Math.sin(a) * (.25 + .75 * u), u)})
        case "Mountain": return [p(-.95, -.8, .3), p(.95, -.8, .2, .1), p(-.35, -.9, -.8, .1), p(.4, -.9, -.8, .15), p(-.4, -.05, 0, .5), p(.35, .1, 0, .6), p(.05, 1, 0, 1)]
        case "Cloud": return [p(-.9, .3, .2, .1), p(.8, -.4, -.5, .5), p(-.2, .8, -.7, .8), p(.35, .6, .8, .25), p(-.55, -.7, .5, .65), p(.95, .45, .1, .95), p(.1, -.8, -.2, .4)]
        default: return meanSize < .25 ? [p(-.7, .5, 0), p(.7, -.5, 0), p(-.7, -.5, 0), p(.7, .5, 0)] : [p(-1, .15, 0), p(1, -.15, 0), p(-.15, 1, 0), p(.15, -1, 0), p(-.3, .1, -1), p(.3, -.1, 1)]
    }
}

// --- what an obstacle does to a straight path from a to b. Multiplies gains.low / gains.high.
const A = [0, 0, 0], Bv = [0, 0, 0]
const shade = (gains, cover, breadth, T, density) => {
    if (cover <= 0) {return}
    const low = cover * clamp(breadth / 2.6), tl = 1 - (1 - T.l) * density, th = 1 - (1 - T.h) * density
    gains.low *= 1 - low * (1 - tl); gains.high *= 1 - cover * (1 - th)
}
// where a path from o along u enters and leaves a shape, and through which part of it
const pierce = (shape, w, h, d, o, ux, uy, uz) => {
    const a = w / 2, b = h / 2, c = d / 2; let t0 = 0, t1 = 1, ein = "", eout = ""
    const slab = (at, u, half, low, high) => {
        if (Math.abs(u) < 1e-6) {return Math.abs(at) <= half}
        const near = (-half - at) / u, far = (half - at) / u, up = u > 0, p = up ? near : far, q = up ? far : near
        if (p > t0) {t0 = p; ein = up ? low : high} if (q < t1) {t1 = q; eout = up ? high : low} return t0 < t1
    }
    if (shape === "Box") {if (!slab(o[0], ux, a, "side", "side") || !slab(o[1], uy, b, "floor", "side") || !slab(o[2], uz, c, "back", "front")) {return null} return {t0, in: ein, t1, out: eout}}
    // the round part: A t^2 + B t + C <= 0
    let A2, B2, C2
    if (shape === "Dome") {if (!slab(o[1], uy, b, "floor", "side")) {return null} const y = o[1] + b; A2 = (ux / a) ** 2 + (uy / h) ** 2 + (uz / c) ** 2; B2 = 2 * (o[0] * ux / a / a + y * uy / h / h + o[2] * uz / c / c); C2 = (o[0] / a) ** 2 + (y / h) ** 2 + (o[2] / c) ** 2 - 1}
    else if (shape === "Tower") {if (!slab(o[1], uy, b, "floor", "side")) {return null} A2 = (ux / a) ** 2 + (uz / c) ** 2; B2 = 2 * (o[0] * ux / a / a + o[2] * uz / c / c); C2 = (o[0] / a) ** 2 + (o[2] / c) ** 2 - 1}
    else {
        if (!slab(o[2], uz, c, "back", "front")) {return null}
        const slope = shape === "Cone" ? (1 - TIP) / d : 0, r = shape === "Cone" ? TIP + (1 - TIP) / 2 + slope * o[2] : 1, k = slope * uz
        A2 = (ux / a) ** 2 + (uy / b) ** 2 - k * k; B2 = 2 * (o[0] * ux / a / a + o[1] * uy / b / b - r * k); C2 = (o[0] / a) ** 2 + (o[1] / b) ** 2 - r * r
    }
    const clip = (p, q) => {let s0 = t0, s1 = t1, i = ein, j = eout; if (p > s0) {s0 = p; i = "side"} if (q < s1) {s1 = q; j = "side"} return s0 < s1 ? {t0: s0, in: i, t1: s1, out: j} : null}
    if (Math.abs(A2) < 1e-9) {if (Math.abs(B2) < 1e-9) {return C2 <= 0 ? clip(-1e9, 1e9) : null} return B2 > 0 ? clip(-1e9, -C2 / B2) : clip(-C2 / B2, 1e9)}
    const D = B2 * B2 - 4 * A2 * C2; if (D <= 0) {return A2 < 0 ? clip(-1e9, 1e9) : null}
    const s = Math.sqrt(D), p = (-B2 - s) / (2 * A2), q = (-B2 + s) / (2 * A2)
    return A2 > 0 ? clip(p, q) : clip(-1e9, Math.min(p, q)) ?? clip(Math.max(p, q), 1e9)
}
export const obstruct = (p, pose, ax, ay, az, bx, by, bz, gains) => {
    const T = PROPS[p.type], [px, py, pz] = pose.pos, [w, h, d] = p.size, density = p.density
    unrotate(pose.rot, ax - px, ay - py, az - pz, A); unrotate(pose.rot, bx - px, by - py, bz - pz, Bv)
    const ux = Bv[0] - A[0], uy = Bv[1] - A[1], uz = Bv[2] - A[2], soft = .1 + .03 * Math.min(6, Math.hypot(ux, uy, uz))
    const panel = (nx, nz, tx, tz, half, openness = 0) => {
        const da = A[0] * nx + A[2] * nz, db = Bv[0] * nx + Bv[2] * nz
        if (da * db >= 0) {return}
        const k = da / (da - db), u = (A[0] + ux * k) * tx + (A[2] + uz * k) * tz, v = A[1] + uy * k
        const edge = Math.min(half - Math.abs(u), h / 2 - Math.abs(v))
        shade(gains, smooth(-soft, soft, edge) * (1 - openness), Math.min(half * 2, h), T, density)
    }
    switch (T.kind) {
        case "tube": break
        case "drift": {
            // grains thin the highs of what passes through them, more where they are packed close
            const cut = pierce("Box", w, h, d, A, ux, uy, uz); if (!cut) {return}
            const deep = (cut.t1 - cut.t0) * Math.hypot(ux, uy, uz) / (Math.cbrt(w * h * d) / 2), packed = density * (1.4 - (p.scatter ?? .5))
            gains.low *= Math.exp(-packed * (1 - T.l) * 3 * deep); gains.high *= Math.exp(-packed * (1 - T.h) * 3 * deep); return
        }
        case "hush": case "pocket": {
            const shape = p.shape ?? "Box", cut = pierce(shape, w, h, d, A, ux, uy, uz); if (!cut) {return} const {t0, in: ein, t1, out: eout} = cut, reach = Math.hypot(ux, uy, uz)
            if (T.kind === "hush") {const deep = (t1 - t0) * reach / (Math.cbrt(w * h * d) / 2); gains.low *= Math.exp(-density * 5.5 * deep); gains.high *= Math.exp(-density * 7 * deep); return}
            const round = shape === "Cone" || shape === "Pipe"
            for (const [t, k] of [[t0, ein], [t1, eout]]) {
                if (!k || k === "floor") {continue}
                const x = A[0] + ux * t, y = A[1] + uy * t, z = A[2] + uz * t; let door = 0
                // a horn or a pipe opens in a circle at its end; a room has a doorway in front, as wide as it is open and most of the way up
                if (p.open > .02) {
                    if (round) {if (k === "front" || (k === "back" && shape === "Pipe")) {door = p.open > .97 ? 1 : smooth(-.04, .14, (p.open - Math.hypot(x / w * 2, y / h * 2)) * Math.min(w, h) / 2)}}
                    else if (z > 0 && (k === "front" || (k === "side" && shape !== "Box"))) {door = smooth(-.04, .14, p.open * w / 2 * (shape === "Box" ? 1 : .7) - Math.abs(x)) * (p.open > .97 && shape === "Box" ? 1 : smooth(-.12, .12, (shape === "Box" ? h * .38 : 0) - y))}
                }
                shade(gains, 1 - door, 2.6, T, density)
            }
            // a horn throws forward what is spoken into it, and gathers what is sung at it
            if (shape === "Cone" && reach > .01 && (t0 === 0 || t1 === 1)) {
                const talk = eout === "front" && t0 === 0, hear = ein === "front" && t1 === 1; if (talk || hear) {const b = density * clamp(.5 - (talk ? A[2] : Bv[2]) / d) * Math.max(0, (talk ? uz : -uz) / reach) ** 2; gains.low *= 1 + .35 * b; gains.high *= 1 + 1.3 * b}
            }
            break
        }
        case "panel": panel(0, 1, 1, 0, w / 2); break
        case "shutter": panel(0, 1, 1, 0, w / 2, smooth(-.35, .35, Math.sin(pose.phase))); break
        case "door": panel(0, 1, 1, 0, w / 2); panel(1, 0, 0, 1, w / 2); break
        case "fan": {
            if (A[2] * Bv[2] >= 0) {return}
            const k = A[2] / (A[2] - Bv[2]), u = A[0] + ux * k, v = A[1] + uy * k, r = Math.hypot(u, v), R = Math.min(w, h) / 2
            shade(gains, smooth(-soft, soft, R - r) * smooth(-.35, .35, Math.sin(3 * (Math.atan2(v, u) - pose.phase)) + .1), R, T, density); break
        }
        case "pillar": {
            const l2 = ux * ux + uz * uz, k = l2 > 0 ? clamp(-(A[0] * ux + A[2] * uz) / l2) : 0, x = A[0] + ux * k, z = A[2] + uz * k, y = A[1] + uy * k
            shade(gains, smooth(-soft, soft, Math.min(w / 2 - Math.hypot(x, z), h / 2 - Math.abs(y))), w, T, density); break
        }
        case "ball": {
            const l2 = ux * ux + uy * uy + uz * uz, k = l2 > 0 ? clamp(-(A[0] * ux + A[1] * uy + A[2] * uz) / l2) : 0
            shade(gains, smooth(-soft, soft, w / 2 - Math.hypot(A[0] + ux * k, A[1] + uy * k, A[2] + uz * k)), w, T, density)
        }
    }
}
// Mirror image of a point in a flat obstacle, or null when the bounce would miss it.
export const mirror = (p, pose, s, l) => {
    const T = PROPS[p.type]
    if (T.kind === "drift") {
        // the whole cloud answers at once, from its middle: highs far more than lows. Blowing, it shimmers.
        const c = pose.pos, a = Math.hypot(s[0] - c[0], s[1] - c[1], s[2] - c[2]), b = Math.hypot(l[0] - c[0], l[1] - c[1], l[2] - c[2]); if (b < .05) {return null}
        const reach = Math.cbrt(p.size[0] * p.size[1] * p.size[2]), packed = p.density * (1.4 - (p.scatter ?? .5)), near = clamp(reach / (a + .6)) * packed
        const shimmer = p.form === "Blowing" ? .7 + .3 * Math.sin(pose.phase * 3.1) * Math.sin(pose.phase * 1.7 + 1) : 1, k = (a + b) / b
        const at = [l[0] + (c[0] - l[0]) * k, l[1] + (c[1] - l[1]) * k, l[2] + (c[2] - l[2]) * k]
        return near * T.backH > .004 ? {pos: at, gain: Math.min(.6, near * T.backL * shimmer), high: Math.min(.8, near * T.backH * shimmer)} : null
    }
    if (T.kind !== "panel" || T.back < .3) {return null}
    unrotate(pose.rot, s[0] - pose.pos[0], s[1] - pose.pos[1], s[2] - pose.pos[2], A)
    unrotate(pose.rot, l[0] - pose.pos[0], l[1] - pose.pos[1], l[2] - pose.pos[2], Bv)
    if (A[2] * Bv[2] <= 0) {return null}
    const k = A[2] / (A[2] + Bv[2]), u = A[0] + (Bv[0] - A[0]) * k, v = A[1] + (Bv[1] - A[1]) * k
    const miss = Math.max(Math.abs(u) - p.size[0] / 2, Math.abs(v) - p.size[1] / 2)
    const hit = 1 - smooth(-.1, .5 + p.size[0] * .1, miss)
    if (hit <= 0) {return null}
    const out = rotate(pose.rot, A[0], A[1], -A[2], [0, 0, 0])
    return {pos: [out[0] + pose.pos[0], out[1] + pose.pos[1], out[2] + pose.pos[2]], gain: T.back * hit * p.density * (T.throw ?? 1)}
}
// 0 outside a box, rising to 1 in its middle; soft at the edge
export const inside = (p, pose, at) => {
    const q = unrotate(pose.rot, at[0] - pose.pos[0], at[1] - pose.pos[1], at[2] - pose.pos[2], [0, 0, 0]), [w, h, d] = p.size, a = w / 2, b = h / 2, c = d / 2, [x, y, z] = q; let m
    switch (p.shape) {
        case "Cone": m = Math.min((TIP + (1 - TIP) * (z / d + .5) - Math.hypot(x / a, y / b)) * Math.min(a, b), c - Math.abs(z)); break
        case "Pipe": m = Math.min((1 - Math.hypot(x / a, y / b)) * Math.min(a, b), c - Math.abs(z)); break
        case "Tower": m = Math.min((1 - Math.hypot(x / a, z / c)) * Math.min(a, c), b - Math.abs(y)); break
        case "Dome": m = Math.min((1 - Math.hypot(x / a, (y + b) / h, z / c)) * Math.min(a, h, c), y + b); break
        default: m = Math.min(a - Math.abs(x), b - Math.abs(y), c - Math.abs(z))
    }
    return {depth: m, blend: smooth(-.25, .25, m)}
}
// the way in: a pipe has one at each end, and the nearer counts
export const doorOf = (p, pose, near = null) => {
    const at = side => {const d = rotate(pose.rot, 0, p.shape === "Cone" || p.shape === "Pipe" ? 0 : -p.size[1] * .1, side * p.size[2] / 2, [0, 0, 0]); return [d[0] + pose.pos[0], d[1] + pose.pos[1], d[2] + pose.pos[2]]}, front = at(1)
    if (p.shape !== "Pipe" || !near) {return front} const back = at(-1), far = q => Math.hypot(q[0] - near[0], q[1] - near[1], q[2] - near[2]); return far(back) < far(front) ? back : front
}
// How one room rings: its lining and size, less whatever is hung or stood inside it to soak the sound up.
// Sabine's rule: seconds = .161 x volume / absorption. Anything built inside counts by its own area and stuff.
export const roomTail = (p, props, c = 343) => {
    const [w, h, d] = p.size, S = ROOMS[p.shape ?? "Box"], L = LININGS[p.room], V = w * h * d * S.full, skin = 2 * (w * h + w * d + h * d) * S.skin, bare = clamp(L.rt * Math.pow(Math.cbrt(V) / 6, .6) * p.tail, .05, 14), A = .161 * V / bare, b = p.baffles ?? 0
    let low = b * .55 * skin * .35, high = b * .55 * skin * .95, scatter = b, pieces = 0
    for (const q of props) {
        const T = PROPS[q.type]; if (q === p || !["panel", "shutter", "fan", "pillar", "ball", "drift"].includes(T.kind) || q.only?.length || inside(p, p, q.pos).depth < 0) {continue}
        const area = 2 * q.size[0] * q.size[1] * q.density; pieces++; low += area * (1 - T.back) * (1 - T.l); high += area * (1 - T.back) * (1 - T.h); scatter += area * (T.scatter ?? T.back * .4) / (skin * .25)
    }
    const soaked = (low + high) / 2 / (A + (low + high) / 2)
    return {bare, rt: Math.max(.05, bare * (1 - soaked)), bright: Math.max(500, L.bright * Math.pow((A + low) / (A + high), .8)), scatter: Math.round(clamp(scatter) * 4) / 4, soaked, pieces, mean: clamp((S.along ? 2 * d : 4 * V / skin) / c, .0025, .16)}
}
export const roomBox = scene => {
    const {box: [w, h, f, b], open, floorOnly, deep = 0} = SPACES[scene.space], k = scene.roomSize
    return {x0: -w * k, x1: w * k, y0: -deep, y1: Math.max(2.4, h * k - deep), z0: -f * k, z1: b * k, open: !!open, floorOnly: !!floorOnly}
}
