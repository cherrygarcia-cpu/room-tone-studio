// The tour of effects: one sound made here from nothing, then something done to it, stop after stop, from the effects
// every mixer knows to things only a room like this can do. Each stop says what you hear and how it is done, and has a
// Plain button to hear it without. Ending the tour puts your own session back; Keep this keeps the stop as it is.
import {layer} from "./recipes.js"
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

// ---- the stops. Each says what the effect is, what to listen for, and every part of the room used to make it; the amounts
// are turned up well past what a mix would use, so each one is plain to hear. Plain plays the same sound with none of it.
// fx(app, o) does it; a stop may also move the whole mix to another place (space).
const L = (name, a) => (app, o) => layer(app, o, name, a)
const S = (group, title, src, is, listen, parts, a, more = {}) => ({group, title, src, is, listen, parts, fx: L(title, a), ...more})
const T = "Effects every mixer knows"
const prop = (type, set) => (app, o) => {app.select(o.id, true); app.addProp(type); const p = app.scene.props.at(-1); if (p && set) {set(p, o)}}
const air = (type, form, pattern, more = {}) => prop(type, (p, o) => {Object.assign(p, {form, pattern, spin: form === "Blowing" ? (more.wind ?? .6) : 0, wind: more.wind ?? .6, scatter: more.scatter ?? .5, density: more.density ?? .9}); p.pos = [...o.pos]; p.size = more.size ?? [3, 2.6, 3]})

const DAW = {"Doubling: a tight pop double": "record the part twice, or copy the track and delay the copy by 10 to 30 milliseconds, at the same level","Doubling: a wide rock double": "record the part twice and pan the takes hard left and hard right","Chorus: an eighties shimmer": "a chorus plug-in: copies delayed 10 to 25 ms with their delay slowly wobbling, mixed in","Ensemble: one voice becomes a choir": "many takes, or a stack of copies, each delayed and detuned a little differently and spread across the stereo field","Slapback: rockabilly vocal": "a delay of about 80 to 120 ms, one repeat, little feedback, its low end cut","Dub echo: repeats that fade into the dark": "a delay timed to the beat with high feedback, a low pass filter inside the feedback loop","Canyon echo": "a long delay of a beat or more, one or two clear repeats","Gated reverb: the eighties drum": "a big reverb on the drums with a noise gate after it that cuts the tail off short, the drums compressed hard","Cathedral reverb": "a large hall or church reverb with a decay of four seconds or more","Small room: a tiled bathroom": "a short, bright room reverb, under a second","Flanger: the jet": "a flanger: a copy delayed by 1 to 10 ms, the delay swept, with feedback","Phaser: a slow seventies sweep": "a phaser: notches swept slowly up and down the spectrum","Rotary speaker, fast": "a rotary speaker plug-in at its fast speed: tremolo, vibrato and panning together","Rotary speaker, slow": "the same plug-in at its slow speed","Tremolo": "a tremolo: the volume pulsed by an oscillator synced to the tempo","Auto-pan": "an auto-panner: the pan swept left to right by an oscillator synced to the tempo","Telephone": "a band pass filter around 400 Hz to 3 kHz, compression and a little distortion","Old radio": "a narrow band pass, saturation and a touch of noise","Megaphone": "a band pass with a strong resonant peak, and hard distortion","Under water": "a very low low pass filter with a slow chorus","Far away": "turned down, a low pass filter, and more reverb than dry sound","Low cut": "a high pass filter, here around 400 Hz","Distortion: fuzz on the bass": "a fuzz or distortion plug-in, driven hard, often with compression","Overdrive: a pushed amp": "an amp simulator or overdrive plug-in with its gain up","A huge amp": "an amp simulator with a big cabinet (four twelves or bigger), gain low","A small amp turned up": "an amp simulator with a small cabinet, gain and volume all the way up","A drive pedal into the amp": "an overdrive or distortion plug-in placed before the amp simulator","An echo pedal after the amp": "a delay plug-in placed after the amp simulator, timed to the beat","A watery guitar": "a chorus or vibrato plug-in on a clean guitar, sometimes with a little reverb","A reflector throws it": "a single early reflection: a short delay panned to where the reflector is","A speaking tube": "a band pass filter, a short metallic resonance, and the sound panned and placed near the listener","A cloud that swallows it": "the volume and the top turned down together, as with distance","A whispering dome": "a long, smooth reverb with a strong build of echoes","A horn as big as a house": "a resonant filter and a long metallic reverb","A curtain in front": "a low pass filter","A tiled passage": "a bright, long, narrow reverb","A cliff answers": "a delay of about a beat, panned behind the sound","Sand blowing round it": "there is no single plug-in: a high shelf cut, plus filtered noise moving round the sound","A ring of glass dust": "a bright, short, sparkling reverb, or shimmer","Snow falling on it": "a gentle low pass and less reverb","A fan chops it": "a tremolo or gate pattern synced to the tempo","A revolving door": "a slow tremolo with a low pass that opens and closes with it","A swinging boulder": "a slow volume and filter sweep","Behind a waterfall": "a low pass and a layer of filtered noise","Every pitch in its own place": "not possible with ordinary panning: it would need each note split onto its own track and panned","Specks that burst on every hit": "a granular plug-in, roughly; spreading in space by loudness is not possible with panning","A sound that circles you": "panning can only sweep left to right; circling behind you needs surround or binaural","A sound behind you": "in two speakers it cannot be done with panning; UHJ does it by the phase between the speakers","A sound under the floor": "not possible in ordinary stereo","A sound as big as a mountain": "a stereo widener and lots of reverb come close, but not from everywhere at once","A moth that never flies the same way twice": "random panning automation, left to right only"}

