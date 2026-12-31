// One description of every control. The page draws it as HTML, the headset draws it on the slate.
import {standardRows} from "./stdfx.js"
import {SHAPES, MATERIALS, TEXTURES, MOTIONS, PROPS, DRIFT_FORMS, LININGS, ROOMS, roomTail, SPACES, SEAT, clamp, yawTimes, ground, newObject, newProp, newScene} from "./field.js"
import {SETUPS, SONGS, EVERY} from "./setups.js"
import {effectRows} from "./advice.js"
import {split, swarmRows, newSwarm, allSplit} from "./swarm.js"
import {troupeRows} from "./troupe.js"
import {playRows} from "./play.js"
import {packRows} from "./recipes.js"
import {GAITS, inStep} from "./gaits.js"
import {LINES} from "./guide.js"
import {PICTURES, RULES, STRENGTH} from "./compose.js"
import {distanceOf, azimuthOf, facingOf, meanSize, facingYou as facingRelative, hasMoves} from "./song.js"
import {KINDS, kindOf, guess} from "./instruments.js"
import {DESKS} from "./console.js"
import {newStrip, BUSES} from "./strip.js"
import {LISTEN, EXPORTS} from "./audio.js"
import {alone} from "./atmos.js"

export const metres = v => v < 1 ? `${Math.round(v * 100)} cm` : v < 10 ? `${v.toFixed(1)} m` : `${Math.round(v)} m`
const pct = v => `${Math.round(v * 100)}%`, deg = v => `${Math.round(v)}°`, signed = v => `${v > 0 ? "+" : ""}${v.toFixed(1)} dB`
export {distanceOf, azimuthOf, facingOf, meanSize}
// height along a slider: your feet in the middle, sixty metres up to the right, the true floor to the left
export const heightTo = y => y >= 0 ? Math.pow(clamp(y / 60), 1 / 2.6) : -Math.pow(clamp(y / Math.min(-.1, ground.y)), 1 / 1.6), heightFrom = v => v >= 0 ? Math.max(ground.y ? 0 : .05, Math.pow(v, 2.6) * 60) : Math.max(ground.y + .05, Math.pow(-v, 1.6) * ground.y)
export const setDistance = (o, d) => {const k = d / Math.max(.05, distanceOf(o)); o.pos = o.pos.map((v, i) => SEAT[i] + (v - SEAT[i]) * k); o.pos[1] = Math.max(ground.y + .05, o.pos[1])}
export const setAzimuth = (o, a) => {const r = Math.hypot(o.pos[0], o.pos[2]), was = azimuthOf(o); o.pos[0] = Math.sin(a * Math.PI / 180) * r; o.pos[2] = -Math.cos(a * Math.PI / 180) * r; o.rot = yawTimes((was - a) * Math.PI / 180, o.rot)}
export const scaleTo = (o, m) => {const k = m / meanSize(o); o.size = o.size.map(v => clamp(v * k, .03, 250))}
const names = (table, icons = true) => Object.entries(table).map(([v, say]) => ({v, name: v, icon: icons ? v : null, say: typeof say === "string" ? say : say.say}))
const turnBy = (o, axis, angle) => {
    const s = Math.sin(angle / 2), c = Math.cos(angle / 2), q = [axis[0] * s, axis[1] * s, axis[2] * s, c], [a, b, d, w] = q, [x, y, z, k] = o.rot
    o.rot = [w * x + a * k + b * z - d * y, w * y - a * z + b * k + d * x, w * z + a * y - b * x + d * k, w * k - a * x - b * y - d * z]
}
export {turnBy}
// how a sound is turned, told from where you sit: tipped, turned, rolled over
const faced = (a, [x, y, z, w]) => {const s = Math.sin(a / 2), c = Math.cos(a / 2); return [c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y]}
export const turnsOf = o => {const [x, y, z, w] = faced(azimuthOf(o) * Math.PI / 180, o.rot); return [Math.asin(clamp(2 * (w * x - y * z), -1, 1)), Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)), Math.atan2(2 * (x * y + w * z), 1 - 2 * (x * x + z * z))]}
const setTurns = (o, [p, y, r]) => {const a = Math.sin(p / 2), b = Math.cos(p / 2), c = Math.sin(r / 2), d = Math.cos(r / 2); o.rot = faced(y - azimuthOf(o) * Math.PI / 180, [a * d, -a * c, b * c, b * d])}
const setTurn = (o, i, v) => {const t = turnsOf(o); t[i] = v * Math.PI / 180; setTurns(o, t)}
// ---- going back: where every slider rests, and which recorded move goes with it
const FRESH = newObject(""), SPECKS = newSwarm(), EAR = SEAT[1], LANE = {dist: "near", az: "around", up: "up", yaw: "face", whole: "size", ampsize: "size", level: "level"}
const REST = {dist: () => 2.5, az: () => 0, up: () => heightTo(EAR), yaw: () => 0, tip: () => 0, roll: () => 0, whole: () => meanSize(FRESH), ampsize: () => meanSize(FRESH), s0: () => FRESH.size[0], s1: () => FRESH.size[1], s2: () => FRESH.size[2]}
const restOf = (r, app, mode) => {
    if (mode === "sound") {if (REST[r.k]) {return REST[r.k]()} if (typeof FRESH[r.k] === "number") {return FRESH[r.k]} if (r.k.startsWith("sw") && typeof SPECKS[r.k.slice(2)] === "number") {return SPECKS[r.k.slice(2)]}}
    if (mode === "build" && app.selectedProp) {const i = app.selectedProp, f = newProp(i.type), at = {p0: f.size[0], p1: f.size[1], p2: f.size[2], dens: f.density, pspin: f.spin, pslide: f.slide, open: f.open, pwet: f.wet, ptail: f.tail, pbaf: 0}[r.k]; if (at !== undefined) {return at}}
    if (mode === "space") {const f = newScene(), at = {answer: f.answer, room: f.roomSize, soft: f.softness, air: f.air, gfloor: .4}[r.k]; if (at !== undefined) {return at}}
    return r.mid ? 0 : undefined
}
const forget = (o, lane) => {if (o?.auto?.[lane]) {o.auto = {...o.auto}; delete o.auto[lane]}}
// what the tool in your hand does, undone: "Move" puts it back in front of you, "Turn" straightens it, "Stretch" gives it its first size, "Motion" stops everything that moves it
// A sound's resting pose: where it stands, how it is turned, how big it is. Putting back goes to it, if one was chosen.
export const setRest = o => {o.rest = {pos: [...o.pos], turns: turnsOf(o), size: [...o.size]}}
export const toRest = (o, what) => {const R = o.rest; if (what === "Move") {const t = turnsOf(o); o.pos = R ? [...R.pos] : [0, EAR, -2.5]; setTurns(o, t)} else if (what === "Turn") {setTurns(o, R ? R.turns : [0, 0, 0])} else if (what === "Stretch") {o.size = R ? [...R.size] : [...FRESH.size]}}
export const putBack = (o, what) => {
    if (!o.shape || o.type) {const f = newProp(o.type); if (what === "Move") {o.pos = [0, f.size[1] < 1 ? f.pos[1] : o.pos[1], -1.4]} else if (what === "Turn") {o.rot = [0, 0, 0, 1]} else if (what === "Stretch") {o.size = [...f.size]} else {o.spin = o.slide = 0} return}
    if (what === "Move") {["near", "around", "up"].forEach(l => forget(o, l)); toRest(o, "Move")}
    else if (what === "Turn") {forget(o, "face"); toRest(o, "Turn")}
    else if (what === "Stretch") {forget(o, "size"); toRest(o, "Stretch"); if (o.swarm && !o.rest) {o.unsplit = [...FRESH.size]; o.size = o.size.map(() => 2.2)}}
    else {Object.assign(o, {motion: "Still", speed: FRESH.speed, reach: FRESH.reach, spin: 0, path: null, heads: false, spring: 0, shovedBy: "", auto: null}); if (o.swarm) {o.swarm.gait = ""; o.swarm.moved = null}}
}
// the same for one knob or fader of the desk
export const restKnob = (o, key) => {const k = {fader: "dist", pan: "az", height: "up", turn: "yaw", size: "whole", wide: "s0"}[key]; if (LANE[k]) {forget(o, LANE[k])} if (key === "fader") {setDistance(o, 2.5)} else if (key === "pan") {setAzimuth(o, 0)} else if (key === "height") {o.pos[1] = EAR} else if (key === "turn") {setTurn(o, 1, 0)} else if (key === "size") {scaleTo(o, meanSize(FRESH))} else if (key === "wide") {o.size[0] = FRESH.size[0]} else if (key in FRESH) {o[key] = FRESH[key]}}

