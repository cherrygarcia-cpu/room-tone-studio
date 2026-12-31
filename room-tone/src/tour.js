// The tour of effects: one sound made here from nothing, then something done to it, stop after stop, from the effects
// every mixer knows to things only a room like this can do. Each stop says what you hear and how it is done, and has a
// Plain button to hear it without. Ending the tour puts your own session back; Keep this keeps the stop as it is.
import {layer} from "./recipes.js"
import {STANDARD} from "./stdfx.js"
import {split} from "./swarm.js"
import {PROPS, newProp, ground} from "./field.js"

const BPM = 120, BARS = 4, TAU = Math.PI * 2
const beat = 60 / BPM

// ---- sounds made from nothing, four bars long so they loop
const make = (sr, fill) => {const n = Math.round(beat * 4 * BARS * sr), x = new Float32Array(n); fill(x, sr, n); let m = 0; for (const v of x) {m = Math.max(m, Math.abs(v))} if (m > 0) {for (let i = 0; i < n; i++) {x[i] *= .7 / m}} return x}
// a two-pole resonator, for formants and drums
const reso = (f, q, sr) => {const w = TAU * f / sr, r = Math.exp(-w / (2 * q)), a1 = -2 * r * Math.cos(w), a2 = r * r; let y1 = 0, y2 = 0; return x => {const y = x - a1 * y1 - a2 * y2; y2 = y1; y1 = y; return y * (1 - r)}}
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1
const SOURCES = {
    // a sung "aah": a buzzing throat through the three resonances of an open mouth, with a little vibrato
    voice: (sr) => make(sr, (x, sr, n) => {
        const notes = [57, 60, 64, 62, 60, 57, 55, 57], f1 = reso(800, 6, sr), f2 = reso(1150, 8, sr), f3 = reso(2900, 10, sr); let ph = 0
        for (let i = 0; i < n; i++) {const t = i / sr, k = Math.floor(t / (beat * 2)) % notes.length, inNote = t % (beat * 2), hz = 440 * 2 ** ((notes[k] - 69) / 12) * (1 + .006 * Math.sin(TAU * 5.5 * t)), env = Math.min(1, inNote * 12) * Math.min(1, (beat * 2 - inNote) * 6)
            ph = (ph + hz / sr) % 1; const buzz = (ph < .4 ? ph / .4 : 1 - (ph - .4) / .6) - .5; x[i] = (f1(buzz) * 1 + f2(buzz) * .6 + f3(buzz) * .25) * env}
    }),
    // a drum kit: kick on one and three, snare on two and four, hats in eighths
    drums: (sr) => make(sr, (x, sr, n) => {
        for (let i = 0; i < n; i++) {const t = i / sr, b = t / beat, inBeat = (b % 1) * beat, inEighth = ((b * 2) % 1) * beat / 2, k = Math.floor(b) % 4
            let v = 0
            if (k === 0 || k === 2) {const f = 45 + 90 * Math.exp(-inBeat * 30); v += Math.sin(TAU * f * inBeat) * Math.exp(-inBeat * 7)}
            if (k === 1 || k === 3) {v += (rnd() * .7 + Math.sin(TAU * 190 * inBeat) * .5) * Math.exp(-inBeat * 16)}
            v += rnd() * .22 * Math.exp(-inEighth * 60) * (rnd() > 0 ? 1 : .8)
            x[i] = v}
    }),
    // a plucked string picking out a chord, one note to a beat
    pluck: (sr) => make(sr, (x, sr, n) => {
        const notes = [64, 67, 71, 74, 72, 67, 64, 59], per = Math.round(beat * sr / 2); let buf = null, at = 0
        for (let i = 0; i < n; i++) {if (i % per === 0) {const hz = 440 * 2 ** ((notes[(i / per) % notes.length] - 69) / 12); buf = new Float32Array(Math.max(2, Math.round(sr / hz))); for (let j = 0; j < buf.length; j++) {buf[j] = rnd()} at = 0}
            const j = at % buf.length, nx = (j + 1) % buf.length; const v = buf[j]; buf[j] = (buf[j] + buf[nx]) * .4985; at++; x[i] = v}
    }),
    // a slow chord of detuned saws, opening and closing
    pad: (sr) => make(sr, (x, sr, n) => {
        const chord = [48, 55, 60, 64, 67], ph = chord.flatMap(() => [0, 0]); let lp = 0
        for (let i = 0; i < n; i++) {const t = i / sr; let v = 0; chord.forEach((m, c) => {for (const d of [0, 1]) {const hz = 440 * 2 ** ((m - 69) / 12) * (d ? 1.004 : .996), k = c * 2 + d; ph[k] = (ph[k] + hz / sr) % 1; v += ph[k] * 2 - 1}})
            const cut = 600 + 1800 * (.5 + .5 * Math.sin(TAU * t / (beat * 8))), a = 1 - Math.exp(-TAU * cut / sr); lp += (v - lp) * a; x[i] = lp}
    }),
    // a round bass line
    bass: (sr) => make(sr, (x, sr, n) => {
        const notes = [36, 36, 43, 41], per = beat * 4; let ph = 0
        for (let i = 0; i < n; i++) {const t = i / sr, k = Math.floor(t / per) % notes.length, inN = t % (beat), hz = 440 * 2 ** ((notes[k] - 69) / 12); ph = (ph + hz / sr) % 1; x[i] = (Math.sin(TAU * ph) + .3 * (ph * 2 - 1)) * Math.min(1, inN * 40) * (.6 + .4 * Math.exp(-inN * 4))}
    })
}
const NAMES = {voice: "Voice", drums: "Drums", pluck: "Plucked string", pad: "Pad", bass: "Bass"}