export const STOPS = [
    // copies
    S(T, "Doubling: a tight pop double", "voice", "the same part sung twice, laid exactly together, so one voice sounds fuller and smoother", "the voice gets thicker and the wobbles of each take blur together", ["A copy of the voice standing just to each side of it", "Each copy as loud as the voice itself"], {double: [.25, 0]}),
    S(T, "Doubling: a wide rock double", "pluck", "two takes of a part, one hard left and one hard right, the classic wall of guitars", "the string is now in both of your ears at once, wide and big", ["Two copies of the string, pushed out wide to each side", "The copies a touch quieter, so the middle stays"], {double: [.9, -1], wide: 1.6}),
    S(T, "Chorus: an eighties shimmer", "pluck", "copies that drift slightly in time and pitch, so the sound shimmers and swims", "a watery, glassy shine on every note", ["Two copies of the string drifting round it", "A little more top, so the shimmer shows"], {double: [.45, -1], eq: {high: 4}}),
    S(T, "Ensemble: one voice becomes a choir", "voice", "many copies of one voice, each a little different in place and time, like a section", "it stops being one singer and becomes a crowd", ["Thirteen copies of the voice scattered round the room, no two alike"], {troupe: {kind: "Golden scatter", loud: 0}}),
    // echoes
    S(T, "Slapback: rockabilly vocal", "voice", "one quick, bright echo just after the sound, as on fifties records", "a clap of the voice coming straight back, once", ["A wall a few metres behind that throws the voice back once", "The low end thinned, so the echo stays bright"], {hole: 150, echo: {echo: .75, beat: .22, again: .05}}),
    S(T, "Dub echo: repeats that fade into the dark", "drums", "long echoes that come back again and again, each darker than the last", "the snare echoing on and on, sinking as it goes", ["A wall that answers on the off-beat, again and again", "A blanket over each answer, so every repeat is duller"], {echo: {echo: .85, beat: .75, again: .7}, cover: 2500}),
    S(T, "Canyon echo", "pluck", "an echo from far away: the whole phrase coming back a beat later", "every note answered from behind, clearly, a beat late", ["A cliff face a long way off, one beat away by the time sound gets there and back"], {cliff: 1}),
    // rooms
    S(T, "Gated reverb: the eighties drum", "drums", "a huge reverb on the drums that is cut off dead after each hit", "the snare explodes into a big room, then stops short", ["A big room round the drums", "A heavy door that slams shut after every hit", "The hits squeezed and the top lifted, so the room is loud"], {door: .9, press: [["all", .85, .15]], eq: {high: 4}, wide: 2.6}),
    S(T, "Cathedral reverb", "voice", "the voice in a vast stone space, ringing for seconds", "every word hangs in the air long after it is sung", ["The whole mix moved into a cathedral", "A concert hall of copies behind the voice"], {troupe: {kind: "Concert hall", loud: 0}}, {space: "Cathedral"}),
    S(T, "Small room: a tiled bathroom", "voice", "a short, bright, close reverb", "a quick, hard ring right round the voice", ["The whole mix moved into a tiled stairwell"], {}, {space: "Tiled stairwell"}),
    // movement
    S(T, "Flanger: the jet", "drums", "a sweeping comb that sounds like a jet flying past", "a whoosh rising and falling through the whole kit", ["A hard board sliding to and fro just behind the drums, its echo combing the sound"], {flange: [.12, .5]}),
    S(T, "Phaser: a slow seventies sweep", "pad", "a gentler, slower swirl", "the chord seems to turn slowly, hollow then full", ["A board drifting slowly behind the pad", "The pad pushed a little, for warmth"], {flange: [.05, .3], hot: .3}),
    S(T, "Rotary speaker, fast", "pad", "an organ speaker spinning fast", "a fast, wobbling whirl of pitch and loudness", ["The pad itself whirling round on the spot, quickly"], {rotary: 7}),
    S(T, "Rotary speaker, slow", "pad", "the same speaker, slowed to a lazy turn", "a slow, deep swirl, like the room breathing", ["The pad whirling round on the spot, slowly"], {rotary: 1.2}),
    S(T, "Tremolo", "pluck", "the loudness pulsing up and down in time", "the string throbbing on every eighth note", ["A great fan in front of the string, its blades shadowing it in time with the song"], {chop: .5}),
    S(T, "Auto-pan", "pad", "the sound swinging from ear to ear", "the chord sweeping left and right, once a bar", ["The pad on a pendulum, swinging across the front of you over the number of bars you set (one here)"], {swing: 4}),
    // tone
    S(T, "Telephone", "voice", "only the middle of the voice, as down a phone line", "thin and boxy, no bottom and no top", ["A small hole that lets only the middle of the voice out", "A blanket over the top", "The voice squeezed and pushed"], {hole: 600, cover: 2800, press: [["all", .8, .4]], hot: .5}),
    S(T, "Old radio", "voice", "a thin, warm, old wireless", "a narrow, slightly crunchy voice from far off", ["A hole and a blanket", "The voice driven a little hot"], {hole: 400, cover: 3000, hot: .5}),
    S(T, "Megaphone", "voice", "a voice through a loudhailer", "loud, harsh and honking", ["A small amplifier turned up hard", "The bottom and the top taken off"], {hole: 550, cover: 4000, amp: [.14, .85]}),
    S(T, "Under water", "pad", "dull and wavering, as heard through water", "the chord muffled to a murmur, wobbling", ["Thick blankets over it", "The air round it made liquid"], {cover: 450, texture: ["Liquid", .7]}),
    S(T, "Far away", "voice", "the sound pushed into the distance", "smaller, softer and duller, as if across a field", ["Blankets over the top", "The rumble taken away"], {hole: 160, cover: 1800}),
    S(T, "Low cut", "bass", "everything below a point taken away", "the bass goes thin: only its edge is left", ["A porthole too small for the long low waves to squeeze through"], {hole: 400}),
    // dirt
    S(T, "Distortion: fuzz on the bass", "bass", "the sound broken up hard, gritty and buzzing", "the bass turns into a growl", ["The air round the bass turned to gravel, held hard", "Its loud parts squeezed so the grit never lets go"], {texture: ["Gravel", .9], press: [["all", .85, .4]]}),
    S(T, "Overdrive: a pushed amp", "pluck", "a warm amp turned up until it breaks up", "the string goes thick and crunchy on every pick", ["A small amplifier beside the string, turned up"], {amp: [.3, .85]}),
    // building a tone, as you would with real gear
    S("Building a tone", "A huge amp", "pluck", "a guitar through an enormous cabinet: big, deep and full", "the string grows a deep, round body it did not have", ["The string played through an amplifier the size of a wardrobe, barely pushed"], {amp: [2.4, .2]}),
    S("Building a tone", "A small amp turned up", "pluck", "a little practice amp cranked until it breaks up", "a raw, bright, crunchy edge on every note", ["A tiny amplifier, turned all the way up"], {amp: [.18, .95]}),
    S("Building a tone", "A drive pedal into the amp", "pluck", "a dirt pedal in front of an amp: gain stacked on gain", "the crunch turns into a thick, singing sustain", ["Gravel in the air round the string: the pedal's grit", "Then a medium amp, pushed"], {texture: ["Gravel", .55], amp: [.6, .7]}),
    S("Building a tone", "An echo pedal after the amp", "pluck", "a pushed amp with a delay pedal after it, as on stage", "each crunchy note echoed back on the off-beat", ["A medium amp, pushed", "A wall behind that answers on the off-beat, a few times"], {amp: [.6, .6], echo: {echo: .6, beat: .75, again: .45}}),
    S("Building a tone", "A watery guitar", "pluck", "the clean, swimming chorus-and-vibrato guitar sound", "notes that wobble and shimmer, as if heard under a moving surface", ["The air round the string made liquid", "Two copies drifting beside it", "A little more top, so the water glints"], {texture: ["Liquid", .65], double: [.4, -2], eq: {high: 3}}),
    {group: "Building a tone", title: "Through moving water", src: "pluck", is: "a sound passed through a body of water with a current running", listen: "the string goes deep and muffled, and its echo ripples with the current", parts: ["A body of water round the string", "A swirling current running through it"], fx: air("Water", "Blowing", "Swirl", {wind: 1.2, density: 1, scatter: .3}), daw: "a low pass filter very low (around 500 Hz), a chorus or vibrato for the wobble, and a short, dark reverb"},
    {group: "Building a tone", title: "Bubbles rising through it", src: "voice", is: "a voice through rising bubbles", listen: "a glassy, bubbling shimmer on top of a muffled voice", parts: ["Bubbles rising round the voice: each throws back a little of the top"], fx: air("Bubbles", "Blowing", "Rising", {wind: .9, density: 1}), daw: "a band pass, a fast, shallow vibrato and a sparkly, short reverb"},
    // done with things
    {group: "Done with things in the room", title: "A reflector throws it", src: "voice", is: "an echo you can aim, like a mirror for sound", listen: "a second copy of the voice coming from where the dish is", parts: ["A hard, curved dish beside the voice"], fx: prop("Reflector")},
    {group: "Done with things in the room", title: "A speaking tube", src: "voice", is: "sound carried far through a pipe", listen: "the voice arriving close to you, thin and brassy, though it is far off", parts: ["A brass tube with one mouth by the voice and one by you"], fx: prop("Speaking tube")},
    {group: "Done with things in the room", title: "A cloud that swallows it", src: "pad", is: "a soft cloud that soaks sound up", listen: "the chord sinking into quiet, the top going first", parts: ["A cloud standing round the pad: the deeper inside, the quieter"], fx: prop("Hush")},
    {group: "Done with things in the room", title: "A whispering dome", src: "pluck", is: "a round stone shell that gathers every echo back", listen: "the string ringing on long after each note", parts: ["A stone dome round the string"], fx: prop("Whisper dome")},
    {group: "Done with things in the room", title: "A horn as big as a house", src: "voice", is: "a giant horn that throws sound forward", listen: "louder, brighter, with a long metal ring", parts: ["A steel horn the voice sings into"], fx: prop("Metal cone")},
    {group: "Done with things in the room", title: "A curtain in front", src: "drums", is: "a low pass you can see and walk round", listen: "the cymbals and the snap of the snare soaked away", parts: ["A heavy curtain between you and the drums"], fx: prop("Curtain")},
    {group: "Done with things in the room", title: "A tiled passage", src: "drums", is: "a long, hard, tiled corridor", listen: "a bright, slappy tail running along it", parts: ["A tiled passage round the drums"], fx: prop("Tiled passage")},
    {group: "Done with things in the room", title: "A cliff answers", src: "pluck", is: "a mountain echo", listen: "every note answered, a beat later, from behind the string", parts: ["A cliff face far behind the string"], fx: prop("Cliff face")},
    // unusual
    {group: "Unusual", title: "Sand blowing round it", src: "drums", is: "a sound inside a sandstorm", listen: "a dry, shimmering hiss round the cymbals that moves with the wind, and duller drums", parts: ["A swirl of sand round the drums: each grain catches the top"], fx: air("Sand", "Blowing", "Swirl", {wind: 1.4, density: 1, scatter: .2})},
    {group: "Unusual", title: "A ring of glass dust", src: "pluck", is: "a halo of tiny mirrors", listen: "a glinting sparkle thrown back from all round the string", parts: ["A still ring of glass dust hanging round the string"], fx: air("Glass dust", "Hanging", "Ring", {scatter: .1, density: 1})},
    {group: "Unusual", title: "Snow falling on it", src: "voice", is: "the hush of a snowfall", listen: "the top of the voice soaked away, almost nothing coming back", parts: ["Snow falling all round the voice"], fx: air("Snow", "Blowing", "Falling", {wind: .5, size: [4, 3, 4], density: 1})},
    {group: "Unusual", title: "A fan chops it", src: "pad", is: "a helicopter chop", listen: "the chord pulsing as each blade passes", parts: ["A great fan turning in front of the pad"], fx: prop("Great fan")},
    {group: "Unusual", title: "A revolving door", src: "voice", is: "a sound that comes and goes", listen: "the voice opening and shutting as the door turns", parts: ["A revolving door between you and the voice"], fx: prop("Revolving door")},
    {group: "Unusual", title: "A swinging boulder", src: "pluck", is: "a shadow that swings through the sound", listen: "the string dimming each time the boulder passes", parts: ["A boulder on a swing between you and the string"], fx: prop("Boulder")},
    {group: "Unusual", title: "Behind a waterfall", src: "voice", is: "a voice through falling water", listen: "a hissing, wet veil over the words", parts: ["A waterfall hanging in front of the voice"], fx: prop("Waterfall")},
    // only here
    {group: "Only here", title: "Every pitch in its own place", src: "pad", is: "a chord taken apart in space", listen: "each note of the chord coming from its own place round you", parts: ["The pad split into specks, each carrying its own slice of pitch"], fx: (app, o) => {split(o); o.size = [5, 3, 5]}},
    {group: "Only here", title: "Specks that burst on every hit", src: "drums", is: "drums that explode outwards", listen: "every hit thrown out round you, settling back between them", parts: ["The drums split into specks", "A burst on every loud hit"], fx: (app, o) => {split(o); o.size = [2.4, 2, 2.4]; if (o.swarm) {o.swarm.burst = 1}}},
    {group: "Only here", title: "A sound that circles you", src: "pluck", is: "a sound flying round your head", listen: "the string going all the way round you; it is carried in the print too", parts: ["The string set to circle you"], fx: (app, o) => {Object.assign(o, {motion: "Orbit", reach: 3, speed: .2})}},
    {group: "Only here", title: "A sound behind you", src: "voice", is: "a voice from behind", listen: "it stays behind you, not just to one side, even in UHJ stereo", parts: ["The voice placed behind you"], fx: (app, o) => {o.pos = [0, 1.6, 3.2]}},
    {group: "Only here", title: "A sound under the floor", src: "bass", is: "a bass from below", listen: "the low notes rising up through the floor", parts: ["The bass placed under the see-through floor"], fx: (app, o) => {o.pos = [0, Math.max(ground.y + 1, -6), -2]}},
    {group: "Only here", title: "A sound as big as a mountain", src: "pad", is: "a sound that comes from everywhere", listen: "the whole sky singing the chord", parts: ["The pad made sixty metres wide"], fx: (app, o) => {o.size = [60, 30, 60]}},
    {group: "Only here", title: "A moth that never flies the same way twice", src: "voice", is: "a voice wandering round you", listen: "it never takes the same path twice", parts: ["The voice set to wander like a moth"], fx: (app, o) => {Object.assign(o, {motion: "Wander", reach: 2.4, speed: .25})}}
]
for (const st of STOPS) {st.daw ??= DAW[st.title]}

