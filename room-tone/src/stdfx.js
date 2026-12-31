// Standard effects, the ones every mixer reaches for, each done the way the room does everything: with a real thing.
// A doubled voice is a second singer a hand's width away; a gated reverb is a big room behind a door that slams after
// each hit; a flanger is a board sliding behind the sound. They stack: press several and each is laid over the others.
// `is` says what the effect is in an ordinary mixer, `how` what is done here to get it, `a` the moves (as in recipes.js).
import {layer, unlayer, bare} from "./recipes.js"

export const STANDARD = {
    Copies: {
        Doubling: {is: "the same part twice, a few milliseconds apart, so it sounds thicker", how: "a second copy stands a hand's width beside it, a hair later and a little quieter", a: {double: [.3, -1.5]}},
        Chorus: {is: "copies that drift slightly in time and pitch, so it shimmers", how: "two copies drift round it, never quite still", a: {double: [.3, -4], eq: {high: 2}}},
        "Choir of one": {is: "many voices from one, as an ensemble effect", how: "thirteen copies scattered round it, none alike", a: {troupe: {kind: "Golden scatter", loud: -5}}},
        "Backing pair": {is: "two softer copies tucked either side", how: "two copies stand back at the edges, the top taken off", a: {double: [.35, -4], ess: .5, eq: {high: -2}}}
    },
    Echoes: {
        Slapback: {is: "one quick echo, as on fifties records", how: "a wall a few metres behind throws it back once", a: {echo: {echo: .32, beat: .25, again: .05}}},
        "Echo across a valley": {is: "a long echo a beat behind", how: "a cliff face one beat away answers it", a: {cliff: 1}},
        "Tape echo": {is: "repeats that grow darker each time", how: "a wall that answers again and again, each answer through a blanket", a: {echo: {echo: .45, beat: .5, again: .45}, cover: 6000}}
    },
    Rooms: {
        "Gated reverb": {is: "a big reverb cut off short after each hit, as on eighties drums", how: "a big room behind a door that slams shut after each hit, the hit squeezed first", a: {door: .55, press: [["all", .75, .2]], eq: {high: 3}, wide: 2}},
        "Hall behind": {is: "a dry sound with a hall's tail", how: "the sound stays near; a concert hall stands behind it and answers", a: {troupe: {kind: "Concert hall", loud: -4}}}
    },
    Movement: {
        Flanger: {is: "a sweeping, jet-like comb", how: "a board slides slowly to and fro just behind the sound", a: {flange: [.1, .26]}},
        Phaser: {is: "a slower, softer sweep", how: "a board drifts behind it more slowly, a little pushed", a: {flange: [.06, .16], hot: .2}},
        "Rotary speaker": {is: "a whirling organ cabinet", how: "the sound itself whirls round on the spot", a: {rotary: 6.4}},
        "Auto-pan": {is: "the sound swinging from side to side", how: "it swings on a pendulum over four bars", a: {swing: 16}},
        Stutter: {is: "the sound chopped in time", how: "a fan turns in front of it, its blades in time with the song", a: {chop: .5}}
    },
    Tone: {
        Telephone: {is: "a voice down a phone line", how: "a small hole lets only the middle out, squeezed and pushed", a: {hole: 450, cover: 3200, press: [["all", .7, .4]], hot: .35}},
        "Old radio": {is: "a thin, warm, old wireless", how: "a hole and a blanket, a little driven", a: {hole: 350, cover: 3500, hot: .3}},
        Megaphone: {is: "a voice through a loudhailer", how: "a small amp, turned up, the bottom and top taken off", a: {hole: 500, cover: 4500, amp: [.14, .6]}},
        "Under water": {is: "dull and wavering", how: "blankets over it and the air made liquid", a: {cover: 700, texture: ["Liquid", .45]}},
        Distant: {is: "far away and soft", how: "blankets, and the rumble gone", a: {hole: 120, cover: 2500}}
    },
    Dirt: {
        Distortion: {is: "the sound broken up, gritty", how: "the air round it turned to gravel, held hard", a: {texture: ["Gravel", .5], press: [["all", .7, .4]]}},
        Overdrive: {is: "warm, pushed hard", how: "a small amp beside it, turned up", a: {amp: [.3, .45]}}
    }
}
const ALL = Object.fromEntries(Object.values(STANDARD).flatMap(g => Object.entries(g)))
export const specOf = name => ALL[name]?.a

// The rows of the Effects tab for one sound: every standard effect, grouped, any number on at once.
export const standardRows = (app, o) => {
    const on = new Set(o.layers ?? []), rows = [{t: "note", text: "Standard effects, each done with a real thing in the room. They stack: press as many as you like."}]
    for (const [group, list] of Object.entries(STANDARD)) {
        rows.push({t: "choice", many: 1, label: group, get: () => [...on].filter(n => list[n]), set: v => {
            app.mark(); if ((o.layers ?? []).includes(v)) {unlayer(app, o, v, specOf); app.say(`${v} off.`)} else {layer(app, o, v, list[v].a); app.say(`${v}: ${list[v].how}.`)} app.touch(true); app.paneStale = true
        }, opts: Object.entries(list).map(([v, x]) => ({v, name: v, say: `In a mixer: ${x.is}. Here: ${x.how}.`}))})
    }
    if (on.size) {rows.push({t: "read", label: "on", get: () => `On now: ${(o.layers ?? []).join(", ")}`}, {t: "buttons", opts: [{name: "Take them all off", do: () => {app.mark(); bare(app, o); app.touch(true); app.paneStale = true; app.say(`${o.name}: every effect off. Undo brings them back.`)}}]})}
    return rows
}