// ---- the stops
const std = (group, name) => ({group: "Effects every mixer knows", title: name, src: STANDARD[group][name] && (group === "Rooms" && name === "Gated reverb" ? "drums" : group === "Tone" || group === "Copies" || name === "Slapback" || name === "Hall behind" ? "voice" : group === "Dirt" ? "bass" : name === "Rotary speaker" || name === "Phaser" || name === "Stutter" ? "pad" : name === "Flanger" ? "drums" : "pluck"),
    say: `In a mixer: ${STANDARD[group][name].is}. Here: ${STANDARD[group][name].how}.`, fx: (app, o) => layer(app, o, name, STANDARD[group][name].a)})
const thing = (title, src, type, say, more) => ({group: "Done with things in the room", title, src, say, fx: (app, o) => {app.select(o.id, true); app.addProp(type); const p = app.scene.props.at(-1); if (p && more) {more(p, o)}}})
const odd = (title, src, say, fx) => ({group: "Unusual", title, src, say, fx})
const here = (title, src, say, fx) => ({group: "Only here", title, src, say, fx})
const air = (type, form, pattern, more = {}) => (app, o) => {app.select(o.id, true); app.addProp(type); const p = app.scene.props.at(-1); if (p) {Object.assign(p, {form, pattern, spin: form === "Blowing" ? (more.wind ?? .6) : 0, wind: more.wind ?? .6, scatter: more.scatter ?? .5}); p.pos = [...o.pos]; p.size = more.size ?? [3, 2.6, 3]}}