export function installTour(app) {
    const card = document.createElement("section"); card.id = "tourcard"; card.setAttribute("aria-label", "The tour of effects"); card.setAttribute("role", "dialog"); card.hidden = true
    card.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:40;width:min(620px,92vw);padding:12px 16px;border-radius:10px;background:#121618f2;color:#ece6d4;box-shadow:0 8px 30px #000a;font:14px 'Barlow Semi Condensed',system-ui"
    document.body.append(card)
    let at = 0, before = null, plain = false, auto = false, timer = null
    const PLAIN_S = 4, WITH_S = 8
    const next = () => {clearTimeout(timer); if (!auto) {return} if (plain) {plain = false; show(); timer = setTimeout(next, WITH_S * 1000)} else if (at + 1 < STOPS.length) {at++; plain = true; show(); timer = setTimeout(next, PLAIN_S * 1000)} else {auto = false; show(); app.say("That is the whole tour.")}}
    const sr = () => app.sound?.context?.sampleRate ?? 48000, made = new Map()
    const source = key => {if (!made.has(key)) {made.set(key, SOURCES[key](sr()))} return made.get(key)}
    const play = on => (app.playHere ?? app.play.bind(app))(on)
    const show = () => {
        const S = STOPS[at]; app.touring = true
        app.scene.objects = []; app.scene.props = []; app.selectedId = null
        if (app.scene.space !== (plain ? "Open ground" : S.space ?? "Open ground")) {app.setSpace(plain ? "Open ground" : S.space ?? "Open ground")}
        const o = app.addSound(NAMES[S.src], [source(S.src)], {pos: [0, 1.6, -3], size: [.6, .6, .6]})
        if (!plain) {try {S.fx(app, o)} catch (e) {app.say(`That stop did not work: ${e.message}`)}}
        const pane = document.getElementById("pane"); if (pane) {pane.hidden = true}
        app.select(o.id, true); app.scene.loop = null; app.toggleLoop?.(true); app.edited?.(); app.touch(true)
        app.seek(0); play(true)
        card.innerHTML = ""
        const head = document.createElement("div"); head.style.cssText = "display:flex;justify-content:space-between;color:#ffc766;font:700 12px 'Barlow Semi Condensed',system-ui;letter-spacing:.06em;text-transform:uppercase"; head.innerHTML = `<span>${S.group}</span><span>${at + 1} of ${STOPS.length}</span>`
        const h = document.createElement("h3"); h.textContent = S.title; h.style.cssText = "margin:4px 0 6px;font:700 20px 'Barlow Semi Condensed',system-ui"
        const p = document.createElement("div"); p.style.margin = "0 0 10px"
        if (plain) {p.textContent = `Plain: the ${NAMES[S.src].toLowerCase()} with nothing done to it. Press With it to hear the difference.`}
        else {
            const line = (k, v) => {const d = document.createElement("p"); d.style.margin = "2px 0"; const b = document.createElement("b"); b.textContent = k + " "; b.style.color = "#ffc766"; d.append(b, v); return d}
            p.append(line("What it is:", S.is[0].toUpperCase() + S.is.slice(1) + "."), line("Listen for:", S.listen[0].toUpperCase() + S.listen.slice(1) + "."))
            if (S.daw) {p.append(line("In an ordinary two-speaker mix:", S.daw[0].toUpperCase() + S.daw.slice(1) + "."))}
            const ul = document.createElement("ul"); ul.style.cssText = "margin:4px 0 0;padding-left:18px"; const cap = document.createElement("p"); cap.style.margin = "6px 0 0"; const b = document.createElement("b"); b.textContent = "Done with:"; b.style.color = "#ffc766"; cap.append(b)
            for (const part of S.parts) {const li = document.createElement("li"); li.textContent = part; ul.append(li)}
            const pal = document.createElement("p"); pal.style.cssText = "margin:6px 0 0;opacity:.8"; pal.textContent = "Each part is in the palette (Keep this, then click the sound) to take away or open."
            p.append(cap, ul, pal)
        }
        const row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;flex-wrap:wrap"
        const btn = (text, run, title = "") => {const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.title = title; b.onclick = run; row.append(b); return b}
        if (auto) {const h2 = document.createElement("p"); h2.style.cssText = "margin:0 0 8px;color:#9fd4a8;font-weight:600"; h2.textContent = plain ? "Playing by itself: first plain…" : "Playing by itself: now with it."; p.prepend(h2)}
        btn(auto ? "Pause" : "Play by itself", () => {auto = !auto; clearTimeout(timer); if (auto) {plain = true; show(); timer = setTimeout(next, PLAIN_S * 1000)} else {show()}}, "plays each stop plain, then with it, and goes on to the next")
        btn("Back", () => {auto = false; clearTimeout(timer); at = (at + STOPS.length - 1) % STOPS.length; plain = false; show()})
        btn(plain ? "With it" : "Plain", () => {plain = !plain; show()}, "hear the same sound with nothing done to it")
        btn("Next", () => {auto = false; clearTimeout(timer); at = (at + 1) % STOPS.length; plain = false; show()})
        btn("Copy its palette", () => {app.palette?.copy(); app.say("Copied. End the tour, choose your own sound, and paste it from the palette.")}, "take every part of this stop, to paste on a sound of your own")
        btn("Keep this", () => {card.hidden = true; app.touring = false; before = null; app.say("Kept. It is yours to change now; Undo goes back.")}, "end the tour and keep this stop as your session")
        btn("End the tour", end, "put your own session back")
        const x = document.createElement("button"); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "End the tour"); x.style.cssText = "position:absolute;top:8px;right:10px;width:26px;height:26px;padding:0;font-size:17px;line-height:1"; x.onclick = end
        head.style.paddingRight = "34px"; card.append(x, head, h, p, row); card.hidden = false
    }
    const start = (i = 0, opts = {}) => {if (!before) {app.mark?.(); before = structuredClone(app.scene)} at = Math.max(0, Math.min(STOPS.length - 1, i)); clearTimeout(timer); auto = !!opts.auto; plain = auto || !!opts.plain; show(); if (auto) {timer = setTimeout(next, PLAIN_S * 1000)}}
    // for making the film: put one stop up, plain or with it, without the clock
    const stage = (i, plainNow) => {if (!before) {before = structuredClone(app.scene)} clearTimeout(timer); auto = false; at = i; plain = plainNow; show()}
    const end = () => {
        clearTimeout(timer); auto = false; card.hidden = true; app.touring = false; play(false)
        if (before) {app.scene = before; before = null; app.selectedId = null; app.changeSpace?.(); app.edited?.(); app.touch(true); app.paneStale = true; app.say("Your session is back.")}
    }
    addEventListener("keydown", e => {if (!card.hidden && e.code === "Escape") {e.stopImmediatePropagation(); end()}}, true)
    return {start, end, stage, get on() {return !card.hidden}}
}
