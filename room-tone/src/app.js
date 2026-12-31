import * as T from "three"
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js"
import {Sound, EXPORTS, LISTEN, basisOf, toInt16, hold, unpack} from "./audio.js"
import {SEAT, SPACES, PROPS, SHAPES, newScene, newObject, newProp, objectPose, propPose, clamp, smooth, rotate, yawTimes, ground, setGround} from "./field.js"
import {buildRooms, buildConsole, STRIPS, GLASS_Z, DESK, DESK_TOP} from "./studio.js"
import {Body, buildProp, propKey, buildSpace, guideFloor} from "./bodies.js"
import {buildPanel, toUnit, fromUnit, metres, distanceOf, azimuthOf, setDistance, setAzimuth, facingOf, meanSize, scaleTo, turnBy, faceMe, heightTo, heightFrom, putBack, restKnob, setRest, toRest} from "./panels.js"
import {DEMO, SETUPS, SONGS, songFrames, placeSong, applySetup, colorAt, fan} from "./setups.js"
import {zipOf} from "./zip.js"
import {WavFile} from "@opendaw/lib-dsp"
import {Tracks} from "./tracks.js"
import {automated, hasMoves, readLanes, writeLane, putPoint, wholeClip, songEnd, sample, LANES} from "./song.js"
import {KINDS, kindOf, guess, photograph, pictures, pictureURL} from "./instruments.js"
import {chart, route, wallsOf} from "./routes.js"
import {Guide, reading, inWords} from "./guide.js"
import {Picture} from "./compose.js"
import {Squeeze, layersOf, ratio, PARTS, CATCH} from "./squeeze.js"
import {Loom} from "./loom.js"
import {Glass} from "./glass.js"
import {Tape} from "./tape.js"
import {Match} from "./match.js"
import {Tricks, ride, setHole, setCover} from "./tricks.js"
import {Clouds} from "./cloud.js"
import {Lab} from "./lab.js"
import {Crowds} from "./crowd.js"
import {Play} from "./play.js"
import {features, hear} from "./listen.js"
import {NONE} from "./effects.js"
import {planFrom, locate, openMogg, partsOf, pairUp, readAiff, stampOf, AUDIO} from "./sessions.js"
import {panAngle} from "./compose.js"
import {gather, haul, GRIPS, splitAll, allSplit} from "./swarm.js"
import {Shelf, allowed} from "./shelf.js"
import {Waves} from "./waves.js"
import {icon} from "./icons.js"
import {Slate} from "./slate.js"
import {asset, engineAssets, loadHost} from "./assets.js"
import {installTips} from "./tips.js"
import {installTapeBar} from "./tapebar.js"
import {Rack} from "./hardware.js"
import {installConsoleOnly} from "./consoleview.js"
import {installDeck} from "./deck3d.js"
import {installVideo, isVideo} from "./video.js"
import {installPalette} from "./palette.js"
import {installViewing} from "./viewing.js"
import {installTouch} from "./touch.js"
import {installTour, STOPS as TOUR_STOPS} from "./tour.js"

const $ = id => document.getElementById(id)
const V = (x, y, z) => new T.Vector3(x, y, z)
const STORE = "room-tone-scene"
const bare = value => JSON.stringify(value, (key, v) => key === "live" ? undefined : v)
const XR = navigator.xr, HANDHELD = /Quest|Android|Mobile/i.test(navigator.userAgent)

class App {
    scene = newScene(); tab = "Place"; mode = "sound"; tool = "Move"; selectedId = null; seconds = 1; flight = null; recording = false; view = "seat"; isDemo = false
    export = {format: "uhj", bits: 24, from: "chair", normalise: true, busy: false, progress: 0}
    bodies = new Map(); props = new Map(); past = []; armed = false; take = null; gest = null; steering = true; tracksOpen = false; sketch = false; drawing = null; guide = new Guide(); picture = new Picture(this); squeeze = new Squeeze(this); loom = new Loom(this); glass = new Glass(this); tape = new Tape(this); match = new Match(this); tricks = new Tricks(this); lab = new Lab(this); crowds = new Crowds(); playing_ = new Play(this); clouds = Object.assign(new Clouds(), {send: kept => this.sound.send({type: "kept", kept})}); waves = new Waves(this); kit = {trouble: null, effect: null}; shelf = new Shelf(); title = "Untitled"; file = null; savedAs = null; unsaved = false; hasLast = false; recents = []; picker = typeof globalThis.showSaveFilePicker === "function"; drift = {}; dirty = true; look = {yaw: 0, pitch: -.13}; walk = new Set()