export const buildPanel = (app, mode) => {
    const p = panelOf(app, mode), o = mode === "sound" ? app.selected : null
    for (const r of p.rows) {if (r.t !== "slider") {continue} const at = restOf(r, app, mode); if (at === undefined || at < r.min || at > r.max) {continue} const lane = o ? LANE[r.k] : null; r.back = () => {if (lane) {forget(o, lane)} r.set(at)}; r.away = () => Math.abs(toUnit(r, r.get()) - toUnit(r, at)) > .004 || !!(lane && o.auto?.[lane]?.length)}
    return p
}
const panelOf = (app, mode) => {
    const {scene} = app, o = app.selected, item = app.selectedProp
    const slide = (k, label, min, max, get, set, fmt = pct, more = {}) => ({t: "slider", k, label, min, max, get, set, fmt, ...more})
    const own = (key, label, min = 0, max = 1, fmt = pct, more) => slide(key, label, min, max, () => o[key], v => {o[key] = v}, fmt, more)
    const rows = []
    if (mode === "sound") {
        if (!o) {return {title: "Pick a sound", say: "Click one in the room, on the desk, or in the list.", rows: []}}
        // the channel strip belongs to the console: it is in Console only, beside the desk, and not among the sound's tabs
        if (app.tab === "Strip" && !document.body.classList.contains("console")) {app.tab = "Place"} if (app.tab === "Effects") {app.tab = "Place"}
        const tab = app.tab
        rows.push({t: "tabs", get: () => app.tab, set: v => {app.tab = v}, opts: ["Place", "Shape", "Body", "Forces", "Many", "Flight"]})
        if (tab === "Place") {
            if (hasMoves(o)) {rows.push({t: "note", text: app.armed ? "Recording: whatever you change while it plays is kept." : "This sound has recorded moves. Changing it here sets a point at the line."}, {t: "buttons", opts: [{name: "Forget its moves", do: () => {o.auto = null}}]})}
            if (app.guide.on) {rows.push({t: "read", label: "stereo", get: () => app.stereoOf(o)})}
            rows.push(
                slide("dist", "Near or far", .4, 300, () => distanceOf(app.seen(o)), v => setDistance(o, v), metres, {log: 1, flip: 1, ends: ["far", "at your ear"]}),
                slide("az", "Around you", -180, 180, () => azimuthOf(app.seen(o)), v => setAzimuth(o, v), v => Math.abs(v) < 4 ? "ahead" : Math.abs(v) > 176 ? "behind" : `${Math.abs(Math.round(v))}° ${v < 0 ? "left" : "right"}`, {mid: 1}),
                slide("up", "Height", -1, 1, () => heightTo(app.seen(o).pos[1]), v => {o.pos[1] = heightFrom(v)}, v => {const h = heightFrom(v); return Math.abs(h) < .04 ? "at your feet" : h < 0 ? `${metres(-h)} below your feet` : h < 1 ? `${Math.round(h * 100)} cm` : metres(h)}, {mid: 1, ends: ["under you", "overhead"]}),
                slide("yaw", "Turned", -180, 180, () => facingRelative(app.seen(o)), v => {turnBy(o, [0, 1, 0], (v - facingRelative(o)) * Math.PI / 180)}, v => Math.abs(v) < 6 ? "faces you" : Math.abs(v) > 174 ? "back to you" : deg(v), {mid: 1}),
                ...["Tipped", "Rolled over"].map((label, i) => slide(i ? "roll" : "tip", label, i ? -180 : -89, i ? 180 : 89, () => turnsOf(app.seen(o))[i * 2] * 180 / Math.PI, v => setTurn(o, i * 2, v), v => Math.abs(v) < 1 ? "level" : deg(v), {mid: 1, ends: i ? ["to its left", "to its right"] : ["looks up", "looks down"]})),
                slide("focus", "Aim", 0, 1, () => o.focus, v => {o.focus = v}, v => v < .1 ? "every way" : v > .85 ? "a beam" : pct(v), {ends: ["spills all round", "beams forward"]}),
                ...guideRows(app, o),
{t: "buttons", opts: [{name: "Reset place", do: () => putBack(o, "Move")}, {name: "Reset turn", do: () => putBack(o, "Turn")}, {name: "Stop motion", do: () => putBack(o, "Motion")}]},
                {t: "buttons", opts: [{name: "Upside down", do: () => turnBy(o, rightOf(o), Math.PI)}, {name: "Back to front", do: () => turnBy(o, [0, 1, 0], Math.PI)}, {name: "Face me", do: () => faceMe(o)}]},
                slide("level", "Strength at the source", -24, 18, () => app.seen(o).level, v => {o.level = v}, signed, {mid: 1}),
                own("hot", "Pushed into the desk", 0, 1, v => v < .02 ? "gently" : `+${Math.round(v * 26)} dB`, {say: "harder into the strip's own amplifier, same loudness out"}),
                {t: "buttons", opts: [{name: o.mute ? "Unmute (M)" : "Mute (M)", on: o.mute, do: () => app.flip(o, "mute")}, {name: "Solo (O)", on: o.solo, do: () => app.flip(o, "solo")}, {name: "Remove", do: () => app.removeSelected()}]})
        } else if (tab === "Strip") {
            const S = o.strip ??= newStrip()
            rows.push({t: "note", text: "Every track has a channel strip, wired as on a console: trim, high and low pass, a four-band EQ, then a leveller, compressor or limiter, then out to a mix bus. It works on the sound before it enters the room. The rack below shows it as hardware, with what each setting will do to where the sound seems to be."},
                {t: "toggle", label: "Show the rack", say: "the strip as hardware, below the room", get: () => !app.rack?.closed, set: v => {if (app.rack) {app.rack.closed = !v; app.rack.mode = null}}},
                {t: "choice", label: "Out to", get: () => S.bus || "", set: v => {S.bus = v; scene.buses ??= BUSES.map(n => ({name: n, tape: .25, glue: 0}))}, opts: [{v: "", name: "Master"}, ...BUSES.map(v => ({v, name: v}))]},
                {t: "buttons", opts: [{name: "Flatten the strip", do: () => {o.strip = {...newStrip(), bus: S.bus}; if (app.rack) {app.rack.mode = null}}}]})
        } else if (tab === "Many") {rows.push(...troupeRows(app, o))
        } else if (tab === "Shape") {
            // particles have a tab of their own (Particles, in the top bar)
            rows.push({t: "buttons", opts: [{name: "Change its picture or name", do: () => app.changeLook()}, {name: o.swarm ? "Its particles…" : "Split it into particles…", do: () => app.open("particles", false)}]})
            rows.push({t: "choice", label: "Shape", icons: 1, get: () => o.shape, set: v => {o.shape = v}, opts: names(SHAPES)},
                slide("whole", "Whole size", .04, 200, () => meanSize(app.seen(o)), v => scaleTo(o, v), metres, {log: 1, ends: ["a coin", "a mountain"]}),
                ...["Width", "Height", "Depth"].map((label, i) => slide("s" + i, label, .03, 250, () => o.size[i], v => {o.size[i] = v}, metres, {log: 1})), {t: "buttons", opts: [{name: "Reset size", do: () => putBack(o, "Stretch")}, {name: o.rest ? "Make this its resting pose (again)" : "Make this its resting pose", do: () => {app.mark(); setRest(o); app.paneStale = true; app.say(`${o.name}: this is where it goes back to now: its place, its turn and its size. Double-click it, Z or 0 return it here.`)}}]})
            if (o.shape === "Zigzag" || o.shape === "Spiral") {rows.push(slide("folds", o.shape === "Zigzag" ? "Folds" : "Turns", 2, 12, () => o.folds, v => {o.folds = Math.round(v)}, v => `${Math.round(v)}`))}
            rows.push(slide("run", "Runs along its body", 0, 1, () => o.run, v => {o.run = v}, v => v < .02 ? "all at once" : pct(v), {ends: ["all at once", "end to end"]}))
        } else if (tab === "Body") {
            rows.push({t: "choice", label: "Made of", get: () => o.material, set: v => {o.material = v}, opts: names(MATERIALS, false).map(({v}) => ({v, name: v}))}, own("body", "How much it rings"),
                {t: "choice", label: "Surface", get: () => o.texture, set: v => {o.texture = v}, opts: names(TEXTURES, false)}, own("rough", "How rough"),
                {t: "toggle", label: "Play it through an amplifier", say: "its size is the cabinet's size", get: () => o.amp, set: v => {o.amp = v}}, {t: "buttons", opts: [{name: o.rig?.chain?.length ? `Amps and pedals (${o.rig.chain.length})` : "Amps and pedals…", do: () => {app.rigOpen = true; app.rack && (app.rack.closed = false); app.say?.("The amps and pedals are in the rack below: add a pedal or an amp, or start from a tone.")}}]})
            if (o.amp) {rows.push(own("drive", "Pushed"), slide("ampsize", "Cabinet", .06, 40, () => meanSize(o), v => scaleTo(o, v), metres, {log: 1, ends: ["matchbox radio", "house"]}))}
        } else if (tab === "Effects") {
            rows.push(...effectRows(app, o))
        } else if (tab === "Forces") {
            rows.push(...waveRows(app, o))
            rows.push({t: "note", text: "The sound's own force moves things. This is where levelling happens."},
                own("spring", "Spring", 0, 1, v => v < .02 ? "none" : pct(v), {say: "loud moments push it away, quiet ones let it lean in"}), own("weight", "Weight", 0, 1, v => v < .2 ? "feather" : v > .75 ? "anvil" : pct(v), {ends: ["snaps", "sways"]}),
                own("door", "Heavy door", 0, 1, v => v < .02 ? "none" : pct(v), {say: "opens only when the sound pushes hard enough"}),
                {t: "choice", label: "Shoved aside by", get: () => o.shovedBy, set: v => {o.shovedBy = v}, opts: [{v: "", name: "Nobody"}, ...scene.objects.filter(q => q !== o).map(q => ({v: q.id, name: q.name}))]}, own("shove", "How hard"))
        } else {
            if (o.motion !== "Still" || o.spin || o.spring || o.shovedBy || o.swarm?.gait || hasMoves(o)) {rows.push({t: "buttons", opts: [{name: "Stop all its movement", do: () => putBack(o, "Motion")}]})}
            const way = GAITS[o.motion], bpm = app.scene.bpm || 120, start = v => {if (!GAITS[o.motion]) {o.speed = .1; o.reach = clamp(o.reach, .4, 2)} o.motion = v}
            rows.push({t: "note", text: o.swarm ? "This moves the whole cloud. To set the specks moving one by one, see Shape." : "Give it a life of its own."}, ...["Animals", "People", "Things"].map(group => ({t: "choice", label: `Moves like: ${group.toLowerCase()}`, get: () => o.motion, set: v => {o.motion === v ? o.motion = "Still" : start(v)}, opts: Object.entries(GAITS).filter(([, g]) => g.group === group).map(([v, g]) => ({v, name: v, say: `${g.say[0].toUpperCase()}${g.say.slice(1)}.`}))})))
            if (way) {rows.push({t: "buttons", opts: [["Step on the beat", 1], ["Step every two", 2], ["Natural pace", 0]].map(([name, n]) => {const want = n ? inStep(o.motion, bpm, n) : .1; return {name, on: Math.abs(o.speed / want - 1) < .004, do: () => {o.speed = want}}})}, {t: "toggle", label: "It looks where it is going", say: "its front turns with it, so it is brighter coming than going", get: () => !!o.heads, set: v => {o.heads = v; if (v && o.focus < .35) {o.focus = .5}}})}
            rows.push({t: "choice", label: "Or a plain path", icons: 1, get: () => o.motion, set: v => {o.motion = v; if (v === "Drawn" && !o.path) {app.recordFlight()}}, opts: names(MOTIONS)},
                slide("speed", "Speed", .005, 3, () => o.speed, v => {o.speed = v}, v => way ? v < .098 ? `${(v * 10).toFixed(2)} of its natural pace` : v < .102 ? "natural pace" : `${(v * 10).toFixed(2)} times its natural pace` : v < .1 ? `once in ${(1 / v).toFixed(0)} s` : `${v.toFixed(2)} a second`, {log: 1}), slide("reach", "Reach", .1, 150, () => o.reach, v => {o.reach = v}, metres, {log: 1}),
                slide("spin", "Spin on the spot", -8, 8, () => o.spin, v => {o.spin = Math.abs(v) < .02 ? 0 : v}, v => v === 0 ? "still" : `${Math.abs(v).toFixed(2)} turns a second`, {mid: 1, cube: 1}),
                {t: "buttons", opts: [{name: app.flight ? "Stop recording" : "Record a flight", on: !!app.flight, do: () => app.recordFlight()}]}, {t: "note", text: app.flight ? "Take hold of the sound and fly it. Let go when you are done." : "Record a flight, then drag or carry the sound through the air. It repeats your movement."})
        }
        return {title: o.name, color: o.color, kind: kindOf(o), say: app.describe(o), rows}
    }
    if (mode === "look") {
        if (!o) {return {title: "Pick a sound", say: "Then choose what stands for it.", rows: []}}
        rows.push({t: "text", label: "Name", get: () => o.name, set: v => {o.name = v || "Sound"; app.onRename?.(o)}}, {t: "buttons", opts: [{name: "Done", do: () => app.open("sound", false)}]},
            {t: "choice", label: "Picture", icons: 1, faces: 1, get: () => o.look, set: v => {o.look = v; app.touch(true)}, opts: [{v: "", auto: kindOf({...o, look: ""}), name: o.byEar || guess(o.name) === "tape" && o.heard ? "By ear" : "From its name"}, ...Object.entries(KINDS).map(([v, [name]]) => ({v, name}))]})
        return {title: o.name, color: o.color, kind: kindOf(o), say: `Shown as: ${KINDS[kindOf(o)][0].toLowerCase()}`, rows}
    }
    if (mode === "space") {
        rows.push({t: "choice", label: "Where you are", icons: 1, get: () => scene.space, set: v => app.setSpace(v), opts: names(SPACES)},
            slide("answer", "How much it answers", 0, 1, () => scene.answer, v => {scene.answer = v}), slide("room", "Size of the place", .4, 3, () => scene.roomSize, v => {scene.roomSize = v}, v => `${v.toFixed(2)} times`, {log: 1}),
            ...(SPACES[scene.space].dry ? [{t: "note", text: "Open ground has no echo of its own. The things you build still answer."}] : []), slide("soft", "Softness of the walls", 0, 1, () => scene.softness, v => {scene.softness = v}, pct, {ends: ["bare stone", "velvet"]}), slide("air", "Thickness of the air", 0, 1, () => scene.air, v => {scene.air = v}, pct, {ends: ["clear", "fog"]}),
            {t: "toggle", label: "Guide floor", say: ground.y < 0 ? `see-through, at your feet, with the UHJ map on it. The true floor is ${Math.round(-ground.y)} metres down, so you can put sounds under you` : "this room has a real floor. The other places let you put sounds under you", get: () => scene.guideFloor !== false, set: v => {scene.guideFloor = v}}, ...(scene.guideFloor !== false && ground.y < 0 ? [slide("gfloor", "How solid it looks", .05, 1, () => scene.floorTint ?? .4, v => {scene.floorTint = v})] : []),
            {t: "toggle", label: "Hold the mix still in the circle", say: "inside the glass you always hear it from the chair, as it will print; walk out to hear it from where you stand", get: () => scene.still !== false, set: v => {scene.still = v}},
            {t: "toggle", label: "Glass round the desk", say: "every sound as a light in its own direction, and a mirror for what is behind you", get: () => app.glass.on, set: v => app.glass.toggle(v)},
            {t: "toggle", label: "Far sounds stay in time", say: "off: sound takes as long to reach you as it really would", get: () => scene.keepTime, set: v => {scene.keepTime = v}})
        return {title: scene.space, say: SPACES[scene.space].say, rows}
    }
    if (mode === "desk") {
        const d = scene.desk, wire = d.type === "Straight wire"
        // the room is always open ground and the mix is always held still in the circle: what helps you see it lives here
        const seeing = [{t: "toggle", label: "Guide floor", say: ground.y < 0 ? `see-through, at your feet, with the UHJ map on it. The true floor is ${Math.round(-ground.y)} metres down, so you can put sounds under you` : "this room has a real floor. The other places let you put sounds under you", get: () => scene.guideFloor !== false, set: v => {scene.guideFloor = v}}, ...(scene.guideFloor !== false && ground.y < 0 ? [slide("gfloor", "How solid it looks", .05, 1, () => scene.floorTint ?? .4, v => {scene.floorTint = v})] : []),
            {t: "toggle", label: "Glass round the desk", say: "every sound as a light in its own direction, and a mirror for what is behind you", get: () => app.glass.on, set: v => app.glass.toggle(v)},
            {t: "toggle", label: "Far sounds stay in time", say: "off: sound takes as long to reach you as it really would", get: () => scene.keepTime, set: v => {scene.keepTime = v}}]
        rows.push({t: "choice", label: "Built with", get: () => d.type, set: v => {d.type = v}, opts: names(DESKS, false)})
        if (!wire) {rows.push(slide("drive", "Strip drive", .05, 1.5, () => d.drive, v => {d.drive = v}, v => pct(v / 1.5), {say: "every sound passes through this first, before it enters the room"}),
            slide("tape", "Tape", 0, 1, () => d.tape, v => {d.tape = v}, v => v < .01 ? "off" : pct(v), {say: "on the whole mix: rounds the peaks, thickens the bottom"}),
            slide("bleed", "Crosstalk", 0, .01, () => d.bleed, v => {d.bleed = v}, v => v < 1e-5 ? "none" : `${Math.round(20 * Math.log10(v))} dB`, {curve: 2, say: "treble leaking between left and right"}))}
        rows.push({t: "note", text: "Below the room: the five mix buses, each printing through its own tape machine with a glue control, then the master section and the K-14 and correlation meters. Send a track to a bus on its Strip tab."},
            {t: "toggle", label: "Show the buses and master", say: "the desk's rack, below the room", get: () => !app.rack?.closed, set: v => {if (app.rack) {app.rack.closed = !v; app.rack.mode = null}}})
        rows.push(...waveRows(app))
        rows.push({t: "note", text: "Quiet sound comes out as loud as it went in, apart from the lift tape gives the deep bass, so Straight wire is a fair comparison. To hear one sound break up, open it and turn up Pushed into the desk."}, {t: "note", text: "Stereo prints carry the strips and the tape. Ambisonic prints carry the strips only, because bending those channels would smear where things are."})
        rows.push({t: "note", text: "The mix is always held still in the circle. The place it is in is under Setups › Spaces; clean open ground to start."}, slide("air", "Thickness of the air", 0, 1, () => scene.air, v => {scene.air = v}, pct, {ends: ["clear", "fog"]}), ...seeing)
        return {title: "The desk", say: DESKS[d.type].say, rows}
    }
    if (mode === "way") {
        const kind = item && PROPS[item.type].kind, some = f => names(Object.fromEntries(Object.entries(PROPS).filter(([, p]) => f(p.group)))), pick = {icons: 1, get: () => app.drawing, set: v => app.choose(v)}
        if (item) {
            const wide = kind === "pocket" || kind === "hush" || kind === "drift" ? 100 : 200
            if (kind === "pocket") {
                rows.push({t: "choice", label: "Shape", icons: 1, get: () => item.shape ?? "Box", set: v => {item.shape = v}, opts: names(ROOMS)}, {t: "choice", label: "Lined with", get: () => item.room, set: v => {item.room = v}, opts: names(LININGS, false)}, slide("open", "Doorway", 0, 1, () => item.open, v => {item.open = v}, v => v < .02 ? "shut" : v > .97 ? "whole front open" : pct(v)),
                    slide("pwet", "How much it answers", 0, 1.5, () => item.wet, v => {item.wet = v}, v => pct(v / 1.5)), slide("ptail", "Length of its tail", .2, 4, () => item.tail, v => {item.tail = v}, () => `${roomTail(item, scene.props).rt.toFixed(1)} seconds`, {log: 1}),
                    slide("pbaf", "Baffles hung inside", 0, 1, () => item.baffles ?? 0, v => {item.baffles = v < .03 ? 0 : v}, v => v ? pct(v) : "none"),
                    {t: "read", label: "soaked", get: () => {const r = roomTail(item, scene.props); return r.soaked < .005 && !r.pieces ? "Stand curtains, foam or diffusers inside it to tame the echo." : `${r.pieces ? `${r.pieces} ${r.pieces === 1 ? "piece" : "pieces"} standing inside. ` : ""}${pct(r.soaked)} of the echo is soaked up: ${r.bare.toFixed(1)} seconds bare, ${r.rt.toFixed(1)} now.`}})
            }
            if (kind === "drift") {
                // an element in the air: which one, how it hangs or moves, how scattered, how fast the wind
                const airs = Object.keys(PROPS).filter(k => PROPS[k].kind === "drift"), forms = DRIFT_FORMS[item.form] ?? DRIFT_FORMS.Hanging
                rows.push({t: "choice", label: "Element", get: () => item.type, set: v => {item.type = v}, opts: airs.map(v => ({v, name: v, say: PROPS[v].say}))},
                    {t: "choice", label: "How it moves", get: () => item.form, set: v => {item.form = v; item.pattern = DRIFT_FORMS[v][0]; item.spin = v === "Blowing" ? item.wind : 0}, opts: [{v: "Hanging", name: PROPS[item.type].wet ? "Still water" : "Hanging in the air", say: "still shapes that only breathe"}, {v: "Blowing", name: PROPS[item.type].wet ? "Currents" : "Blowing", say: PROPS[item.type].wet ? "carried by a current in a pattern: what it throws back ripples with it" : "carried by the wind in a pattern"}]},
                    {t: "choice", label: item.form === "Blowing" ? "Pattern" : "Shape", get: () => item.pattern, set: v => {item.pattern = v}, opts: forms.map(v => ({v, name: v}))},
                    slide("dscat", "How scattered", 0, 1, () => item.scatter ?? .5, v => {item.scatter = v}, pct, {ends: ["packed close", "far apart"], say: "packed close, it catches more; far apart, it is a sheen"}))
                if (item.form === "Blowing") {rows.push(slide("dwind", PROPS[item.type].wet ? "Current" : "Wind", 0, 2, () => item.wind ?? .4, v => {item.wind = v; item.spin = v}, v => v < .02 ? "still" : pct(v / 2), {ends: ["a breath", "a gale"], say: "faster wind, faster shimmer in what it throws back"}))}
                rows.push({t: "note", text: `${item.type}: ${PROPS[item.type].say}. Small grains let the lows by and catch the highs, so what passes is duller and what comes back is a scattered hiss from all of it at once.`})
            }
            if (kind !== "tube") {rows.push(slide("dens", kind === "pocket" ? "How solid its walls" : kind === "hush" ? "How deep the silence" : kind === "drift" ? "How thick" : "How solid", 0, 1, () => item.density, v => {item.density = v}))} else {rows.push(slide("dens", "How well it carries", 0, 1, () => item.density, v => {item.density = v}), {t: "buttons", opts: [{name: "Show me the other mouth", do: () => app.select(item.mate)}]})}
            rows.push(...["Width", "Height", "Depth"].map((label, i) => slide("p" + i, label, .1, wide, () => item.size[i], v => {const was = item.size[i]; item.size[i] = v; if (i === 1 && Math.abs(item.pos[1] - was / 2) < .3) {item.pos[1] = v / 2}}, metres, {log: 1})),
                slide("pyaw", "Turned", -180, 180, () => facingOf(item), v => {turnBy(item, [0, 1, 0], (v - facingOf(item)) * Math.PI / 180)}, deg, {mid: 1}))
            if (kind !== "pocket" && kind !== "tube" && kind !== "hush" && kind !== "drift") {rows.push(slide("pspin", kind === "ball" ? "Swings" : "Keeps turning", -4, 4, () => item.spin, v => {item.spin = Math.abs(v) < .02 ? 0 : v}, v => v === 0 ? "still" : `${Math.abs(v).toFixed(2)} a second`, {mid: 1, cube: 1}), slide("pslide", "Slides side to side", 0, 20, () => item.slide, v => {item.slide = v < .05 ? 0 : v}, v => v === 0 ? "no" : metres(v), {curve: 2.5}))}
            if (kind !== "pocket") {
                // kept for one sound it is a ghost, an outline the rest pass through; joined, it serves another sound too;
                // introduced, it stands in the world like a bus every sound goes through, and is drawn solid
                const real = scene.objects.filter(q => !q.twin), names = (item.only ?? []).map(id => real.find(q => q.id === id)?.name).filter(Boolean), others = real.filter(q => !(item.only ?? []).includes(q.id))
                if (item.only?.length) {
                    rows.push({t: "note", text: `Kept for ${names.join(" and ") || "one sound"} only: drawn as an outline, and every other sound passes through it as if it were not there.`},
                        {t: "buttons", opts: [{name: "Introduce it to the room", do: () => {app.mark(); item.only = []; app.touch(true); app.paneStale = true; app.say(`${item.type} is in the room now: every sound is touched by it, like a bus they all go through. It is drawn solid.`)}}]})
                    if (others.length) {rows.push({t: "choice", label: "Join another sound", get: () => "", set: v => {if (!v) {return} item.only = [...new Set([...(item.only ?? []), v])]; app.say(`${item.type} now works on ${real.find(q => q.id === v)?.name} too. Still an outline: the rest pass through.`)}, opts: [{v: "", name: "Choose a sound"}, ...others.map(q => ({v: q.id, name: q.name}))]})}
                } else {
                    const mine = app.selected ?? scene.objects.find(q => q.id === app.lastSound)
                    rows.push({t: "note", text: "In the room: every sound is touched by it."})
                    if (mine) {rows.push({t: "buttons", opts: [{name: `Keep it for ${mine.name} only`, do: () => {app.mark(); item.only = [mine.id]; app.touch(true); app.paneStale = true; app.say(`${item.type} works on ${mine.name} only now, drawn as an outline.`)}}]})}
                }
            }
            if (kind !== "pocket") {rows.push({t: "choice", many: 1, label: "Works on", get: () => item.only?.length ? item.only : [""], set: v => {const on = new Set(item.only ?? []); v === "" ? on.clear() : on.has(v) ? on.delete(v) : on.add(v); item.only = [...on]}, opts: [{v: "", name: "Everything"}, ...scene.objects.map(q => ({v: q.id, name: q.name}))]})}
            rows.push({t: "buttons", opts: [{name: "Another like it", do: () => app.again()}, {name: "Remove it", do: () => app.removeSelected()}]}, {t: "buttons", opts: [{name: "Build something else", do: () => app.select(null)}]})
        } else {
            rows.push({t: "toggle", label: "Draw it on the floor", say: "Choose a piece, then drag where it goes. Walls join end to end.", get: () => app.sketch, set: v => {app.sketch = v; app.drawing = null}})
            if (app.drawing) {rows.push({t: "note", text: `Drawing: ${app.drawing.toLowerCase()}. Drag on the floor. Escape stops.`}, {t: "buttons", opts: [{name: "Stop drawing", do: () => app.choose(null)}]})}
            rows.push({t: "choice", label: "Rooms, each with its own echo", ...pick, opts: some(g => g === "room")}, {t: "choice", label: "Structures that ring", ...pick, opts: some(g => g === "built")}, {t: "choice", label: "Elements in the air", ...pick, opts: some(g => g === "air")}, {t: "choice", label: "Send it or silence it", ...pick, opts: some(g => g === "steer")}, {t: "choice", label: "Walls and screens", ...pick, opts: names(Object.fromEntries(Object.entries(PROPS).filter(([, p]) => p.kind === "panel" && p.group !== "steer")))}, {t: "choice", label: "Things that move", ...pick, opts: names(Object.fromEntries(Object.entries(PROPS).filter(([, p]) => !p.group && p.kind !== "panel")))})
            if (scene.props.length) {rows.push({t: "choice", label: "Already built", get: () => null, set: v => app.select(v), opts: scene.props.map((p, i) => ({v: p.id, name: `${p.type} ${i + 1}`}))})}
        }
        return {title: item ? item.type : "Build", say: item ? PROPS[item.type].say : "Walls, rooms and tubes that decide where sound can go.", rows}
    }
    if (mode === "play") {return {title: "Play", say: "An instrument in the air, and the tone it plays with.", rows: playRows(app)}}
    // Effects: the standard ones, done with things in the room, then each one by hand, for the chosen track
    if (mode === "effects") {
        // the copies an effect makes are part of their sound, so only the sounds themselves are listed
        const list = scene.objects.filter(q => !q.twin); if (!list.length) {return {title: "Effects", say: "Add a sound first.", rows}}
        const pick = list.find(q => q.id === app.selectedId) ?? list.find(q => q.id === app.lastSound) ?? list[0]
        rows.push({t: "choice", label: "Track", get: () => pick.id, set: v => {app.select(v, true); app.paneStale = true}, opts: list.map(q => ({v: q.id, name: q.name}))}, {t: "text", label: "Name", get: () => pick.name, set: v => {pick.name = v || "Sound"; app.onRename?.(pick)}},
            ...standardRows(app, pick), {t: "note", text: "By hand: each effect on its own, and what to reach for when something is wrong."}, ...effectRows(app, pick))
        return {title: "Effects", say: `${pick.name}: doubling, echoes, rooms, movement, tone and dirt, each done with a real thing. Any number at once.`, rows}
    }
    if (mode === "particles") {
        const list = scene.objects.filter(q => !q.twin)
        if (!list.length) {return {title: "Particles", say: "Add a sound first.", rows}}
        const pick = list.find(q => q.id === app.selectedId) ?? list.find(q => q.id === app.lastSound) ?? list[0]
        rows.push({t: "toggle", label: "Every sound in particles", say: "off: every sound is whole again, where it stands", get: () => allSplit(scene), set: v => app.dust(v)},
            {t: "choice", label: "Track", get: () => pick.id, set: v => {app.select(v, true); app.paneStale = true}, opts: list.map(q => ({v: q.id, name: `${q.name}${q.swarm ? " ·" : ""}`}))},
            {t: "text", label: "Name", get: () => pick.name, set: v => {pick.name = v || "Sound"; app.onRename?.(pick)}},
            {t: "toggle", label: `${pick.name} in particles`, say: pick.swarm ? null : "each speck carries its own slice of pitch and holds its own place", get: () => !!pick.swarm, set: v => {split(pick, v); app.paneStale = true}}, ...(pick.swarm ? swarmRows(app, pick) : []))
        const n = list.filter(q => q.swarm).length
        return {title: "Particles", say: n ? `${n} of ${list.length} tracks are in particles. Choose a track to set its own.` : "Choose a track and split it, or put every sound in particles at once.", rows}
    }
    if (mode === "lab") {return {title: "Lab", say: "See what sound does to real things.", rows: app.lab.rows()}}
    if (mode === "match") {return {title: "Match", say: "Bring your mix toward one you like, by moving things first.", rows: matchRows(app)}}
    if (mode === "setups") {
        const part = app.setupTab === "Effects" ? "Places" : app.setupTab ?? "Places"; rows.push({t: "tabs", get: () => part, set: v => {app.setupTab = v; if (v === "Packages") {app.listenAll()}}, opts: ["Places", "Spaces", "Packages", "Arrangements"]})
        // the place the whole mix is in: clean open ground unless you choose another
        if (part === "Spaces") {
            const keep = new Set(["Guide floor", "Hold the mix still in the circle", "Glass round the desk", "Far sounds stay in time", "Thickness of the air"])
            rows.push(...panelOf(app, "space").rows.filter(r => !keep.has(r.label)), {t: "buttons", opts: [{name: "Back to clean open ground", do: () => app.setSpace("Open ground")}]})
            return {title: "Setups", say: `${scene.space}: ${SPACES[scene.space].say}`, rows}
        }
        if (part === "Packages") {return {title: "Setups", say: "One press treats a whole group, or the whole mix.", rows: [...rows, ...packRows(app)]}}
        if (part === "Arrangements") {
            rows.push({t: "note", text: "Start from a finished arrangement:"}); if (scene.song) {rows.push({t: "card", name: `${EVERY[scene.song]?.title ?? "The song"}, as placed`, say: "every part back where the song put it", do: () => app.asPlaced()})}
            rows.push(...Object.entries(SETUPS).map(([name, {say}]) => ({t: "card", name, say, do: () => app.useSetup(name)})), {t: "note", text: "A song to try them on:"}, ...songCards(app)); return {title: "Setups", say: "Whole arrangements to start from. Undo brings yours back.", rows}
        }
        rows.push({t: "note", text: "Compose it like a painting. Press one and each sound goes to the point that suits its instrument."}, ...snapRows(app), pictureChoice(app), stageChoice(app), classicChoice(app))
        if (app.scene.picture) {rows.push({t: "buttons", opts: [{name: "Set the whole song on it again", do: () => {app.picture.arrange(); app.say(app.scene.picture)}}]}, ...(PICTURES[app.scene.picture].stage ? [{t: "toggle", label: "Dress the parts too", say: "sizes, haze, amps and movement as the painting asks", get: () => app.scene.dress !== false, set: v => {app.scene.dress = v}}, ...(PICTURES[app.scene.picture].room ? [{t: "buttons", opts: [{name: `Use its room: ${PICTURES[app.scene.picture].room[0]}`, on: scene.space === PICTURES[app.scene.picture].room[0], do: () => {[scene.space, scene.roomSize] = PICTURES[app.scene.picture].room}}]}] : [])] : []), ...judged(app))}
        rows.push({t: "note", text: RULES.join(" ")})
        return {title: "Setups", say: "Compositions: where every sound stands. Undo brings yours back.", rows}
    }
    if (mode === "files") {
        const ago = at => {const m = (Date.now() - at) / 60000; return m < 2 ? "just now" : m < 60 ? `${Math.round(m)} minutes ago` : m < 1440 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`}
        rows.push({t: "text", label: "Name", get: () => app.title, set: v => {app.title = v || "Untitled"}},
            {t: "buttons", opts: [{name: "New session", do: () => app.newSession()}, {name: "Save", do: () => app.saveSession()}, {name: "Save as", do: () => app.saveSession(true)}, {name: "Open", do: () => app.openPicker()}]},
            {t: "read", label: "state", get: () => app.unsaved ? app.kept === null ? "Not saved to a file, and this browser is not keeping a copy. Save before you leave." : "Changes are not in a file yet. This browser is keeping a safety copy." : app.file ? `Everything is in ${app.file.name}.` : "Nothing new to save."})
        if (app.hasLast) {rows.push({t: "card", name: "Bring back the last session", say: "what was open and unsaved before this one", do: () => app.bringBack()})}
        const recent = app.recentList; if (recent.length) {rows.push({t: "note", text: "Open recent"})}
        for (const r of recent) {rows.push({t: "card", name: r.name, say: `${r.from === "file" ? "opened or saved" : "kept in this browser"} ${ago(r.at)}${r.n ? `, ${r.n} sounds` : ""}`, do: r.open})}
        rows.push({t: "note", text: "The picture: a video to mix to, on a screen in the room, in step with the song."}, ...(app.video?.rows() ?? []))
        rows.push({t: "slider", k: "pace", label: "Speed of moving and steering", min: .2, max: 5, get: () => app.stride, set: v => {app.paceNow = v}, fmt: v => `${v.toFixed(2)} times`, log: 1, say: "[ slower, ] faster, at any time"})
        rows.push({t: "toggle", label: "Click a sound to steer it", say: "and click the sky or the ground to walk again", get: () => app.clickSteer, set: v => app.setClickSteer(v)})
        rows.push({t: "toggle", label: "Turn to face a sound I choose", say: "when it is out of sight, choosing it from the list turns you to look at it", get: () => app.autoLook !== false, set: v => app.setAutoLook(v)})
        // matching a mix you like is part of the session
        rows.push({t: "note", text: "Match: bring your mix toward one you like, by moving things first."}, ...matchRows(app))
        rows.push({t: "file", label: "Drop or choose sounds, or a project", say: "WAV, MP3, FLAC, OGG, a zip of stems, .dawproject, a .mogg multitrack, openDAW .od and .odb, a saved .room, or a video to watch with the mix"}, {t: "file", folder: 1, label: "Choose a session folder", say: "REAPER, Logic or Pro Tools: the whole folder, so the recordings come too. You can also drop it on the room"}, {t: "note", text: "REAPER comes in with its edits, fades, levels and pans. Logic and Pro Tools keep their edits in closed formats: their recordings come in at the times stamped in them. For Pro Tools edits, first use File, Export, Session Info as Text and save it in the folder. For Logic edits, use File, Export, All Tracks as Audio Files."}, {t: "buttons", opts: [{name: app.recording ? "Stop recording" : "Record in the booth", on: app.recording, do: () => app.recordVoice()}]},
            {t: "buttons", opts: [{name: "Empty the room", do: () => app.clear()}]}, {t: "note", text: "openDAW projects are played by openDAW's own engine, one channel at a time, and each channel arrives as its own sound. A bare .od file holds no samples, so export a bundle (.odb) when the song uses any."},
            {t: "note", text: "A song to play with, from the album Everything is Free by Software-Entwicklungskit, given to the public domain (CC0), so anything you make from it is yours."}, ...songCards(app),
            {t: "about"})
        return {title: "Session", say: `${scene.objects.length} ${scene.objects.length === 1 ? "sound" : "sounds"}, ${app.clock(app.seconds)}`, rows}
    }
    const e = app.export
    if (e.format !== "uhj") {rows.push({t: "note", text: e.format === "atmos" ? "For music releases, stores also want a stereo version: print UHJ stereo as well." : "UHJ is recommended for standard stereo and music releases."}, {t: "buttons", opts: [{name: "Use UHJ stereo", do: () => {e.format = "uhj"}}]})}
    if (e.format === "ms" || app.sound.mode === "ms") {rows.push({t: "slider", k: "mswidth", label: "Mid-side width", min: 0, max: 1.5, get: () => scene.width ?? .8, set: v => {scene.width = v; app.sound.setWidth(v)}, fmt: v => v < .02 ? "mono" : pct(v), ends: ["mono", "very wide"]})}
    if (e.format === "atmos") {rows.push({t: "note", text: `${scene.objects.filter(alone).length} sounds go in as moving objects. Rooms, boards, copies, particles and very broad sounds go into the bed around them. Atmos has no speakers below you, so anything under the floor is heard at ear height.`}, {t: "note", text: "This is the open ADM file that stores and Atmos programs take in. It is not made with Dolby's own tools, so open it in a program with an Atmos renderer (Logic, Nuendo or Pro Tools, for example), listen, and deliver the file you save from there."})}
    if (EXPORTS[e.format].channels === 2 && e.format !== app.sound.mode) {rows.push({t: "note", text: `You are listening to ${LISTEN[app.sound.mode].name.toLowerCase()}, but this will print ${EXPORTS[e.format].name}.`})}
    rows.push({t: "choice", label: "Format", get: () => e.format, set: v => {e.format = v}, opts: Object.entries(EXPORTS).map(([v, x]) => ({v, name: x.name, say: x.say}))}, ...(e.format === "atmos" ? [] : [{t: "choice", label: "Depth", get: () => e.bits, set: v => {e.bits = v}, opts: [{v: 16, name: "16 bit"}, {v: 24, name: "24 bit"}, {v: 32, name: "32 float"}]}]),
        {t: "choice", label: "Heard from", get: () => e.from, set: v => {e.from = v}, opts: [{v: "chair", name: "The chair"}, {v: "here", name: "Where I am now"}]}, ...(e.format === "atmos" ? [] : [{t: "toggle", label: "Bring peaks to -1 dB", get: () => e.normalise, set: v => {e.normalise = v}}]),
        {t: "buttons", big: 1, opts: [{name: e.busy ? `Printing ${Math.round(e.progress * 100)}%` : "Print to WAV", on: e.busy, do: () => app.print()}]})
    return {title: "Print the mix", say: EXPORTS[e.format].say, rows}
}
// the same news as the wave picture, for the headset's tablet and for anyone reading rather than looking
const waveRows = (app, o = null) => {
    const W = app.waves, rows = [{t: "toggle", label: "Show the sound waves", say: W.on ? null : "each sound's own wave, what clashes, and what is being squeezed", get: () => W.on, set: v => app.showWaves(v)}]; if (!W.on) {return rows}
    rows.push({t: "toggle", label: "Weave: pull pitches out by hand", get: () => app.loom.on, set: v => app.showWeave(v)})
    rows.push({t: "read", label: "waves", get: () => W.summary()}); if (W.worst?.cures.length) {rows.push({t: "buttons", opts: W.worst.cures.map(c => ({name: c.name, do: () => c.do()}))})} if (o) {rows.push({t: "read", label: "squeeze", get: () => W.squeeze(o)})} return rows
}
const songCards = app => Object.entries(SONGS).map(([key, x]) => ({t: "card", name: x.title, say: `${x.say}. ${x.tracks.length} parts, ${x.bpm} beats a minute`, do: () => app.loadDemo(key)}))
// the lines that hold up in plain stereo
const snapRows = app => [{t: "toggle", label: "Snap every sound to its point", say: "press a composition and the whole song goes there", get: () => app.scene.snap !== false, set: v => {app.scene.snap = v}}, {t: "toggle", label: "Tell instruments by ear", say: app.scene.byEar ? "from the sound itself, whatever the track is called" : "off: by name first, by ear only when a name says nothing", get: () => !!app.scene.byEar, set: v => {app.byEar(v)}}]
const stageChoice = app => ({t: "choice", label: "Renaissance stages", get: () => app.scene.picture ?? "", set: v => app.snapTo(app.scene.picture === v ? null : v), opts: Object.entries(PICTURES).filter(([, x]) => x.stage).map(([v, x]) => ({v, name: v, say: `${x.say[0].toUpperCase()}${x.say.slice(1)}. ${x.rule}`}))})
const classicChoice = app => ({t: "choice", label: "Classic stereo, in space", get: () => app.scene.picture ?? "", set: v => app.snapTo(app.scene.picture === v ? null : v), opts: Object.entries(PICTURES).filter(([, x]) => x.classic).map(([v, x]) => ({v, name: v, say: `${x.say[0].toUpperCase()}${x.say.slice(1)}. ${x.rule}`}))})
const matchRows = app => {
    const M = app.match, R = M.ref, rows = [], left = M.steps.filter(s => !s.done)
    rows.push({t: "file", label: R ? "Match a different song" : "Choose a song to match", say: "MP3, WAV, FLAC or similar. It stays on this device.", accept: "audio/*", go: f => M.open(f)}); if (!R) {rows.push({t: "buttons", opts: [{name: "No song? Use an everyday balance", do: () => M.plain()}]}); return rows}
    rows.push({t: "plot", h: 190, key: () => [R.name, M.mine?.tone.join(), M.first === M.mine].join(), draw: (g, w, h) => M.draw(g, w, h)}, {t: "read", label: "words", get: () => M.words()})
    rows.push({t: "buttons", opts: [{name: M.mine ? "Compare again" : "Compare, and tell me what to move", do: () => {M.compare()}}, ...(M.buffer ? [{name: M.player ? "Stop" : `Hear ${R.name.slice(0, 18)}`, on: !!M.player, do: () => M.play()}] : [])]})
    if (left.length > 1) {rows.push({t: "buttons", big: 1, opts: [{name: M.eq ? "Do all the EQ" : "Do it all for me", do: () => M.all()}]})}
    M.steps.forEach((s, i) => rows.push({t: "note", text: `${i + 1}. ${s.done ? "Done. " : ""}${s.name}: ${s.does}. ${s.why[0].toUpperCase()}${s.why.slice(1)}.`}, ...(s.done ? [] : [{t: "buttons", opts: [{name: "Do this one", do: () => M.one(s)}, {name: "Show me", do: () => app.select(s.id, true)}]}])))
    if (M.mine && !left.length) {rows.push({t: "note", text: M.eq ? "What is still different is in the playing and the instruments themselves." : "Moving things can only go so far. EQ can take up some of the rest."}, ...(M.eq ? [] : [{t: "buttons", opts: [{name: "Finish it with EQ", do: () => {M.compare(true)}}]}]))} return rows
}
const pictureChoice = app => ({t: "choice", label: "Guide to", get: () => app.scene.picture ?? "", set: v => app.snapTo(v || null), opts: [{v: "", name: "UHJ lines", say: "where each direction lands in a stereo print"}, ...Object.entries(PICTURES).filter(([, x]) => !x.classic && !x.stage).map(([v, x]) => ({v, name: v, say: `${x.say[0].toUpperCase()}${x.say.slice(1)}. ${x.rule}`}))]})
const judged = app => {const j = app.picture.judge(); return j ? [{t: "read", label: "judge", get: () => app.picture.judge()?.text ?? ""}, ...(j.act ? [{t: "buttons", opts: [{name: j.act.name, do: () => j.act.do()}]}] : [])] : []}
const guideRows = (app, o) => {
    const G = app.guide, rows = [{t: "toggle", label: "Placement guide", say: G.on ? null : "UHJ lines, or a painter's composition, to set sounds on", get: () => G.on, set: v => app.setGuide(v)}]
    if (!G.on) {return rows} rows.push(...snapRows(app), pictureChoice(app), stageChoice(app), classicChoice(app)); const Q = app.picture, N = Q.now
    if (N) {
        const best = Q.best(o); if (best && Q.on(o) !== best) {rows.push({t: "buttons", opts: [{name: `Best for ${o.name}: ${best.name}`, do: () => Q.set(o, best)}]})}
        rows.push({t: "choice", label: "Set it on a place", get: () => Q.on(app.seen(o))?.name ?? null, set: v => Q.set(o, N.at.find(p => p.name === v)), opts: N.at.map(p => {const who = Q.who(p); return {v: p.name, name: who && who !== o ? `${p.name} (${who.name})` : p.name, say: `${STRENGTH[p.tone][1]}. ${p.say}`}})}, ...judged(app))
        return rows
    }
    const at = () => G.lineOf(app.seen(o)), put = (i, side) => {const was = azimuthOf(o); G.put(o, i, side); o.rot = yawTimes((was - azimuthOf(o)) * Math.PI / 180, o.rot)}
    rows.push({t: "choice", label: "Set it on a line", get: () => at()?.i ?? null, set: i => put(i), opts: LINES.map((l, i) => ({v: i, name: l.name, say: l.say}))},
        {t: "buttons", opts: [{name: "Other side", do: () => {const g = at(); g ? put(g.i, -g.s) : setAzimuth(o, -azimuthOf(o))}}, {name: "Catch the lines", on: G.catch, do: () => {G.catch = !G.catch}}, {name: "Keep its distance", on: G.keep, do: () => {G.keep = !G.keep}}]},
        {t: "buttons", opts: [app.sound.mode === "uhj" ? {name: "Back to headphones", do: () => app.listen("binaural")} : {name: "Hear it as UHJ stereo", do: () => app.listen("uhj")}]})
    return rows
}
const rightOf = o => {const a = -azimuthOf(o) * Math.PI / 180; return [Math.cos(a), 0, -Math.sin(a)]}
export const faceMe = o => {o.rot = [0, Math.sin(-azimuthOf(o) * Math.PI / 360), 0, Math.cos(azimuthOf(o) * Math.PI / 360)]}
// slider position <-> value
export const toUnit = (r, v) => {let u = r.log ? Math.log(v / r.min) / Math.log(r.max / r.min) : r.cube ? .5 + .5 * Math.cbrt(v / r.max) : (v - r.min) / (r.max - r.min); if (r.curve) {u = Math.pow(clamp(u), 1 / r.curve)} u = clamp(u); return r.flip ? 1 - u : u}
export const fromUnit = (r, u) => {u = clamp(u); if (r.flip) {u = 1 - u} if (r.curve) {u = Math.pow(u, r.curve)} return r.log ? r.min * Math.pow(r.max / r.min, u) : r.cube ? Math.pow(u * 2 - 1, 3) * r.max : r.min + (r.max - r.min) * u}
