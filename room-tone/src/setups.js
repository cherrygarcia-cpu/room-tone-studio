// Whole arrangements to start from. The named sounds are the demo session's; any other session is fanned out in the same space.
import {newObject, newProp, rotate, PALETTE, PROPS} from "./field.js"
import BOOK from "./songs.json"
export const DEMO = [["Kick", "0-kick"], ["Snare", "1-snare"], ["Hats", "2-hats"], ["Hand drums", "3-hand-drums"], ["Bass", "4-bass"], ["Choir pad", "5-choir-pad"], ["Guitar", "6-guitar"], ["Horn", "7-horn"], ["Bells", "8-bells"], ["Bowed glass", "9-bowed-glass"]]
const yaw = d => [0, Math.sin(d * Math.PI / 360), 0, Math.cos(d * Math.PI / 360)]
const s = v => [v, v, v]
const on = (a, far, y) => ({pos: [Math.sin(a * Math.PI / 180) * far, y, -Math.cos(a * Math.PI / 180) * far], rot: yaw(-a)})
export const SETUPS = {
    "The band in the room": {
        say: "everyone close, the choir and horn behind the glass", space: "Control room", softness: .5, answer: .5,
        o: {
            "Kick": {pos: [-.3, 1.0, -2.3], size: s(.5), shape: "Column", material: "Skin", body: .35, spring: .3, weight: .2, level: 2}, "Snare": {pos: [-1.1, 1.3, -2.05], size: [.34, .16, .34], shape: "Column", material: "Steel", body: .12, level: 5},
            "Hats": {pos: [.95, 1.75, -2.1], size: s(.24), shape: "Cloud", level: 4}, "Hand drums": {pos: [-2.35, .95, -1.0], size: [.4, .75, .4], shape: "Column", material: "Wood", body: .3, rot: yaw(62), level: -2},
            "Bass": {pos: [.75, 1.05, -2.35], size: [.6, .6, .35], amp: true, drive: .35, shovedBy: "Kick", shove: .35, level: -2}, "Choir pad": {pos: [0, 2.3, -6.6], size: [4.2, 1.1, .5], shape: "Sheet", level: 1},
            "Guitar": {pos: [2.3, 1.25, -1.15], size: [.9, .6, .3], shape: "Sphere", material: "Wood", body: .3, rot: yaw(-62), level: 1}, "Horn": {pos: [.1, 1.65, -4.4], size: [.5, .5, .9], shape: "Horn", focus: .6, level: -5},
            "Bells": {pos: [-1.6, 2.3, 1.2], size: s(.3), shape: "Spiral", material: "Glass", body: .3, motion: "Wander", speed: .12, reach: .8, level: 4}, "Bowed glass": {pos: [1.7, 2.1, 1.6], size: s(.6), shape: "Ring", motion: "Orbit", speed: .02, level: 6}
        }
    },
    "Mountain and canyon": {
        say: "a choir the size of a mountain, a horn answered by cliffs", space: "Canyon", softness: .4, answer: .8,
        o: {
            "Kick": {pos: [0, 1.1, -3.2], size: s(1.1), material: "Skin", body: .5, level: 2}, "Snare": {pos: [-3, 1.3, -4.5], size: s(.5), shape: "Sheet", level: 6}, "Hats": {pos: [2.4, 2.2, -3], size: s(.4), shape: "Cloud", texture: "Frost", rough: .4, level: 6, motion: "Swing", speed: .11, reach: 1.6},
            "Hand drums": {pos: [-7, 1.8, 3], size: [2, 3.6, 2], shape: "Column", material: "Wood", body: .5, rot: yaw(110), level: 1}, "Bass": {pos: [3, 1.6, -7], size: [3.4, 3.2, 1.6], amp: true, drive: .5, level: -2, shovedBy: "Kick", shove: .4}, "Choir pad": {pos: [0, 26, -92], size: [120, 60, 60], shape: "Mountain", material: "Stone", body: .15, focus: 0, level: 6},
            "Guitar": {pos: [2.2, 1.2, 1.2], size: s(.7), material: "Wood", body: .4, rot: yaw(200), level: 0}, "Horn": {pos: [-11, 7, -30], size: [3, 3, 6], shape: "Horn", focus: .8, level: 4}, "Bells": {pos: [0, 6, 0.5], size: s(1.2), shape: "Spiral", material: "Glass", motion: "Circle", speed: .05, reach: 6, level: 8}, "Bowed glass": {pos: [14, 9, -8], size: s(7), shape: "Ring", rot: yaw(-60), motion: "Breathe", speed: .03, reach: 3, level: 9}
        }, p: [["Cliff face", {pos: [70, 22, -50], rot: yaw(-70)}]]
    },
    "Cathedral procession": {
        say: "the drums walk the nave while the horn stands at the altar", space: "Cathedral", softness: .45, answer: .55,
        o: {
            "Kick": {pos: [0, .9, -9], size: s(1.4), material: "Skin", motion: "Breathe", speed: .022, reach: 2.4, level: 1}, "Snare": {pos: [-1.6, 1.5, -10], size: s(.5), material: "Steel", body: .2, motion: "Breathe", speed: .022, reach: 2.4, level: 5}, "Hats": {pos: [1.6, 1.8, -10], size: s(.4), shape: "Cloud", motion: "Breathe", speed: .022, reach: 2.4, level: 4}, "Hand drums": {pos: [-5.6, 1.3, -4], size: [.8, 1.5, .8], shape: "Column", material: "Stone", body: .5, rot: yaw(40)},
            "Bass": {pos: [2.4, 1, -4.5], size: s(1.3), amp: true, drive: .15, level: -3}, "Choir pad": {pos: [0, 11, -20], size: [16, 9, 6], shape: "Cloud", focus: 0, level: 4}, "Guitar": {pos: [1.9, 1.1, -1.5], size: s(.6), material: "Wood", body: .5, rot: yaw(-50), level: 1}, "Horn": {pos: [0, 3, -34], size: [1.6, 1.6, 3], shape: "Horn", focus: .85, level: 5}, "Bells": {pos: [0, 17, 6], size: s(2.4), shape: "Horn", material: "Steel", body: .4, rot: [-.7071, 0, 0, .7071], motion: "Swing", speed: .09, reach: 4, level: 9}, "Bowed glass": {pos: [-6, 7, 8], size: s(3), shape: "Ring", spin: .05, level: 9}
        }, p: [["Pillar", {pos: [-3.4, 3, -5.5], size: [1.5, 9, 1.5]}]]
    },
    "Rooms within rooms": {
        say: "a canyon with a chapel, a grotto and an iron chamber, each ringing its own way", space: "Canyon", softness: .45, answer: .6,
        o: {
            "Kick": {pos: [0, 1.1, -4], size: s(.8), material: "Skin", body: .3, level: 2}, "Snare": {pos: [-1.6, 1.4, -4.4], size: s(.45), level: 5}, "Hats": {pos: [1.6, 1.9, -4.2], size: s(.35), level: 5}, "Bass": {pos: [3, 1, -5], size: s(1), amp: true, drive: .3, level: -1, shovedBy: "Kick", shove: .3},
            "Choir pad": {pos: [-14, 3.5, -10], size: [4, 2, 1.5], shape: "Sheet", rot: yaw(50), level: 9}, "Hand drums": {pos: [13, 1.4, -8], size: s(1), material: "Wood", body: .3, rot: yaw(-58), level: 7}, "Horn": {pos: [1.5, 1.8, -21], size: [1, 1, 1.8], shape: "Horn", focus: .5, level: 8},
            "Guitar": {pos: [2.2, 1.3, -.8], size: s(.6), material: "Wood", body: .3, rot: yaw(-70), level: 0}, "Bells": {pos: [-14, 7, -11], size: s(1), motion: "Swing", speed: .08, reach: 1.2, level: 12}, "Bowed glass": {pos: [-4, 3, 6], size: s(1), shape: "Ring", rot: yaw(150), level: 9}
        }, p: [["Side chapel", {pos: [-14, 5, -10.5], size: [9, 10, 11], rot: yaw(53), open: .6}], ["Grotto", {pos: [13.5, 2.2, -8.5], size: [7, 4.4, 7], rot: yaw(-58), open: .55}], ["Iron chamber", {pos: [1, 2.5, -21.5], size: [6, 5, 7], rot: yaw(-3), open: .45}]]
    },
    "Echo works": {
        say: "a steel horn, a stone dome, a long pipe and an iron silo, each with a sound inside", space: "Open plain", softness: .6, answer: .3,
        o: {
            "Kick": {pos: [0, 1.1, -3.6], size: s(.8), material: "Skin", body: .3, level: 2}, "Snare": {pos: [-1.4, 1.3, -4], size: s(.45), level: 4}, "Hats": {pos: [1.4, 1.8, -3.8], size: s(.35), level: 4}, "Bass": {pos: [2.6, 1, -4.4], size: s(1), amp: true, drive: .3, level: -1, shovedBy: "Kick", shove: .3}, "Guitar": {pos: [-2, 1.3, -1.2], size: s(.6), material: "Wood", body: .3, rot: yaw(60), level: 0},
            "Horn": {pos: [-8, 3, -14.5], size: [.9, .9, 1.4], shape: "Horn", focus: .4, rot: yaw(26), level: 4}, "Choir pad": {pos: [10, 1.8, -9.5], size: s(1.6), rot: yaw(-46), level: 1}, "Hand drums": {pos: [-11, 1.4, -1], size: s(.8), material: "Wood", body: .3, rot: yaw(84), level: 5}, "Bells": {pos: [2, 6, -21], size: s(.8), level: 9}, "Bowed glass": {pos: [6, 2.4, 6], size: s(1), shape: "Ring", rot: yaw(-140), level: 6}
        }, p: [["Metal cone", {pos: [-6.6, 3, -11.7], size: [6, 6, 9], rot: yaw(27)}], ["Whisper dome", {pos: [10, 3.5, -9.5], size: [9, 7, 9], rot: yaw(-46), open: .5}], ["Steel pipe", {pos: [-9.5, 1.4, -.9], size: [2.8, 2.8, 13], rot: yaw(86)}], ["Silo", {pos: [2, 8, -21], size: [6, 16, 6], rot: yaw(-5), open: .5, baffles: .1}]]
    },
    "Holds up in stereo": {
        say: "every sound on a line of the placement guide, for a UHJ print", space: "Big studio", softness: .6, answer: .4, guide: true,
        o: {
            "Kick": {...on(0, 2.6, 1), size: s(.5), material: "Skin", body: .3, level: 2}, "Bass": {...on(0, 3.4, 1.9), size: s(.4), amp: true, drive: .3, level: -1, shovedBy: "Kick", shove: .3}, "Snare": {...on(0, 2.2, 1.6), size: s(.3), level: 3}, "Hats": {...on(27, 2.6, 1.7), size: s(.2), level: 4},
            "Horn": {...on(-27, 3.6, 1.6), size: s(.4), shape: "Horn", focus: .4, level: 1}, "Guitar": {...on(61.684, 2.6, 1.48), size: s(.35), material: "Wood", body: .3, level: 0}, "Hand drums": {...on(-61.684, 2.6, 1.48), size: s(.35), material: "Wood", body: .3, level: 0},
            "Bells": {...on(90, 2.8, 1.9), size: s(.3), level: 4}, "Bowed glass": {...on(-90, 2.8, 1.8), size: s(.4), shape: "Ring", level: 5}, "Choir pad": {...on(180, 5, 2.6), size: [5, 1.6, 1], shape: "Sheet", level: 3}
        }
    },
    "The machine": {
        say: "an iron tank with a fan, a revolving door and a swinging rock", space: "Iron tank", softness: .8, answer: .34,
        o: {
            "Kick": {pos: [0, 1.1, -2.8], size: s(.8), material: "Steel", body: .5, spring: .6, weight: .1, level: 3}, "Snare": {pos: [-1.6, 1.3, -2.2], size: [.8, .8, .2], shape: "Zigzag", folds: 7, run: .8, material: "Paper", body: .4, level: 6}, "Hats": {pos: [0, 2.6, -3.4], size: s(.3), texture: "Gravel", rough: .5, level: 7}, "Hand drums": {pos: [3, 1.2, .4], size: s(.8), material: "Stone", body: .7, rot: yaw(-95), level: 1},
            "Bass": {pos: [1.5, 1.5, -2.7], size: s(.26), amp: true, drive: .75, level: 5, texture: "Rust", rough: .4}, "Choir pad": {pos: [-3.2, 1.8, -1.4], size: [1.6, 2, .4], shape: "Sheet", rot: yaw(65), texture: "Liquid", rough: .4, level: 3}, "Guitar": {pos: [2.7, 1.5, -1.9], size: s(.6), shape: "Zigzag", folds: 9, run: .7, material: "Steel", body: .4, rot: yaw(-55), door: .35, level: 3}, "Horn": {pos: [0, 1.6, 3.2], size: [.8, .8, 1.3], shape: "Horn", focus: .9, spin: .4, rot: yaw(180), level: 0}, "Bells": {pos: [0, 3.4, 0], size: s(.5), shape: "Spiral", material: "Steel", motion: "Orbit", speed: .1, level: 7}, "Bowed glass": {pos: [-2.4, 2.4, 2.2], size: s(1.1), shape: "Ring", rot: yaw(130), level: 8}
        }, p: [["Great fan", {pos: [-1.9, 1.7, -.95], rot: yaw(62), size: [2, 2, .3]}], ["Revolving door", {pos: [1.6, 1.3, -1.3], size: [1.4, 2.3, 1.4]}], ["Boulder", {pos: [0, 1.5, 1.7], size: s(1), slide: 1.5, spin: .175}]]
    }
}
// ---- one song to play with, from an album its maker gave to the public domain. The others are still known by name, for sessions begun on them
const HOUSE = {"Kick": -22.7, "Snare": -35.4, "Hats": -37, "Hand drums": -18, "Bass": -16.3, "Choir pad": -16.6, "Guitar": -20.5, "Horn": -10.9, "Bells": -32.5, "Bowed glass": -32.6}
export const EVERY = {...BOOK, house: {title: "House band", by: "", say: "the old demo: ten parts played by openDAW's own instruments", bpm: 84, frames: Math.round(16 * 4 * 60 / 84 * 48000), tracks: DEMO.map(([name, file]) => ({name, file}))}}
export const SONGS = {hydrogen: BOOK.hydrogen}
export const songFrames = file => Object.values(EVERY).find(s => s.tracks.some(t => t.file === file)).frames
const LIFT = {hydrogen: 4, lithium: 3, caesium: 3, potassium: -2}
const renew = o => {const {id, name, color, track, clips, look, part, loud} = o; return newObject(name, {id, color, track, clips, look, ...(part ? {part, loud} : {})})}
// the song's own places: everything near enough its level on the record, whatever its distance
export const placeSong = (scene, key) => {
    const song = EVERY[key]; if (key === "house") {applySetup(scene, "The band in the room"); scene.space = "Open ground"; return}
    Object.assign(scene, {space: "Open ground", softness: .5, answer: .5, roomSize: 1, air: .15, props: []})
    for (const o of scene.objects) {
        const t = song.tracks.find(t => t.name === o.name), fresh = renew(o)
        if (t) {const [a, far, up, size] = t.at; Object.assign(fresh, on(a, far, up), {size: t.more.shape === "Sheet" ? [size * 1.6, size * .7, size * .25] : s(size), level: Math.round((20 * Math.log10(Math.hypot(far, up - 1.48) / 2) * .7 + (LIFT[key] ?? 0)) * 10) / 10}, structuredClone(t.more))} else {fan(fresh, 0, 1)}
        Object.assign(o, fresh)
    }
}
export const applySetup = (scene, name) => {
    // a sound from another song stands in for the player whose part it takes; two for one part stand side by side
    const setup = SETUPS[name], role = o => o.part ?? o.name, ids = new Map(scene.objects.map(o => [role(o), o.id])), unknown = scene.objects.filter(o => !setup.o[role(o)]), taken = new Map()
    scene.space = setup.space; scene.softness = setup.softness; scene.answer = setup.answer; scene.roomSize = 1; scene.air = .25
    for (const o of scene.objects) {
        const fresh = renew(o), put = setup.o[role(o)]
        if (put) {
            Object.assign(fresh, structuredClone(put)); fresh.shovedBy = put.shovedBy ? ids.get(put.shovedBy) ?? "" : ""
            if (o.part) {
                const again = taken.get(o.part) ?? 0, side = (again % 2 ? 1 : -1) * Math.ceil(again / 2) * (Math.max(fresh.size[0], .3) * .9 + .15), d = rotate(fresh.rot, side, 0, 0, [0, 0, 0]); taken.set(o.part, again + 1); fresh.pos = fresh.pos.map((v, k) => v + d[k])
                // the setups were balanced for the house band, so meet its loudness half way
                fresh.level = Math.round(Math.max(-14, Math.min(14, (put.level ?? 0) + (HOUSE[o.part] - o.loud) * .6)) * 10) / 10
            }
        } else {fan(fresh, unknown.indexOf(o), unknown.length)}
        Object.assign(o, fresh)
    }
    scene.props = (setup.p ?? []).map(([type, extra]) => newProp(type, structuredClone(extra)))
}
export const fan = (o, i, n) => {
    const a = n < 2 ? 0 : (i / (n - 1) - .5) * Math.min(4.6, .5 * n), r = 2.25
    o.pos = [Math.sin(a) * r, 1.25 + (i % 3) * .3, -Math.cos(a) * r]; o.rot = yaw(-a * 180 / Math.PI)
}
export const colorAt = i => PALETTE[i % PALETTE.length]