    get selected() {return this.scene.objects.find(o => o.id === this.selectedId)}
    get selectedProp() {return this.scene.props.find(p => p.id === this.selectedId)}
    get item() {return this.selected ?? this.selectedProp}
    clock(s) {return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`}
    changeLook() {if (this.renderer.xr.isPresenting) {this.slate.mode = "look"; this.slate.scroll = 0; this.slate.stale = true} else {this.open("look", false)}}
    // every sound not yet listened to is listened to once, a tenth of a second each
    async listenAll(every = false) {
        const list = this.scene.objects.filter(o => o.clips.length && !o.heard && (every || guess(o.name) === "tape" && !KINDS[o.look])); if (!list.length) {return 0}
        for (const [i, o] of list.entries()) {
            this.progress(i / list.length, `Listening to ${o.name}`); await new Promise(r => setTimeout(r)); const c = o.clips.reduce((a, b) => b.len > a.len ? b : a); if (!this.sound.tracks.has(c.src)) {continue}
            try {const planes = (await this.sound.planes(c.src)).map(p => p.subarray(Math.floor(c.from * 48000), Math.ceil(Math.min(c.from + c.len, c.from + 240) * 48000))); o.heard = hear(features(planes)) ?? {kind: "tape", sure: 0}} catch (error) {console.warn(error)}
        } this.progress(null); this.touch(true); this.drawList(); this.paneStale = true; return list.length
    }
    // one press on a composition: it is chosen, and every sound goes to its place
    async snapTo(name) {
        if (!name) {this.picture.choose(null); return} this.picture.choose(name); if (this.scene.snap === false || !this.scene.objects.length) {return} await this.listenAll(this.scene.byEar); if (this.scene.picture !== name) {return} const moves = this.scene.objects.some(o => o.auto || o.motion === "Drawn"); this.picture.arrange(); this.touch(true); this.paneStale = true; this.say(`${name}: every sound is in its place.${moves ? " Recorded moves were cleared; Undo brings them back." : ""}`)
    }
    // a treatment goes on at once; then each part is measured with and without it, and brought back to the loudness it had
    treat(put, name) {const who = put() ?? []; if (name) {this.say(who.length ? `${name}: ${who.length} ${who.length === 1 ? "sound" : "sounds"}.` : "No sound here is of that kind.")} this.touch(true); this.paneStale = true; if (this.scene.even !== false) {this.evenOut(who)}}
    async evenOut(who) {
        const turn = this.evening = (this.evening ?? 0) + 1, S = this.scene; await new Promise(r => setTimeout(r, 120)); for (const [i, o] of who.entries()) {
            if (this.evening !== turn || this.scene !== S) {break} if (!o.clips.length || !o.tricked) {continue} if (who.length > 1) {this.progress(i / who.length, "Evening out the loudness")}
            const c = o.clips.reduce((a, b) => b.len > a.len ? b : a), top = this.sound.tracks.get(c.src)?.peaks.wide, step = 2048 / 48000; if (!top) {continue} const span = Math.min(5, c.len); let best = 0, from = c.from; for (let t = c.from; t + span <= c.from + c.len + .01; t += span / 2) {let e = 0; for (let k = Math.floor(t / step); k < (t + span) / step; k++) {e += Math.abs(top[k * 2 + 1] ?? 0)} if (e > best) {best = e; from = t}} const t0 = c.at + from - c.from
            const at = async (q, twins) => {
                // only what sounds in those seconds, and up to three seconds after for copies that begin early
                const tracks = [], put = q => ({...structuredClone(q), auto: null, mute: false, solo: false, shovedBy: "", clips: []}), objects = [q, ...(twins ?? [])].map(put); for (const [k, r] of [q, ...(twins ?? [])].entries()) {for (const c of r.clips) {const s0 = Math.max(c.at, t0 - .1), s1 = Math.min(c.at + c.len, t0 + span + 3); if (s1 <= s0) {continue} const id = `x${tracks.length}`, from = c.from + s0 - c.at; tracks.push({id, planes: await this.sound.piece(c.src, from * 48000, (s1 - s0) * 48000)}); objects[k].clips.push({...c, src: id, at: Math.max(0, s0 - t0), from: Math.max(0, t0 - s0), len: s1 - Math.max(s0, t0), fi: 0, fo: 0})}}
                const scene = {...structuredClone({...S, objects: [], props: []}), space: "Open plain", answer: 0, props: twins ? structuredClone(S.props.filter(p => p.only?.includes(q.id))) : [], objects}, {planes} = await this.sound.render(scene, "uhj", {ear: {pos: [...SEAT], basis: [1, 0, 0, 0, 1, 0, 0, 0, 1]}, seconds: span, normalise: false, only: tracks}); let e = 0, lp = 0, n = 0; for (const p of planes) {lp = 0; for (let k = 0; k < span * 48000; k++) {lp += (p[k] - lp) * .02; const h = p[k] - lp; e += h * h + .12 * lp * lp; n++}} return Math.sqrt(e / n)}
            try {
                const plain = {...o, size: [...o.tricked.size], shape: o.tricked.shape ?? o.shape, focus: o.tricked.focus ?? o.focus, fx: {...NONE}, spring: 0, door: 0, hot: 0, amp: false, material: "Air", texture: "Smooth", rough: 0, swarm: null, troupe: null, motion: "Still", spin: 0}, twins = S.objects.filter(q => q.twin === o.id), a = await at(plain, null), b = await at(o, twins); if (this.evening !== turn || this.scene !== S || !o.tricked) {break} if (a < 1e-6 || b < 1e-6) {continue}
                const d = Math.round(clamp(20 * Math.log10(a / b), -20, 14) * 10) / 10, level = clamp(Math.round((o.level + d) * 10) / 10, -24, 18), by = level - o.level; o.level = level; o.tricked.trim = Math.round(by * 10) / 10; for (const q of twins) {q.level = Math.round((q.level + by) * 10) / 10} this.touch()
            } catch (error) {console.warn(error)}
        } if (this.evening === turn) {this.progress(null); this.touch(true); this.paneStale = true}
    }
    // M and O: mute and solo the chosen sound. With shift, let every sound out of it
    // every sound into particles, or every sound whole again
    dust(on = !allSplit(this.scene)) {if (!this.scene.objects.length) {return} this.mark(); splitAll(this.scene, on); this.paneStale = true; this.touch(true); this.say(on ? "Every sound is in particles. Press again to make them whole." : "Every sound is whole again. Their clouds are remembered.")}
    // one sound's mute or solo; with Ctrl or Command held, everyone's: the first click clears them all, the next sets them all
    flip(o, what) {if (!this.command) {o[what] = !o[what]; return} const on = !this.scene.objects.some(q => q[what]); this.scene.objects.forEach(q => {q[what] = on}); this.paneStale = true; this.say(what === "mute" ? on ? "Everything is muted." : "Nothing is muted." : on ? "Everything is soloed." : "Nothing is soloed.")}
    allQuiet(what) {
        const S = this.scene.objects, any = S.some(q => q[what])
        if (what === "solo" && !any) {this.say("Nothing is soloed."); return}
        this.mark(); const on = what === "mute" && !any; S.forEach(q => {q[what] = on}); this.paneStale = true; this.touch(true)
        this.say(what === "mute" ? on ? "Everything is muted. Ctrl or Cmd M again brings it all back." : "Nothing is muted." : "Nothing is soloed: every sound is heard.")
    }
    quiet(what, all = false) {
        const o = this.selected; if (all) {if (!this.scene.objects.some(q => q[what])) {return} this.mark(); this.scene.objects.forEach(q => {q[what] = false}); this.say(what === "mute" ? "Nothing is muted." : "Nothing is soloed.")} else {if (!o) {this.say("Choose a sound first."); return} this.mark(); o[what] = !o[what]; const n = this.scene.objects.filter(q => q.solo).length; this.say(what === "mute" ? `${o.name} ${o.mute ? "muted" : "back in"}.` : o.solo ? n > 1 ? `${n} sounds soloed.` : `${o.name} on its own.` : n ? `${n} still soloed.` : "All sounds back.")}
        this.touch(true); this.paneStale = true
    }
    async byEar(on) {this.scene.byEar = on; if (on) {await this.listenAll(true)} this.scene.objects.forEach(o => {o.byEar = on}); this.touch(true); this.drawList(); if (this.scene.picture && this.scene.snap !== false) {this.picture.arrange(); this.touch(true)} this.paneStale = true}
    describe(o) {const said = !KINDS[o.look] && o.heard && (o.byEar || guess(o.name) === "tape") ? o.heard.kind === "tape" ? "Hard to place by ear. " : `Sounds like: ${KINDS[o.heard.kind][0].toLowerCase()}, ${Math.round(o.heard.sure * 100)}% sure. ` : ""; o = this.seen(o); return said + `${SHAPES[o.shape] ? o.shape : ""}${o.amp ? " in a cabinet" : ""}, ${metres(meanSize(o))} across, ${metres(distanceOf(o))} away`}

    // ---------------------------------------------------------------- state
    mark() {const shot = bare(this.scene); if (this.past.at(-1) !== shot) {this.past.push(shot); if (this.past.length > 60) {this.past.shift()}}}
    undo() {const now = bare(this.scene); while (this.past.length) {const shot = this.past.pop(); if (shot !== now) {const next = JSON.parse(shot), moved = next.space !== this.scene.space; this.scene = next; this.gest = this.take = null; if (moved) {this.changeSpace()} this.edited(); return}}}
    touch(names = false) {this.dirty = true; if (names) {this.renamed = true} this.paneStale = true; this.slate.stale = true; this.tracks.stale = true}
    select(id, stay = false) {
        this.selectedId = id; if (this.selected) {this.lastSound = id}
        if (stay) {} else if (this.selected) {if (this.mode !== "sound" && this.mode !== "look" && !(this.mode === "play" && this.selected.synth)) {this.open("sound", false)}} else if (this.selectedProp && this.mode !== "way") {this.open("way", false)}
        this.slate.mode = this.selectedProp ? "way" : this.slate.mode === "way" && this.selected ? "sound" : this.slate.mode
        this.tracks.reveal(); this.touch(true); if (id && !stay) {this.faceIfHidden(id)}
    }
    // Choosing a sound you cannot see turns you to look at it (not in Console only, nor in the headset). On by default;
    // the note that says so has Look back and Stop turning me, and Session has the switch.
    get autoLook() {if (this.autoLookSet === undefined) {try {this.autoLookSet = localStorage.getItem("roomtone.autolook") !== "0"} catch {this.autoLookSet = true}} return this.autoLookSet}
    set autoLook(v) {this.autoLookSet = !!v}
    faceIfHidden(id) {
        const o = this.scene.objects.find(q => q.id === id) ?? this.scene.props.find(q => q.id === id); if (!o || this.autoLook === false || this.view !== "seat" || this.renderer.xr.isPresenting || document.body.classList.contains("console")) {return}
        const at = V(...(o.clips ? objectPose(this.seen(o), this.now()).pos : o.pos)), ndc = at.clone().project(this.camera)
        if (ndc.z < 1 && Math.abs(ndc.x) < .92 && Math.abs(ndc.y) < .9) {return}
        const was = {...this.look}, d = at.sub(this.seat ?? V(...SEAT)); this.lookGoal = {yaw: Math.atan2(-d.x, -d.z), pitch: clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -1.2, 1.2)}
        let b = $("lookback"); if (!b) {b = document.createElement("div"); b.id = "lookback"; b.setAttribute("role", "status"); b.style.cssText = "position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:31;display:flex;gap:8px;align-items:center;padding:6px 10px;border-radius:8px;background:#121618ee;color:#ece6d4;font:600 13px 'Barlow Semi Condensed',system-ui"; document.body.append(b)}
        b.innerHTML = ""; const say = document.createElement("span"); say.textContent = `Turned to ${o.name ?? o.type}.`; const back = document.createElement("button"); back.type = "button"; back.textContent = "Look back"; const stop = document.createElement("button"); stop.type = "button"; stop.textContent = "Stop turning me"
        back.onclick = () => {this.lookGoal = was; b.hidden = true}; stop.onclick = () => {this.lookGoal = was; this.setAutoLook(false); b.hidden = true}
        b.append(say, back, stop); b.hidden = false; clearTimeout(this.lookNote); this.lookNote = setTimeout(() => {b.hidden = true}, 6000)
    }
    // Rename a track wherever its name is shown: a box opens over the place you double-clicked. Enter keeps it, Esc does not.
    renameAt(o, x, y) {
        if (!o) {return} $("renamer")?.remove()
        const i = document.createElement("input"); i.id = "renamer"; i.type = "text"; i.value = o.name ?? ""; i.maxLength = 40; i.setAttribute("aria-label", `Rename ${o.name}`)
        i.style.cssText = `position:fixed;left:${Math.max(4, Math.min(innerWidth - 224, x))}px;top:${Math.max(4, Math.min(innerHeight - 36, y - 15))}px;width:210px;z-index:60;padding:4px 8px;font:600 14px 'Barlow Semi Condensed',system-ui;border:2px solid #ffc766;border-radius:6px;background:#121618;color:#ece6d4`
        let done = false; const finish = keep => {
            if (done) {return} done = true; const v = i.value.trim().slice(0, 40); i.remove()
            if (keep && v && v !== o.name) {this.mark(); o.name = v; this.touch(true); this.paneStale = true; this.tracks.stale = true; this.onRename?.(o); this.say(`Renamed to ${v}.`)}
        }
        i.onkeydown = e => {e.stopPropagation(); if (e.key === "Enter") {finish(true)} else if (e.key === "Escape") {finish(false)}}
        // a tap that lands just after it opened (a double tap's own click) does not close it
        const born = performance.now(); i.onblur = () => {if (performance.now() - born < 400) {setTimeout(() => {if (!done) {i.focus()}}, 0); return} finish(true)}; document.body.append(i); i.focus(); i.select()
    }
    // Click a sound and the keys steer it; click the sky or the ground and they walk you again. On by default; Session has the switch.
    get clickSteer() {if (this.clickSteerSet === undefined) {try {this.clickSteerSet = localStorage.getItem("roomtone.clicksteer") !== "0"} catch {this.clickSteerSet = true}} return this.clickSteerSet}
    setClickSteer(on) {this.clickSteerSet = !!on; try {localStorage.setItem("roomtone.clicksteer", on ? "1" : "0")} catch {} this.say(on ? "Click a sound to steer it; click the sky or the ground to walk again." : "Clicking no longer switches between steering and walking. Steer and Esc still do."); this.paneStale = true}
    // every view that opens over the room gets an ×, the same as the panel's
    addCloses() {
        const x = (host, run, label) => {if (!host || host.querySelector(":scope > .shutx")) {return} const b = document.createElement("button"); b.type = "button"; b.className = "shutx"; b.textContent = "×"; b.setAttribute("aria-label", label); b.style.cssText = "position:absolute;top:6px;right:8px;z-index:5;width:28px;height:28px;padding:0;font-size:18px;line-height:1"; b.onclick = run; host.style.position ||= "relative"; host.append(b)}
        x($("tracks"), () => this.showTracks(false), "Close the tracks"); x($("waves"), () => this.showWaves(false), "Close the waves")
        // the tape bench and the instrument stand in the room: their × floats at the top while they are out
        const f = document.createElement("button"); f.type = "button"; f.id = "benchshut"; f.hidden = true; f.style.cssText = "position:fixed;top:64px;right:12px;z-index:32;padding:4px 12px"; document.body.append(f)
        f.onclick = () => {if (this.tape.on) {this.showTape(false)} else if (this.playing_?.on) {this.open("play")}}
        setInterval(() => {const tape = this.tape.on, play = !!this.playing_?.on && this.mode === "play"; f.hidden = !(tape || play) || document.body.classList.contains("console"); f.textContent = tape ? "× Close the tape bench" : "× Put the instrument away"}, 300)
    }
    // one speed for every move of the keys: walking, turning, and steering a sound. [ slower, ] faster
    get stride() {return this.paceNow ?? 1}
    setPace(v) {this.paceNow = clamp(v, .2, 5); this.say(`Speed ${this.paceNow < .995 || this.paceNow > 1.005 ? this.paceNow.toFixed(2) + " times" : "normal"}. [ slower, ] faster.`); this.paneStale = true}
    // Back to the middle: the chair, looking straight ahead, the usual lens. At the board in Console only; in the headset,
    // where you stand now becomes the middle again.
    centreView() {
        this.lookGoal = null; this.touchMove = this.touchLook = null
        if (this.renderer.xr.isPresenting) {this.rig.position.set(0, 0, 0); this.xr.centre(); this.say("Centred."); return}
        if (document.body.classList.contains("console")) {this.consoleOnly?.toBoard?.(); this.say("Back at the board."); return}
        this.setView("seat"); this.look = {yaw: 0, pitch: -.13}; this.camera.fov = 66; this.camera.updateProjectionMatrix(); this.say("Back in the chair, looking at the middle of the mix. Home does this at any time.")
    }
    setAutoLook(on) {this.autoLook = on; try {localStorage.setItem("roomtone.autolook", on ? "1" : "0")} catch {} this.say(on ? "Choosing a sound you cannot see turns you to it." : "Choosing a sound no longer turns you. Session has the switch to bring it back."); this.paneStale = true}
    step(d) {const list = this.scene.objects, i = list.findIndex(o => o.id === this.selectedId); if (list.length) {this.select(list[(i + d + list.length) % list.length].id)}}
    removeSelected() {
        const id = this.selectedId, mate = this.selectedProp?.mate; this.mark()
        this.scene.objects = this.scene.objects.filter(o => o.id !== id); this.scene.props = this.scene.props.filter(p => p.id !== id && p.id !== mate); for (const p of this.scene.props) {if (p.only?.includes(id)) {p.only = p.only.filter(q => q !== id)}}
        this.scene.objects.forEach(o => {if (o.shovedBy === id) {o.shovedBy = ""}}); this.selectedId = null; this.touch(true)
    }
    // ---- building. Choose a piece and it lands somewhere sensible, or draw it on the floor.
    choose(type) {
        if (!type) {const was = this.drawing; this.drawing = null; if (was && this.drawView && this.view !== this.drawView && !this.renderer.xr.isPresenting) {this.setView(this.drawView)} this.drawView = null; this.drawButton(); if (was) {this.say("Drawing done. W A S D walk you again.")} this.touch(true); return}
        if (this.sketch) {
            if (this.drawing === type) {this.choose(null); return}
            if (!this.drawing) {this.drawView = this.view} this.drawing = type; this.selectedId = null
            if (!this.renderer.xr.isPresenting && this.view !== "above") {this.setView("above")}
            this.drawButton(); this.say("Drag on the floor to draw it. W A S D move over the floor, the arrows turn and tilt the view. Esc or Done drawing to stop."); this.touch(true); return
        }
        this.addProp(type)
    }
    // a way out of drawing that is always in sight
    drawButton() {
        let b = $("drawdone"); if (!b) {b = document.createElement("button"); b.type = "button"; b.id = "drawdone"; b.textContent = "Done drawing (Esc)"; b.style.cssText = "position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:30;padding:8px 16px;font-size:15px"; b.onclick = () => this.choose(null); document.body.append(b)}
        b.hidden = !this.drawing
    }
    // Walk only: nothing in the room can be lit up or chosen, so the keys and the mouse only ever move you. The desk still works.
    setWalkOnly(on = !this.walkOnly) {
        this.walkOnly = on; const b = $("walkonly"); if (b) {b.ariaPressed = on} document.body.classList.toggle("walkonly", on)
        if (on) {if (this.drawing) {this.choose(null)} this.walkSteer = this.steering; this.setSteering(false); this.select(null, true); this.say("Walk only: W A S D and the arrows move you, nothing can be chosen. N to choose things again.")}
        else {if (this.walkSteer !== undefined) {this.setSteering(this.walkSteer)} this.say("You can choose sounds and things again.")}
        this.touch(true)
    }
    setDown(p) {this.scene.props.push(p); return p}
    addProp(type) {
        const o = this.selected ?? this.scene.objects.find(q => q.id === this.lastSound), kind = PROPS[type].kind, s = o ? this.seen(o) : null, at = s ? s.pos.map((v, i) => SEAT[i] + (v - SEAT[i]) * .5) : [0, 1.5, -1.6], p = newProp(type), a = s ? azimuthOf(s) : 0, r = a * Math.PI / 180, room = Math.hypot(at[0], at[2]), turned = [0, Math.sin(-r / 2), 0, Math.cos(r / 2)]
        this.mark()
        if (kind === "tube") {
            const mate = newProp(type), far = s ? s.pos : [0, 1.5, -5], d = Math.max(.6, Math.hypot(far[0], far[2]) - .7), back = Math.PI - r
            p.pos = [Math.sin(r) * d, Math.max(.3, far[1]), -Math.cos(r) * d]; p.rot = [0, Math.sin(back / 2), 0, Math.cos(back / 2)]
            const side = a > 0 ? -1 : 1, turn = -side * 1.2; mate.pos = [side * 1.3, 1.5, -.5]; mate.rot = [0, Math.sin(turn / 2), 0, Math.cos(turn / 2)]
            p.lead = true; p.mate = mate.id; mate.mate = p.id; this.setDown(p); this.setDown(mate); this.select(mate.id); this.say("One mouth is by the sound, the other by you. Move either."); return
        }
        if (kind === "pocket" || kind === "hush" || kind === "drift") {
            // it goes round the chosen sound, but never round you
            const [, h, dp] = p.size, d = s ? Math.hypot(s.pos[0], s.pos[2]) : 5, half = dp / 2, mid = kind === "hush" || kind === "drift" ? d : Math.max(d, half + Math.min(1.1, d * .6))
            p.pos = [Math.sin(r) * mid, kind === "hush" || kind === "drift" ? Math.max(s?.pos[1] ?? 1.4, h * .3) : h / 2, -Math.cos(r) * mid]; p.rot = turned; this.setDown(p); this.select(p.id)
            if (kind === "pocket" && this.scene.space === "Control room" && p.size[0] > 2.5) {this.say("This is bigger than the control room. Choose a larger space to see it whole.")} return
        }
        if (type !== "Cliff face") {const k = Math.min(1, Math.max(.35, room * 1.15 / p.size[0])); p.size = p.size.map(v => v * k); p.slide *= k}
        if (type === "Cliff face") {const k = 90 / Math.max(1, room); p.pos = [at[0] * k, 20, at[2] * k]}
        else {p.pos = [at[0], type === "Pillar" || type === "Revolving door" ? p.size[1] / 2 : Math.max(at[1], p.size[1] / 2 * .7), at[2]]}
        p.rot = turned; this.setDown(p); this.select(p.id)
    }
    again() {
        const p = this.selectedProp; if (!p) {return} if (p.mate) {this.addProp(p.type); return}
        this.mark(); const n = {...structuredClone(p), id: newProp(p.type).id}, d = rotate(p.rot, p.size[0], 0, 0, [0, 0, 0]); n.pos = [p.pos[0] + d[0], p.pos[1], p.pos[2] + d[2]]; this.setDown(n); this.select(n.id)
    }
    // drawing: from one point on the floor to another. Walls catch hold of the ends of walls already there.
    corner(x, z, skip) {
        let best = .45, at = [x, z]
        for (const p of this.scene.props) {
            if (p.id === skip || PROPS[p.type].kind !== "panel") {continue}
            for (const e of [-1, 1]) {const d = rotate(p.rot, e * p.size[0] / 2, 0, 0, [0, 0, 0]), q = [p.pos[0] + d[0], p.pos[2] + d[2]], far = Math.hypot(q[0] - x, q[1] - z); if (far < best) {best = far; at = q}}
        }
        return at
    }
    drawFrom(x, z) {this.mark(); [x, z] = this.corner(x, z); this.stroke = {x, z, type: this.drawing, p: null}}
    drawTo(x, z, straight) {
        const k = this.stroke; if (!k) {return} const kind = PROPS[k.type].kind; let dx = x - k.x, dz = z - k.z; if (Math.hypot(dx, dz) < .25) {return}
        if (!k.p) {k.p = this.setDown(newProp(k.type)); if (kind === "tube") {k.mate = this.setDown(newProp(k.type)); k.p.lead = true; k.p.mate = k.mate.id; k.mate.mate = k.p.id; k.p.pos = [k.x, 1.4, k.z]}}
        const p = k.p, yaw = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)]
        if (kind === "panel") {
            if (straight) {const L = Math.hypot(dx, dz), a = Math.round(Math.atan2(dz, dx) / (Math.PI / 12)) * Math.PI / 12; dx = Math.cos(a) * L; dz = Math.sin(a) * L} else {const [cx, cz] = this.corner(k.x + dx, k.z + dz, p.id); if (Math.hypot(cx - k.x, cz - k.z) > .25) {dx = cx - k.x; dz = cz - k.z}}
            p.size[0] = Math.max(.2, Math.hypot(dx, dz)); if (k.type === "Cliff face") {p.size[1] = Math.max(20, p.size[0] * .6)} p.pos = [k.x + dx / 2, p.size[1] / 2, k.z + dz / 2]; p.rot = yaw(-Math.atan2(dz, dx))
        } else if (kind === "tube") {
            const a = Math.atan2(-dx, -dz); k.mate.pos = [k.x + dx, 1.4, k.z + dz]; p.rot = yaw(a); k.mate.rot = yaw(a + Math.PI)
        } else if (["Cone", "Pipe"].includes(p.shape)) {
            // drawn along its length: from the back of the horn to its mouth
            const L = Math.max(1, Math.hypot(dx, dz)), wide = p.shape === "Cone" ? L * .62 : Math.min(3, Math.max(.8, L * .25)); p.size = [wide, wide, L]; p.pos = [k.x + dx / 2, wide / 2, k.z + dz / 2]; p.rot = yaw(Math.atan2(dx, dz))
        } else if (kind === "pocket" || kind === "hush" || kind === "drift") {
            // the doorway goes on whichever side looks toward the chair
            const mx = k.x + dx / 2, mz = k.z + dz / 2, side = Math.abs(mx) > Math.abs(mz)
            p.size[0] = Math.max(.6, Math.abs(side ? dz : dx)); p.size[2] = Math.max(.6, Math.abs(side ? dx : dz)); p.size[1] = kind === "hush" || kind === "drift" ? Math.min(p.size[0], p.size[2]) : clamp(Math.max(p.size[0], p.size[2]) * (p.shape === "Tower" ? 2.4 : .75), 2.4, 60)
            p.pos = [mx, p.size[1] / 2, mz]; p.rot = yaw(side ? (mx > 0 ? -Math.PI / 2 : Math.PI / 2) : mz > 0 ? Math.PI : 0)
        } else {p.pos = [k.x + dx, p.size[1] / 2, k.z + dz]}
        this.touch(true)
    }
    drawEnd() {const k = this.stroke; this.stroke = null; if (k && !k.p) {this.past.pop()} this.touch(true)}
    floorAt(ray) {const {origin: o, direction: d} = ray.ray; if (d.y > -.01) {return null} const k = -o.y / d.y; return k > 300 ? null : [o.x + d.x * k, o.z + d.z * k]}
    // The place starts as clean open ground; other places are under Setups › Spaces. The mix is always held still in the circle.
    setSpace(name) {if (this.scene.space !== name) {this.scene.space = name; this.changeSpace(); this.touch()}}
    cleanSpace() {const sc = this.scene; if (sc && sc.still === false) {sc.still = true}}
    asPlaced() {const key = this.scene.song; this.mark(); placeSong(this.scene, key); this.selectedId = this.scene.objects[0]?.id ?? null; this.changeSpace(); this.touch(true); this.say("As the song was placed")}
    useSetup(name) {this.mark(); applySetup(this.scene, name); if (SETUPS[name].guide) {this.setGuide(true)} this.selectedId = this.scene.objects[0]?.id ?? null; this.changeSpace(); this.touch(true); this.say(name)}
    recordFlight() {
        if (this.flight) {this.endFlight(); return}
        if (!this.selected) {return}
        this.flight = {id: this.selectedId, points: [], clock: 0, live: false}; this.selected.motion = "Still"; this.touch()
        this.say("Take hold of it and fly. Let go when you are done.")
    }
    endFlight() {
        const f = this.flight; this.flight = null
        const o = this.scene.objects.find(q => q.id === f.id)
        if (o && f.points.length > 8) {
            // bring the last half second home, so that the loop has no seam
            const p0 = f.points[0], n = f.points.length, tail = Math.min(12, n >> 1), pts = f.points.map((p, i) => {const u = i < n - tail ? 0 : (i - n + tail + 1) / (tail + 1), k = u * u * (3 - 2 * u); return p.map((v, c) => +(v + (p0[c] - v) * k - p0[c]).toFixed(3))})
            o.pos = [...p0]; o.path = pts; o.motion = "Drawn"; o.speed = .1; this.say(`Flight kept, ${(n / 20).toFixed(1)} seconds long.`)
        }
        this.touch()
    }

    // ---------------------------------------------------------------- moves through the song
    // the sound as it stands at this moment of the song
    seen(o) {if (o.live || !hasMoves(o)) {return o} const {pos, rot, grow, level, cut, top} = automated(o, this.now()); return {...o, fx: {...o.fx, cut: cut > 20 ? cut : 0, top: top < 20000 ? top : 0}, pos, rot, level, size: grow === 1 ? o.size : o.size.map(v => v * grow)}}
    edited() {this.seconds = Math.max(1, songEnd(this.scene), this.linkedSeconds ?? 0); const l = this.scene.loop; if (l && l[0] >= this.seconds) {this.scene.loop = null} this.span(); this.touch(true)}
    stamp(t) {const b = t * (this.scene.bpm || 120) / 60 + 1e-4; return `Bar ${Math.floor(b / 4) + 1}, beat ${(b % 4 + 1).toFixed(2).replace(/\.?0+$/, "")}`}
    // Taking hold: from here on the hand decides, not the recording. Several hands (mouse and keys) can hold at once.
    hold(o) {
        if (!o?.shape) {return}
        this.guide.far = distanceOf(this.seen(o)); this.guide.held = null
        if (this.gest?.o === o) {this.gest.hands++; return}
        if (this.gest) {this.gest.hands = 1; this.letGo()}
        const {pos, rot, size, level, fx} = this.seen(o); if (hasMoves(o)) {o.fx = {...o.fx, cut: fx.cut, top: fx.top}} o.pos = [...pos]; o.rot = [...rot]; o.size = [...size]; o.level = level; o.live = true
        this.gest = {o, hands: 1, before: readLanes(o), auto: structuredClone(o.auto ?? null), was: {pos, rot, size, level, fx: structuredClone(o.fx)}}; this.touch()
    }
    letGo() {
        const g = this.gest; if (!g || --g.hands > 0) {return} this.gest = null; const {o} = g; delete o.live
        if (this.take) {this.keepTake(o, g); this.endHeld()}
        else if (this.heldArm) {this.endHeld()}
        else if (hasMoves(o) && document.body.classList.contains("console")) {
            // Console only: a move is a ride. Only Record keeps it; letting go hands the fader back to what was recorded.
            if (!this.rideSaid) {this.rideSaid = true; this.say("Console only: fader moves are not kept unless Record is on. The fader goes back to its recorded moves.")}
        }
        else if (hasMoves(o)) {
            // not recording: the change becomes a point in the lanes that are already there
            const now = readLanes(o), t = this.now(); let any = false
            for (const key of Object.keys(LANES)) {if (o.auto[key]?.length && Math.abs(now[key] - g.before[key]) > 1e-3) {putPoint(o, key, t, now[key]); any = true}}
            if (any) {this.say(`Point set at ${this.stamp(t).toLowerCase()}.`)}
        }
        this.touch()
    }
    arm(on = !this.armed) {
        this.armed = on; $("rec").ariaPressed = on; this.tracks.stale = true; document.body.classList.toggle("armed", on)
        if (on) {this.say(this.selected ? `Recording moves. Steer ${this.selected.name} with the mouse and keys.` : "Recording moves. Take hold of any sound."); if (!this.isPlaying) {this.play(true)}}
        else if (this.take && this.gest) {const {o} = this.gest; this.keepTake(o)}
    }
    // Press on a sound and keep still for a moment: from then on, if it is moved while held, the movement is recorded in time with the song.
    // Letting go ends it. A sound that is simply dragged is not recorded.
    ripen() {
        if (document.body.classList.contains("console") && !this.armed) {return}
        const g = this.gest, held = this.grabbed?.item === g?.o && (this.tool === "Move" ? this.grabbed : null) || this.xr?.hands?.some(h => h.hold?.item === g?.o) || this.tricks.drag?.o === g?.o; if (!g || !held || g.spoiled || (this.armed && !this.heldArm) || this.flight?.live) {return}
        const far = distanceOf(g.o), now = performance.now(), slack = far * .012 + (this.renderer.xr.isPresenting ? .03 : .004); g.since ??= now; g.at ??= [...g.o.pos]; const K = this.tricks.drag, moved = K ? Math.abs(Math.log(this.tricks.value() / (g.hz ??= this.tricks.value()))) * far * .3 : Math.hypot(...g.o.pos.map((v, i) => v - g.at[i]))
        if (!g.ripe) {if (moved > slack) {g.spoiled = true} else if (now - g.since > 700) {g.ripe = true; g.at = [...g.o.pos]; g.hz = undefined; this.xr?.hands?.forEach(h => {if (h.hold?.item === g.o || h.hold?.trick) {this.xr.buzz(h, .8)}}); this.say(`Move ${g.o.name} now and the movement is recorded. Let go to stop.`)}}
        else if (!this.heldArm && moved > slack * 1.5) {this.heldArm = {playing: this.isPlaying, from: this.now()}; this.armed = true; $("rec").ariaPressed = true; document.body.classList.toggle("armed", true); this.tracks.stale = true; if (!this.isPlaying) {this.play(true)}}
    }
    // only for a take made by holding: recording ends with the hand, and the song goes back to where it was if it had been stopped
    endHeld() {const h = this.heldArm; if (!h) {return} this.heldArm = null; this.armed = false; $("rec").ariaPressed = false; document.body.classList.toggle("armed", false); this.tracks.stale = true; if (!h.playing) {this.play(false); this.seek(h.from)}}
    undoTake() {
        const k = this.lastTake, o = k && this.scene.objects.find(q => q.id === k.id); if (!o) {this.say("There is no recorded move to take back."); return false} this.lastTake = null; this.mark(); o.auto = k.auto; Object.assign(o, structuredClone(k.was)); this.touch(true); this.say(`${o.name}: that take is gone.`); return true
    }
    follow(real) {
        const g = this.gest; if (!g || !this.armed || !this.isPlaying) {return}
        const t = this.now(), k = this.take
        if (!k) {this.take = {id: g.o.id, points: [[t, readLanes(g.o)]]}; return}
        const last = k.points.at(-1)[0]
        if (t < last - .1) {this.keepTake(g.o); return}
        if (t - last > .045) {k.points.push([t, readLanes(g.o)])}
    }
    keepTake(o, g = this.gest) {
        const k = this.take; this.take = null; if (!k || k.points.length < 2) {return}
        const moved = key => {const L = LANES[key], v = k.points.map(p => p[1][key]), a = Math.min(...v), b = Math.max(...v); return L.log ? b / a > 1.01 : b - a > (L.turn ? 1 : key === "up" ? .02 : .2)}
        const place = ["near", "around", "up"], keys = [...(place.some(moved) ? place : []), ...["face", "size", "level", "hole", "cover"].filter(moved)]
        for (const key of keys) {writeLane(o, key, k.points.map(([t, v]) => [t, v[key]]))}
        if (keys.length) {if (g) {this.lastTake = {id: o.id, auto: g.auto, was: g.was}} if (!keys.includes(this.tracks.lane)) {this.tracks.lane = keys[0]} this.say(`${o.name} will do that every time.${this.heldArm ? this.renderer.xr.isPresenting ? " Steeple your hands to take it back." : " Undo takes it back." : ""}`)} this.touch(true)
    }
    // W S nearer and farther, A D round you, arrows up, down and turning, Q E size. It gathers speed and coasts to a stop.
    steer(dt) {
        const o = this.selected, w = this.walk, shift = w.has("ShiftLeft") || w.has("ShiftRight"), on = this.steering && !this.walkOnly && o && !shift && !this.carrying && !this.renderer.xr.isPresenting, d = this.drift, key = (a, b) => on ? (w.has(a) ? 1 : 0) - (w.has(b) ? 1 : 0) : 0
        const want = {near: key("KeyW", "KeyS"), around: key("KeyD", "KeyA"), up: key("ArrowUp", "ArrowDown"), face: key("ArrowRight", "ArrowLeft"), size: key("KeyE", "KeyQ")}, busy = Object.values(want).some(v => v), quick = this.stride
        if (busy && this.steered !== o) {if (this.steered) {this.letGo()} this.mark(); this.steered = o; this.hold(o)}
        if (!this.steered) {return}
        if (!o || this.steered !== o) {this.steered = null; this.drift = {}; this.letGo(); return}
        let still = true
        for (const k in want) {d[k] = (d[k] ?? 0) + (want[k] * quick - (d[k] ?? 0)) * Math.min(1, dt * (want[k] ? 6 : 9)); if (Math.abs(d[k]) > .012) {still = false} else {d[k] = 0}}
        if (d.near) {const k = Math.exp(d.near * 1.05 * dt), was = distanceOf(o); setDistance(o, clamp(was * k, .3, 300)); this.reach(distanceOf(o) / was)}
        if (d.around) {setAzimuth(o, azimuthOf(o) + d.around * 68 * dt)}
        if (d.up) {o.pos[1] = clamp(o.pos[1] + d.up * Math.max(.9, distanceOf(o) * .42) * dt, ground.y + .05, 120); if (d.up < 0 && distanceOf(o) < 2 && DESK_TOP(o.pos[2]) !== null && Math.abs(o.pos[0] - DESK.x) < DESK.w && o.pos[1] < DESK_TOP(o.pos[2]) + .15 && o.pos[1] > DESK.under - .15) {o.pos[1] = DESK.under - .16} else {this.roundDesk(o)}}
        if (d.face) {turnBy(o, [0, 1, 0], d.face * 2.1 * dt)}
        if (d.size) {scaleTo(o, clamp(meanSize(o) * Math.exp(d.size * dt), .04, 200))}
        // keys run freely past the lines, and settle on one if they stop beside it
        if (still && !busy) {const a = azimuthOf(o); this.guide.held = null; this.picture.held = null; this.carried(o, false); o.rot = yawTimes((a - azimuthOf(o)) * Math.PI / 180, o.rot)}
        this.touch(); if (still && !busy) {this.steered = null; this.letGo()}
    }
    // when keys change the distance under a mouse that is holding on, the mouse keeps its new distance
    reach(k) {if (this.grabbed) {this.grabbed.far *= k; this.grabbed.grab.multiplyScalar(k)}}
    setGuide(on = !this.guide.on) {this.guide.on = on; this.guide.key = ""; this.picture.key = ""; $("guidebtn").ariaPressed = on; if (on && !this.selected && !this.scene.picture) {this.say("Lines for UHJ and plain stereo. Green is the safe part.")} this.touch(true)}
    // what the chosen sound will be in plain stereo, from where it is heard to come
    stereoOf(o) {const now = {...o, ...objectPose(this.seen(o), this.now())}, bend = this.way?.visible && o === this.selected ? this.bend : null; return inWords(reading(now, bend), !!bend)}
    setSteering(on) {this.steering = on; this.walk.clear(); $("pad").hidden = !on; $("steer").ariaPressed = on}
    // the picture of the sound: opens over the desk, and draws every wave in the room
    showWaves(on = !this.waves.on) {
        if (on) {this.showTape(false)} if (on && this.tracksOpen) {this.showTracks(false)} this.waves.on = on; this.sound.send({type: "watch", on, focus: this.selectedId}); this.watched = this.selectedId; if (!on) {this.showWeave(false)} $("waves").hidden = !on; this.waves.group.visible = on; $("wavesbtn").ariaPressed = on; if (!on) {this.waves.forget()} else {this.waves.group.parent ?? this.world.add(this.waves.group); this.drawWaves()} this.lay?.(); this.touch(true)
    }
    drawPad() {const c = this.padMap.image, g = c.getContext("2d"); g.setTransform(1.6, 0, 0, 1.6, 0, 0); g.clearRect(0, 0, 625, 325); this.waves.press(g, 0, 0, 625, 325); this.padMap.needsUpdate = true}
    gripPad(uv) {return this.waves.grip(uv.x * 625, (1 - uv.y) * 325, true)}
    showTape(on = !this.tape.on) {
        if (on === this.tape.on) {return} if (on && !this.scene.objects.length) {this.say("Open some sounds first."); return}
        if (on) {if (this.tracksOpen) {this.showTracks(false)} if (this.waves.on) {this.showWaves(false)} if (this.view === "above") {this.setView("seat")} this.look = {yaw: 0, pitch: -.02}; if (!this.selected) {this.select(this.scene.objects[0].id)} this.paneWas = !$("pane").hidden; $("pane").hidden = true; for (const b of document.querySelectorAll("#bar [data-m]")) {b.ariaPressed = false}} else {this.look = {yaw: 0, pitch: -.13}; if (this.paneWas) {$("pane").hidden = false; this.paneStale = true}}
        this.tape.toggle(on); $("tapebtn").ariaPressed = on; document.body.classList.toggle("taping", on); if (on) {this.say(this.renderer.xr.isPresenting ? "Chop down through the tape to cut it. Take hold of a piece to move it." : innerWidth < 760 ? "Swipe down through the tape to cut it. Drag a piece to move it." : "Swipe down through the tape, or press S, to cut it. Drag a piece to move it.")}
    }
    showWeave(on = !this.loom.on) {if (on === this.loom.on) {return} if (on && !this.selected) {this.select(this.scene.objects[0]?.id ?? null)} if (on && !this.waves.on) {this.showWaves(true)} this.loom.toggle(on); $("weavebtn").ariaPressed = on; $("waves").classList.toggle("weaving", on); if (on) {if (this.view === "above") {this.setView("seat")} this.look = {yaw: 0, pitch: -.13}; this.say("Low notes left, high notes right. Pull a thread up to take it out.")} this.paneStale = true}
    // the squeezes on the chosen sound, as a row of buttons under its wave
    drawLayers(o) {
        const K = this.squeeze, p = o && K.now(o), L = o ? layersOf(o) : [], key = o ? JSON.stringify([o.id, K.at, L.map(q => [q.band, q.speed, ratio(q.amount)])]) : ""; if (key === this.layerKey) {return} this.layerKey = key
        const el = $("wavelayers"), btn = (name, on, act, title) => {const b = document.createElement("button"); b.type = "button"; b.textContent = name; if (on !== null) {b.ariaPressed = on} if (title) {b.title = title} b.onclick = () => {this.mark(); act(); this.touch(true); this.drawLayers(o)}; return b}, gap = word => {const s = document.createElement("span"); s.textContent = word; return s}
        if (!o) {el.replaceChildren(); return}
        el.replaceChildren(...L.map((q, i) => btn(`${i + 1}. ${PARTS[q.band][0]} ${ratio(q.amount)}`, i === K.at, () => {K.at = i})), btn(L.length ? "+ Another squeeze" : "+ Squeeze", null, () => K.add(o, L.length ? .25 : .5)), ...(p ? [gap("on the"), ...Object.entries(PARTS).map(([v, [name]]) => btn(name, p.band === v, () => {p.band = v; p.line = K.line(o, v)})), gap("catching"), ...CATCH.map(([name, v, say]) => btn(name, Math.abs(p.speed - v) < .25, () => {p.speed = v}, say)), ...(p.amount > .6 ? [btn("Split into two", null, () => K.split(o), "two gentle squeezes in place of one hard one")] : []), btn("Remove", null, () => K.drop(o))] : []))
    }
    drawWaves() {
        const W = this.waves, box = this.loom.on ? {} : $("wavepic").getBoundingClientRect(); if (box.width) {W.size(Math.round(box.width), Math.round(box.height), Math.min(2, devicePixelRatio)); if (innerWidth > 860) {W.pane = "all"} else if (W.pane === "all") {W.pane = "pitch"} W.paint()}
        const word = W.summary(), bad = !!W.worst, fixes = W.worst?.cures ?? [], key = [word, W.issues.length, W.pick, ...fixes.map(f => f.name)].join(), o = this.selected ?? this.scene.objects.find(q => q.id === this.lastSound), hold = this.loom.on && this.selected ? this.loom.notes(this.selected) : o ? W.squeeze(o) : ""
        if ($("wavehold").textContent !== hold) {$("wavehold").textContent = hold}
        $("weaveback").hidden = !this.loom.on || !o || !Object.keys(o.fx?.threads ?? {}).length; this.drawLayers(o); if (this.watched !== this.selectedId) {this.watched = this.selectedId; this.sound.send({type: "watch", on: true, focus: this.selectedId})}
        for (const b of $("wavetabs").children) {b.ariaPressed = b.dataset.p === W.pane}
        if (key === this.waveKey) {return} this.waveKey = key; $("waveword").textContent = word; $("waveword").classList.toggle("bad", bad)
        // the buttons act on what is worst at the moment of the click, never on something already gone
        $("wavefix").replaceChildren(...fixes.map((f, i) => {const b = document.createElement("button"); b.type = "button"; b.textContent = f.name; b.onclick = () => {W.held = false; f.do()}; return b}), ...(W.issues.length > 1 ? [(() => {const b = document.createElement("button"); b.type = "button"; b.textContent = `Next of ${W.issues.length}`; b.onclick = () => {W.held = true; W.pick = (W.pick + 1) % W.issues.length; this.drawWaves()}; return b})()] : []))
    }
    turn(o, degrees) {const a = degrees * Math.PI / 360, [x, y, z, w] = o.rot, s = Math.sin(a), c = Math.cos(a); o.rot = [c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y]}
    face(o) {faceMe(o)}
    // a sound that has been set somewhere else keeps the same side toward you
    turnWith(o, was) {o.rot = yawTimes((was - azimuthOf(o)) * Math.PI / 180, o.rot)}
    // a carried sound is caught by the lines, or by the places of a picture if one is up
    carried(o, free) {const got = this.scene.picture ? this.picture.draw(o, free) : this.guide.draw(o, free); this.roundDesk(o); return got}
    // the board is solid: a sound brought down close to you rests on it, then slips beneath, never through
    roundDesk(o) {
        const [x, y, z] = o.pos, t = DESK_TOP(z); if (t === null || Math.abs(x - DESK.x) > DESK.w || o.swarm || y > t + .15 || y < DESK.under - .16) {return} o.pos[1] = DESK.under - .16
    }
    // is the board between your eye and something close beneath it?
    behindDesk(x, y, z, eye) {if (y > .8 || Math.hypot(x, z) > 2.4) {return false} let a = 0, b = 1; for (const [p, q, lo, hi] of [[eye.x, x, DESK.x - DESK.w, DESK.x + DESK.w], [eye.y, y, DESK.under, .95], [eye.z, z, -1.5, -.44]]) {const d = q - p; if (Math.abs(d) < 1e-6) {if (p < lo || p > hi) {return false} continue} const u = (lo - p) / d, v = (hi - p) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v))} return a < b}
    settle(p) {const o = this.selected; if (!o) {this.say("Choose a sound first, then press a place."); return} this.mark(); this.hold(o); this.picture.set(o, p); this.letGo(); this.say(`${o.name}: ${p.name}. ${p.say}`); this.touch(true)}
    // foam between a sound and you; the sound stays chosen, and pressing again adds another layer
    baffle(o) {
        const s = this.seen(o), p = newProp("Foam baffle"), n = this.scene.props.filter(q => q.shields === o.id).length, r = azimuthOf(s) * Math.PI / 180, k = Math.max(.35, .62 - n * .12)
        p.shields = o.id; p.pos = s.pos.map((v, i) => SEAT[i] + (v - SEAT[i]) * k); p.rot = [0, Math.sin(-r / 2), 0, Math.cos(r / 2)]; const wide = Math.max(.6, Math.min(3, meanSize(o) * 1.6)); p.size = [wide, Math.max(wide, 1), .2]; this.setDown(p)
        this.say(n ? "Another layer. Darker still." : "Foam between you. The highs are soaked up; the lows bend round it.")
    }
    showTracks(on = !this.tracksOpen) {
        if (on) {this.showTape(false)} if (on && this.waves.on) {this.showWaves(false)}
        this.tracksOpen = on; $("tracks").hidden = !on; $("tracksbtn").ariaPressed = on; this.board.visible = on && this.renderer.xr.isPresenting; this.tracks.stale = true
        if (on) {this.fitTracks(); this.tracks.fit(); this.tracks.reveal()} this.lay?.()
    }
    fitTracks() {if (this.renderer.xr.isPresenting) {this.tracks.size(1400, 560, 1); return} const b = $("lanes").getBoundingClientRect(); if (b.width) {this.tracks.size(Math.round(b.width), Math.round(b.height), Math.min(2, devicePixelRatio))}}

    // ---------------------------------------------------------------- sound in and out
    addSound(name, planes, extra = {}) {
        const id = "t" + Math.random().toString(36).slice(2, 10), [L, R] = planes
        let differs = false
        if (R) {for (let i = 0; i < L.length; i += 7) {if (Math.abs(L[i] - R[i]) > 1e-5) {differs = true; break}}}
        const kept = differs ? [L, R] : [L], ints = L instanceof Int16Array ? kept : hold(kept)
        this.seconds = Math.max(this.seconds, ints[0].length / 48000)
        const long = ints[0].length / 48000 // measured first: the audio thread takes the samples away with it
        this.sound.addTrack(id, ints)
        const o = newObject(name, {track: id, clips: [wholeClip(id, long)], color: colorAt(this.scene.objects.length), ...extra}); this.scene.objects.push(o)
        return o
    }
    span() {this.sound.send({type: "span", seconds: this.seconds, loop: this.sound.loop, region: this.scene.loop})}
    dropAll() {delete this.scene.song; this.waves.forget(); for (const o of this.scene.objects) {this.sound.dropTrack(o.track)} for (const id of [...this.sound.tracks.keys()]) {this.sound.dropTrack(id)} this.scene.objects = []; this.past = []; this.seconds = 1; this.selectedId = null; this.isDemo = false; this.gest = this.take = null; this.scene.loop = null; this.tracks.picked.clear(); this.tracks.fitted = false}
    async demoSound(file) {const buffer = await this.sound.context.decodeAudioData(await asset(file + ".mp3")), length = songFrames(file); return Array.from({length: buffer.numberOfChannels}, (_, c) => {const p = new Float32Array(length); p.set(buffer.getChannelData(c).subarray(0, length)); return toInt16(p)})}
    async loadDemo(key = "hydrogen") {
        if (this.fetching || !(await this.setAside())) {return}
        key = SONGS[key] ? key : "hydrogen"; const song = SONGS[key]; this.fetching = true; let done = 0, all
        try {this.progress(0, `Bringing in ${song.title}`); all = await Promise.all(song.tracks.map(async t => {const planes = await this.demoSound(t.file); this.progress(++done / song.tracks.length); return [t, planes]}))} catch (error) {this.progress(null); throw error} finally {this.fetching = false}
        const was = this.isPlaying; this.play(false); this.dropAll(); this.scene = newScene(); this.isDemo = true; this.seconds = .1; this.title = key === "house" ? "Untitled" : song.title; this.file = null; this.scene.song = key; this.seek(0)
        for (const [t, planes] of all) {this.sound.tracks.get(this.addSound(t.name, planes, t.part ? {look: t.look, part: t.part, loud: t.loud} : {}).track).demo = t.file}
        placeSong(this.scene, key); this.scene.bpm = song.bpm
        let older = false
        // moves made before sessions were kept whole
        if (key === "house") {try {const kept = JSON.parse(localStorage.getItem(STORE)); localStorage.removeItem(STORE); if (kept?.objects?.length === DEMO.length) {this.scene = this.rejoin(kept, new Map(kept.objects.map((o, i) => [DEMO[i][0], this.scene.objects[i].track])), true); this.scene.bpm = 84; older = true}} catch (_) {}}
        this.progress(null); this.edited(); this.selectedId = this.scene.objects[0]?.id; this.settled(older); this.changeSpace(); this.touch(true); if (was) {this.play(true)}
    }
    // a saved scene, with its recordings found again under their new names
    rejoin(saved, tracks, demo = false) {
        const fresh = this.scene.objects, find = (o, src) => demo ? tracks.get(DEMO[saved.objects.findIndex(q => q.track === src)]?.[0]) ?? tracks.get(o.name) : tracks.get(src)
        return {...newScene(), clear: !saved.objects.some(o => o.swarm), ...saved, desk: {...newScene().desk, ...saved.desk}, objects: saved.objects.map(o => {
            const track = find(o, o.track), whole = fresh.find(q => q.track === track), clips = o.clips?.length || Array.isArray(o.clips) && o.auto !== undefined ? o.clips.map(c => ({...c, src: find(o, c.src)})).filter(c => c.src) : whole?.clips ?? []
            return {...newObject(o.name), ...o, track, clips}
        })}
    }
    // a new, empty session: no sounds, nothing built, the clean open ground. What was open and unsaved goes one step back
    // first, so Session › Bring back the last session fetches it again.
    // the Open menu in the bar: a file, or one of the recent sessions
    recentMenu(on) {
        let m = $("recentmenu"); if (!m) {m = document.createElement("div"); m.id = "recentmenu"; m.setAttribute("role", "dialog"); m.ariaLabel = "Open"; m.hidden = true; document.body.append(m); addEventListener("keydown", e => {if (e.key === "Escape" && !m.hidden) {m.hidden = true}})}
        on ??= m.hidden; m.hidden = !on; $("openrecent").ariaPressed = String(on); if (!on) {return}
        const ago = at => {const x = (Date.now() - at) / 60000; return x < 2 ? "just now" : x < 60 ? `${Math.round(x)} min ago` : x < 1440 ? `${Math.round(x / 60)} h ago` : `${Math.round(x / 1440)} days ago`}
        const b = (label, small, fn) => {const e = document.createElement("button"); e.type = "button"; const n = document.createElement("b"); n.textContent = label; e.append(n); if (small) {const s = document.createElement("small"); s.textContent = small; e.append(s)} e.onclick = () => {m.hidden = true; $("openrecent").ariaPressed = "false"; fn()}; return e}
        const head = document.createElement("div"); head.className = "rmhead"; const h = document.createElement("strong"); h.textContent = "Open"; const x = document.createElement("button"); x.type = "button"; x.className = "shutx"; x.textContent = "×"; x.ariaLabel = "Close"; x.onclick = () => this.recentMenu(false); head.append(h, x)
        m.replaceChildren(head, b("Open a file…", "a saved session, sounds, a project", () => this.openPicker()), b("New session", "an empty room", () => this.newSession()))
        if (this.hasLast) {m.append(b("Bring back the last session", "what was open before this one", () => this.bringBack()))}
        const list = this.recentList, t = document.createElement("div"); t.className = "rmtitle"; t.textContent = list.length ? "Open recent" : "Nothing recent yet: sessions you save, open or leave show here"; m.append(t)
        for (const r of list) {m.append(b(r.name, `${ago(r.at)} · ${r.from === "file" ? "from its file" : "kept in this browser"}${r.n ? ` · ${r.n} sounds` : ""}`, r.open))}
    }
    async newSession() {
        // the session that is open, saved or not, is kept a step back, so it can always be fetched again
        if (this.ready && this.scene.objects.length) {
            try {await this.keepNow(); await this.shelf.turn(); this.hasLast = true; await this.rememberNow()} catch (_) {if (!(await this.setAside())) {return}}
        }
        const was = this.isPlaying; this.play(false); this.dropAll(); this.scene = newScene(); this.isDemo = false; this.seconds = .1; this.title = "Untitled"; this.file = null
        this.selectedId = null; this.also?.clear(); this.past = []; this.seek(0); this.settled(); this.changeSpace?.(); this.touch(true); this.paneStale = true
        this.say(this.hasLast ? "A new session. What was open is kept: Session › Bring back the last session fetches it." : "A new session: drop sounds in, or choose them in Session.")
        if (was) {this.play(false)}
    }
    async clear() {if (!(await this.setAside())) {return} this.play(false); this.dropAll(); this.scene.props = []; this.title = "Untitled"; this.file = null; this.settled(); this.touch(true)}

    // ---------------------------------------------------------------- keeping it
    // what is in the room now counts as saved, or not
    settled(changed = false) {this.savedAs = changed ? null : bare(this.scene); this.keep()}
    slot() {
        const sounds = [...new Set(this.scene.objects.flatMap(o => [o.track, ...o.clips.map(c => c.src)]))].filter(id => this.sound.tracks.has(id)), demo = {}
        for (const id of sounds) {const d = this.sound.tracks.get(id).demo; if (d) {demo[id] = d}}
        return {scene: JSON.parse(bare(this.scene)), sounds, demo, title: this.title, file: this.file, isDemo: this.isDemo, unsaved: this.unsaved, at: Date.now()}
    }
    // within a second of any change, however busy the room is
    keep() {this.keeper ??= setTimeout(() => this.keepNow().catch(() => {}), 300)}
    async keepNow() {
        clearTimeout(this.keeper); this.keeper = null; if (!this.ready || this.replacing) {return} const now = bare(this.scene), was = this.unsaved; this.unsaved = now !== this.savedAs; if (was !== this.unsaved) {this.paneStale = true} $("save").classList.toggle("due", this.unsaved)
        const mark = now + this.title + this.unsaved + (this.file?.name ?? ""); if (mark === this.kept) {return}
        try {await this.shelf.put("now", this.slot(), this.sound.tracks); this.kept = mark; this.paneStale = true} catch (error) {console.debug("No safety copy:", error.message); this.kept = null; if (!this.toldNoCopy && this.unsaved && !this.isDemo) {this.toldNoCopy = true; this.say("This browser is not keeping a safety copy. Save to a file before you leave.")} throw error}
    }
    // before something else takes the room: what is here goes one step back, so it can be fetched again
    async setAside() {
        if (!this.ready) {return true} this.unsaved = bare(this.scene) !== this.savedAs
        if (!this.unsaved || !this.scene.objects.length) {return true}
        try {await this.keepNow(); await this.shelf.turn(); this.hasLast = true; await this.rememberNow(); return true} catch (_) {
            if (performance.now() - (this.warned ?? -1e9) < 8000) {return true} this.warned = performance.now(); this.say("What is open is not saved. Do that again to replace it."); return false
        }
    }
    // put a kept session back in the room, sounds and all
    async putBack(slot) {
        this.play(false); const parts = []
        for (const [i, id] of slot.sounds.entries()) {
            this.progress(i / slot.sounds.length, "Putting it all back"); let planes
            if (slot.demo[id]) {try {planes = await this.demoSound(slot.demo[id])} catch {continue}} else {const r = await this.shelf.get(id, "sounds"); if (!r) {continue} planes = await unpack(r)}
            parts.push([id, planes])
        }
        if (slot.sounds.length && !parts.length) {throw new Error("its sounds are gone")}
        this.replacing = true
        try {
            this.dropAll(); for (const [id, planes] of parts) {this.sound.addTrack(id, planes); if (slot.demo[id]) {this.sound.tracks.get(id).demo = slot.demo[id]}}
            const base = newScene(); this.scene = {...base, clear: !slot.scene.objects.some(o => o.swarm), ...slot.scene, desk: {...base.desk, ...slot.scene.desk}}; this.isDemo = slot.isDemo; this.title = slot.title; this.file = slot.file ?? null
        } finally {this.replacing = false}
        this.progress(null); this.edited(); this.selectedId = this.scene.objects[0]?.id ?? null; this.settled(slot.unsaved); this.changeSpace(); this.touch(true)
    }
    // recent sessions: files this browser may open again, and copies it keeps itself (which work in every browser)
    async rememberNow() {if (!this.scene.objects.length || (this.isDemo && !this.unsaved)) {return} try {this.copies = await this.shelf.remember(this.title || "Untitled"); this.paneStale = true} catch (_) {}}
    get recentList() {
        const files = (this.recents ?? []).map(r => ({name: r.name, at: r.at, from: "file", open: () => this.openRecent(r.handle)}))
        const kept = (this.copies ?? []).map(c => ({name: c.name, at: c.at, from: "browser", n: c.n, open: () => this.openCopy(c.key)}))
        return [...files, ...kept.filter(k => !files.some(f => f.name === k.name && Math.abs(f.at - k.at) < 120000))].sort((a, b) => b.at - a.at).slice(0, 10)
    }
    async openCopy(key) {
        try {const slot = await this.shelf.get(key); if (!slot) {this.say("That copy is not here any more."); return} if (!(await this.setAside())) {return} await this.putBack(slot); this.say(`${this.title} is open again.`)} catch (error) {this.progress(null); this.say(`It could not be opened: ${error.message}`)}
    }
    async bringBack() {
        try {const last = await this.shelf.get("last"); if (!last) {this.say("There is nothing to bring back."); return} if (!(await this.setAside())) {return} await this.putBack(last); this.say("Back where it was.")} catch (error) {this.progress(null); this.say(`It could not be brought back: ${error.message}`)}
    }
    async openPicker() {
        if (this.picker) {
            try {const handles = await showOpenFilePicker({multiple: true}); const files = await Promise.all(handles.map(h => h.getFile())); await this.openFiles(files, handles.length === 1 ? handles[0] : null); return} catch (error) {if (error.name === "AbortError") {return} this.picker = false}
        }
        const f = document.createElement("input"); f.type = "file"; f.multiple = true; f.onchange = () => this.openFiles(f.files); f.click()
    }
    async openRecent(handle) {try {if (!(await allowed(handle, "read"))) {this.say("The browser did not allow that file."); return} await this.openFiles([await handle.getFile()], handle)} catch (_) {this.say("That file is not there any more. It may have been moved or renamed.")}}
    async openFiles(files, handle = null) {
        files = [...files]; if (!files.length) {return}
        // a video is the picture to mix to, not a sound
        const pictures = files.filter(isVideo); if (pictures.length) {this.video.load(pictures[0]).catch(e => this.say(`The picture did not open: ${e.message}`)); files = files.filter(f => !isVideo(f)); if (!files.length) {return}}
        this.play(false)
        try {if (await this.openSession(files)) {this.progress(null); this.span(); this.touch(true); return}} catch (error) {console.warn(error); this.progress(null); this.say(`That did not open: ${error.message}`); this.span(); this.touch(true); return}
        const decode = async bytes => {const b = await this.sound.context.decodeAudioData(bytes); return {sampleRate: b.sampleRate, numberOfFrames: b.length, numberOfChannels: b.numberOfChannels, frames: Array.from({length: b.numberOfChannels}, (_, i) => b.getChannelData(i))}}
        const audio = async (name, bytes) => {const {frames} = await decode(bytes); return [name.replace(/^.*\//, "").replace(/\.[^.]+$/, "").slice(0, 40), frames.slice(0, 2)]}
        const incoming = []; let bpm = 0; let whole = null, lost = 0, project = false
        try {
            for (const [i, file] of files.entries()) {
                const ext = file.name.split(".").pop().toLowerCase(); this.progress(i / files.length, `Opening ${file.name}`)
                const bytes = await file.arrayBuffer()
                if (["od", "odb", "dawproject"].includes(ext)) {
                    project = true; const host = await loadHost(), engine = host.createEngineHost(engineAssets), open = {od: "openProject", odb: "openBundle", dawproject: "openDawProject"}[ext]
                    const result = await engine[open](bytes, {onProgress: u => this.progress(u, `openDAW is playing ${file.name}`)}, decode)
                    result.stems.forEach(s => incoming.push([s.name, s.channels])); lost += result.missing; bpm = result.bpm
                } else if (ext === "room" || ext === "zip") {
                    const {JSZip} = await loadHost(), zip = await JSZip.loadAsync(bytes).catch(() => {throw new Error(`${file.name} is damaged or incomplete`)}), saved = zip.file("room.json")
                    if (saved) {whole = {scene: JSON.parse(await saved.async("string")), zip, name: file.name.replace(/\.(room|zip)$/i, ""), handle: ext === "room" ? handle : null}; break}
                    for (const entry of Object.values(zip.files)) {if (!entry.dir && !/^__MACOSX|\/\./.test(entry.name) && /\.(wav|mp3|flac|ogg|opus|m4a|aif|aiff|webm)$/i.test(entry.name)) {incoming.push(await audio(entry.name, await entry.async("arraybuffer")))}}
                } else {incoming.push(await audio(file.name, bytes))}
            }
            if (whole) {await this.openRoom(whole)}
            else if (incoming.length) {
                if (this.isDemo || project) {if (!(await this.setAside())) {this.progress(null); return} this.dropAll(); this.scene.props = []; this.file = null; this.title = files.length === 1 ? files[0].name.replace(/\.[^.]+$/, "").slice(0, 60) : "Untitled"; this.savedAs = null}
                if (this.scene.objects.length === 0) {this.seconds = .1}
                const first = this.scene.objects.length
                for (const [name, planes] of incoming) {this.addSound(name, planes)} if (bpm) {this.scene.bpm = bpm}
                this.scene.objects.slice(first).forEach((o, i, list) => fan(o, i, list.length))
                this.selectedId = this.scene.objects[first].id; this.edited(); this.showTracks(true); this.say(lost ? `${lost} samples are not inside this project, so those parts are silent. An openDAW bundle (.odb) carries them.` : `${incoming.length} ${incoming.length === 1 ? "sound" : "sounds"} in the room. Press play.`); this.listenAll()
            } else {this.say("Nothing in there that I can play.")}
        } catch (error) {console.warn(error); this.say(`That did not open: ${error.message}`)}
        this.progress(null); this.span(); this.touch(true)
    }
    // a whole folder may be dropped: everything in it, with where it lay
    async dropped(data) {
        const items = [...(data.items ?? [])].map(i => i.webkitGetAsEntry?.()).filter(Boolean); if (!items.some(i => i.isDirectory)) {if (data.files.length) {this.openFiles(data.files)} return}
        const out = [], walk = async (e, at) => {if (e.isFile) {const f = await new Promise((ok, no) => e.file(ok, no)).catch(() => null); if (f) {f.at = at + f.name; out.push(f)}} else {const r = e.createReader(); for (;;) {const l = await new Promise((ok, no) => r.readEntries(ok, no)); if (!l.length) {break} for (const q of l) {await walk(q, `${at}${e.name}/`)}}}}
        this.progress(0, "Looking through the folder"); for (const i of items) {await walk(i, "")} this.progress(null); this.openFiles(out)
    }
    // any recording as plain numbers at 48 kHz, whatever the browser thinks of its kind
    async samples(bytes, name) {
        const slow = async (planes, rate) => {if (Math.abs(rate - 48000) < 1) {return planes} const c = new OfflineAudioContext(planes.length, Math.ceil(planes[0].length * 48000 / rate), 48000), b = c.createBuffer(planes.length, planes[0].length, rate), s = c.createBufferSource(); planes.forEach((p, i) => b.copyToChannel(p, i)); s.buffer = b; s.connect(c.destination); s.start(); const r = await c.startRendering(); return planes.map((_, i) => r.getChannelData(i))}
        const vorbis = async b => {const {OggVorbisDecoder} = await loadHost(), d = new OggVorbisDecoder(); await d.ready; const r = await d.decodeFile(new Uint8Array(b)); d.free(); if (!r.channelData.length || !r.samplesDecoded) {throw new Error(`${name} could not be decoded`)} return slow(r.channelData, r.sampleRate)}
        if (/\.mogg$/i.test(name)) {return vorbis(openMogg(bytes))} if (/\.aif[fc]?$/i.test(name)) {const a = readAiff(bytes); if (a) {return slow(a.planes, a.rate)}} const spare = /\.og[ga]$/i.test(name) ? bytes.slice(0) : null
        try {const b = await this.sound.context.decodeAudioData(bytes); return Array.from({length: b.numberOfChannels}, (_, i) => b.getChannelData(i))} catch (e) {if (spare) {return vorbis(spare)} throw new Error(`${name} is of a kind this browser cannot decode`)}
    }
    // sessions of other programs, and multitracks packed in one file. False when it is neither
    async openSession(files) {
        let list = files.map(f => ({path: f.at || f.webkitRelativePath || f.name, size: f.size, read: n => (n ? f.slice(0, n) : f).arrayBuffer()}))
        if (files.length === 1 && /\.(zip|logicx)$/i.test(files[0].name)) {const {JSZip} = await loadHost(), zip = await JSZip.loadAsync(await files[0].arrayBuffer()).catch(() => null); if (!zip) {if (/logicx$/i.test(files[0].name)) {throw new Error("a Logic project is a folder. Drop the folder itself, or compress it and drop the .zip")} return false} if (zip.file("room.json")) {return false} list = Object.values(zip.files).filter(e => !e.dir).map(e => ({path: e.name, size: e._data?.uncompressedSize ?? 0, read: () => e.async("arraybuffer")}))}
        const moggs = list.filter(f => /\.mogg$/i.test(f.path)), plan = moggs.length ? null : await planFrom(list); if (!plan && !moggs.length) {return false}
        const fresh = async title => {if (!(await this.setAside())) {return false} this.dropAll(); this.scene.props = []; this.file = null; this.title = title.slice(0, 60); this.savedAs = null; this.seconds = .1; return true}, finish = said => {this.scene.objects.forEach((o, i, l) => {if (!o.set) {fan(o, i, l.length)} delete o.set}); this.selectedId = this.scene.objects[0]?.id ?? null; this.edited(); this.showTracks(true); this.say(said); this.listenAll()}
        if (moggs.length) {
            const f = moggs[0], sheet = list.find(q => /\.(dta|txt)$/i.test(q.path)); this.progress(.2, `Opening ${f.path}`); const planes = await this.samples(await f.read(), f.path), parts = partsOf(sheet ? new TextDecoder().decode(await sheet.read()) : "", planes.length) ?? pairUp(planes); if (!(await fresh(f.path.replace(/^.*\//, "").replace(/\.mogg$/i, "")))) {return true}
            for (const [name, c] of parts) {const own = c.map(i => planes[i]); if (own.some(p => p.some(v => Math.abs(v) > 1e-4))) {this.addSound(name, own)}} finish(sheet ? `${this.scene.objects.length} parts, named from the song list.` : `${this.scene.objects.length} parts. A .mogg does not name them, so listen and rename; press a part's picture to do it.`); return true
        }
        const made = new Map(), missing = new Set(), need = new Set(); let done = 0; const key = c => `${c.file}|${c.mate ?? ""}`; for (const t of plan.tracks) {for (const c of t.clips) {need.add(key(c))}}
        if (![...need].some(k => locate(k.split("|")[0], plan.sound))) {throw new Error(`the recordings are not here. A ${plan.kind} project only points at them: choose or drop the whole project folder, or a .zip of it`)} if (!(await fresh(plan.title))) {return true}
        for (const t of plan.tracks) {for (const c of t.clips) {
            const k = key(c); if (made.has(k) || missing.has(k)) {continue} this.progress(done++ / need.size, `Bringing in ${c.file.replace(/^.*[\\/]/, "")}`); const f = locate(c.file, plan.sound), g = c.mate && locate(c.mate, plan.sound); if (!f) {missing.add(k); continue}
            try {const bytes = await f.read(), stamp = plan.stamps ? stampOf(bytes) : null; let planes = (await this.samples(bytes, f.path)).slice(0, 2); if (g && g !== f) {const q = await this.samples(await g.read(), g.path); planes = [planes[0], q[0]]; if (q[0].length !== planes[0].length) {const n = Math.min(q[0].length, planes[0].length); planes = planes.map(p => p.subarray(0, n))}} const id = "t" + Math.random().toString(36).slice(2, 10), differs = planes[1] && planes[1].some((v, i) => i % 7 === 0 && Math.abs(v - planes[0][i]) > 1e-5), ints = hold(differs ? planes : [planes[0]]), long = ints[0].length / 48000; this.sound.addTrack(id, ints); made.set(k, {id, long, stamp})} catch (e) {console.warn(e); missing.add(k)}
        }}
        for (const t of plan.tracks) {
            let clips = []; for (const c of t.clips) {const m = made.get(key(c)); if (!m) {continue} const from = c.stamp != null && m.stamp != null ? Math.max(0, c.stamp - m.stamp) : c.from; let left = c.len ?? m.long - from, at = c.at, f0 = from; const lap = c.part?.[1] || m.long; let first = true; while (left > .002) {const room = (c.part ? c.part[0] + c.part[1] : m.long) - f0; if (room <= .001) {if (!c.loops || lap < .02) {break} f0 = c.part?.[0] ?? 0; continue} const len = Math.min(left, room), last = left - len <= .002 || !c.loops; clips.push({...wholeClip(m.id, m.long), at: Math.max(0, at), from: f0 + Math.max(0, -at), len: len - Math.max(0, -at), fi: first ? Math.min(c.fi, len) : 0, fo: last ? Math.min(c.fo, len) : 0, gain: Math.round(200 * Math.log10(Math.max(1e-3, c.gain))) / 10}); at += len; left -= len; f0 += len; first = false; if (last) {break}}}
            clips = clips.filter(c => c.len > .002); if (t.takes) {clips = clips.filter((c, i) => !clips.slice(i + 1).some(d => Math.min(c.at + c.len, d.at + d.len) - Math.max(c.at, d.at) > c.len * .5))} if (!clips.length) {continue}
            const o = newObject(t.name.slice(0, 40), {track: clips[0].src, clips, color: colorAt(this.scene.objects.length), mute: t.mute, level: clamp(Math.round(200 * Math.log10(Math.max(.06, t.gain))) / 10, -24, 18)}); if (Math.abs(t.pan) > .02) {const a = panAngle(clamp(t.pan, -1, 1)) * Math.PI / 180; o.pos = [Math.sin(a) * 3.2, 1.5, -Math.cos(a) * 3.2]; o.rot = [0, Math.sin(-a / 2), 0, Math.cos(-a / 2)]; o.set = 1} this.scene.objects.push(o)
        }
        if (plan.bpm) {this.scene.bpm = Math.round(plan.bpm * 100) / 100} if (missing.size) {plan.notes.push(`${missing.size} ${missing.size === 1 ? "recording" : "recordings"} could not be found or read`)} finish(`${this.scene.objects.length} tracks from ${plan.kind}.${plan.notes.length ? ` ${plan.notes.map(n => n[0].toUpperCase() + n.slice(1)).join(". ")}.` : ""}`); this.sessionNotes = plan.notes; return true
    }
    async openRoom({scene, zip, name, handle}) {
        if (!Array.isArray(scene?.objects)) {throw new Error("this is not an Earlifter session")}
        // everything is read before the room is touched, so a damaged file changes nothing
        const used = new Set(scene.objects.flatMap(o => [o.track, ...(o.clips ?? []).map(c => c.src)])), sounds = []; used.delete(undefined); used.delete(null); let lost = 0
        for (const id of used) {const file = zip.file(`sounds/${id}.wav`); if (!file) {lost++; continue} const b = await this.sound.context.decodeAudioData(await file.async("arraybuffer")); sounds.push([id, Array.from({length: b.numberOfChannels}, (_, c) => b.getChannelData(c))]); this.progress(sounds.length / used.size, "Bringing in the sounds")}
        if (!(await this.setAside())) {return}
        this.replacing = true; const names = new Map()
        try {this.dropAll(); this.seconds = .1; for (const [id, planes] of sounds) {names.set(id, this.addSound(id, planes).track)} this.scene = this.rejoin(scene, names)} finally {this.replacing = false}
        this.title = name || "Untitled"; this.file = handle ?? null; this.edited(); this.selectedId = this.scene.objects[0]?.id ?? null; this.settled(); this.changeSpace()
        if (this.file) {this.shelf.recent(this.file).then(list => {this.recents = list; this.paneStale = true}).catch(() => {})}
        this.say(lost ? `${this.title} is open, but ${lost} of its sounds are missing from the file.` : `${this.title} is open.`)
    }
    // Save writes to the same file every time. Save as asks where. Where the browser has no file window, it downloads.
    async saveSession(as = false) {
        if (this.saving) {return} if (!this.scene.objects.length && !this.scene.props.length) {this.say("There is nothing in the room to save."); return}
        this.saving = true
        try {
            let handle = as ? null : this.file; if (handle && !(await allowed(handle))) {handle = null}
            if (!handle && this.picker) {
                try {handle = await showSaveFilePicker({suggestedName: `${this.title.replace(/[\\/:*?"<>|]+/g, " ").trim() || "Untitled"}.room`, types: [{description: "Earlifter session", accept: {"application/octet-stream": [".room"]}}]})} catch (error) {if (error.name === "AbortError") {return} this.picker = false}
            }
            if (!handle && (as || this.title === "Untitled")) {
                if (!this.naming) {this.naming = true; this.open("files", false); this.say("Give it a name, then press Save."); setTimeout(() => {const f = $("t-name"); f?.focus(); f?.select()}, 80); return}
            }
            this.naming = false; this.progress(0, "Packing the session"); const text = bare(this.scene)
            const tracks = [...new Set(this.scene.objects.flatMap(o => [o.track, ...o.clips.map(c => c.src)]))].filter(id => this.sound.tracks.has(id)), files = [["room.json", new TextEncoder().encode(text)]]
            for (const [i, id] of tracks.entries()) {const planes = await this.sound.planes(id); files.push([`sounds/${id}.wav`, WavFile.encodePcm({format: planes[0] instanceof Float32Array ? "float32" : "int16", sampleRate: 48000, numberOfFrames: planes[0].length, numberOfChannels: planes.length, frames: planes})]); this.progress(i / tracks.length)}
            const blob = zipOf(files)
            if (handle) {
                const w = await handle.createWritable(); try {await w.write(blob); await w.close()} catch (error) {await w.abort?.().catch(() => {}); throw error}
                this.file = handle; this.title = handle.name.replace(/\.room$/i, ""); this.shelf.recent(handle).then(list => {this.recents = list; this.paneStale = true}).catch(() => {})
            } else {await this.saveFile(`${this.title.replace(/[^\p{L}\p{N} ._-]+/gu, " ").trim() || "Untitled"}.room`, blob)}
            this.savedAs = text; this.keepNow().then(() => this.rememberNow()).catch(() => {}); this.say(handle ? `Saved to ${handle.name}.` : `${this.title}.room is saved.`)
        } catch (error) {this.say(`Not saved: ${error.message}`)} finally {this.saving = false; this.progress(null); this.touch()}
    }
    async saveFile(filename, blob) {
        const downloads = await Promise.race([Promise.resolve(globalThis.claude?.use?.("downloads")).catch(() => null), new Promise(r => setTimeout(r, 2500, null))])
        if (downloads) {await downloads.save({filename, data: blob}); return}
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000)
    }
    async renderNow(seconds = this.seconds, format = "uhj") {const {wav} = await this.sound.render(JSON.parse(bare(this.scene)), format, {ear: {pos: SEAT, basis: basisOf([0, 0, 0, 1])}, seconds, bits: 16, normalise: true}); return wav}
    async print() {
        const e = this.export; if (e.busy || !this.scene.objects.length) {return}
        e.busy = true; e.progress = 0; const resume = this.isPlaying; this.play(false); this.paneStale = true
        try {
            const ear = e.from === "here" ? this.earNow() : {pos: SEAT, basis: basisOf([0, 0, 0, 1])}
            if (e.format === "atmos") {const {blob, lufs, peak, objects} = await this.sound.atmos(JSON.parse(bare(this.scene)), {ear, seconds: this.seconds, title: this.title, onProgress: (u, text) => {e.progress = u; this.progress(u, text)}}); await this.saveFile(`${this.title.replace(/[^\p{L}\p{N} ._-]+/gu, " ").trim() || "earlifter"} Atmos ADM.wav`, blob); this.say(`Printed: a bed, ${objects} moving objects, ${lufs.toFixed(1)} LUFS, peak ${peak.toFixed(1)} dB. Check it in an Atmos renderer before release.`); return}
            const {wav, peak} = await this.sound.render(JSON.parse(bare(this.scene)), e.format, {ear, seconds: this.seconds, bits: e.bits, normalise: e.normalise, onProgress: u => {e.progress = u; this.progress(u, `Printing ${EXPORTS[e.format].name.toLowerCase()}`)}})
            await this.saveFile(`earlifter-${e.format === "foa" ? "ambix-4ch" : e.format === "toa" ? "ambix-16ch" : e.format}.wav`, new Blob([wav], {type: "audio/wav"}))
            this.say(peak > 1 && !e.normalise ? "Printed. It was over full scale, so it was turned down to fit." : "Printed.")
        } catch (error) {console.warn(error); this.say(`Not printed: ${error.message}`)} finally {e.busy = false; this.progress(null); if (resume) {this.play(true)} this.paneStale = true}
    }
    async recordVoice() {
        if (this.recording) {this.recorder.stop(); return}
        try {
            const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}), chunks = [], at = this.playing ? this.now() : 0
            this.recorder = new MediaRecorder(stream); this.recorder.ondataavailable = e => chunks.push(e.data)
            this.recorder.onstop = async () => {
                stream.getTracks().forEach(t => t.stop()); this.recording = false
                try {
                    const b = await this.sound.context.decodeAudioData(await new Blob(chunks).arrayBuffer()), take = b.getChannelData(0), late = (this.sound.context.outputLatency || .03) + .02, p = new Float32Array(take)
                    const o = this.addSound("Voice", [p], {pos: [.1, 1.6, -4.4], size: [.3, .4, .3]}); o.clips[0].at = Math.max(0, at - late); this.edited(); this.select(o.id); this.onTake?.(o, p, b.sampleRate, o.clips[0].at)
                } catch (error) {this.say(`The take could not be read: ${error.message}`)}
                this.touch(true)
            }
            this.recorder.start(); this.recording = true; this.say("Recording. Press again to stop."); this.touch()
        } catch (_) {this.say("No microphone here. Open the downloaded file in your browser to record.")}
    }

    // ---------------------------------------------------------------- transport
    get playing() {return this.isPlaying}
    play(on = !this.isPlaying) {this.isPlaying = on; this.sound.send({type: "play", on}); this.anchor = null; $("play").innerHTML = icon(on ? "Pause" : "Play"); $("play").ariaLabel = on ? "Pause" : "Play"}
    // where a sound really is just now, its own movement included
    poseNow(o) {return objectPose(this.seen(o), this.now())}
    // While the tape is being pulled, the song is heard at the speed it moves (Scrub sound in Console only)
    get scrubbing() {return !!this.scrubHeld}
    set scrubbing(v) {v = !!v; if (v === !!this.scrubHeld) {return} this.scrubHeld = v; const heard = v && this.scrubSound !== false && !this.isPlaying; this.sound?.send?.({type: "scrub", on: heard}); this.onScrub?.(v)}
    seek(t) {if (this.scrubHeld && this.scrubSound !== false && !this.isPlaying) {this.sound.send({type: "scrubTo", t}); this.sound.state = {...this.sound.state, t}; this.anchor = null; return} this.sound.send({type: "seek", t}); this.sound.state = {...this.sound.state, t}; this.anchor = null}
    now() {
        const s = this.sound.state
        if (!this.anchor || this.anchor.t !== s.t) {this.anchor = {t: s.t, at: performance.now()}}
        const t = s.t + (this.isPlaying ? Math.min(.15, (performance.now() - this.anchor.at) / 1000) : 0)
        return t
    }
    // what you listen to is what you print, until you choose otherwise under Print
    async listen(mode) {this.sound.setWidth(this.scene.width ?? .8); await this.sound.listen(mode); $("listen").value = mode; this.export.format = mode; this.paneStale = true; this.uhjNote = mode !== "uhj"; this.say(`${LISTEN[mode].name}: ${LISTEN[mode].say}. Print will match.`); this.drawUhj()}
    // said plainly whenever anything but UHJ is chosen, with the way back beside it
    drawUhj() {const el = $("uhj"), off = this.uhjNote && this.sound.mode !== "uhj"; if (el.hidden === off) {el.hidden = !off; this.lay?.()}}
    say(text) {const el = $("say"); el.textContent = text; el.classList.add("on"); clearTimeout(this.hush); this.hush = setTimeout(() => el.classList.remove("on"), 4200)}
    progress(u, text) {this.working = u !== null; const el = $("work"); el.hidden = u === null; if (u !== null) {$("workbar").style.width = `${u * 100}%`; if (text) {$("worktext").textContent = text}}}

    // ---------------------------------------------------------------- the picture
    build() {
        const r = this.renderer = new T.WebGLRenderer({canvas: $("view"), antialias: true, alpha: true, powerPreference: "high-performance"})
        r.setPixelRatio(this.sharp = Math.min(devicePixelRatio, HANDHELD ? 1.5 : 2)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05
        r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.xr.enabled = true; r.xr.setFoveation(1)
        const world = this.world = new T.Scene(); this.rig = new T.Group(); this.camera = new T.PerspectiveCamera(66, 1, .03, 600); this.rig.add(this.camera); world.add(this.rig)
        this.camera.position.set(...SEAT)
        const pm = new T.PMREMGenerator(r); world.environment = pm.fromScene(new RoomEnvironment(), .04).texture; world.environmentIntensity = .28; photograph(r, world.environment)
        this.hemi = new T.HemisphereLight("#9fb4bd", "#3a2418", .5); this.sun = new T.DirectionalLight("#fff", 0); world.add(this.hemi, this.sun)
        const key = this.key = new T.SpotLight("#ffd3a0", 26, 9, .82, .7, 1.6); key.position.set(.3, 2.85, .5); key.target.position.set(-.05, .75, -1.05); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.camera.near = .4; key.shadow.camera.far = 6
        this.booth = new T.PointLight("#ffab5e", 13, 9, 1.7); this.booth.position.set(-1.7, 1.9, -6); this.boothTop = new T.PointLight("#ffd9a8", 10, 7, 1.6); this.boothTop.position.set(.4, 2.8, -4.3)
        this.hallLight = new T.PointLight("#ffbf80", 150, 34, 1.6); this.hallLight.position.set(1, 6.6, -12)
        world.add(key, key.target, this.booth, this.boothTop, this.hallLight)
        const {walls, hall} = buildRooms(); this.walls = walls; this.hall = hall; world.add(walls, hall)
        this.desk = buildConsole(); world.add(this.desk.group)
        const disc = this.platform = new T.Mesh(new T.CylinderGeometry(2.35, 2.45, .09, 72), new T.MeshStandardMaterial({color: "#5b3a24", roughness: .55})); disc.position.y = -.05; disc.receiveShadow = true; world.add(disc)
        this.space = new T.Group(); world.add(this.space); this.things = new T.Group(); world.add(this.things)
        const chair = this.chair = new T.Group(), hide = new T.MeshStandardMaterial({color: "#1b1c1e", roughness: .5}), chrome = new T.MeshStandardMaterial({color: "#b8bec1", roughness: .25, metalness: .95})
        const part = (g, m, x, y, z) => {const q = new T.Mesh(g, m); q.position.set(x, y, z); chair.add(q); return q}
        part(new T.CylinderGeometry(.24, .22, .09, 30), hide, 0, .75, .1); part(new T.BoxGeometry(.42, .5, .08), hide, 0, 1.11, .36); part(new T.CylinderGeometry(.03, .03, .66, 12), chrome, 0, .39, .1); part(new T.CylinderGeometry(.27, .3, .03, 30), chrome, 0, .03, .1)
        // a head, so you can see where the ears are from above
        part(new T.SphereGeometry(.1, 24, 18), new T.MeshStandardMaterial({color: "#d8cdb8", roughness: .8}), 0, 1.48, 0).scale.set(.85, 1.15, 1); part(new T.ConeGeometry(.02, .05, 10), hide, 0, 1.48, -.11).rotation.x = -Math.PI / 2; for (const x of [-.095, .095]) {part(new T.SphereGeometry(.035, 14, 10), hide, x, 1.48, 0)}
        world.add(chair); chair.visible = false
        this.veil = new T.Mesh(new T.SphereGeometry(.25, 16, 10), new T.MeshBasicMaterial({color: "#050607", transparent: true, opacity: 0, side: T.BackSide, depthTest: false, depthWrite: false})); this.veil.renderOrder = 100; this.veil.visible = false; this.camera.add(this.veil)
        world.add(this.loom.group, this.glass.group, this.tape.group, this.match.group, this.tricks.group, this.clouds.group, this.crowds.group, this.playing_.group, this.lab.group, this.lab.ground); this.padMap = new T.CanvasTexture(Object.assign(document.createElement("canvas"), {width: 1000, height: 520})); this.padMap.colorSpace = T.SRGBColorSpace; this.pad = new T.Mesh(new T.PlaneGeometry(.8, .416), new T.MeshBasicMaterial({map: this.padMap, toneMapped: false, fog: false, transparent: true})); this.pad.position.set(.82, 1.3, -.42); this.pad.rotation.set(-.15, -1.0, 0, "YXZ"); this.pad.visible = false; world.add(this.pad); this.frames = 0
        this.slate = new Slate(this); this.slate.mesh.position.set(-.86, 1.18, -.34); this.slate.mesh.rotation.set(-.22, 1.05, 0, "YXZ"); world.add(this.slate.mesh)
        this.tracks = new Tracks(this); this.boardMap = new T.CanvasTexture(this.tracks.canvas); this.boardMap.colorSpace = T.SRGBColorSpace; this.boardMap.generateMipmaps = false; this.boardMap.minFilter = T.LinearFilter
        this.board = new T.Mesh(new T.PlaneGeometry(1.5, .6), new T.MeshBasicMaterial({map: this.boardMap})); const back = new T.Mesh(new T.BoxGeometry(1.54, .64, .02), new T.MeshStandardMaterial({color: "#5a3018", roughness: .5})); back.position.z = -.012; this.board.add(back); this.board.position.set(-.06, 1.2, -.92); this.board.rotation.x = -.3; this.board.visible = false; world.add(this.board)
        this.ray = new T.Raycaster(); this.ray.far = 600
        const size = () => {const w = innerWidth, h = innerHeight; if (!r.xr.isPresenting) {r.setSize(w, h, false)} this.camera.aspect = w / h; this.camera.fov = w < h ? 78 : 62; this.camera.updateProjectionMatrix()}
        addEventListener("resize", size); size()
        this.showSpace(); r.setAnimationLoop((time, frame) => this.frame(time, frame))
    }
    changeSpace() {if (this.shown !== this.scene.space) {this.fade = 1}}
    showWalls() {const seen = this.shown === "Control room" && !this.ar && (this.view === "seat" || this.renderer.xr.isPresenting); this.walls.visible = seen; this.hall.userData.beams.visible = this.view === "seat" || this.renderer.xr.isPresenting; this.platform.visible = !seen && !this.ar}
    showSpace() {
        setGround(this.scene); const name = this.scene.space; if (this.shown === name) {return} this.shown = name; const glassy = ground.y < 0; Object.assign(this.platform.material, {transparent: glassy, opacity: glassy ? .3 : 1, depthWrite: !glassy, needsUpdate: true})
        this.guideFloor?.removeFromParent(); this.guideFloor?.traverse(m => {m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose?.()}); this.guideFloor = glassy && !this.ar ? guideFloor(name !== "Open ground") : null; if (this.guideFloor) {this.world.add(this.guideFloor)}
        const home = name === "Control room", inHall = home || name === "Big studio", passthrough = this.ar
        this.hall.visible = inHall && !passthrough; this.showWalls()
        this.space.traverse(m => {m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose?.()}); this.space.clear()
        this.booth.intensity = home ? 9 : 0; this.boothTop.intensity = home ? 8 : 0; this.hallLight.intensity = inHall ? (home ? 150 : 260) : 0; this.key.intensity = home ? 26 : 15; this.sun.intensity = 0
        this.world.fog = null; this.world.background = passthrough ? null : new T.Color("#0a0d0f"); this.hemi.color.set("#9fb4bd"); this.hemi.groundColor.set("#3a2418"); this.hemi.intensity = home ? .5 : .75
        if (!inHall && !passthrough) {
            const g = buildSpace(name), {fog, sky, hemi, sun} = g.userData.look; this.space.add(g); this.motes = g.userData.motes
            this.world.background = new T.Color(fog && name !== "Canyon" ? fog[0] : sky); if (fog) {this.world.fog = new T.Fog(...fog)}
            this.hemi.color.set(hemi[0]); this.hemi.groundColor.set(hemi[1]); this.hemi.intensity = hemi[2] * 1.4; this.sun.color.set(sun[0]); this.sun.intensity = sun[1]; this.sun.position.set(...sun[2])
        }
        this.renderer.shadowMap.needsUpdate = true
    }
    syncBodies() {
        const seen = new Set()
        for (const o of this.scene.objects) {
            seen.add(o.id); let b = this.bodies.get(o.id)
            if (!b) {b = new Body(); b.mesh.userData.item = b.orb.userData.item = o.id; this.bodies.set(o.id, b); this.things.add(b.group, b.world)}
            b.shape(o)
        }
        for (const [id, b] of this.bodies) {if (!seen.has(id)) {b.dispose(); this.bodies.delete(id)}}
        seen.clear()
        for (const p of this.scene.props) {
            seen.add(p.id); let g = this.props.get(p.id); const key = propKey(p); if (g && g.userData.key !== key) {g.removeFromParent(); g = null}
            if (!g) {g = buildProp(p); g.userData.key = key; g.userData.item = p.id; this.props.set(p.id, g); this.things.add(g)}
            g.scale.set(...p.size)
        }
        for (const [id, g] of this.props) {if (!seen.has(id)) {g.removeFromParent(); this.props.delete(id)}}
    }
    drawThings(t) {
        const {voices} = this.sound.state, eye = this.eye, distant = this.view === "above" && !this.renderer.xr.isPresenting
        for (const o of this.scene.objects) {
            const b = this.bodies.get(o.id); if (!b) {continue}
            const {pos, rot, grow} = objectPose(o, t), [level = 0, gr = 0, gate = 1] = voices[o.id] ?? [], on = o.id === this.selectedId, glow = Math.min(1, level * 3.4)
            const dx = pos[0] - SEAT[0], dy = pos[1] - SEAT[1], dz = pos[2] - SEAT[2], d = Math.hypot(dx, dy, dz) + .01
            // the push is drawn as real distance, up to a point
            const back = Math.min(d * (Math.pow(10, Math.max(0, gr) / 20) - 1) * .5, d * .7 + .3), px = pos[0] + dx / d * back, py = pos[1] + dy / d * back, pz = pos[2] + dz / d * back
            b.group.position.set(px, py, pz); b.group.quaternion.set(...rot)
            const pulse = 1 + glow * .09; b.turn.scale.set(o.size[0] / 2 * pulse * grow, o.size[1] / 2 * pulse * grow, o.size[2] / 2 * pulse * grow)
            const reach = Math.hypot(...(o.swarm && o.unsplit ? o.unsplit : o.size)) / 2 * (o.swarm ? 1 : grow), far = Math.hypot(px - eye.x, py - eye.y, pz - eye.z)
            // the instrument stands inside; the body it was given is a skin of glass round it, and the orb goes round them both
            // a very broad sound keeps its true breadth in its body, while its orb grows more slowly, so that orbs do not swallow each other
            const big = Math.max(reach < .6 ? reach * 1.06 : .636 * Math.pow(reach / .6, .55), .16, far * .042), inner = o.amp ? Math.min(big * .5, Math.max(far * .04, reach * .5)) : Math.min(big * .8, big * .78)
            b.orb.position.set(px, py, pz); b.orb.quaternion.set(...rot); b.orb.scale.setScalar(big * (1 + glow * .07)); b.orb.visible = far > big * 1.05
            const U = b.orb.material.uniforms; U.glow.value = glow; U.on.value = on ? 1 : 0; b.orb.material.depthTest = !on || this.behindDesk(px, py, pz, eye); U.dim.value = o.mute ? .35 : 1
            b.actor.position.set(px, py + (o.amp ? o.size[1] / 2 * grow + inner * .82 : 0), pz); b.actor.quaternion.set(...rot); b.actor.scale.setScalar(inner * (1 + glow * .1)); b.actor.visible = !o.mute || on
            const shell = !o.swarm && (o.shape !== "Sphere" || o.material !== "Air" || o.texture !== "Smooth"); b.mesh.visible = !o.amp && shell
            b.material.emissiveIntensity = o.mute ? 0 : (.05 + glow * .5) / (1 + meanSize(o) * .5); b.material.transparent = true; b.material.depthWrite = false; b.material.opacity = (o.mute ? .1 : on ? .36 : .27) * Math.min(1, b.solid + .2)
            b.halo.visible = shell && !o.amp && glow > .02; b.halo.scale.setScalar(1.04 + glow * .5 / (1 + meanSize(o) * .8)); b.halo.material.opacity = .05 + glow * .12
            if (b.cab) {b.cab.userData.moving.forEach(m => m.position.z = 1.0 + glow * .1)}
            const aim = o.focus + (o.shape === "Horn" ? .25 : 0) + (o.amp ? .3 : 0); b.beam.visible = aim > .15 && (on || glow > .05); const long = 2.2 + aim * 1.6, wide = .5 + (1 - Math.min(1, aim)) * 1.9; b.beam.scale.set(wide, wide, long); b.beam.position.z = .5; b.beam.material.opacity = (on ? .05 : .015) + glow * .13
            b.doors.forEach((door, i) => {door.visible = o.door > .02; door.position.set((i ? 1 : -1) * (.5 + gate * .85), 0, 1.25)})
            const P = b.drop.geometry.attributes.position; P.setXYZ(0, px, py, pz); P.setXYZ(1, px, .01, pz); P.needsUpdate = true; b.foot.position.set(px, .02, pz); const fs = Math.max(1, d * .16); b.foot.scale.set(fs, 1, fs); b.drop.material.opacity = on ? .7 : .22; b.foot.material.opacity = on ? .9 : .3
            b.coil.visible = o.spring > .02
            if (b.coil.visible) {const C = b.coil.geometry.attributes.position, r = Math.min(.3, .05 + d * .01), ux = dz / d, uz = -dx / d, len = back + .12 + d * .1, sx = px - dx / d * len, sy = py - dy / d * len, sz = pz - dz / d * len; for (let i = 0; i < 90; i++) {const u = i / 89, a = u * 44, c = Math.cos(a) * r, s = Math.sin(a) * r; C.setXYZ(i, sx + (px - sx) * u + ux * c, sy + (py - sy) * u + s, sz + (pz - sz) * u + uz * c)} C.needsUpdate = true}
            b.trail.visible = on && o.motion === "Drawn" && !!o.path; b.trail.position.set(...o.pos); this.drawTrack(b, o, on)
            const near = Math.hypot(px - eye.x, py - eye.y, pz - eye.z), lift = Math.max(b.orb.scale.x, o.amp ? o.size[1] / 2 * grow + inner * 1.8 : 0) + .02 + near * .03
            b.tag.position.set(px, py + lift, pz); const k = this.renderer.xr.isPresenting ? .27 : innerHeight < 620 ? .3 : .235; b.tag.scale.set(k, k * 112 / 512, 1); b.tag.userData.write(this.take?.id === o.id || this.gest?.ripe && this.gest.o === o ? `● ${o.name}` : o.name, on || distant ? metres(d) : "", o.color, on, b.kind); b.tag.material.opacity = o.mute ? .4 : 1
        }
        for (const p of this.scene.props) {
            const g = this.props.get(p.id); if (!g) {continue}
            const {pos, rot, phase} = propPose(p, t); g.position.set(...pos); g.quaternion.set(...rot); const u = g.userData
            if (u.drift) {u.drift(p, performance.now() / 1000)} if (u.hub) {u.hub.rotation.z = phase} if (u.slats) {const open = clamp(.5 + 1.4 * Math.sin(phase)); u.slats.forEach(s => {s.rotation.y = open * 1.45})} if (u.cloud) {const q = 1 + .04 * Math.sin(performance.now() * .0011); g.scale.set(p.size[0] * q, p.size[1] * q, p.size[2] * q)} if (u.air) {const lv = this.sound.state.rooms?.[p.id] ?? 0; u.air.material.opacity += ((.03 + Math.min(.3, lv * 1.6)) - u.air.material.opacity) * .2} if (u.flow) {u.flow.offset.y = (performance.now() * .00045) % 1}
            u.frame.visible = p.id === this.selectedId
        }
        if (this.guideFloor) {this.guideFloor.visible = this.scene.guideFloor !== false; const k = this.scene.floorTint ?? .4; if (this.guideFloor.userData.k !== k) {this.guideFloor.userData.k = k; this.guideFloor.traverse(m => {if (m.material) {m.material.opacity = Math.min(1, m.userData.solid * (m.userData.line ? .35 + k * 1.1 : k * 2.2))}})}}
        this.drawPipes(); this.drawWay(t); this.guide.group.parent ?? this.things.add(this.guide.group, this.picture.group); this.picture.show(this.view === "above" && !this.renderer.xr.isPresenting); this.guide.lines = true; this.guide.show(this.selected ? {...this.selected, ...objectPose(this.seen(this.selected), t)} : null, this.view === "above" && !this.renderer.xr.isPresenting)
        if (this.motes) {this.motes.position.y = -(performance.now() * .00006 % 2)}
    }
    // the brass between a tube's two mouths
    drawPipes() {
        const live = new Set(); this.pipes ??= new Map()
        for (const a of this.scene.props) {
            if (!a.lead) {continue} const b = this.scene.props.find(q => q.id === a.mate); if (!b) {continue} live.add(a.id)
            const key = [a.pos, b.pos, a.rot, b.rot, a.size].join(); let m = this.pipes.get(a.id); if (m?.userData.key === key) {continue}
            const back = p => {const d = rotate(p.rot, 0, 0, -1, [0, 0, 0]), k = p.size[2] * .5; return [V(p.pos[0] + d[0] * k, p.pos[1] + d[1] * k, p.pos[2] + d[2] * k), V(...d)]}, [p0, d0] = back(a), [p1, d1] = back(b), L = Math.min(6, p0.distanceTo(p1) * .4)
            const shape = new T.TubeGeometry(new T.CubicBezierCurve3(p0, p0.clone().addScaledVector(d0, L), p1.clone().addScaledVector(d1, L), p1), 48, a.size[0] * .14, 10)
            if (!m) {m = new T.Mesh(shape, new T.MeshStandardMaterial({color: "#d9a441", metalness: .9, roughness: .3, envMapIntensity: 2.2})); this.pipes.set(a.id, m); this.things.add(m)} else {m.geometry.dispose(); m.geometry = shape} m.userData.key = key
        }
        for (const [id, m] of this.pipes) {if (!live.has(id)) {m.removeFromParent(); m.geometry.dispose(); this.pipes.delete(id)}}
    }
    // the way the chosen sound is taking to reach you, when it cannot come straight
    drawWay(t) {
        const o = this.selected ?? this.scene.objects.find(q => q.id === this.lastSound), S = this.scene
        if (!this.way) {this.way = new T.Line(new T.BufferGeometry(), new T.LineDashedMaterial({dashSize: .16, gapSize: .1, transparent: true, opacity: .95, depthTest: false})); this.way.renderOrder = 18; this.way.frustumCulled = false; this.things.add(this.way)}
        if (!o || !S.props.length) {this.way.visible = false; return} if ((this.wayTick = (this.wayTick ?? 0) + 1) % 5) {return}
        const poses = S.props.map(p => propPose(p, t)), walls = wallsOf(S.props, poses, o.id), from = objectPose(o, t).pos, ear = this.view === "above" ? SEAT : this.earNow().pos, f = walls.length ? route(chart(walls), from, ear) : null
        this.way.visible = !!f; this.bend = f?.points.at(-1) ?? null; if (!f) {return}
        this.way.geometry.dispose(); this.way.geometry = new T.BufferGeometry().setFromPoints([from, ...f.points, [ear[0], ear[1] - .12, ear[2]]].map(p => V(...p))); this.way.computeLineDistances(); this.way.material.color.set(o.color)
    }
    // the recorded road of the chosen sound, drawn through the room
    drawTrack(b, o, on) {
        const show = on && hasMoves(o) && !o.live; if (!show) {if (b.road) {b.road.visible = false} return}
        if (b.roadOf !== o.auto) {
            b.roadOf = o.auto; b.road?.geometry.dispose(); const pts = [], n = 260; for (let i = 0; i <= n; i++) {pts.push(new T.Vector3(...automated(o, i / n * this.seconds).pos))}
            b.road ??= new T.Line(undefined, new T.LineBasicMaterial({color: o.color, transparent: true, opacity: .75})); b.road.geometry = new T.BufferGeometry().setFromPoints(pts); b.road.frustumCulled = false; b.world.add(b.road)
        }
        b.road.visible = true
    }
    drawDesk() {
        const D = this.desk, list = this.scene.objects, {voices} = this.sound.state, idle = {pan: .5}
        if (this.renamed) {D.setNames(list); this.drawList(); this.renamed = false}
        for (let i = 0; i < STRIPS; i++) {
            const o = list[i], s = o ? this.seen(o) : null, d = o ? distanceOf(s) : 0
            D.setFader(i, o ? 1 - Math.log(clamp(d, .4, 300) / .4) / Math.log(750) : 0); const cap = o?.ganged ? "#ffc766" : "#e8e2d2"; if (D.capShown?.[i] !== cap) {(D.capShown ??= [])[i] = cap; D.setFaderColor(i, cap)} D.panSet.set(i, o ? clamp(.5 + azimuthOf(s) / 360) : idle.pan); D.setMeter(i, o ? (voices[o.id]?.[0] ?? 0) * 1.6 : 0)
        }
        D.knobSet.list.forEach((k, i) => {
            if (k.strip < 0) {D.knobSet.set(i, this.roomValue(k.key)); return}
            const o = list[k.strip]; D.knobSet.set(i, o ? this.knobValue(this.seen(o), k.key) : 0)
        })
        D.setMeter(STRIPS, this.sound.master[0] * 1.4); D.setMeter(STRIPS + 1, this.sound.master[1] * 1.4)
        D.buttons.forEach((b, i) => {const o = b.strip < 0 ? null : list[b.strip]; D.setButton(i, b.group === "listen" ? this.sound.mode === b.key : b.key === "play" ? !!this.isPlaying : b.key === "loop" ? this.sound.loop : b.key === "rec" ? this.armed : b.key === "tracks" ? this.tracksOpen : b.key === "home" ? false : !!o && (b.key === "select" ? o.id === this.selectedId : o[b.key]))})
    }
    roomValue(key) {const s = this.scene; return key === "roomSize" ? Math.log(s.roomSize / .4) / Math.log(7.5) : key === "drive" ? s.desk.drive / 1.5 : key === "tape" ? s.desk.tape : s[key]}
    knobValue(o, key) {
        switch (key) {
            case "height": return (heightTo(o.pos[1]) + 1) / 2
            case "turn": return clamp(.5 + (((facingOf(o) + azimuthOf(o) + 540) % 360) - 180) / 360)
            case "size": return clamp(Math.log(meanSize(o) / .04) / Math.log(5000))
            case "wide": return clamp(Math.log(o.size[0] / .03) / Math.log(8333))
            case "spin": return .5 + .5 * Math.cbrt(clamp(o.spin / 8, -1, 1))
            default: return o[key]
        }
    }
    setControl(c, v) {
        if (c.strip < 0) {if (c.key === "drive" || c.key === "tape") {this.scene.desk[c.key] = c.key === "drive" ? Math.max(.05, v * 1.5) : v} else {this.scene[c.key] = c.key === "roomSize" ? .4 * Math.pow(7.5, v) : v} return}
        const o = this.scene.objects[c.strip]; if (!o) {return}
        switch (c.key) {
            case "fader": setDistance(o, .4 * Math.pow(750, 1 - v)); o.faderAt = Date.now(); break
            case "pan": setAzimuth(o, (v - .5) * 359.9); break
            case "height": o.pos[1] = heightFrom(v * 2 - 1); break
            case "turn": turnBy(o, [0, 1, 0], (v - this.knobValue(o, "turn")) * 2 * Math.PI); break
            case "size": scaleTo(o, .04 * Math.pow(5000, v)); break
            case "wide": o.size[0] = .03 * Math.pow(8333, v); break
            case "spin": {const s = Math.pow(v * 2 - 1, 3) * 8; o.spin = Math.abs(s) < .02 ? 0 : s; break}
            default: o[c.key] = v; if (c.key === "rough" && o.texture === "Smooth" && v > 0) {o.texture = "Grain"} if (c.key === "body" && o.material === "Air" && v > 0) {o.material = "Wood"}
        }
    }
    pressControl(c) {
        const o = this.scene.objects[c.strip]
        if (c.group === "listen") {this.listen(c.key)} else if (c.key === "play") {this.play()} else if (c.key === "home") {this.seek(0)} else if (c.key === "loop") {this.toggleLoop()} else if (c.key === "rec") {this.arm()} else if (c.key === "tracks") {this.showTracks()}
        else if (o) {if (c.key === "select") {this.select(o.id)} else {this.mark(); this.flip(o, c.key); this.touch()}}
    }
    toggleLoop(on = !this.sound.loop) {this.sound.loop = on; $("loop").ariaPressed = on; const r = this.scene.loop; this.say(on ? r ? `Looping ${r[0].toFixed(1)} to ${r[1].toFixed(1)} seconds. Double-click the ruler to loop the whole song.` : "Looping the whole song." : "Loop off: the song plays to its end."); this.span()}
    // Inside the glass the mix holds still: it is heard from the chair, wherever you lean, step or look, so it can always be judged and is
    // what will be printed. Outside, it is heard from where you stand. A headset still follows your head as it turns, or the sounds would turn with you.
    earNow() {
        const p = V(), q = new T.Quaternion(), S = this.scene; this.camera.getWorldPosition(p); this.camera.getWorldQuaternion(q); if (S.still === false) {this.out = 1; return {pos: p.toArray(), basis: basisOf(q.toArray())}}
        const k = this.out = smooth(1.9, 2.7, Math.hypot(p.x, p.z)); if (!this.renderer.xr.isPresenting) {q.slerp(new T.Quaternion(), 1 - k)} return {pos: SEAT.map((v, i) => v + (p.getComponent(i) - v) * k), basis: basisOf(q.toArray())}
    }
    sendEar() {
        const free = this.sound.mode === "binaural" && (this.renderer.xr.isPresenting || this.view === "seat"), ear = free ? this.earNow() : {pos: SEAT, basis: basisOf([0, 0, 0, 1])}
        const outside = free && this.scene.still !== false && this.out > .5; if (outside !== !!this.wasOut) {this.wasOut = outside; if (this.view === "seat" || !outside) {if (free) {this.say(outside ? "Outside the circle: you hear it from where you stand." : "Back in the circle: you hear it from the chair, as it will print.")}}}
        const key = ear.pos.concat(ear.basis).map(v => v.toFixed(3)).join(); if (key !== this.earKey) {this.earKey = key; this.sound.send({type: "ear", ...ear})}
    }
    frame(time, frame) {
        const real = (time - (this.last ?? time)) / 1000, dt = Math.min(.05, real); this.last = time
        if (this.fade > 0) {this.veil.visible = true; const m = this.veil.material; if (this.fade === 1) {m.opacity = Math.min(1, m.opacity + dt * 6); if (m.opacity >= 1) {this.showSpace(); this.fade = .5}} else {m.opacity -= dt * 2.4; if (m.opacity <= 0) {m.opacity = 0; this.fade = 0; this.veil.visible = false}}}
        this.eye = this.camera.getWorldPosition(this.eyeV ??= V())
        this.cleanSpace(); if (this.renderer.xr.isPresenting) {this.xr.update(dt)} else {this.moveCamera(dt)} this.deck?.frame(); this.video?.frame()
        this.steer(dt); this.ripen(); this.follow(real); this.match.glide(dt); this.match.show(); if (ride(this.scene)) {this.dirty = true}
        if (this.flight?.live) {this.flight.clock += Math.min(1, real); while (this.flight.clock >= .05) {this.flight.clock -= .05; const o = this.scene.objects.find(q => q.id === this.flight.id); if (o) {this.flight.points.push([...o.pos])}}}
        // long jobs get the machine to themselves
        if (this.working && !this.renderer.xr.isPresenting && (this.rest = (this.rest ?? 0) + 1) % 20) {return}
        if (!this.renderer.xr.isPresenting) {
            if (!document.body.classList.contains("in") && (this.idle = (this.idle ?? 0) + 1) > 30 && this.idle % 6) {return}
            this.pace = (this.pace ?? 16) * .95 + Math.min(300, real * 1000) * .05
            if (this.pace > 34 && time - (this.eased ?? 0) > 1500 && this.sharp > .5) {this.eased = time; this.pace = 20; this.sharp = Math.max(.5, this.sharp * .78); this.renderer.setPixelRatio(this.sharp)}
        }
        const t = this.now()
        if (this.dirty) {this.dirty = false; this.syncBodies(); this.sound.send({type: "scene", scene: this.scene}); this.sound.glue?.port.postMessage(this.scene.desk); this.space.scale.setScalar(this.scene.roomSize); this.keep()}
        this.drawThings(t); this.drawDesk(); this.sendEar()
        if (this.slate.mesh.visible && (this.slate.stale || (this.count = (this.count ?? 0) + 1) % 45 === 0)) {this.slate.draw()}
        this.playing_.tick(Math.min(.1, dt), t); this.lab.show(Math.min(.066, dt)); this.clouds.show(t, this.scene, o => objectPose(o, t), this.sound.state.voices, this.eye, this.selectedId); this.crowds.show(t, this.scene, o => objectPose(o, t), this.sound.state.voices, this.eye, this.selectedId); this.tricks.show(t, o => objectPose(o, t), o => this.bodies.get(o.id)?.orb.scale.x ?? .4); this.glass.show(t, this.view === "above" && !this.renderer.xr.isPresenting); this.loom.show(this.camera); this.tape.show(Math.min(.033, dt), this.isPlaying); this.pad.visible = this.waves.on && this.renderer.xr.isPresenting && !!this.selected; if (this.pad.visible && this.frames++ % 6 === 0) {this.drawPad()}
        if (this.waves.on) {this.waves.show(t, this.camera, this.view === "above" && !this.renderer.xr.isPresenting); if (!this.renderer.xr.isPresenting && (this.waveTick = (this.waveTick ?? 0) + 1) % 2 === 0) {this.drawWaves()}}
        if (this.tracksOpen) {
            if (this.renderer.xr.isPresenting) {if ((this.boardTick = (this.boardTick ?? 0) + 1) % 4 === 0) {this.tracks.paint(t); this.boardMap.needsUpdate = true}} else {this.fitTracks(); this.tracks.paint(t)}
        }
        if (!this.renderer.xr.isPresenting) {this.drawHud(t)}
        this.renderer.render(this.world, this.camera)
    }
    moveCamera(dt) {
        const B = document.body.classList, reel = B.contains("console") && !B.contains("tapehidden") ? ($("reelview")?.offsetHeight ?? 0) + 42 : 0, c = this.camera, cover = this.tracksOpen ? $("tracks").offsetHeight : this.waves.on ? $("waves").offsetHeight : reel ? -reel : 0, me = this.walkOnly || !!this.carrying || !(this.steering && this.selected) || this.walk.has("ShiftLeft") || this.walk.has("ShiftRight")
        // the lanes stand in front of the desk, so the view lifts to keep the room above them
        this.lift = (this.lift ?? 0) + (cover - (this.lift ?? 0)) * Math.min(1, dt * 8); if (Math.abs(this.lift - (this.lifted ?? 0)) > .4 || this.liftH !== innerHeight + innerWidth) {this.lifted = this.lift; this.liftH = innerHeight + innerWidth; if (Math.abs(this.lift) > 1) {c.setViewOffset(innerWidth, innerHeight, 0, this.lift / 2, innerWidth, innerHeight)} else {c.clearViewOffset()}}
        if (this.view === "above") {
            const a = this.above ??= {yaw: .5, pitch: .75, far: 9}; a.cx ??= 0; a.cz ??= 0
            // from above the keys still move you: W A S D slide over the floor, left and right arrows go round, up and down tilt
            if (me) {const w = this.walk, k = dt * this.stride, f = (w.has("KeyW") ? 1 : 0) - (w.has("KeyS") ? 1 : 0), s = (w.has("KeyD") ? 1 : 0) - (w.has("KeyA") ? 1 : 0), turn = (w.has("ArrowRight") ? 1 : 0) - (w.has("ArrowLeft") ? 1 : 0), tilt = (w.has("ArrowUp") ? 1 : 0) - (w.has("ArrowDown") ? 1 : 0), m = a.far * .45 * k
                a.cx += (-Math.sin(a.yaw) * f + Math.cos(a.yaw) * s) * m; a.cz += (-Math.cos(a.yaw) * f - Math.sin(a.yaw) * s) * m; a.yaw += turn * 1.4 * k; a.pitch = clamp(a.pitch + tilt * .9 * k, .15, 1.5)}
            c.position.set(a.cx + Math.sin(a.yaw) * Math.cos(a.pitch) * a.far, 1 + Math.sin(a.pitch) * a.far, a.cz + Math.cos(a.yaw) * Math.cos(a.pitch) * a.far); c.lookAt(a.cx, 1, a.cz)
        } else {
            const speed = 2.6 * dt * this.stride, f = !me ? 0 : (this.walk.has("KeyW") ? 1 : 0) - (this.walk.has("KeyS") ? 1 : 0), s = !me ? 0 : (this.walk.has("KeyD") ? 1 : 0) - (this.walk.has("KeyA") ? 1 : 0)
            // W A S D walk and strafe; the arrows turn you left and right and look up and down
            const TL = this.touchLook; if (TL && (Math.abs(TL.x) > .08 || Math.abs(TL.y) > .08)) {this.lookGoal = null; this.look = {yaw: this.look.yaw - TL.x * 1.9 * dt * Math.sqrt(this.stride), pitch: clamp(this.look.pitch - TL.y * 1.2 * dt * Math.sqrt(this.stride), -1.45, 1.45)}}
            if (me) {const turn = (this.walk.has("ArrowLeft") ? 1 : 0) - (this.walk.has("ArrowRight") ? 1 : 0), tilt = (this.walk.has("ArrowUp") ? 1 : 0) - (this.walk.has("ArrowDown") ? 1 : 0); if (turn || tilt) {this.lookGoal = null; this.look = {yaw: this.look.yaw + turn * 1.7 * dt * Math.sqrt(this.stride), pitch: clamp(this.look.pitch + tilt * 1.1 * dt * Math.sqrt(this.stride), -1.45, 1.45)}}}
            // turning to face a chosen sound: the shortest way round, easing in; any look of your own takes over
            if (this.lookGoal) {const G = this.lookGoal, dy = Math.atan2(Math.sin(G.yaw - this.look.yaw), Math.cos(G.yaw - this.look.yaw)), dp = G.pitch - this.look.pitch, k = Math.min(1, dt * 5); this.look = {yaw: this.look.yaw + dy * k, pitch: this.look.pitch + dp * k}; if (Math.abs(dy) + Math.abs(dp) < .004) {this.lookGoal = null}}
            const {yaw, pitch} = this.look
            const TM = this.touchMove, fw = f - (TM && Math.abs(TM.y) > .08 ? TM.y : 0), sd = s + (TM && Math.abs(TM.x) > .08 ? TM.x : 0)
            this.seat ??= V(...SEAT); if (fw || sd) {this.seat.x += (-Math.sin(yaw) * fw + Math.cos(yaw) * sd) * speed; this.seat.z += (-Math.cos(yaw) * fw - Math.sin(yaw) * sd) * speed}
            c.position.copy(this.seat); c.rotation.set(pitch, yaw, 0, "YXZ")
        }
    }
    setView(v) {this.view = v; this.chair.visible = v === "above"; if (v === "seat") {this.seat = V(...SEAT); this.look = {yaw: 0, pitch: -.13}} $("viewbtn").innerHTML = icon(v === "seat" ? "Above" : "Chair") + `<span>${v === "seat" ? "From above" : "From the chair"}</span>`; if (this.walls) {this.showWalls()}}

    // ---------------------------------------------------------------- pointer, wheel, keys
    pick(ray, forSlate = false) {
        const targets = [], out = {}
        if (forSlate) {const h = ray.intersectObjects([this.slate.mesh, this.board].filter(m => m.visible), false)[0]; if (h) {return {[h.object === this.board ? "board" : "slate"]: h.uv, distance: h.distance, point: h.point}}}
        if (forSlate && this.pad.visible) {const h = ray.intersectObject(this.pad, false)[0]; if (h) {return {pad: h.uv, distance: h.distance, point: h.point}}}
        if (forSlate && this.deck) {const d = this.deck.pick(ray); if (d) {return d}}
        if (forSlate && this.video) {const v = this.video.pick(ray); if (v) {return v}}
        if (this.walkOnly) {const h = ray.intersectObjects(this.desk.controls, true).find(q => q.object.visible), c = h?.object.userData.controls; return c ? {distance: h.distance, point: h.point, control: c[h.instanceId]} : null}
        const strip = this.tape.hit(ray); if (strip) {return strip} const thread = this.loom.hit(ray); if (thread) {return {thread: thread.band, distance: thread.distance, point: thread.point}} const trick = this.tricks.pick(ray); if (trick) {return trick} const light = this.glass.pick(ray); if (light) {return light}
        for (const [id, b] of this.bodies) {if (b.orb.visible) {targets.push(b.orb)} else if (b.mesh.visible) {targets.push(b.mesh)} if (b.cab) {targets.push(...b.cab.children)}}
        for (const [id, b] of this.bodies) {b.cab?.children.forEach(m => {m.userData.item = id})}
        const hits = ray.intersectObjects([...targets, ...this.desk.controls, ...[...this.props.values()]], true).filter(h => h.object.visible && !h.object.isLine)
        // a room or a cloud never steals the click from what stands inside it
        const h = hits.find(q => {let n = q.object; while (n && !n.userData.item) {n = n.parent} const p = n && this.scene.props.find(k => k.id === n.userData.item); return !p || !["pocket", "hush"].includes(PROPS[p.type].kind)}) ?? hits[0], mote = this.clouds.pick(ray, h ? .012 : .024); if (mote && (!h || h.object.userData.controls === undefined && mote.distance < h.distance + 3)) {return mote} if (!h) {return null}
        out.distance = h.distance; out.point = h.point
        const controls = h.object.userData.controls; if (controls) {out.control = controls[h.instanceId]; return out}
        out.item = h.object.userData.item ?? h.object.userData.root?.userData.item
        return out
    }
    takeSpecks(o, hit, mode) {const pose = objectPose(o, this.now()); return {o, pose, held: gather(o, pose, hit.speck, mode), at: hit.point.clone(), far: hit.distance, n: V()}}
    pullSpecks(S, ray, reel = 1) {S.n.copy(ray.origin).addScaledVector(ray.direction, S.far * reel).sub(S.at); haul(S.o, S.pose, S.held, S.n.x, S.n.y, S.n.z); this.touch()}
    // the wave itself is the handle
    bindSqueeze() {
        const c = this.waves.canvas, W = this.waves, at = e => {const b = c.getBoundingClientRect(); return W.grip(e.clientX - b.left, e.clientY - b.top, !!this.squeeze.drag)}, who = () => this.selected ?? this.scene.objects.find(q => q.id === this.lastSound); c.style.touchAction = "none"
        c.addEventListener("pointerdown", e => {const g = at(e), o = who(); if (g === null || !o) {return} c.setPointerCapture(e.pointerId); this.squeeze.grab(o, g)}); c.addEventListener("pointermove", e => {const g = at(e); c.style.cursor = g === null ? "default" : "ns-resize"; if (this.squeeze.drag) {this.squeeze.pull(g)}})
        const up = () => {if (this.squeeze.drag) {this.squeeze.done(); this.touch(true)}}; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up)
    }
    bindPointer() {
        for (const kind of ["pointerdown", "click", "keydown", "keyup"]) {addEventListener(kind, e => {this.command = e.ctrlKey || e.metaKey}, true)} addEventListener("blur", () => {this.command = false})
        const canvas = $("view"), pointers = new Map(), uv = new T.Vector2(); let drag = null, pinch = 0
        const cast = e => {uv.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); this.ray.setFromCamera(uv, this.camera); return this.ray}
        canvas.addEventListener("contextmenu", e => e.preventDefault())
        canvas.addEventListener("pointerdown", e => {
            canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY])
            if (pointers.size === 2 && drag?.draw) {this.drawEnd()} if (pointers.size === 2) {const [a, b] = [...pointers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); if (drag?.item || drag?.held) {this.finishDrag(drag)} drag = {pinch: true, held: !!this.selected}; if (this.selected) {this.mark(); this.hold(this.selected)} return}
            if (this.drawing && e.button !== 2) {const f = this.floorAt(cast(e)); if (f) {this.drawFrom(...f); drag = {draw: true}; return}}
            let hit = e.button === 2 ? null : this.pick(cast(e))
            // an empty place in a picture takes the click, even with something standing in front of it
            if (hit?.item && hit.item !== this.selectedId && this.selected) {const p = this.picture.aim(this.ray.ray, 1); if (p && !this.picture.who(p)) {hit = null}}
            if (hit?.tape) {this.tape.down(...hit.tape, {alt: e.altKey}); drag = {tape: true}}
            else if (hit?.thread !== undefined) {this.loom.grab(hit.thread); drag = {thread: hit.thread, y: e.clientY}}
            else if (hit?.trick) {const o = this.scene.objects.find(q => q.id === hit.id); this.mark(); if (o.id !== this.selectedId) {this.select(o.id)} this.hold(o); this.tricks.grab(o, hit.trick); drag = {trick: true, held: true}}
            else if (hit?.light) {const o = this.scene.objects.find(q => q.id === hit.light); this.mark(); if (o.id !== this.selectedId) {this.select(o.id)} this.hold(o); drag = {light: o, rear: hit.rear, held: true}}
            else if (hit?.control) {
                const c = hit.control, now = performance.now(), twice = this.lastKnob?.c === c && now - this.lastKnob.at < 380; this.lastKnob = {c, at: now}
                if (twice && !("w" in c) && c.strip >= 0 && this.scene.objects[c.strip]) {this.mark(); restKnob(this.scene.objects[c.strip], c.key); this.lastKnob = null; drag = {idle: true}; this.paneStale = true; this.touch(); return}
                if (c.key === "fader" && e.shiftKey && this.scene.objects[c.strip]) {const o = this.scene.objects[c.strip]; this.mark(); o.ganged = !o.ganged; this.say(o.ganged ? `${o.name} is ganged: moving any ganged fader moves them all together. Shift-click again to free it.` : `${o.name} moves on its own again.`); this.touch(); drag = {idle: true}; return}
                if (!("w" in c)) {this.mark(); const o = this.scene.objects[c.strip]; if (o && o.id !== this.selectedId) {this.select(o.id, true); this.fromDesk = true} if (o && c.strip >= 0) {this.hold(o)} drag = {control: c, held: o && c.strip >= 0, start: c.key === "fader" ? 1 - Math.log(clamp(distanceOf(o ?? {pos: [0, 0, -2]}), .4, 300) / .4) / Math.log(750) : c.key === "pan" ? .5 + azimuthOf(o ?? {pos: [0, 0, -1]}) / 360 : c.strip < 0 ? this.roomValue(c.key) : o ? this.knobValue(o, c.key) : 0, y: e.clientY, x: e.clientX}}
                else {this.pressControl(c)}
            } else if (hit?.item && !e.shiftKey && !this.tool) {
                if (hit.item !== this.selectedId) {this.select(hit.item)} if (this.clickSteer && !this.steering && this.selected) {this.setSteering(true)} drag = {look: true, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, spot: null}
            } else if (hit?.item && !e.shiftKey) {
                // a double click puts back what the tool in hand does (Turn: straight again; Stretch: its first size), and
                // with recorded moves it writes that as a point at this moment
                const now2 = performance.now(), twice2 = this.lastItemTap?.id === hit.item && now2 - this.lastItemTap.at < 380; this.lastItemTap = {id: hit.item, at: now2}
                if (twice2 && this.tool !== "Move") {this.lastItemTap = null; this.doubleReset(hit.item); drag = {idle: true}; return}
                this.mark(); if (hit.item !== this.selectedId) {this.select(hit.item)} if (this.clickSteer && !this.steering && this.selected) {this.setSteering(true)}
                const it = this.item; this.hold(it); if (hit.speck !== undefined && this.tool === "Move" && (it.swarm.grip ?? "whole") !== "whole" !== e.altKey) {drag = {specks: this.takeSpecks(it, hit, e.altKey ? "handful" : it.swarm.grip), held: true, x: e.clientX, y: e.clientY}; return}
                const p = V(...it.pos); this.grabbed = drag = {item: it, x: e.clientX, y: e.clientY, point: p, far: p.distanceTo(this.camera.position), grab: hit.point.clone().sub(p), moved: false}
                if (this.flight?.id === it.id) {this.flight.live = true; this.flight.clock = 0}
            } else {drag = {look: true, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, spot: e.button === 2 ? null : this.picture.aim(this.ray.ray, 2.2)}}
            document.body.classList.add("busy")
        })
        canvas.addEventListener("pointermove", e => {
            if (!pointers.has(e.pointerId)) {if (e.pointerType === "mouse" && !drag) {const h = this.pick(cast(e)); this.loom.over = h?.thread ?? -1; this.tape.over = h?.tape ?? null; this.tape.loose = e.altKey; canvas.style.cursor = this.drawing ? "crosshair" : h?.tape ? this.tape.button(...h.tape) ? "pointer" : this.tape.under(...h.tape) ? "grab" : "crosshair" : h?.thread !== undefined ? "ns-resize" : h?.trick || h?.light ? "grab" : h?.control ? "ns-resize" : h?.item ? "grab" : "default"} return}
            pointers.set(e.pointerId, [e.clientX, e.clientY]); if (!drag) {return}
            if (drag.pinch) {if (pointers.size === 2) {const [a, b] = [...pointers.values()], now = Math.hypot(a[0] - b[0], a[1] - b[1]); this.reel(now / pinch); pinch = now} return}
            if (drag.tape) {const h = this.tape.hit(cast(e)); if (h) {this.tape.over = h.tape; this.tape.move(...h.tape, {alt: e.altKey})} return}
            if (drag.thread !== undefined) {this.loom.pull((drag.y - e.clientY) / 130, this.loom.hit(cast(e))?.band ?? null); return}
            if (drag.specks) {this.pullSpecks(drag.specks, cast(e).ray); return}
            if (drag.trick) {this.tricks.pull(cast(e)); this.paneStale = true; return}
            if (drag.light) {const o = drag.light, was = azimuthOf(o); if (this.glass.carry(o, drag.rear, cast(e))) {if (!drag.rear) {this.carried(o, e.altKey)} this.turnWith(o, was); this.touch()} return}
            if (drag.draw) {const f = this.floorAt(cast(e)); if (f) {this.drawTo(...f, e.shiftKey)} return}
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y
            if (drag.look) {
                drag.x = e.clientX; drag.y = e.clientY
                if (this.view === "above") {this.above.yaw -= dx * .006; this.above.pitch = clamp(this.above.pitch + dy * .006, .08, 1.5)} else {this.lookGoal = null; this.look.yaw += dx * .0032; this.look.pitch = clamp(this.look.pitch + dy * .0032, -1.45, 1.45)}
            } else if (drag.control) {
                const c = drag.control, v = clamp(drag.start - dy / 220 + (c.key === "pan" ? dx / 300 : 0)); this.setControl(c, v)
                const lead = this.scene.objects[c.strip]
                if (c.key === "fader" && lead?.ganged) {
                    drag.gang ??= this.scene.objects.map((o, i) => o !== lead && o.ganged && i < STRIPS ? {i, start: 1 - Math.log(clamp(distanceOf(o), .4, 300) / .4) / Math.log(750)} : null).filter(Boolean)
                    for (const g of drag.gang) {this.setControl({strip: g.i, key: "fader"}, clamp(g.start + v - drag.start))}
                }
                this.touch()
            }
            else if (drag.item) {drag.moved = true; this.dragItem(drag, cast(e), dx, dy, e); if (this.tool !== "Move") {drag.x = e.clientX; drag.y = e.clientY}}
        })
        const up = e => {pointers.delete(e.pointerId); if (drag?.draw) {this.drawEnd(); drag = null} if (pointers.size === 0) {if (drag?.trick) {this.finishDrag(drag); this.tricks.done(); drag = null; this.touch(true)} if (drag?.tape) {this.tape.up()} if (drag?.thread !== undefined) {this.loom.done()} if (drag?.spot && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) {this.settle(drag.spot)} else if (drag?.look && e.button === 0 && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6 && this.clickSteer && (this.selectedId || this.selectedProp) && !this.drawing && !document.body.classList.contains("console")) {this.select(null, true); this.say("Back to walking: W A S D move you.")} if (drag?.item || drag?.held) {this.finishDrag(drag)} drag = null; document.body.classList.remove("busy")}}
        canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up)
        canvas.addEventListener("wheel", e => {
            e.preventDefault(); const k = Math.exp(-e.deltaY * .0012), hit = this.pick(cast(e))
            if (hit?.tape) {if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {this.tape.goal = null; this.tape.left = clamp(this.tape.left + (e.deltaX || e.deltaY) * .0008 * this.tape.span, 0, this.seconds)} else {this.tape.zoom(k, hit.tape[0])}}
            else if (hit?.item) {if (hit.item !== this.selectedId) {this.select(hit.item)} clearTimeout(this.wheel); if (!this.wheel) {this.mark(); this.hold(this.item)} this.wheel = setTimeout(() => {this.wheel = null; this.letGo()}, 350); this.reel(k)}
            else if (hit?.control?.key === "fader" && this.scene.objects[hit.control.strip]) {const o = this.scene.objects[hit.control.strip]; clearTimeout(this.wheel); if (!this.wheel) {this.mark(); this.hold(o)} this.wheel = setTimeout(() => {this.wheel = null; this.letGo()}, 350); this.setControl(hit.control, clamp(1 - Math.log(distanceOf(this.scene.objects[hit.control.strip] ?? {pos: [0, 0, -2]}) / .4) / Math.log(750) - e.deltaY * .0004)); this.touch()}
            else if (this.view === "above") {this.above.far = clamp(this.above.far / k, 2.5, 220)} else {this.camera.fov = clamp(this.camera.fov / k, 24, 90); this.camera.updateProjectionMatrix()}
        }, {passive: false})
        addEventListener("keydown", e => {
            if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && e.code !== "Escape" && !((e.ctrlKey || e.metaKey) && /Key[SO]/.test(e.code)) && !(document.activeElement.type === "range" && e.code === "Space")) {return}
            if (this.playing_.key(e, true)) {return}
            if (e.code === "Escape" && this.drawing) {this.choose(null); return} if (/^Arrow/.test(e.code)) {e.preventDefault()}
            if (e.code === "Escape" && !this.tape.on && this.selected && !e.ctrlKey && !e.metaKey) {this.select(null, true); this.say("Nothing chosen: the keys walk you round the room."); this.touch(true); return}
            if (e.code === "KeyN" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {this.setWalkOnly(); return}
            if (e.code === "Home" && !e.ctrlKey && !e.metaKey) {e.preventDefault(); this.centreView(); return}
            if (e.code === "KeyZ" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {this.resetSize(); return}
            if ((e.code === "BracketLeft" || e.code === "BracketRight") && !e.ctrlKey && !e.metaKey) {this.setPace(this.stride * (e.code === "BracketRight" ? 1.25 : .8)); return}
            if (e.code === "Space") {e.preventDefault(); this.play()} else if ((e.ctrlKey || e.metaKey) && e.code === "KeyZ") {e.preventDefault(); this.undo()} else if ((e.ctrlKey || e.metaKey) && this.ready && e.code === "KeyS") {e.preventDefault(); this.saveSession(e.shiftKey)} else if ((e.ctrlKey || e.metaKey) && this.ready && e.code === "KeyO" && e.shiftKey) {e.preventDefault(); this.openPicker()}
            else if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.repeat && this.ready && (e.code === "KeyM" || e.code === "KeyO") && this.scene.objects[0]) {e.preventDefault(); this.allQuiet(e.code === "KeyM" ? "mute" : "solo")}
            else if ((e.ctrlKey || e.metaKey) && e.code === "KeyD" && this.tracksOpen) {e.preventDefault(); this.tracks.copy()} else if (e.ctrlKey || e.metaKey || e.altKey) {return}
            else if (e.code === "KeyG") {this.setGuide()} else if (e.code === "KeyP") {if (e.shiftKey) {this.dust()} else {this.open("particles")}} else if (e.code === "KeyR") {this.arm()} else if (e.code === "KeyF") {this.showWaves()} else if (e.code === "KeyB") {this.showWeave()} else if (e.code === "KeyT") {this.showTracks()} else if (e.code === "KeyC") {this.showTape()} else if (this.tape.on && e.code === "Escape") {this.showTape(false)} else if (this.tape.on && e.code === "KeyS") {if (!e.repeat) {const h = this.tape.over; h && Math.abs(h[1]) < .2 ? this.tape.cut(h[0], this.tape.loose) : this.tape.cut(this.tape.x(this.now()), true)}} else if (e.code === "KeyX") {this.tracks.split()}
            else if (e.code === "Digit1") {this.setTool("Move")} else if (e.code === "Digit2") {this.setTool("Turn")} else if (e.code === "Digit3") {this.setTool("Stretch")} else if (/^Digit[4-9]$/.test(e.code)) {$({4: "steer", 5: "walkonly", 6: "guidebtn", 7: "rec", 8: "wavesbtn", 9: "weavebtn"}[e.code.slice(5)])?.click()} else if (e.code === "Digit0") {this.reset(e.shiftKey)}
            else if (e.code === "Delete" || e.code === "Backspace") {if (this.tape.on) {this.tape.remove() || this.say("Click a piece first.")} else if (this.tracksOpen && this.tracks.picked.size) {this.tracks.remove()} else {this.removeSelected()}} else if ((e.code === "KeyM" || e.code === "KeyO") && !e.repeat) {this.quiet(e.code === "KeyM" ? "mute" : "solo", e.shiftKey)} else if (e.code === "KeyV") {this.setView(this.view === "seat" ? "above" : "seat")} else {this.walk.add(e.code)}
        })
        addEventListener("keyup", e => {this.playing_.key(e, false); this.walk.delete(e.code)}); addEventListener("blur", () => this.walk.clear())
        addEventListener("dragover", e => e.preventDefault()); addEventListener("drop", e => {e.preventDefault(); this.dropped(e.dataTransfer)})
    }
    // closer for more than 1, further for less
    reel(k) {const it = this.item; if (!it) {return} if (this.tool === "Stretch") {it.size = it.size.map(v => clamp(v * k, .03, 250))} else {const was = distanceOf(it); setDistance(it, clamp(was / k, .3, 300)); this.reach(distanceOf(it) / was)} this.touch()}
    dragItem(drag, ray, dx, dy, e) {
        const it = drag.item
        if (this.tool === "Turn") {
            const right = V(1, 0, 0).applyQuaternion(this.camera.quaternion), k = .01; turnBy(it, e.altKey ? this.camera.getWorldDirection(V()).toArray() : [0, 1, 0], (e.altKey ? -1 : 1) * dx * k); if (!e.altKey) {turnBy(it, right.toArray(), dy * k)}
        } else if (this.tool === "Stretch") {
            // whichever side of the body faces along the drag is the side that grows
            const right = V(1, 0, 0).applyQuaternion(this.camera.quaternion).toArray(), grow = (dir, by) => {const w = [0, 1, 2].map(i => {const a = [0, 0, 0]; a[i] = 1; const r = rotate(it.rot, ...a, [0, 0, 0]); return Math.abs(r[0] * dir[0] + r[1] * dir[1] + r[2] * dir[2])}), i = w.indexOf(Math.max(...w)); it.size[i] = clamp(it.size[i] * Math.exp(by), .03, 250)}
            if (e.altKey) {it.size = it.size.map(v => clamp(v * Math.exp((dx - dy) * .006), .03, 250))} else {grow(right, dx * .008); grow([0, 1, 0], -dy * .008)}
        } else {
            const o = ray.ray.origin, v = ray.ray.direction, was = azimuthOf(it)
            if (this.view === "above" && !e.altKey) {const k = (drag.point.y + drag.grab.y - o.y) / v.y; if (k > 0 && k < 900) {it.pos[0] = o.x + v.x * k - drag.grab.x; it.pos[2] = o.z + v.z * k - drag.grab.z}}
            else if (this.view === "above") {it.pos[1] = Math.max(ground.y + .05, drag.point.y - dy * drag.far * .0016)}
            else {const p = o.clone().addScaledVector(v, drag.far + drag.grab.dot(v)).sub(drag.grab); it.pos = [p.x, Math.max(ground.y + .05, p.y), p.z]}
            if (it.shape) {this.carried(it, e.altKey)} else {this.guide.draw(it, e.altKey)}
            // it keeps the same face toward you while it goes round
            it.rot = yawTimes((was - azimuthOf(it)) * Math.PI / 180, it.rot)
        }
        this.touch()
    }
    finishDrag() {this.grabbed = null; this.letGo(); if (this.flight?.live) {this.endFlight()}}
    // undo what the tool in your hand does; with Shift, all of it at once
    reset(all = false) {const it = this.item; if (!it) {this.say("Pick a sound first."); return} if (!all && !this.tool) {this.say("No tool in hand: press 1, 2 or 3 first, or Shift 0 to put everything back."); return} this.mark(); const what = all ? ["Turn", "Stretch", "Motion", "Move"] : [this.tool]; for (const w of what) {putBack(it, w)} this.paneStale = true; this.touch(true); this.say(`${it.name ?? it.type}: ${all ? "back to the start" : {Move: "back in front of you", Turn: "straight again", Stretch: "its first size again"}[this.tool]}. Undo brings it back.`)}
    doubleReset(id) {
        const it = this.scene.objects.find(q => q.id === id) ?? this.scene.props.find(q => q.id === id); if (!it) {return}
        this.mark(); const what = this.tool === "Turn" ? "Turn" : "Stretch", key = what === "Turn" ? "face" : "size", lane = it.clips && it.auto?.[key]?.length
        // with recorded moves the lane is kept and the reset is a point in it at this moment; without, it is simply put back
        if (lane) {toRest(it, what); putPoint(it, key, this.now(), readLanes(it)[key])} else {putBack(it, what)}
        this.paneStale = true; this.touch(true); this.say(`${it.name ?? it.type}: ${what === "Turn" ? it.rest ? "turned as it rests" : "straight again" : it.rest ? "its resting size" : "back to its first size"}${lane ? `, written at ${this.stamp(this.now()).toLowerCase()}` : ""}. Undo brings it back.`)
    }
    // Z, or the pad's ↺: the chosen sound (or piece) back to the size it came in at
    resetSize() {const it = this.item; if (!it) {this.say("Choose a sound first."); return} this.mark(); putBack(it, "Stretch"); this.paneStale = true; this.touch(true); this.say(`${it.name ?? it.type}: back to its first size. Undo brings the other back.`)}
    setTool(tool) {
        // the same tool again lets go of it: dragging a sound then only looks round, and a click still chooses it
        if (tool && tool === this.tool && this.ready) {tool = null; this.say("No tool in hand: dragging looks round. 1, 2 or 3 picks one up again.")}
        this.tool = tool; for (const b of $("tools").children) {b.ariaPressed = b.dataset.v === tool}
    }

    // ---------------------------------------------------------------- the page around the picture
    open(mode, toggle = true) {
        const pane = $("pane"), same = this.mode === mode && !pane.hidden
        if (same && toggle) {pane.hidden = true} else {this.mode = mode; pane.hidden = false; this.paneStale = true; pane.scrollTop = 0}
        for (const b of document.querySelectorAll("#bar [data-m]")) {b.ariaPressed = b.dataset.m === this.mode && !pane.hidden} const dust = $("dust"); if (dust) {dust.ariaPressed = this.mode === "particles" && !pane.hidden} this.playing_.show(this.mode === "play" && !pane.hidden)
    }
    drawList() {
        const el = $("list"); el.replaceChildren(...this.scene.objects.map(o => {
            const li = document.createElement("button"); li.type = "button"; li.className = "snd"; li.ariaPressed = o.id === this.selectedId; li.style.setProperty("--c", o.color); const name = document.createElement("span"); name.textContent = o.name; const bar = document.createElement("i"), face = document.createElement("img"); face.src = pictureURL(kindOf(o)); face.alt = ""; li.append(bar, face, name); li.onclick = e => this.listClick ? this.listClick(o.id, e) : this.select(o.id); li.classList.toggle("held", !!this.also?.has(o.id)); li.ondblclick = e => {e.preventDefault(); const r = li.getBoundingClientRect(); this.renameAt(o, r.left + 4, r.top + r.height / 2)}; li.title = "Click to choose, Ctrl or Cmd and click to add more, Shift and click for a run. Double-click to rename"; li.dataset.id = o.id; const solos = this.scene.objects.some(q => q.solo); li.classList.toggle("muted", !!o.mute); li.classList.toggle("soloed", !!o.solo); li.classList.toggle("unheard", solos && !o.solo && !o.mute); if (o.mute || o.solo) {const tag = document.createElement("b"); tag.className = "ms"; tag.textContent = o.solo ? "S" : "M"; li.append(tag)} return li
        }))
    }
    // the rack below the room: the chosen sound's strip, or the desk's buses and master
    rackNow() {
        const R = this.rack; if (!R) {return}
        const ask = document.body.classList.contains("console") ? this.consoleRack : null
        const pane = !$("pane").hidden, want = ask ? ((ask === "strip" || ask === "rig") && !this.selected ? null : ask) : this.rigOpen && this.selected && !this.xr?.session ? "rig" : !pane || this.tracksOpen || this.waves?.on || this.xr?.session ? null : this.mode === "sound" && this.tab === "Strip" && this.selected ? "strip" : this.mode === "desk" ? "desk" : null
        const key = want + (want === "strip" || want === "rig" ? this.selectedId : "")
        if (key !== R.want) {R.want = key; R.closed = false; R.mode = null}
        if ((want === "strip" || want === "rig") && R.for && R.for !== this.selected) {R.mode = null} if (want === "desk" && R.scene !== this.scene) {R.scene = this.scene; R.mode = null}
        if (R.closed || !want) {R.show(null)} else {R.show(want, want === "strip" || want === "rig" ? this.selected : null)}
    }
    rackPose(o) {return {...o, ...objectPose(this.seen(o), this.now())}}
    drawHud(t) {
        this.rackNow()
        const grip = (this.selected?.swarm ?? this.scene.objects.find(o => o.swarm)?.swarm)?.grip ?? "whole"; if (grip !== this.gripShown) {this.gripShown = grip; $("grip").textContent = `Dragging moves ${GRIPS[grip]}`}
        const cloud = this.clouds, n = this.scene.objects.some(o => o.swarm) ? cloud.apart.count : 0, held = this.scene.apart !== false && !!this.scene.clear, text = !n ? "" : held ? "Particles never overlap, in space or pitch" : this.scene.apart !== false ? "Pitches may clash" : this.scene.clear ? "Particles may touch" : "Particles may overlap"; const dust = allSplit(this.scene); if (dust !== this.dustShown) {this.dustShown = dust; } if (text !== this.apartText) {this.apartText = text; const b = $("apart"); b.hidden = !n; $("grip").hidden = !n; b.ariaChecked = held; b.lastElementChild.textContent = text; this.lay?.()}
        if (this.steering) {for (const b of this.padKeys ??= [...document.querySelectorAll("#pad button[data-k]")]) {b.classList.toggle("dn", this.walk.has(b.dataset.k))}}
        this.tick = (this.tick ?? 0) + 1
        if (this.tick % 3 === 0) {
            for (const li of $("list").children) {if (!li.classList.contains("snd")) {continue} li.firstChild.style.transform = `scaleY(${clamp((this.sound.state.voices[li.dataset.id]?.[0] ?? 0) * 4)})`}
            $("time").textContent = `${this.clock(t)} / ${this.clock(this.seconds)}`; if (!this.scrubbing) {$("scrub").value = t / this.seconds * 1000}
        }
        if (this.isPlaying && this.tick % 9 === 0 && this.mode === "sound" && this.selected && hasMoves(this.selected)) {this.paneStale = true}
        if (this.guide.on && this.mode === "sound" && this.selected && this.isPlaying && this.tick % 12 === 0) {this.paneStale = true}
        if (this.paneStale && !$("pane").hidden) {this.paneStale = false; this.drawPane()}
    }
    drawPane() {
        const p = buildPanel(this, this.mode), body = $("rows")
        $("ptitle").textContent = p.title; const face = $("pface"), showing = p.kind ?? ""; face.hidden = !showing; if (showing && face.dataset.kind !== showing) {face.dataset.kind = showing; face.firstElementChild.src = pictureURL(showing)} $("psay").textContent = p.say; $("pane").style.setProperty("--c", p.color ?? "#c8372d")
        const key = this.mode + this.tab + this.selectedId + p.rows.map(r => r.t + (r.k ?? r.label ?? "") + (r.opts?.length ?? "") + (r.t === "note" ? r.text : "") + (r.t === "buttons" ? r.opts.map(o => o.name).join() : "")).join("|")
        if (key !== this.paneKey) {this.paneKey = key; body.replaceChildren(...p.rows.map(r => this.row(r)))}
        p.rows.forEach((r, i) => body.children[i].refresh?.(r))
    }
    row(r) {
        const el = document.createElement("div"); el.className = "row " + r.t
        const text = (tag, s, cls = "") => {const n = document.createElement(tag); n.textContent = s; n.className = cls; return n}
        const change = f => {const o = this.mode === "sound" ? this.selected : null; this.mark(); if (o) {this.hold(o)} f(); if (o) {this.letGo()} this.touch()}
        if (r.t === "slider") {
            const label = text("label", r.label), out = text("output", ""), input = document.createElement("input"); input.type = "range"; input.min = 0; input.max = 1000; input.id = "r-" + r.k; label.htmlFor = input.id; let live = r, held = false
            input.oninput = () => {if (!held) {held = true; this.mark(); if (this.mode === "sound" && this.selected) {this.hold(this.selected); input.gripped = true}} live.set(fromUnit(live, input.value / 1000)); this.touch()}; input.onchange = () => {held = false; if (input.gripped) {input.gripped = false; this.letGo()} this.paneStale = true}; input.onpointerup = () => input.blur(); const rest = () => {if (!live.back) {return} this.mark(); live.back(); this.paneStale = true; this.touch()}, back = text("button", "\u21BA", "back"); back.type = "button"; back.title = "Reset"; back.setAttribute("aria-label", `Reset ${r.label}`); back.onclick = rest; input.ondblclick = rest
            el.append(label, out, back, input); if (r.ends) {const ends = document.createElement("small"); ends.append(text("span", r.ends[0]), text("span", r.ends[1])); el.append(ends)} else if (r.say) {el.append(text("small", r.say))}
            el.refresh = q => {live = q; const v = q.get(), u = toUnit(q, v); if (document.activeElement !== input || !held) {input.value = u * 1000} input.style.setProperty("--a", `${(q.mid ? Math.min(.5, u) : 0) * 100}%`); input.style.setProperty("--b", `${(q.mid ? Math.max(.5, u) : u) * 100}%`); out.textContent = q.fmt(v); back.classList.toggle("idle", !q.away?.()); back.tabIndex = q.away?.() ? 0 : -1}
        } else if (r.t === "choice" || r.t === "tabs") {
            if (r.label) {el.append(text("label", r.label))} const box = document.createElement("div"); box.className = "opts" + (r.icons ? " pic" : ""); let live = r; const opts = r.t === "tabs" ? r.opts.map(v => ({v, name: v})) : r.opts
            opts.forEach((o, i) => {const b = document.createElement("button"); b.type = "button"; if (r.faces) {const f = document.createElement("img"); f.src = pictureURL(o.v || o.auto); f.alt = ""; b.append(f)} else if (r.icons) {b.innerHTML = icon(o.icon, 30)} b.append(text("span", o.name)); if (o.say) {b.title = o.say} b.onclick = () => change(() => live.set(r.t === "tabs" ? o.v : live.opts[i].v)); box.append(b)}); el.append(box); const say = text("small", ""); el.append(say)
            el.refresh = q => {live = q; const v = q.get(); [...box.children].forEach((b, i) => {b.ariaPressed = q.many ? v.includes(opts[i].v) : opts[i].v === v}); say.textContent = opts.find(o => o.v === v)?.say ?? ""}
        } else if (r.t === "toggle") {
            const b = document.createElement("button"); b.type = "button"; b.className = "sw"; b.setAttribute("role", "switch"); b.append(document.createElement("i"), text("span", r.label)); let live = r; b.onclick = () => change(() => live.set(!live.get())); el.append(b); if (r.say) {el.append(text("small", r.say))} el.refresh = q => {live = q; b.ariaChecked = !!q.get()}
        } else if (r.t === "buttons") {
            let live = r; r.opts.forEach((o, i) => {const b = text("button", o.name, r.big ? "big" : ""); b.type = "button"; b.onclick = () => {if (this.mode === "files" || this.mode === "export") {live.opts[i].do(); this.paneStale = true} else {change(() => live.opts[i].do())}}; el.append(b)}); el.refresh = q => {live = q; [...el.children].forEach((b, i) => {b.ariaPressed = !!q.opts[i].on})}
        } else if (r.t === "card") {const b = document.createElement("button"); b.type = "button"; b.append(text("b", r.name), text("span", r.say)); b.onclick = () => r.do(); el.append(b)}
        else if (r.t === "file") {const l = text("label", r.label, "drop"), f = document.createElement("input"); f.type = "file"; f.multiple = true; f.id = "file-in"; if (r.accept) {f.accept = r.accept; f.multiple = false; f.id = "file-ref"} if (r.folder) {f.webkitdirectory = true; f.id = "file-dir"} f.onchange = () => {(r.go ?? (x => this.openFiles(x)))([...f.files]); f.value = ""}; l.append(f); el.append(l, text("small", r.say))}
        else if (r.t === "text") {const label = text("label", r.label), input = document.createElement("input"); input.type = "text"; input.id = "t-name"; input.maxLength = 40; label.htmlFor = input.id; let live = r, marked = false; input.oninput = () => {if (!marked) {marked = true; this.mark()} live.set(input.value); this.touch(true)}; input.onblur = () => {marked = false}; input.onkeydown = e => {if (e.key === "Enter") {input.blur()}}; el.append(label, input); el.refresh = q => {live = q; if (document.activeElement !== input) {input.value = q.get()}}}
        else if (r.t === "about") {el.append($("about").content.cloneNode(true))}
        else if (r.t === "plot") {const c = document.createElement("canvas"), W = 330; c.width = W * 2; c.height = r.h * 2; c.style.cssText = "width:100%;display:block"; el.append(c); let was = null; el.refresh = q => {const k = q.key(); if (k !== was) {was = k; const g = c.getContext("2d"); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, r.h); q.draw(g, W, r.h)}}}
        else if (r.t === "read") {el.className = "row note"; el.refresh = q => {const s = q.get(); if (el.textContent !== s) {el.textContent = s}}}
        else {el.textContent = r.text}
        return el
    }
    bindPage() {
        const put = (id, name, label = "") => {$(id).innerHTML = icon(name) + (label ? `<span>${label}</span>` : "")}
        put("save", "Save", "Save"); $("save").onclick = () => this.saveSession(); if ($("newsession")) {$("newsession").innerHTML = "<span>New</span>"; $("newsession").onclick = () => this.newSession()} if ($("openrecent")) {$("openrecent").innerHTML = "<span>Open</span>"; $("openrecent").onclick = () => this.recentMenu()} $("saveas").innerHTML = "<span>Save as</span>"; $("saveas").onclick = () => this.saveSession(true); document.addEventListener("visibilitychange", () => {if (document.hidden) {this.keepNow().catch(() => {})}}); addEventListener("beforeunload", e => {if (this.unsaved && !this.isDemo && this.kept === null) {e.preventDefault()}}); put("home", "Start"); put("centrebtn", "Chair", "Centre me"); $("centrebtn").onclick = () => this.centreView(); put("play", "Play"); put("loop", "Loop"); put("undo", "Undo"); put("viewbtn", "Above", "From above")
        $("home").onclick = () => this.seek(0); $("play").onclick = () => this.play(); $("loop").onclick = () => this.toggleLoop(); $("undo").onclick = () => this.undo(); $("viewbtn").onclick = () => this.setView(this.view === "seat" ? "above" : "seat")
        $("scrub").oninput = e => {this.scrubbing = true; this.seek(e.target.value / 1000 * this.seconds)}; $("scrub").onchange = () => {this.scrubbing = false}
        $("vol").oninput = e => {if (this.sound.volume) {this.sound.volume.gain.value = Math.pow(e.target.value / 100, 2) * 2}}
        $("listen").replaceChildren(...Object.entries(LISTEN).map(([v, x]) => {const o = document.createElement("option"); o.value = v; o.textContent = x.name; return o})); $("listen").value = this.sound?.mode ?? "uhj"; $("listen").onchange = e => this.listen(e.target.value); $("uhjback").onclick = () => this.listen("uhj"); $("uhjoff").onclick = () => {this.uhjNote = false; this.drawUhj()}
        $("tools").replaceChildren(...["Move", "Turn", "Stretch"].map(v => {const b = document.createElement("button"); b.type = "button"; b.dataset.v = v; b.innerHTML = icon(v) + `<span>${v}</span>`; b.onclick = () => this.setTool(v); return b})); {const b = document.createElement("button"); b.type = "button"; b.id = "reset"; b.title = "0. Resets what the tool in hand does. Shift resets place, turn, size and motion together."; b.innerHTML = icon("Reset") + "<span>Reset</span>"; b.onclick = e => this.reset(e.shiftKey); b.dataset.key = "0"; const row = document.createElement("div"); row.id = "resetrow"; const say = document.createElement("small"); say.textContent = "Shift 0: place, turn, size and motion together · Z: size only"; row.append(b, say); $("hands").append(row)} this.setTool("Move")
        // every button in the row shows its key: 1 to 9 down the row, then the letters
        {const keys = {steer: "4", walkonly: "5", guidebtn: "6", rec: "7", wavesbtn: "8", weavebtn: "9", tapebtn: "C", tracksbtn: "T"}; [...$("tools").children].forEach((b, i) => {b.dataset.key = String(i + 1)}); for (const [id, k] of Object.entries(keys)) {const b = $(id); if (b) {b.dataset.key = k}}}
        put("rec", "Record", "Record"); put("tracksbtn", "Tracks", "Tracks"); put("steer", "Steer", "Steer"); put("walkonly", "Walk", "Walk only"); $("walkonly").onclick = () => this.setWalkOnly(); put("guidebtn", "Guide", "Guide"); put("wavesbtn", "Waves", "Waves"); $("wavesbtn").onclick = () => this.showWaves(); $("wavepic").append(this.waves.canvas); this.bindSqueeze(); $("weavebtn").innerHTML = icon("Weave") + "<span>Weave</span>"; $("weavebtn").onclick = () => this.showWeave(); $("tapebtn").innerHTML = icon("Tape") + "<span>Tape</span>"; $("tapebtn").onclick = () => this.showTape(); $("grip").onclick = () => {const K = Object.keys(GRIPS), next = K[(K.indexOf(this.gripShown) + 1) % K.length]; this.scene.objects.forEach(o => {if (o.swarm) {o.swarm.grip = next}}); this.touch(true)}; $("apart").onclick = () => {this.mark(); const on = !(this.scene.apart !== false && this.scene.clear); this.scene.apart = this.scene.clear = on; this.paneStale = true; this.touch(true)}; $("dust").innerHTML = icon("Cloud") + "<span>Particles</span>"; $("dust").onclick = () => this.open("particles"); $("weaveback").onclick = () => {this.mark(); this.selected.fx.threads = null; this.touch(true)}; for (const [p, name] of [["pitch", "Low to high"], ["map", "Left to right"], ["press", "Squeeze"]]) {const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.dataset.p = p; b.onclick = () => {this.waves.pane = p; this.drawWaves()}; $("wavetabs").append(b)} $("guidebtn").onclick = () => this.setGuide(); $("rec").onclick = () => this.arm(); $("tracksbtn").onclick = () => this.showTracks(); $("steer").onclick = () => this.setSteering(!this.steering); this.setSteering(innerWidth >= 760)
        $("padsize").onclick = () => this.resetSize()
        for (const b of document.querySelectorAll("#pad button[data-k]")) {const code = b.dataset.k; b.onpointerdown = e => {b.setPointerCapture(e.pointerId); this.walk.add(code)}; b.onpointerup = b.onpointercancel = () => this.walk.delete(code)}
        this.bindLanes()
        for (const b of document.querySelectorAll("#bar [data-m]")) {b.onclick = () => this.open(b.dataset.m)} $("pface").onclick = () => this.open(this.mode === "look" ? "sound" : "look", false); $("shut").onclick = () => this.open(this.mode)
        this.sound.onEnd = () => {this.play(false); this.seek(0)}
    }
    // The door opens on the click. Whatever still has to load says so inside the room.
    bindLanes() {
        const K = this.tracks, el = K.canvas, at = e => {const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]}; $("lanes").append(el); el.tabIndex = 0; el.setAttribute("aria-label", "Tracks. X splits, Delete removes, Control D copies, R records moves.")
        el.onpointerdown = e => {if (e.button) {return} el.setPointerCapture(e.pointerId); K.down(...at(e), {shift: e.shiftKey, alt: e.altKey})}
        el.onpointermove = e => {if (K.drag) {K.move(...at(e))} else if (e.pointerType === "mouse") {el.style.cursor = K.cursor(...at(e))}}; el.onpointerup = el.onpointercancel = () => K.up(); el.onpointerleave = () => {if (K.hot) {K.hot = null; K.stale = true}}
        el.ondblclick = e => {const f = K.find(...at(e)); if (f.head && f.row?.o) {this.renameAt(f.row.o, e.clientX, e.clientY); return} K.twice(...at(e))}; el.addEventListener("wheel", e => {e.preventDefault(); K.wheel(...at(e), e.deltaX, e.deltaY, e.ctrlKey || e.metaKey || e.altKey, e.shiftKey)}, {passive: false})
        const grip = $("lift"); grip.onpointerdown = e => {grip.setPointerCapture(e.pointerId); const y = e.clientY, h = $("tracks").offsetHeight; grip.onpointermove = m => $("tracks").style.setProperty("--th", `${clamp(h + y - m.clientY, 170, innerHeight * .74)}px`)}; grip.onpointerup = grip.onpointercancel = () => {grip.onpointermove = null}
        const lay = () => {const wide = innerWidth > 760, el = wide ? (this.tracksOpen ? $("tracks") : this.waves.on ? $("waves") : $("deck")) : $("hands"); document.body.style.setProperty("--foot", `${innerHeight - el.getBoundingClientRect().top + 10}px`); document.body.classList.toggle("paned", wide && !$("pane").hidden); document.body.classList.toggle("lanes", this.tracksOpen)}
        this.lay = lay; this.footSize = new ResizeObserver(lay); for (const id of ["foot", "tracks", "pane"]) {this.footSize.observe($(id))} addEventListener("resize", lay); $("tracks").onanimationend = lay
    }
    async begin() {
        if (this.beginning) {return this.beginning}
        const sound = this.sound.start()
        $("door").classList.add("gone"); setTimeout(() => {$("door").hidden = true}, 700); document.body.classList.add("in"); $("trouble").hidden = true
        this.progress(0, "Warming up the desk")
        this.beginning = (async () => {
            try {
                await sound
                if (HANDHELD) {this.sound.eco = 1; this.sound.send({type: "eco", on: 1})}
                this.touch(true)
                if (this.scene.objects.length === 0) {
                    const now = await this.shelf.get("now").catch(() => null); let back = false
                    if (now?.sounds.length) {try {await this.putBack(now); back = true; if (!now.isDemo || now.unsaved) {this.say(now.title === "Untitled" ? "Everything is as you left it." : `${now.title} is as you left it.`)}} catch (error) {console.warn(error); this.dropAll()}}
                    if (!back) {const asked = location.hash.slice(1); await this.loadDemo(SONGS[asked] ? asked : undefined)}
                }
                this.sound.onRebuilt = at => {this.dirty = true; this.earKey = null; this.watched = undefined; this.span(); this.sound.send({type: "scene", scene: this.scene}); this.sound.glue.port.postMessage(this.scene.desk); this.sound.send({type: "seek", t: at.t || 0}); this.sound.send({type: "play", on: !!this.isPlaying}); if (this.waves.on) {this.sound.send({type: "watch", on: true, focus: this.selectedId})} this.lab.listen(); this.anchor = null; this.say("The sound dropped out, so it was started again where it was.")}
                this.sound.onHeld = () => this.say("Your browser paused the sound. Click anywhere to let it through."); this.sound.onEased = () => this.say("This is a lot for your computer to play live, so fine detail is eased to keep the sound unbroken. Prints keep all of it.")
                this.sound.onScope = x => this.lab.take(x); this.sound.onState = state => this.waves.take(state)
                this.ready = true; this.keep(); this.shelf.get("last").then(l => {this.hasLast ||= !!l; this.paneStale = true}).catch(() => {}); this.shelf.copies().then(l => {this.copies = l; this.paneStale = true}).catch(() => {}); if (this.picker) {this.shelf.recent().then(l => {this.recents = l; this.paneStale = true}).catch(() => {})}
                if ($("pane").hidden && innerWidth >= 760) {this.open("sound", false)}
                this.play(true); this.wake()
            } catch (error) {console.error(error); this.progress(null); $("troubletext").textContent = `The sound did not start: ${error.message}.`; $("trouble").hidden = false; throw error}
            finally {this.beginning = null}
        })()
        return this.beginning
    }
    // some browsers hold sound back until one more touch
    wake() {
        const {context} = this.sound; setTimeout(() => {if (context.state !== "running") {this.say("Click anywhere to let the sound through.")}}, 900)
        const nudge = () => {if (context.state !== "running") {context.resume().catch(() => {})}}
        if (!this.nudged) {this.nudged = true; for (const kind of ["pointerdown", "keydown"]) {addEventListener(kind, nudge, true)} document.addEventListener("visibilitychange", nudge)}
    }
}