export const STOPS = [
    std("Copies", "Doubling"), std("Copies", "Chorus"), std("Copies", "Choir of one"), std("Echoes", "Slapback"), std("Echoes", "Echo across a valley"), std("Echoes", "Tape echo"),
    std("Rooms", "Gated reverb"), std("Rooms", "Hall behind"), std("Movement", "Flanger"), std("Movement", "Phaser"), std("Movement", "Rotary speaker"), std("Movement", "Auto-pan"),
    std("Movement", "Stutter"), std("Tone", "Telephone"), std("Tone", "Old radio"), std("Tone", "Megaphone"), std("Tone", "Under water"), std("Tone", "Distant"), std("Dirt", "Distortion"), std("Dirt", "Overdrive"),
    thing("A reflector throws it", "voice", "Reflector", "A hard, curved dish beside the voice throws a second copy of it at you from where the dish stands: an echo you can aim."),
    thing("A speaking tube", "voice", "Speaking tube", "The voice is far off, but one mouth of a brass tube is beside it and the other beside you: it arrives close, thin and brassy, from the wrong place."),
    thing("A cloud that swallows it", "pad", "Hush", "A soft cloud stands round the pad. The deeper the sound sits in it, the quieter it is, and the highs go first."),
    thing("A whispering dome", "pluck", "Whisper dome", "A round stone shell gathers every echo back to its middle, so the string rings on long after it is picked."),
    thing("A horn as big as a house", "voice", "Metal cone", "The voice sings into a steel horn, which throws it forward, louder and brighter, with the horn's own long ring."),
    thing("A curtain in front", "drums", "Curtain", "A heavy curtain between you and the drums soaks up their top: the same as a low pass, but you can see it and walk round it."),
    thing("A tiled passage", "drums", "Tiled passage", "The drums stand in a long, hard, tiled corridor: a bright, slappy tail that rings along its length."),
    thing("A cliff answers", "pluck", "Cliff face", "A cliff far behind the string answers every note, a beat later, from where it stands."),
    odd("Sand blowing round it", "drums", "Sand swirls round the drums in the wind. Each grain throws back a little of the top, so what comes back is a shimmering hiss that moves with the wind, and what passes is duller.", air("Sand", "Blowing", "Swirl", {wind: 1})),
    odd("A ring of glass dust", "pluck", "A still ring of glass dust hangs round the string: hard little mirrors that glint the highs back from all round.", air("Glass dust", "Hanging", "Ring", {scatter: .2})),
    odd("Snow falling on it", "voice", "Snow falls through the space round the voice. It soaks up the top and gives almost nothing back: the hush of a snowfall.", air("Snow", "Blowing", "Falling", {wind: .5, size: [4, 3, 4]})),
    odd("A fan chops it", "pad", "A great fan turns in front of the pad. Each blade shadows the sound as it passes, so it pulses with the turning.", (app, o) => {app.select(o.id, true); app.addProp("Great fan")}),
    odd("A revolving door", "voice", "The voice is behind a revolving door. As the door turns it opens and shuts the way through, so the voice comes and goes.", (app, o) => {app.select(o.id, true); app.addProp("Revolving door")}),
    odd("A swinging boulder", "pluck", "A boulder swings through the path between you and the string, shadowing it each time it passes.", (app, o) => {app.select(o.id, true); app.addProp("Boulder")}),
    odd("Behind a waterfall", "voice", "A veil of falling water hangs in front of the voice: a hissing curtain that thins and wets it.", (app, o) => {app.select(o.id, true); app.addProp("Waterfall")}),
    here("Every pitch in its own place", "pad", "The pad is split into specks, and each speck carries its own slice of pitch and holds its own place round you: the chord is spread out in space, note by note.", (app, o) => {split(o); o.size = [4, 3, 4]}),
    here("Specks that burst on every hit", "drums", "The drums are a cloud of specks thrown out on every loud hit, settling back between them.", (app, o) => {split(o); o.size = [2.4, 2, 2.4]; if (o.swarm) {o.swarm.burst = .8}}),
    here("A sound that circles you", "pluck", "The string flies round you in a slow circle. Close your eyes: the circle is carried in the print too.", (app, o) => {Object.assign(o, {motion: "Orbit", reach: 3, speed: .12})}),
    here("A sound behind you", "voice", "The voice stands behind you. In UHJ stereo it is carried by the two speakers being out of step, so it stays behind, not just to one side.", (app, o) => {o.pos = [0, 1.6, 3.2]}),
    here("A sound under the floor", "bass", "The bass is down below the see-through floor, rising up through it. Low notes from under you feel like a room's foundations.", (app, o) => {o.pos = [0, Math.max(ground.y + 1, -6), -2]}),
    here("A sound as big as a mountain", "pad", "The pad is made enormous: it comes from everywhere at once, the whole sky singing it.", (app, o) => {o.size = [60, 30, 60]}),
    here("A moth that never flies the same way twice", "voice", "The voice wanders round you like a moth, never the same path twice.", (app, o) => {Object.assign(o, {motion: "Wander", reach: 2.4, speed: .2})})
]

