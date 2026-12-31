// Console only in the headset: the tape machine stands in the room as a thing you can take hold of. Squeeze it to carry it
// anywhere; squeeze it with both hands and pull them apart (or push a stick up and down while pointing at it) to make it,
// and the waveforms on it, as big as you like. Wave an open hand left or right in front of the tape to rock it past the
// head; circle the hand (clockwise forward, the other way back) to roll it, faster the faster you circle. The buttons along
// its foot hide the room (to its backdrop, or to darkness) and put the machine away; a small TAPE tab on the desk brings it
// back. The same room switch works on the computer, from the Console only bar.
import * as T from "three"
import {paint} from "./consoleview.js"

const W = 1024, H = 430, FOOT = 48             // the machine's face, in canvas pixels; the foot holds its buttons
const WIDE = 1.25                              // metres across at size 1
const LAYER = 5                                // what still shows with the room off: the desk, the machine, your hands
const MODES = ["room", "backdrop", "dark"]
const SAY = {room: "Room: on", backdrop: "Room: backdrop", dark: "Room: dark"}
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

export function installDeck(app) {
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H
    const g = canvas.getContext("2d"), map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
    const group = new T.Group(); group.name = "tape machine"
    const face = new T.Mesh(new T.PlaneGeometry(WIDE, WIDE * H / W), new T.MeshBasicMaterial({map, toneMapped: false}))
    const body = new T.Mesh(new T.BoxGeometry(WIDE + .06, WIDE * H / W + .06, .09), new T.MeshStandardMaterial({color: "#4a2c18", roughness: .55, metalness: .05}))
    body.position.z = -.05; face.position.z = .001; group.add(body, face); group.visible = false
    const tab = new T.Mesh(new T.BoxGeometry(.12, .05, .02), new T.MeshStandardMaterial({color: "#c9a24a", metalness: .6, roughness: .35, emissive: "#3a2a08"}))
    tab.visible = false; tab.name = "tape tab"
    app.world.add(group, tab)
    const st = {foot: FOOT + 26, ips: 60}
    const S = {shown: true, mode: "room", placed: false, scale: 1, hits: [], frame: 0, saved: null, wave: new Map(), seekAt: 0, sizing: null}

    const consoleOn = () => document.body.classList.contains("console")
    const inXR = () => !!app.renderer?.xr?.isPresenting

    // ---- the room switch: everything but the desk, the machine, the hands and the lights leaves the picture
    const keep = () => {
        for (const o of [app.desk?.group, group, tab, app.rig, app.video?.group]) {o?.traverse(m => m.layers.enable(LAYER))}
        for (const h of app.xr?.hands ?? []) {h.dot.layers.enable(LAYER)}
        app.world.traverse(m => {if (m.isLight) {m.layers.enable(LAYER)}})
    }
    const setMode = mode => {
        if (!MODES.includes(mode)) {return}
        const off = mode !== "room", wasOff = S.mode !== "room"
        if (off && !wasOff) {S.saved = {background: app.world.background, fog: app.world.fog}}
        S.mode = mode
        if (off) {keep(); app.camera.layers.set(LAYER)} else {app.camera.layers.set(0)}
        for (const h of app.xr?.hands ?? []) {h.caster.layers.set(off ? LAYER : 0)} if (app.ray) {app.ray.layers.set(off ? LAYER : 0)}
        if (mode === "dark") {app.world.background = new T.Color("#000"); app.world.fog = null}
        else if (S.saved) {app.world.background = S.saved.background; app.world.fog = S.saved.fog; if (!off) {S.saved = null}}
        app.say?.({room: "The room is back.", backdrop: "Only the desk and the tape, in front of the backdrop.", dark: "Only the desk and the tape, in the dark."}[mode])
        onChange?.()
    }
    const nextMode = () => setMode(MODES[(MODES.indexOf(S.mode) + 1) % MODES.length])
    let onChange = null

    // ---- where it stands: in front of the desk and above it, facing you, until you carry it somewhere else
    const place = () => {
        const d = app.desk?.group; if (!d) {return}
        d.updateWorldMatrix(true, false); const at = V().setFromMatrixPosition(d.matrixWorld)
        group.position.set(at.x, at.y + .95, at.z - .55); group.rotation.set(-.12, 0, 0); S.placed = true
        tab.position.set(at.x - .78, at.y + .08, at.z + .12)
    }
    const setShown = on => {S.shown = on; app.say?.(on ? "The tape machine is back." : "The tape machine is put away. Poke the TAPE tab on the desk to bring it back."); onChange?.()}

    // the foot's buttons, drawn under the tape
    const buttons = () => {
        const list = [[SAY[S.mode], nextMode], ["Put the machine away", () => setShown(false)], ["Smaller", () => resize(S.scale / 1.25)], ["Bigger", () => resize(S.scale * 1.25)]]
        const bw = (W - 40) / list.length, y = H - FOOT + 6, out = []
        list.forEach(([label, run], i) => {
            const x = 20 + i * bw
            g.fillStyle = "#1c2023"; g.beginPath(); g.roundRect(x + 4, y, bw - 8, FOOT - 14, 6); g.fill()
            g.strokeStyle = "#c9a24a"; g.lineWidth = 1.5; g.stroke()
            g.fillStyle = "#f0e6cc"; g.font = "600 20px 'Barlow Semi Condensed', system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, x + bw / 2, y + (FOOT - 14) / 2)
            out.push({x: x + 4, y, w: bw - 8, h: FOOT - 14, run})
        })
        g.textBaseline = "alphabetic"; return out
    }
    const resize = k => {S.scale = Math.min(Math.max(k, .35), 6); group.scale.setScalar(S.scale)}

    const frame = () => {
        const on = consoleOn() && inXR()
        if (!on && S.mode !== "room" && !consoleOn()) {setMode("room")}
        group.visible = on && S.shown; tab.visible = on && !S.shown
        if (S.mode !== "room" && ++S.frame % 30 === 0) {keep()}
        if (!on) {return}
        if (!S.placed) {place()}
        if (!group.visible || S.frame++ % 2) {return}
        st.say = "wave a hand in front of the tape to rock it  ·  circle it to roll  ·  squeeze to carry  ·  two hands to size"
        st.glow = [...S.wave.values()].some(w => w.on)
        S.hits = [...paint(app, g, W, H, st), ...buttons()]; map.needsUpdate = true
    }

    // ---- hands
    const local = p => group.worldToLocal(p.clone())
    const uvToPx = uv => ({x: uv.x * W, y: (1 - uv.y) * H})
    const pick = ray => {
        if (tab.visible) {const t = ray.intersectObject(tab, false)[0]; if (t) {return {deckTab: true, distance: t.distance, point: t.point}}}
        if (!group.visible) {return null}
        const h = ray.intersectObject(face, false)[0] ?? ray.intersectObject(body, false)[0]; if (!h) {return null}
        return {deck: h.uv ?? null, onFace: h.object === face, distance: h.distance, point: h.point}
    }
    // a press: a button runs, a lane switch runs, anywhere else on the tape takes hold of it to drag
    const press = (h, hit, tip) => {
        if (hit.deckTab) {setShown(true); return null}
        if (hit.onFace && hit.deck) {
            const {x, y} = uvToPx(hit.deck), b = S.hits.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h)
            if (b) {b.run(); return null}
        }
        app.scrubbing = true; return {deckScrub: true, from: local(tip).x, t: app.now()}
    }
    const seek = t => {const now = performance.now(); const to = Math.min(Math.max(t, 0), app.seconds || 0); app.seek(to); S.seekAt = now}
    const drag = (h, tip) => {const H0 = h.hold; const dx = local(tip).x - H0.from; seek(H0.t + dx * W / WIDE / st.ips)}

    // an open hand in front of the tape: its sideways moves rock the tape, a circling hand rolls it
    const wave = (h, dt) => {
        const w = S.wave.get(h.i) ?? {track: [], omega: 0, on: false}; S.wave.set(h.i, w)
        const J = n => h.hand?.joints?.[n], palm = J("middle-finger-metacarpal") ?? J("wrist")
        const off = () => {if (w.on) {w.on = false; if (![...S.wave.values()].some(q => q.on) && !app.xr?.hands?.some(q => q.hold?.deckScrub)) {app.scrubbing = false}} w.track.length = 0; w.omega *= .8}
        if (!group.visible || !h.source?.hand || h.hold || !palm?.visible || dt <= 0) {off(); return}
        const p = local(V().setFromMatrixPosition(palm.matrixWorld)), half = WIDE / 2, tall = WIDE * H / W / 2
        // close in front of the face, within its width
        const inside = p.z > .02 && p.z < .32 && Math.abs(p.x) < half * 1.05 && Math.abs(p.y) < tall * 1.3
        // an open hand: the fingertips well away from the thumb
        const it = J("index-finger-tip"), th = J("thumb-tip"), open = it?.visible && th?.visible && V().setFromMatrixPosition(it.matrixWorld).distanceTo(V().setFromMatrixPosition(th.matrixWorld)) > .07
        if (!inside || !open) {off(); return}
        const now = performance.now(); w.track.push({x: p.x, y: p.y, at: now}); while (w.track.length && now - w.track[0].at > 450) {w.track.shift()}
        const c = w.track.reduce((a, q) => ({x: a.x + q.x / w.track.length, y: a.y + q.y / w.track.length}), {x: 0, y: 0})
        const ang = Math.atan2(p.y - c.y, p.x - c.x), r = Math.hypot(p.x - c.x, p.y - c.y)
        if (w.ang !== undefined && r > .025) {let d = ang - w.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); w.omega += (d / dt - w.omega) * Math.min(1, dt * 5)} else {w.omega *= .9}
        w.ang = ang
        const turns = Math.abs(w.omega) / (Math.PI * 2)
        if (!w.on) {w.on = true; app.scrubbing = true; w.lastX = p.x; w.t = app.now(); return}
        let t = w.t
        if (turns > .6) {t += -Math.sign(w.omega) * turns * 6 * dt}                    // rolling: clockwise forward, faster as it circles faster
        else {t += (p.x - w.lastX) * W / WIDE / st.ips}                               // rocking: the tape follows the hand
        w.lastX = p.x; w.t = t
        if (now - S.seekAt > 45) {seek(t); w.t = app.now()}
    }

    // two hands squeezing it: the gap between them sets its size
    const sizeStart = gap => {S.sizing = {gap: Math.max(gap, .05), scale: S.scale}}
    const sizeTo = gap => {if (S.sizing) {resize(S.sizing.scale * gap / S.sizing.gap)}}
    const sizeEnd = () => {S.sizing = null}
    const stick = (ax, ay, dt) => {if (Math.abs(ay) > Math.abs(ax)) {resize(S.scale * Math.exp(-ay * dt * 1.4))} else {st.ips = Math.min(Math.max(st.ips * Math.exp(ax * dt * 1.6), 8), 400)}}

    return {group, tab, frame, pick, press, drag, wave, sizeStart, sizeTo, sizeEnd, stick, setMode, nextMode, setShown, get mode() {return S.mode}, get shown() {return S.shown}, set onChange(f) {onChange = f}}
}