// -------------------------------------------------------------------- the headset
class Headset {
    constructor(app) {
        this.app = app; const xr = app.renderer.xr; this.hands = [0, 1].map(i => {
            const ray = xr.getController(i), grip = xr.getControllerGrip(i), hand = xr.getHand(i), h = {i, ray, grip, hand, hold: null, source: null, caster: new T.Raycaster(), roll: 0}
            h.caster.far = 600
            const beam = new T.Line(new T.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, -1)]), new T.LineBasicMaterial({color: "#fff1d0", transparent: true, opacity: .55})); beam.scale.z = 4; ray.add(beam); h.beam = beam
            const dot = new T.Mesh(new T.SphereGeometry(.008, 12, 8), new T.MeshBasicMaterial({color: "#fff1d0", depthTest: false})); dot.renderOrder = 30; dot.visible = false; app.world.add(dot); h.dot = dot
            const body = new T.Mesh(new T.CapsuleGeometry(.016, .085, 6, 14).rotateX(Math.PI / 2 - .5), new T.MeshStandardMaterial({color: "#22282b", roughness: .45})), collar = new T.Mesh(new T.TorusGeometry(.024, .005, 8, 24), new T.MeshStandardMaterial({color: "#c9a24a", metalness: .9, roughness: .3})); collar.position.set(0, .012, -.045); grip.add(body, collar)
            const joint = new T.MeshStandardMaterial({color: "#d8cdb8", roughness: .7}); hand.addEventListener("connected", () => {for (const j of Object.values(hand.joints ?? {})) {if (!j.children.length) {j.add(new T.Mesh(new T.SphereGeometry(.0085, 10, 8), joint))}} setTimeout(() => {for (const j of Object.values(hand.joints ?? {})) {if (!j.children.length) {j.add(new T.Mesh(new T.SphereGeometry(.0085, 10, 8), joint))}}}, 1500)})
            ray.addEventListener("connected", e => {h.source = e.data; grip.visible = !e.data.hand}); ray.addEventListener("disconnected", () => {h.source = null; this.release(h)})
            ray.addEventListener("selectstart", () => this.press(h)); ray.addEventListener("selectend", () => this.release(h)); ray.addEventListener("squeezestart", () => this.grab(h, true)); ray.addEventListener("squeezeend", () => this.release(h))
            app.rig.add(ray, grip, hand); return h
        })
        xr.addEventListener("sessionstart", () => {document.body.classList.add("xr"); app.camera.clearViewOffset(); app.lifted = app.lift = 0; app.slate.mesh.visible = true; app.board.visible = app.tracksOpen; app.fitTracks(); app.tracks.fit(); app.slate.stale = true; app.rig.position.set(0, 0, 0); app.rig.rotation.set(0, 0, 0); app.camera.position.set(0, 0, 0); this.settle = 12; app.chair.visible = false; app.showWalls()})
        xr.addEventListener("sessionend", () => {document.body.classList.remove("xr"); app.slate.mesh.visible = false; app.board.visible = false; app.tracks.fitted = false; app.ar = false; app.rig.position.set(0, 0, 0); app.rig.rotation.set(0, 0, 0); app.shown = null; app.showSpace(); app.setView("seat"); this.hands.forEach(h => {h.hold = null; h.dot.visible = false}); dispatchEvent(new Event("resize")); app.paneStale = true})
    }
    aim(h) {h.ray.updateWorldMatrix(true, false); const o = V().setFromMatrixPosition(h.ray.matrixWorld), d = V(0, 0, -1).transformDirection(h.ray.matrixWorld); h.caster.set(o, d); return h.caster}
    async enter(kind) {
        const app = this.app; app.ar = kind === "immersive-ar"
        const session = await XR.requestSession(kind, {optionalFeatures: ["local-floor", "hand-tracking", "layers"]}); app.renderer.xr.setReferenceSpaceType("local-floor"); app.shown = null; app.showSpace(); await app.renderer.xr.setSession(session)
        if (app.sound.mode === "uhj") {setTimeout(() => app.say("You are hearing UHJ stereo, as it will print. For sounds that stay put when you turn your head, press Headphones on the desk."), 3000)}
    }
    centre() {const {rig, camera} = this.app, head = V(); camera.getWorldPosition(head); const q = new T.Quaternion(); camera.getWorldQuaternion(q); const f = V(0, 0, -1).applyQuaternion(q), a = Math.atan2(-f.x, -f.z); rig.rotation.y -= a; rig.updateMatrixWorld(true); camera.getWorldPosition(head); rig.position.x -= head.x; rig.position.z -= head.z}
    press(h) {
        const app = this.app; if (h.airy && app.playing_.on) {return}
        // both triggers down: travel, not take hold. A hold the first trigger began a moment ago is let go.
        const other = this.hands[1 - h.i]; if (other.trig) {if (other.hold && performance.now() - (other.pressAt ?? 0) < 450) {this.release(other)} return} h.pressAt = performance.now(); let hit = app.pick(this.aim(h), true); if (hit?.item && hit.item !== app.selectedId && app.selected) {const p = app.picture.aim(h.caster.ray, 1.5); if (p && !app.picture.who(p)) {hit = null}}
        if (hit?.deck || hit?.deckTab) {const r = app.deck.press(h, hit, this.tip(h)); if (r) {h.hold = r} this.buzz(h, .35); return}
        if (app.drawing && !hit?.slate && !hit?.board) {const f = app.floorAt(h.caster); if (f) {app.drawFrom(...f); h.hold = {draw: true}; this.buzz(h, .5); return}}
        if (hit?.board) {const K = app.tracks, now = performance.now(), x = hit.board.x * K.w, y = (1 - hit.board.y) * K.h; h.hold = {board: true}; if (now - (this.tapped ?? 0) < 350) {K.twice(x, y)} else {K.down(x, y)} this.tapped = now; this.buzz(h, .3)}
        else if (hit?.slate) {h.hold = {slate: true}; app.slate.press(hit.slate); this.buzz(h, .3)}
        else if (hit?.pad) {const o = app.selected, g = app.gripPad(hit.pad); if (o) {app.squeeze.grab(o, g); h.hold = {pad: true}; this.buzz(h, .5)}}
        else if (hit?.tape) {this.takeTape(h, hit.tape)}
        else if (hit?.thread !== undefined) {app.loom.grab(hit.thread); h.hold = {thread: true, y: h.ray.position.y}; this.buzz(h, .5)}
        else if (hit?.trick) {const o = app.scene.objects.find(q => q.id === hit.id); app.mark(); if (o.id !== app.selectedId) {app.select(o.id)} app.hold(o); app.tricks.grab(o, hit.trick); h.hold = {trick: true, held: true}; this.buzz(h, .5)}
        else if (hit?.light) {const o = app.scene.objects.find(q => q.id === hit.light); app.mark(); if (o.id !== app.selectedId) {app.select(o.id)} app.hold(o); h.hold = {light: o, rear: hit.rear, held: true}; this.buzz(h, .5)}
        else if (hit?.control) {const c = hit.control; if ("w" in c) {app.pressControl(c); this.buzz(h, .5)} else {const o = app.scene.objects[c.strip]; if (!o && c.strip >= 0) {return} app.mark(); if (o && o.id !== app.selectedId) {app.select(o.id, true); app.fromDesk = true} if (o) {app.hold(o)} h.hold = {control: c, held: !!o, y: h.ray.position.y, start: null}; this.buzz(h, .3)}}
        else if (hit?.item) {this.grab(h, false, hit)}
        else {const p = app.picture.aim(h.caster.ray, 3); if (p) {app.settle(p); this.buzz(h, .6)} else {h.hold = {air: true}}}
    }
    grab(h, squeeze, hit = this.app.pick(this.aim(h), true)) {
        const app = this.app; if (h.hold || h.airy && app.playing_.on) {return}
        if (app.tape.on) {const p = app.tape.group.worldToLocal(this.tip(h)); if (hit?.tape || Math.abs(p.z) < .16 && Math.abs(p.y) < .14 && Math.abs(p.x) < .8) {this.takeTape(h, hit?.tape ?? [p.x, p.y]); return}}
        if (hit?.slate || hit?.board) {const m = hit.board ? app.board : app.slate.mesh; h.hold = {carry: m}; h.ray.attach(m); return}
        if (hit?.screen) {h.hold = {carry: app.video.group}; h.ray.attach(app.video.group); this.buzz(h, .6); return}
        if (hit?.deck) {const other = this.hands[1 - h.i]; if (other.hold?.carry === app.deck.group) {h.hold = {deckSize: true}; app.deck.sizeStart(this.gap().length())} else {h.hold = {carry: app.deck.group}; h.ray.attach(app.deck.group)} this.buzz(h, .6); return}
        const other = this.hands[1 - h.i], id = hit?.item ?? (other.hold?.item ? other.hold.item.id : null); if (!id) {h.hold = {air: true}; return}
        if (id !== app.selectedId) {app.mark(); app.select(id)} else {app.mark()}
        const it = app.item; app.hold(it); if (hit?.speck !== undefined && (it.swarm.grip ?? "whole") !== "whole") {h.hold = {held: true, specks: app.takeSpecks(it, hit, it.swarm.grip), arm: this.reach(h)}; this.buzz(h, .7); return} const m = new T.Matrix4().compose(V(...it.pos), new T.Quaternion(...it.rot), V(1, 1, 1)); h.ray.updateWorldMatrix(true, false)
        h.hold = {item: it, local: h.ray.matrixWorld.clone().invert().multiply(m), reel: 1, arm: this.reach(h), far: distanceOf(it)}
        if (other.hold?.item === it) {const gap = this.gap(); this.pair = {it, gap: gap.length(), size: [...it.size], dir: gap.normalize().applyQuaternion(new T.Quaternion(...it.rot).invert())}}
        if (app.flight?.id === it.id) {app.flight.live = true; app.flight.clock = 0} this.buzz(h, .7)
    }
    // Both palms flat together: copy the chosen sound's palette. Both fists together: paste it on top of the chosen sound.
    claps() {
        const [a, b] = this.hands, app = this.app; if (!a?.source?.hand || !b?.source?.hand || a.hold || b.hold || !app.selected) {this.clap = null; return}
        const P = (h, n) => {const j = h.hand.joints?.[n]; return j?.visible ? V().setFromMatrixPosition(j.matrixWorld) : null}, wa = P(a, "wrist"), wb = P(b, "wrist"), ma = P(a, "middle-finger-metacarpal"), mb = P(b, "middle-finger-metacarpal"), ta = P(a, "middle-finger-tip"), tb = P(b, "middle-finger-tip")
        if (!wa || !wb || !ma || !mb || !ta || !tb) {this.clap = null; return}
        const open = h => P(h, "middle-finger-tip").distanceTo(P(h, "wrist")) > .14, fist = h => P(h, "middle-finger-tip").distanceTo(P(h, "middle-finger-metacarpal")) < .045
        const kind = ma.distanceTo(mb) < .07 && open(a) && open(b) ? "copy" : ma.distanceTo(mb) < .09 && fist(a) && fist(b) ? "paste" : null
        const now = performance.now(); if (!kind) {this.clap = null; return} if (this.clap?.kind !== kind) {this.clap = {kind, at: now}; return}
        if (!this.clap.done && now - this.clap.at > 400) {this.clap.done = true; if (kind === "copy") {app.palette?.copy()} else {app.palette?.paste(true)} this.buzz(a, .8); this.buzz(b, .8)}
    }
    // fingertips of both hands together like a church roof, held for a moment: the last recorded move is taken back
    steeple() {
        const [a, b] = this.hands; let on = false; if (a?.source && b?.source && !a.hold && !b.hold) {
            const J = h => n => h.hand.joints?.[n], P = j => V().setFromMatrixPosition(j.matrixWorld), near = (n, d) => {const p = J(a)(n), q = J(b)(n); return p?.visible && q?.visible && P(p).distanceTo(P(q)) < d}
            on = a.source.hand && b.source.hand ? near("index-finger-tip", .03) && near("middle-finger-tip", .035) && !near("wrist", .075) : !a.source.hand && !b.source.hand && this.tip(a).distanceTo(this.tip(b)) < .075
        }
        const now = performance.now(); if (!on) {this.roof = null; return} this.roof ??= {at: now}; if (!this.roof.done && now - this.roof.at > 450) {this.roof.done = true; if (this.app.undoTake()) {this.buzz(a, 1); this.buzz(b, 1)}}
    }
    // the point of the hand: a fingertip if hands are seen, the end of the controller if not
    // Fingertips on the desk: each tip that touches a fader cap pushes it, so both hands can ride ten faders at once, as on
    // a real console. A tip poked onto a mute, solo or select button presses it once. Works with tracked hands only.
    fingers() {
        const app = this.app, D = app.desk; if (!D?.faderPlane) {return}
        const faders = (D.controls.find(m => m.userData.controls?.[0]?.key === "fader")?.userData.controls) ?? [], plane = D.faderPlane, local = V()
        this.tips ??= new Map(); const seen = new Set()
        for (const h of this.hands) {
            if (!h.source?.hand || h.hold) {continue}
            for (const name of ["thumb-tip", "index-finger-tip", "middle-finger-tip", "ring-finger-tip", "pinky-finger-tip"]) {
                const j = h.hand.joints?.[name]; if (!j?.visible) {continue}
                const key = h.i + name; seen.add(key); local.setFromMatrixPosition(j.matrixWorld); plane.worldToLocal(local)
                const was = this.tips.get(key) ?? {}, near = local.z < .03 && local.z > -.012
                // a fader: within its column and its travel
                let on = null
                if (near) {on = faders.find(f => Math.abs(local.x - f.x) < .016 && local.y > f.y0 - .02 && local.y < f.y1 + .02) ?? null}
                if (on && app.scene.objects[on.strip]) {
                    const o = app.scene.objects[on.strip]
                    if (was.fader !== on) {app.mark()}
                    const v = clamp((local.y - on.y0) / (on.y1 - on.y0)); app.setControl(on, v)
                    if (o.ganged) {const start = was.fader === on ? was.v : v; for (let i = 0; i < app.scene.objects.length && i < STRIPS; i++) {const q = app.scene.objects[i]; if (q !== o && q.ganged) {const now = 1 - Math.log(clamp(distanceOf(q), .4, 300) / .4) / Math.log(750); app.setControl({strip: i, key: "fader"}, clamp(now + v - start))}}}
                    this.tips.set(key, {fader: on, v}); app.touch(); continue
                }
                // a button: pressed once as the tip goes in
                const pressing = local.z < .012 && local.z > -.012, b = pressing ? D.buttons.find(q => Math.abs(local.x - q.x) < q.w * .6 && Math.abs(local.y - q.y) < q.w * .5) : null
                if (b && was.button !== b) {app.pressControl(b); this.buzz(h, .4)}
                this.tips.set(key, {button: b ?? null})
            }
        }
        for (const k of [...this.tips.keys()]) {if (!seen.has(k)) {this.tips.delete(k)}}
    }
    tip(h) {const j = h.hand.joints?.["index-finger-tip"]; return V().setFromMatrixPosition(h.source?.hand && j?.visible ? j.matrixWorld : h.grip.matrixWorld)}
    // a hand on the tape itself takes hold of it there; one further off takes hold of what it points at
    takeTape(h, at) {const P = this.app.tape, p = P.group.worldToLocal(this.tip(h)), near = Math.abs(p.z) < .16 && Math.abs(p.y) < .2 && Math.abs(p.x) < .85, from = near ? [p.x, p.y] : at; const kind = P.down(...from); h.hold = {tape: true, near}; this.buzz(h, kind === "piece" ? .6 : .3); if (kind === "key") {h.hold = null}}
    carryTape(h, caster) {const P = this.app.tape; let q = null, depth = 0; if (h.hold.near) {const p = P.group.worldToLocal(this.tip(h)); q = [p.x, p.y]; depth = clamp(p.z, -.2, .4)} else {q = P.hit(caster)?.tape} if (q) {const r = P.move(...q, {depth}); if (r) {this.buzz(h, r === "cut" ? .9 : r === "lift" ? .7 : .12)}}}
    gap() {const [a, b] = this.hands.map(h => V().setFromMatrixPosition(h.ray.matrixWorld)); return b.sub(a)}
    reach(h) {const p = V().setFromMatrixPosition(h.ray.matrixWorld), e = this.app.eye; return Math.hypot(p.x - e.x, (p.y - e.y + .25) * .6, p.z - e.z)}
    release(h) {
        const app = this.app, was = h.hold; h.hold = null; if (!was) {return}
        if (was.deckSize) {app.deck.sizeEnd()} if (was.deckScrub) {app.scrubbing = false}
        if (was.draw) {app.drawEnd()} if (was.board) {app.tracks.up()} if (was.item || was.held) {app.letGo()} if (was.slate) {app.slate.release()} if (was.carry) {app.world.attach(was.carry)} if (was.pad) {app.squeeze.done(); app.touch(true)} if (was.trick) {app.tricks.done(); app.touch(true)} if (was.thread) {app.loom.done()} if (was.tape) {const r = app.tape.up(); if (r) {this.buzz(h, r === "glue" ? 1 : .4)}}
        if (was.item) {if (this.pair) {this.pair = null; const other = this.hands[1 - h.i]; if (other.hold?.item) {other.hold = null; this.grab(other, true, {item: was.item.id})}} else if (app.flight?.live) {app.endFlight()}}
    }
    buzz(h, k) {h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(k, 28)}
    // Both hands pinched (or both grips squeezed) in the air, with a sound chosen: the gap between them sizes its filter.
    // Apart opens it wider, together closes it: the porthole lets more of the low end through, the blanket more of the top.
    // It works on the filter you are working on (High pass or Low pass on the Effects shelf), else on whichever is on.
    filterHands() {
        const app = this.app, [a, b] = this.hands, o = app.selected
        if (!o || !a.hold?.air || !b.hold?.air) {if (this.sizing) {this.sizing = null; app.letGo?.(); app.touch(true)} return}
        const gap = this.gap().length(), f = o.fx ?? {}
        if (!this.sizing) {const which = app.kit?.effect === "Low pass" ? "top" : app.kit?.effect === "High pass" ? "cut" : f.cut > 0 ? "cut" : f.top > 0 ? "top" : "cut"; app.mark(); this.sizing = {gap: Math.max(.05, gap), which, from: which === "cut" ? (f.cut || 120) : (f.top || 8000)}; this.buzz(a, .5); this.buzz(b, .5)}
        const S = this.sizing, k = (gap / S.gap) ** 2
        if (S.which === "cut") {setHole(o, clamp(S.from / k, 20, 2000))} else {setCover(o, clamp(S.from * k, 400, 20000))}
        const now = performance.now(); if (now - (this.sizeSaid ?? 0) > 500) {this.sizeSaid = now; app.say(S.which === "cut" ? `Porthole: lows cut below ${Math.round(o.fx.cut || 20)} Hz` : `Blanket: highs soaked above ${o.fx.top ? Math.round(o.fx.top) + " Hz" : "nothing"}`)}
        app.touch()
    }
    // move yourself where you are looking: forward and back, side to side
    // as fast as the stick is pushed, times the desk's speed
    travel(ax, ay, dt) {const app = this.app, q = new T.Quaternion(), k = 2.4 * app.stride; app.camera.getWorldQuaternion(q); const f = V(0, 0, -1).applyQuaternion(q); f.y = 0; f.normalize(); const r = V(-f.z, 0, f.x); app.rig.position.addScaledVector(f, -ay * dt * k).addScaledVector(r, ax * dt * k)}
    // An open hand circled in front of you walks you: clockwise forward, the other way back, faster as it circles faster.
    // The same circling as rolling the tape, so it is left to the tape where the tape machine is in reach.
    circleWalk(h, dt) {
        const app = this.app, J = n => h.hand?.joints?.[n], palm = J("middle-finger-metacarpal") ?? J("wrist"), w = h.walkCircle ??= {track: [], omega: 0, held: 0}
        const it = J("index-finger-tip"), th = J("thumb-tip"), open = it?.visible && th?.visible && V().setFromMatrixPosition(it.matrixWorld).distanceTo(V().setFromMatrixPosition(th.matrixWorld)) > .07
        const tape = app.deck?.group.visible && app.deck.group.worldToLocal(V().setFromMatrixPosition(palm?.matrixWorld ?? h.grip.matrixWorld)).z < .4
        if (!h.source?.hand || h.hold || !palm?.visible || !open || tape || dt <= 0) {w.track.length = 0; w.omega *= .8; w.held = 0; w.ang = undefined; return}
        // in the plane facing you: x to your right, y up
        const p = app.camera.worldToLocal(V().setFromMatrixPosition(palm.matrixWorld)), now = performance.now()
        w.track.push({x: p.x, y: p.y, at: now}); while (w.track.length && now - w.track[0].at > 500) {w.track.shift()}
        const c = w.track.reduce((a, q) => ({x: a.x + q.x / w.track.length, y: a.y + q.y / w.track.length}), {x: 0, y: 0}), ang = Math.atan2(p.y - c.y, p.x - c.x), r = Math.hypot(p.x - c.x, p.y - c.y)
        if (w.ang !== undefined && r > .03) {let d = ang - w.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); w.omega += (d / dt - w.omega) * Math.min(1, dt * 4)} else {w.omega *= .9}
        w.ang = ang; const turns = Math.abs(w.omega) / (Math.PI * 2)
        // a real circle, kept up for a moment, before it moves you: a wave or a point does not
        w.held = turns > .7 ? w.held + dt : 0; if (w.held < .35) {return}
        // the other hand sets the pace: a fist is slow, an open hand fast (and the desk's speed, [ and ], counts too)
        const o = this.hands[1 - h.i], J2 = n => o.hand?.joints?.[n], a2 = J2("index-finger-tip"), b2 = J2("wrist"), open2 = o.source?.hand && a2?.visible && b2?.visible ? clamp((V().setFromMatrixPosition(a2.matrixWorld).distanceTo(V().setFromMatrixPosition(b2.matrixWorld)) - .09) / .09, 0, 1) : .5
        this.travel(0, Math.sign(w.omega) * Math.min(2.5, turns * .9) * (.3 + open2 * 2.2) * app.stride, dt)
    }
    update(dt) {
        const app = this.app
        if (this.settle > 0 && --this.settle === 0) {this.centre()} this.steeple(); this.claps(); this.fingers()
        for (const h of this.hands) {
            if (!h.source) {h.dot.visible = false; continue}
            const caster = this.aim(h), pad = h.source.gamepad, ax = pad?.axes?.[2] ?? 0, ay = pad?.axes?.[3] ?? 0, stick = Math.hypot(ax, ay) > .18
            h.trig = !!pad?.buttons?.[0]?.pressed
            const presses = pad?.buttons ?? [], edge = i => {const on = !!presses[i]?.pressed, was = h["b" + i]; h["b" + i] = on; return on && !was}
            if (edge(4)) {app.play()} if (edge(5)) {if (h.source.handedness === "left") {app.rig.position.set(0, 0, 0); this.centre()} else {app.slate.mesh.visible = !app.slate.mesh.visible}}
            const airy = app.playing_.on && !h.hold && app.playing_.see(h, dt); if (airy) {h.dot.visible = h.beam.visible = false; continue} h.beam.visible = true
            // both triggers held and a stick: you travel, whatever the stick would otherwise move
            if (this.hands.every(q => q.trig) && stick) {this.travel(ax, ay, dt); continue}
            this.circleWalk(h, dt)
            const hit = h.hold ? null : app.pick(caster, true), far = hit?.distance ?? 4
            h.beam.scale.z = h.hold?.item ? Math.min(30, distanceOf(h.hold.item)) : far; h.dot.visible = !!hit; if (hit) {h.dot.position.copy(hit.point); h.dot.scale.setScalar(Math.max(.6, far * .7))}
            if (h.hold?.deckScrub) {app.deck.drag(h, this.tip(h))} else {app.deck.wave(h, dt)} if (h.hold?.deckSize) {app.deck.sizeTo(this.gap().length())}
            if (hit?.deck && stick) {app.deck.stick(ax, ay, dt)} if (hit?.screen && stick) {app.video.stick(ay, dt)}
            if (hit?.board && stick) {const K = app.tracks; if (Math.abs(ay) > Math.abs(ax)) {K.zoom(Math.exp(-ay * dt * 1.6), hit.board.x * K.w)} else {K.wheel(0, 0, ax * 900 * dt, 0)}}
            if (hit?.thread !== undefined) {app.loom.over = hit.thread} if (h.hold?.pad) {const s = caster.intersectObject(app.pad, false)[0]; if (s) {app.squeeze.pull(app.gripPad(s.uv))}}
            if (hit?.tape) {app.tape.over = hit.tape; if (stick) {if (Math.abs(ay) > Math.abs(ax)) {app.tape.zoom(Math.exp(-ay * dt * 1.8), hit.tape[0])} else {app.tape.goal = null; app.tape.left = clamp(app.tape.left + ax * dt * app.tape.span * .8, 0, app.seconds)}}}
            if (app.tape.on) {if (h.hold?.tape) {this.carryTape(h, caster)} else if (!h.hold && app.tape.chop(h.i, this.tip(h), dt)) {this.buzz(h, .9)}}
            if (h.hold?.trick) {app.tricks.pull(caster)}
            if (h.hold?.thread) {app.loom.pull((h.ray.position.y - h.hold.y) * 4.5, app.loom.hit(caster)?.band ?? null)}
            if (h.hold?.specks) {app.pullSpecks(h.hold.specks, caster.ray, Math.exp((this.reach(h) - h.hold.arm) * 3))}
            if (h.hold?.light) {const o = h.hold.light, was = azimuthOf(o); if (app.glass.carry(o, h.hold.rear, caster)) {if (!h.hold.rear && app.carried(o, false)) {this.buzz(h, .35)} app.turnWith(o, was); app.touch()}}
            if (h.hold?.draw) {const f = app.floorAt(h.caster); if (f) {app.drawTo(...f)}}
            if (h.hold?.board) {const b = caster.intersectObject(app.board, false)[0]; if (b) {app.tracks.move(b.uv.x * app.tracks.w, (1 - b.uv.y) * app.tracks.h)}}
            if (hit?.slate) {app.slate.move(hit.slate); if (stick && Math.abs(ay) > .2) {app.slate.roll(ay * 900 * dt)}}
            if (h.hold?.slate) {const s = caster.intersectObject(app.slate.mesh, false)[0]; if (s) {app.slate.drag(s.uv)}}
            else if (h.hold?.control) {
                const c = h.hold.control, o = app.scene.objects[c.strip]
                h.hold.start ??= c.key === "fader" ? 1 - Math.log(clamp(distanceOf(o), .4, 300) / .4) / Math.log(750) : c.key === "pan" ? .5 + azimuthOf(o) / 360 : c.strip < 0 ? app.roomValue(c.key) : app.knobValue(o, c.key)
                if (c.key === "fader") {const plane = new T.Plane().setFromNormalAndCoplanarPoint(V(0, 0, 1).transformDirection(c.plane.matrixWorld), V().setFromMatrixPosition(c.plane.matrixWorld)), p = caster.ray.intersectPlane(plane, V()); if (p) {c.plane.worldToLocal(p); app.setControl(c, clamp((p.y - c.y0) / (c.y1 - c.y0)))}}
                else if (h.source.hand && h.hand.joints?.["thumb-tip"]?.visible) {
                    const J = n => V().setFromMatrixPosition(h.hand.joints[n].matrixWorld), d = J("index-finger-tip").sub(J("thumb-tip")), n = V(0, 0, 1).transformDirection(c.plane?.matrixWorld ?? app.desk.faderPlane.matrixWorld)
                    const up = V(0, 1, 0).transformDirection(c.plane?.matrixWorld ?? app.desk.faderPlane.matrixWorld), right = V().crossVectors(up, n), a = Math.atan2(d.dot(up), d.dot(right))
                    h.hold.a0 ??= a; let turn = a - h.hold.a0; turn = Math.atan2(Math.sin(turn), Math.cos(turn))
                    app.setControl(c, clamp(h.hold.start - turn / (Math.PI * 1.5) + (h.ray.position.y - h.hold.y) * 1.2))
                } else {app.setControl(c, clamp(h.hold.start + (h.ray.position.y - h.hold.y) * 2.6))} app.touch()
            } else if (h.hold?.item && !this.pair) {this.carry(h, dt, ax, ay, stick)}
            else if (!h.hold && !hit?.slate && !hit?.board && !hit?.deck && !hit?.screen && stick) {
                if (h.source.handedness === "left") {this.travel(ax, ay, dt)}
                else if (Math.abs(ax) > .6) {if (!h.snapped) {h.snapped = true; const head = app.eye.clone(), a = -Math.sign(ax) * Math.PI / 6; app.rig.position.sub(head).applyAxisAngle(V(0, 1, 0), a).add(head); app.rig.rotation.y += a}}
            }
            if (Math.abs(ax) < .4) {h.snapped = false}
        }
        this.filterHands()
        if (this.pair) {
            const {it, gap, size, dir} = this.pair, k = this.gap().length() / Math.max(.03, gap), pull = Math.pow(k, 1.8), w = [Math.abs(dir.x), Math.abs(dir.y), Math.abs(dir.z)], top = Math.max(...w)
            // hands along one side stretch that side; hands across a corner grow the whole thing
            it.size = size.map((v, i) => clamp(v * (top < .82 || i === w.indexOf(top) ? pull : 1), .03, 250)); app.touch()
        }
    }
    carry(h, dt, ax, ay, stick) {
        const app = this.app, H = h.hold, it = H.item
        if (stick) {if (Math.abs(ay) > Math.abs(ax)) {H.reel *= Math.exp(-ay * dt * 2.2)} else {H.local.multiply(new T.Matrix4().makeRotationY(ax * dt * 2.4))}}
        // drawing your arm in draws the sound in; far things answer more
        const k = 5.5 * clamp((H.far - .5) / 2), arm = Math.exp((this.reach(h) - H.arm) * k)
        const m = h.ray.matrixWorld.clone().multiply(H.local), p = V(), q = new T.Quaternion(); m.decompose(p, q, V())
        const from = V().setFromMatrixPosition(h.ray.matrixWorld), out = p.clone().sub(from), len = out.length(); out.multiplyScalar(clamp(len * H.reel * arm, .02, 300) / Math.max(.001, len)); p.copy(from).add(out)
        it.pos = [p.x, Math.max(ground.y + .05, p.y), p.z]; it.rot = q.toArray(); if (it.shape ? app.carried(it, false) : app.guide.draw(it, false)) {this.buzz(h, .35)} app.touch()
    }
}