export function installTour(app) {
    const card = document.createElement("section"); card.id = "tourcard"; card.setAttribute("aria-label", "The tour of effects"); card.setAttribute("role", "dialog"); card.hidden = true
    card.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:40;width:min(620px,92vw);padding:12px 16px;border-radius:10px;background:#121618f2;color:#ece6d4;box-shadow:0 8px 30px #000a;font:14px 'Barlow Semi Condensed',system-ui"
    document.body.append(card)
    let at = 0, before = null, plain = false
    const sr = () => app.sound?.context?.sampleRate ?? 48000, made = new Map()
    const source = key => {if (!made.has(key)) {made.set(key, SOURCES[key](sr()))} return made.get(key)}
    const play = on => (app.playHere ?? app.play.bind(app))(on)
    const show = () => {
        const S = STOPS[at]; app.touring = true
        app.scene.objects = []; app.scene.props = []; app.selectedId = null
        if (app.scene.space !== "Open ground") {app.setSpace("Open ground")}
        const o = app.addSound(NAMES[S.src], [source(S.src)], {pos: [0, 1.6, -3], size: [.6, .6, .6]})
        if (!plain) {try {S.fx(app, o)} catch (e) {app.say(`That stop did not work: ${e.message}`)}}
        const pane = document.getElementById("pane"); if (pane) {pane.hidden = true}
        app.select(o.id, true); app.scene.loop = null; app.toggleLoop?.(true); app.edited?.(); app.touch(true)
        app.seek(0); play(true)
        card.innerHTML = ""
        const head = document.createElement("div"); head.style.cssText = "display:flex;justify-content:space-between;color:#ffc766;font:700 12px 'Barlow Semi Condensed',system-ui;letter-spacing:.06em;text-transform:uppercase"; head.innerHTML = `<span>${S.group}</span><span>${at + 1} of ${STOPS.length}</span>`
        const h = document.createElement("h3"); h.textContent = S.title; h.style.cssText = "margin:4px 0 6px;font:700 20px 'Barlow Semi Condensed',system-ui"
        const p = document.createElement("p"); p.textContent = plain ? `Plain: the ${NAMES[S.src].toLowerCase()} with nothing done to it. Press With it to hear the difference.` : S.say; p.style.margin = "0 0 10px"
        const row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;flex-wrap:wrap"
        const btn = (text, run, title = "") => {const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.title = title; b.onclick = run; row.append(b); return b}
        btn("Back", () => {at = (at + STOPS.length - 1) % STOPS.length; plain = false; show()})
        btn(plain ? "With it" : "Plain", () => {plain = !plain; show()}, "hear the same sound with nothing done to it")
        btn("Next", () => {at = (at + 1) % STOPS.length; plain = false; show()})
        btn("Keep this", () => {card.hidden = true; app.touring = false; before = null; app.say("Kept. It is yours to change now; Undo goes back.")}, "end the tour and keep this stop as your session")
        btn("End the tour", end, "put your own session back")
        const x = document.createElement("button"); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "End the tour"); x.style.cssText = "position:absolute;top:8px;right:10px;width:26px;height:26px;padding:0;font-size:17px;line-height:1"; x.onclick = end
        head.style.paddingRight = "34px"; card.append(x, head, h, p, row); card.hidden = false
    }
    const start = (i = 0) => {if (!before) {app.mark?.(); before = structuredClone(app.scene)} at = Math.max(0, Math.min(STOPS.length - 1, i)); plain = false; show()}
    const end = () => {
        card.hidden = true; app.touring = false; play(false)
        if (before) {app.scene = before; before = null; app.selectedId = null; app.changeSpace?.(); app.edited?.(); app.touch(true); app.paneStale = true; app.say("Your session is back.")}
    }
    addEventListener("keydown", e => {if (!card.hidden && e.code === "Escape") {e.stopImmediatePropagation(); end()}}, true)
    return {start, end, get on() {return !card.hidden}}
}