const within = (promise, ms, otherwise) => Promise.race([Promise.resolve(promise).catch(() => otherwise), new Promise(done => setTimeout(done, ms, otherwise))])
export const start = async workletCode => {
    const app = new App(); globalThis.roomTone = app
    app.sound = new Sound(workletCode)
    await within(document.fonts?.load?.("600 20px 'Barlow Semi Condensed'"), 1500)
    try {app.build()} catch (error) {
        console.error(error); $("enter").textContent = "The studio cannot be drawn here"
        $("entersay").textContent = "This browser is not giving the page any 3D graphics. Turn on hardware acceleration in its settings, or try another browser."; globalThis.roomToneReady = true; return
    }
    app.xr = new Headset(app); app.bindPointer(); app.bindPage(); app.tips = installTips(app); app.tapeBar = installTapeBar(app); app.rack = new Rack(app); app.consoleOnly = installConsoleOnly(app); app.deck = installDeck(app); app.addCloses(); app.video = installVideo(app); app.palette = installPalette(app); app.viewing = installViewing(app); app.touch_ = installTouch(app); app.tour = installTour(app); app.tourStops = TOUR_STOPS
    const enter = $("enter"); enter.onclick = () => app.begin().catch(() => {}); $("retry").onclick = () => app.begin().catch(() => {}); enter.textContent = "Enter the studio"; enter.disabled = false; globalThis.roomToneReady = true; globalThis.roomTonePictures = pictures
    // The headset is asked about only now, and nobody waits for the answer.
    const offer = async (kind, id, words) => {
        const can = await within((async () => XR?.isSessionSupported?.(kind))(), 8000, false), b = $(id); if (!can) {return false} b.hidden = false; $(id + "2").hidden = false
        b.onclick = async () => {try {const ready = app.begin(); ready.catch(() => {}); await app.xr.enter(kind)} catch (error) {app.say(`${words} did not open: ${error.message}`)}}
        $(id + "2").onclick = () => app.xr.enter(kind).catch(error => app.say(`${words} did not open: ${error.message}`)); return true
    }
    offer("immersive-vr", "vr", "The headset view").then(can => {$("vrnote").hidden = can}); offer("immersive-ar", "ar", "Your own room")
}
