// The rack: the channel strip of the chosen sound, and the desk's buses and master, drawn as hardware whose workings you
// can see. Each unit is original, built to show what it does inside: the EQ draws its curve, the leveller shows its lamp
// lighting the photocell, the compressor its needle and transfer curve, the limiter its ceiling, the buses their tape.
// Beside them, "What you will hear" shows what the settings do to the sound's place in the room, next to what plain
// left-right stereo would do with the same settings. The room is not stereo: tone and level are also cues for distance,
// height and behind, so an EQ or a compressor moves a sound in the room in ways it never could between two speakers.
import {newStrip, newBus, newMaster, KINDS, RATIOS, BUSES, REF} from "./strip.js"
import {reading} from "./guide.js"
import {rigUnits} from "./rigview.js"

const SR = 48000, TAU = Math.PI * 2
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const hz = f => f >= 1000 ? `${(f / 1000).toFixed(f >= 10000 ? 0 : 1)}k` : `${Math.round(f)}`
const dbs = g => `${g > 0 ? "+" : ""}${g.toFixed(1)}`

// ---- the frequency response the strip's filters add up to, for the EQ's window ------------------------------------------
const biquad = (type, f, q, g) => {
    const A = Math.pow(10, g / 40), w = TAU * Math.min(f, SR * .45) / SR, cw = Math.cos(w), sw = Math.sin(w), al = sw / (2 * q)
    let b0, b1, b2, a0, a1, a2
    if (type === "hp") {b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al}
    else if (type === "lp") {b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al}
    else if (type === "bell") {b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A}
    else {
        const s = Math.SQRT1_2 * 2, beta = Math.sqrt(A) * sw / s * 2, lo = type === "ls"
        if (lo) {b0 = A * ((A + 1) - (A - 1) * cw + beta); b1 = 2 * A * ((A - 1) - (A + 1) * cw); b2 = A * ((A + 1) - (A - 1) * cw - beta); a0 = (A + 1) + (A - 1) * cw + beta; a1 = -2 * ((A - 1) + (A + 1) * cw); a2 = (A + 1) + (A - 1) * cw - beta}
        else {b0 = A * ((A + 1) + (A - 1) * cw + beta); b1 = -2 * A * ((A - 1) + (A + 1) * cw); b2 = A * ((A + 1) + (A - 1) * cw - beta); a0 = (A + 1) - (A - 1) * cw + beta; a1 = 2 * ((A - 1) - (A + 1) * cw); a2 = (A + 1) - (A - 1) * cw - beta}
    }
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]
}
const magDb = ([b0, b1, b2, a1, a2], f) => {
    const w = TAU * f / SR, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w)
    const nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2), dr = 1 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2)
    return 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di) + 1e-20)
}
export const stagesOf = s => {
    const out = []
    if (s.hp > 20.5) {out.push(biquad("hp", s.hp, Math.SQRT1_2, 0))}
    if (s.lp < 19900) {out.push(biquad("lp", s.lp, Math.SQRT1_2, 0))}
    if (s.eqOn) {
        if (s.lf.g) {out.push(biquad(s.lf.bell ? "bell" : "ls", s.lf.f, .9, s.lf.g))}
        if (s.lmf.g) {out.push(biquad("bell", s.lmf.f, s.lmf.q, s.lmf.g))}
        if (s.hmf.g) {out.push(biquad("bell", s.hmf.f, s.hmf.q, s.hmf.g))}
        if (s.hf.g) {out.push(biquad(s.hf.bell ? "bell" : "hs", s.hf.f, .9, s.hf.g))}
    }
    return out
}
export const responseAt = (s, f, stages = stagesOf(s)) => stages.reduce((a, c) => a + magDb(c, f), 0)

// ---- what the settings do to where the sound seems to be ---------------------------------------------------------------
// A plain model of hearing, enough to show the direction of each effect:
//  - 4 to 10 kHz carries the ear's cues for height and for front against behind. Take it away and a sound above sinks toward
//    ear height, and one behind can seem to jump in front (front-back confusion).
//  - Treble also says near: air takes highs off far sounds, so less treble seems further, more seems nearer.
//  - Below about 120 Hz you cannot tell direction: a sound with little else seems to come from everywhere.
//  - Sharp fronts (transients) are what you locate by. Squeeze them off and the sound gets harder to pin down.
//  - Getting quieter with distance is a depth cue. A compressor holds level steady, so a far sound stops sounding far.
// In plain stereo none of this moves the sound: there is no height or behind, and depth is only loudness and reverb.
export const explain = (o, s, meter, listener = [0, 1.2, 0]) => {
    const dx = o.pos[0] - listener[0], dy = o.pos[1] - listener[1], dz = o.pos[2] - listener[2]
    const flat = Math.hypot(dx, dz), dist = Math.hypot(dx, dy, dz), az = Math.atan2(dx, -dz), el = Math.atan2(dy, flat)
    const st = stagesOf(s), at = f => responseAt(s, f, st)
    const cue = (at(5000) + at(7000) + at(9000)) / 3, presence = (at(2500) + at(3500)) / 2, low = (at(250) + at(500) + at(1000) + at(2000)) / 4
    const gr = meter?.gr ?? 0, glue = meter?.bus ?? 0, squeeze = clamp((gr + glue * .6) / 14), airy = meter?.air ?? .2
    const behind = Math.cos(az) < -.2, above = el > .3
    const lost = clamp(-cue / 12), boost = clamp(cue / 12)
    let blur = clamp(.12 + lost * .55 + squeeze * .35 + (s.kind === "Limiter" ? squeeze * .2 : 0))
    let near = clamp((presence + cue * .6) / 14, -1, 1)
    const lowOnly = s.lp < 300 || (low < -12 && at(80) > -3)
    if (lowOnly) {blur = 1}
    const sink = above ? lost * el * .8 : 0, ghost = behind ? clamp(lost * 1.3 - .15) : 0
    const depthFlat = clamp(squeeze * 1.2)
    const lines = []
    if (lowOnly) {lines.push(["Only low notes are left. Below about 120 Hz ears cannot tell direction, so in the room it seems to come from everywhere.", "In stereo it still sits where you panned it, but it is only felt."])}
    if (lost > .1 && behind) {lines.push([`The treble cut takes away the cues that say behind. In the room it may jump in front of you ${ghost > .5 ? "(likely)" : "now and then"}.`, "In stereo it just sounds darker."])}
    if (lost > .1 && above) {lines.push(["Without its top end a sound above you sinks toward ear height: the outer ear reads height in the treble.", "Stereo has no height, so only the tone changes."])}
    if (lost > .1 && !behind && !above) {lines.push(["Less treble reads as further away, as if more air were between you.", "In stereo the same: duller is further."])}
    if (boost > .1 || near > .15) {lines.push(["More presence and air bring it nearer and make its place sharper, above and behind included.", "In stereo it only comes forward."])}
    if (squeeze > .15) {lines.push([`Squeezing ${gr > 1 ? `${gr.toFixed(0)} dB` : "it"} rounds off the fronts you locate by, and holds its level steady, so distance reads less.`, "In stereo: louder, flatter, more forward."])}
    if (glue > .5) {lines.push(["The bus turns its members down together. Each keeps its own place in the room, which a stereo bus compressor could not do.", "In stereo the whole bus would be squeezed as one picture."])}
    if (!lines.length) {lines.push(["Nothing on this strip changes where the sound seems to be yet.", "Try a high cut, a presence lift, or the leveller, and watch the dot."])}
    return {az, el, dist, blur, near, sink, ghost, depthFlat, airy, lines}
}

// ---- parts ---------------------------------------------------------------------------------------------------------------
const el = (tag, cls, text) => {const n = document.createElement(tag); if (cls) {n.className = cls} if (text != null) {n.textContent = text} return n}
const svg = (tag, attrs = {}) => {const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const [k, v] of Object.entries(attrs)) {n.setAttribute(k, v)} return n}

// a knob: drag up and down (Shift for fine), wheel, arrow keys, double-click for its rest position
export function knob({label, min, max, log = false, get, set, rest, fmt = v => v.toFixed(1), size = 44, cap = "black", tip, onStart}) {
    const box = el("div", "kn"); if (tip) {box.dataset.tip = tip}
    const s = svg("svg", {viewBox: "-24 -24 48 48", width: size, height: size, role: "slider", tabindex: 0, "aria-label": label})
    const ticks = svg("g", {class: "tk"}); for (let i = 0; i <= 10; i++) {const a = (-135 + i * 27) * Math.PI / 180; ticks.append(svg("line", {x1: Math.sin(a) * 19, y1: -Math.cos(a) * 19, x2: Math.sin(a) * 22.5, y2: -Math.cos(a) * 22.5}))}
    const body = svg("g", {class: "cap " + cap}); body.append(svg("circle", {r: 15.5, class: "skirt"}), svg("circle", {r: 11.5, class: "top"}), svg("line", {x1: 0, y1: -4, x2: 0, y2: -14.5, class: "ptr"}))
    s.append(ticks, body)
    const lab = el("label", "", label), out = el("output")
    box.append(s, lab, out)
    const toU = v => log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min), fromU = u => log ? min * Math.pow(max / min, clamp(u)) : min + (max - min) * clamp(u)
    const show = () => {const v = get(), u = clamp(toU(v)); body.setAttribute("transform", `rotate(${-135 + u * 270})`); out.textContent = fmt(v); s.setAttribute("aria-valuenow", v.toFixed(2)); s.setAttribute("aria-valuetext", fmt(v))}
    const put = u => {set(fromU(u)); show()}
    let drag = null
    s.addEventListener("pointerdown", e => {e.preventDefault(); s.setPointerCapture(e.pointerId); s.focus(); onStart?.(); drag = {y: e.clientY, u: toU(get())}})
    s.addEventListener("pointermove", e => {if (drag) {put(drag.u + (drag.y - e.clientY) / (e.shiftKey ? 600 : 150))}})
    const up = () => {drag = null}; s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up)
    s.addEventListener("wheel", e => {e.preventDefault(); onStart?.(); put(toU(get()) - Math.sign(e.deltaY) * (e.shiftKey ? .005 : .025))}, {passive: false})
    s.addEventListener("dblclick", () => {if (rest != null) {onStart?.(); set(rest); show()}})
    s.addEventListener("keydown", e => {const d = {ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1}[e.key]; if (d) {e.preventDefault(); e.stopPropagation(); onStart?.(); put(toU(get()) + d * (e.shiftKey ? .005 : .025))}})
    box.show = show; show()
    return box
}
const toggle = (label, get, set, tip, onStart) => {const b = el("button", "hwbtn", label); b.type = "button"; if (tip) {b.dataset.tip = tip} b.onclick = () => {onStart?.(); set(!get()); b.ariaPressed = String(get())}; b.show = () => {b.ariaPressed = String(get())}; b.show(); return b}

// a moving-coil meter: cream face, black needle, red past the top. scale: [[value, label], …] from left to right
const needle = (canvas, scale, red, value, caption) => {
    const g = canvas.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth || 120, h = canvas.clientHeight || 70
    if (canvas.width !== w * dpr) {canvas.width = w * dpr; canvas.height = h * dpr}
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
    const face = g.createLinearGradient(0, 0, 0, h); face.addColorStop(0, "#fff3d6"); face.addColorStop(1, "#f0dcae"); g.fillStyle = face; g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, 4); g.fill()
    const cx = w / 2, cy = h * 1.32, R = h * 1.05, lo = scale[0][0], hi = scale.at(-1)[0], ang = v => (-.72 + 1.44 * clamp((v - lo) / (hi - lo))) * .9
    g.lineWidth = 1; g.strokeStyle = "#2a2118"; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2 + ang(lo), -Math.PI / 2 + ang(red)); g.stroke()
    g.strokeStyle = "#c8372d"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2 + ang(red), -Math.PI / 2 + ang(hi)); g.stroke()
    g.fillStyle = "#2a2118"; g.font = "600 8px 'Barlow Semi Condensed', system-ui"; g.textAlign = "center"
    for (const [v, t] of scale) {const a = ang(v); g.strokeStyle = v >= red ? "#c8372d" : "#2a2118"; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R); g.lineTo(cx + Math.sin(a) * (R - 5), cy - Math.cos(a) * (R - 5)); g.stroke(); if (t) {g.fillStyle = v >= red ? "#c8372d" : "#2a2118"; g.fillText(t, cx + Math.sin(a) * (R + 7), cy - Math.cos(a) * (R + 7) + 3)}}
    g.fillStyle = "#5a4a36"; g.font = "italic 600 8px 'Barlow Semi Condensed', system-ui"; g.fillText(caption, cx, h - 7)
    const a = ang(value); g.strokeStyle = "#111"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx + Math.sin(a) * (h * .35), cy - Math.cos(a) * (h * .35)); g.lineTo(cx + Math.sin(a) * (R + 2), cy - Math.cos(a) * (R + 2)); g.stroke()
    g.fillStyle = "#00000022"; g.fillRect(1, 1, w - 2, 5)
}
// needles have mass: they rise and fall over about 300 ms, as a VU meter does
const ballistic = (st, key, target) => {st[key] = (st[key] ?? target) + (target - (st[key] ?? target)) * .18; return st[key]}

const CSS = `
#rack{position:fixed;left:178px;right:364px;bottom:calc(var(--foot,122px) + 8px);z-index:30;display:flex;gap:8px;overflow-x:auto;padding:10px;background:#0b0e10e6;border-radius:12px;border:1px solid #ffffff14;box-shadow:0 10px 40px #000a;font:13px/1.3 'Barlow Semi Condensed',system-ui,sans-serif;color:#ece6d4;scrollbar-width:thin}
#rack[hidden]{display:none}#rack .shut{position:absolute;top:4px;right:6px;background:none;border:0;color:#c3cdcd;font-size:18px;cursor:pointer}
.unit{position:relative;flex:none;border-radius:6px;padding:16px 12px 10px;background:linear-gradient(#3a4448,#2b3336);box-shadow:inset 0 1px 0 #ffffff22,inset 0 -2px 0 #0006,0 2px 6px #0008;display:flex;flex-direction:column;gap:6px}
.unit::before,.unit::after{content:"";position:absolute;top:5px;width:7px;height:7px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#d8dcdf,#6d767b);box-shadow:0 0 0 1px #0007}
.unit::before{left:6px}.unit::after{right:6px}
.unit h4{margin:0;font:700 11px/1 'Barlow Semi Condensed',system-ui;letter-spacing:.14em;text-transform:uppercase;color:#f3ead6;text-align:center}
.unit h4 small{display:block;font-weight:500;letter-spacing:.02em;text-transform:none;color:#b9c3c3;margin-top:2px;font-size:10px}
.unit .knobs{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.kn{display:flex;flex-direction:column;align-items:center;width:52px}.kn svg{cursor:ns-resize;touch-action:none;outline:none}.kn svg:focus-visible{filter:drop-shadow(0 0 3px #ffd9a0)}
.kn label{font:600 10px/1.1 'Barlow Semi Condensed',system-ui;text-transform:uppercase;letter-spacing:.06em;color:#f3ead6;text-align:center;margin-top:1px}.kn output{font:500 10px ui-monospace,monospace;color:#c3cdcd}
.kn .tk line{stroke:#f3ead6aa;stroke-width:1.2}.cap .skirt{fill:#111}.cap .top{fill:url(#knobtop)}.cap .ptr{stroke:#f3ead6;stroke-width:2.2;stroke-linecap:round}
.cap.red .skirt{fill:#7c1c16}.cap.blue .skirt{fill:#1d3a5a}.cap.grey .skirt{fill:#59636a}.cap.cream .skirt{fill:#d9cfb6}.cap.cream .ptr{stroke:#2a2118}
.hwbtn{background:#1a1d1f;color:#e7e1cf;border:1px solid #000;border-radius:4px;padding:3px 7px;font:600 11px 'Barlow Semi Condensed',system-ui;box-shadow:inset 0 1px 0 #ffffff1a;cursor:pointer}
.hwbtn[aria-pressed=true]{background:#e9d7a6;color:#1a1d1f;box-shadow:0 0 8px #ffd9a066}
.unit canvas.vu{width:126px;height:72px;border-radius:4px;box-shadow:inset 0 0 0 2px #111,0 0 0 1px #ffffff18}
.u-in{background:linear-gradient(#3b3f42,#2a2d30)}.u-eq{background:linear-gradient(#44525a,#33404a);width:384px}.u-eq .knobs{flex-wrap:nowrap;gap:2px}.u-lev{background:linear-gradient(#5b5c58,#43443f);width:212px}
.u-comp{background:linear-gradient(#2b2c2e,#18191b);width:212px}.u-lim{background:linear-gradient(#4a2420,#33171a);width:180px}.u-bus{background:linear-gradient(#3b3f42,#2a2d30);width:150px}
.u-hear{background:linear-gradient(#e9e1cc,#d8ceb3);color:#2a2118;width:262px}.u-hear h4{color:#2a2118}.u-hear h4 small{color:#5a4a36}
.u-tape{background:linear-gradient(#5a5f61,#3e4345);width:128px}.u-tape canvas.vu{width:104px!important;height:54px!important;align-self:center}.u-master{background:linear-gradient(#2f3a3f,#222a2e);width:270px}.u-meters{background:linear-gradient(#2b2c2e,#18191b);width:250px}
.eqwin{width:100%;height:118px;border-radius:4px;background:#0c1416;box-shadow:inset 0 0 0 2px #000;cursor:crosshair;touch-action:none}
.lampwin{height:64px;border-radius:5px;background:#0b0b0a;box-shadow:inset 0 0 0 2px #000,inset 0 4px 12px #000}
.kinds{display:flex;gap:3px;justify-content:center;flex-wrap:wrap}.ratios{display:flex;gap:3px;justify-content:center}
.hear{width:100%;height:132px}.hearsay{font-size:12px;line-height:1.3;min-height:48px}.hearsay p{margin:0 0 3px}.hearsay i{font-style:normal;color:#6a5a46;display:block}
.u-hear .legend{display:flex;justify-content:space-between;font:700 10px 'Barlow Semi Condensed';letter-spacing:.1em;text-transform:uppercase;color:#5a4a36}
.reels{height:48px}.busrow{display:flex;flex-wrap:wrap;gap:3px;justify-content:center}
.kmeter{width:100%;height:96px}.u-in{width:150px}.u-in .busrow .hwbtn{padding:2px 5px;font-size:10px}
`
const DEFS = `<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="knobtop" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#5b6065"/><stop offset=".6" stop-color="#25282b"/><stop offset="1" stop-color="#121416"/></radialGradient></defs></svg>`

// ---- the rack -----------------------------------------------------------------------------------------------------------
export class Rack {
    constructor(app) {
        this.app = app; this.mode = null; this.for = null; this.st = {}
        const style = el("style"); style.textContent = CSS; document.head.append(style)
        document.body.insertAdjacentHTML("beforeend", DEFS)
        this.el = el("section"); this.el.id = "rack"; this.el.hidden = true; this.el.setAttribute("aria-label", "Rack"); document.body.append(this.el)
        // in Console only the desk keeps listening, so Set every track to 0 VU works from the console's own tools
        const loop = () => {requestAnimationFrame(loop); if (!this.el.hidden) {this.tick()} else if (this.app.isPlaying && document.body.classList.contains("console")) {this.listen()}}; requestAnimationFrame(loop)
    }
    mark() {this.app.mark?.()}
    // how loud each strip's input runs while the song plays: the loud parts, not the gaps
    listen(voices = this.app.sound?.state?.voices ?? {}) {this.levels ??= {}; for (const o of this.app.scene.objects) {const m = voices[o.id]?.at(-1); if (!m || !(m[0] > -40)) {continue} const L = this.levels[o.id] ??= {avg: m[0], n: 0}; L.n++; L.avg += (Math.max(L.avg, m[0]) - L.avg) * (m[0] > L.avg ? .05 : .002)}}
    touch() {this.app.dirty = true; this.app.paneStale = true}
    show(mode, o = null) {
        if (!mode) {this.el.hidden = true; this.mode = null; this.for = null; return}
        const key = mode + (o?.id ?? "")
        if (this.mode !== key) {this.mode = key; this.for = o; this.build(mode, o)}
        this.el.hidden = false
        const hands = document.getElementById("hands"), top = hands && hands.offsetParent ? hands.getBoundingClientRect().top : null
        if (top) {this.el.style.bottom = `${innerHeight - top + 8}px`}
    }
    build(mode, o) {
        this.el.replaceChildren(); this.units = []
        const shut = el("button", "shut", "×"); shut.type = "button"; shut.setAttribute("aria-label", "Close the rack"); shut.onclick = () => {this.closed = true; if (mode === "rig") {this.app.rigOpen = false; if (this.app.consoleRack === "rig") {this.app.consoleRack = null; document.body.classList.remove("rackopen")}} this.show(null)}
        if (mode === "rig") {rigUnits(this, o)} else if (mode === "strip") {o.strip ??= newStrip(); this.stripUnits(o)} else {this.deskUnits()}
        this.el.append(shut)
    }
    refresh() {for (const u of this.units) {u.show?.()}}

    stripUnits(o) {
        const s = () => o.strip, start = () => this.mark(), ch = () => this.touch(), app = this.app
        const K = (label, getter, setter, opts) => knob({label, get: getter, set: v => {setter(v); ch(); this.refreshEq?.()}, onStart: start, ...opts})
        // input
        const inp = el("div", "unit u-in"); inp.dataset.tip = "hw:input"; inp.append(el("h4", "", "Input"))
        const vuIn = el("canvas", "vu"); inp.append(vuIn)
        const trim = K("Trim", () => s().trim, v => {s().trim = v}, {min: -24, max: 24, rest: 0, fmt: v => `${dbs(v)} dB`, cap: "grey", tip: "hw:trim"})
        const sweet = el("button", "hwbtn", "Set to 0 VU"); sweet.type = "button"; sweet.dataset.tip = "hw:sweet"
        sweet.onclick = () => {const avg = this.st.inAvg; if (avg == null || avg < -40) {app.say?.("Play the song first, so the strip can hear how loud this track is."); return} start(); s().trim = clamp(s().trim - avg, -24, 24); ch(); trim.show(); app.say?.(`Trimmed ${dbs(-avg)} dB: the track now meets the strip at 0 VU, its sweet spot.`)}
        const tk = el("div", "knobs"); tk.append(trim); inp.append(tk, sweet)
        // EQ
        const eq = el("div", "unit u-eq"); eq.dataset.tip = "hw:eq"; eq.append(Object.assign(el("h4", "", "Filters and four-band EQ"), {}))
        const win = el("canvas", "eqwin"); win.dataset.tip = "hw:eqwin"; eq.append(win)
        const row1 = el("div", "knobs"), row2 = el("div", "knobs")
        const bands = [["lf", "Low", 20, 600], ["lmf", "Low mid", 60, 3000], ["hmf", "High mid", 400, 12000], ["hf", "High", 1500, 20000]]
        const ks = []
        ks.push(K("High pass", () => s().hp, v => {s().hp = v < 21 ? 20 : v}, {min: 20, max: 800, log: true, rest: 20, fmt: v => v <= 20.5 ? "off" : `${hz(v)} Hz`, cap: "cream", tip: "hw:hp"}))
        for (const [k, name, lo, hi] of bands) {ks.push(K(name, () => s()[k].g, v => {s()[k].g = Math.abs(v) < .25 ? 0 : v}, {min: -15, max: 15, rest: 0, fmt: v => `${dbs(v)} dB`, cap: k === "lf" || k === "hf" ? "blue" : "red", tip: "hw:" + k}))}
        ks.push(K("Low pass", () => s().lp, v => {s().lp = v > 19800 ? 20000 : v}, {min: 1500, max: 20000, log: true, rest: 20000, fmt: v => v >= 19900 ? "off" : `${hz(v)} Hz`, cap: "cream", tip: "hw:lp"}))
        row1.append(...ks)
        const fs = bands.map(([k, name, lo, hi]) => K(name + " Hz", () => s()[k].f, v => {s()[k].f = v}, {min: lo, max: hi, log: true, rest: newStrip()[k].f, fmt: v => hz(v), size: 34, cap: "grey", tip: "hw:freq"}))
        const qs = ["lmf", "hmf"].map(k => K(k === "lmf" ? "LM width" : "HM width", () => s()[k].q, v => {s()[k].q = v}, {min: .3, max: 6, log: true, rest: 1, fmt: v => `Q ${v.toFixed(1)}`, size: 34, cap: "grey", tip: "hw:q"}))
        row2.append(fs[0], fs[1], qs[0], fs[2], qs[1], fs[3])
        const bellL = toggle("Low bell", () => s().lf.bell, v => {s().lf.bell = v; ch(); this.refreshEq()}, "hw:bell", start), bellH = toggle("High bell", () => s().hf.bell, v => {s().hf.bell = v; ch(); this.refreshEq()}, "hw:bell", start)
        const eqIn = toggle("EQ in", () => s().eqOn, v => {s().eqOn = v; ch(); this.refreshEq()}, "hw:eqin", start)
        const sw = el("div", "kinds"); sw.append(bellL, eqIn, bellH)
        eq.append(row1, row2, sw)
        this.refreshEq = () => {this.eqKey = null}
        this.eqWindow(win, o, start, ch, () => {[...ks, ...fs, ...qs].forEach(k => k.show())})
        // dynamics: one face per kind
        const dyn = el("div", "unit"); dyn.dataset.tip = "hw:dyn"
        const face = () => {
            const kind = s().kind; dyn.className = "unit " + {Leveller: "u-lev", Compressor: "u-comp", Limiter: "u-lim"}[kind]; dyn.replaceChildren()
            const kinds = el("div", "kinds"); for (const k of KINDS) {const b = el("button", "hwbtn", k); b.type = "button"; b.dataset.tip = "hw:" + k.toLowerCase(); b.ariaPressed = String(k === kind); b.onclick = () => {start(); s().kind = k; ch(); face()}; kinds.append(b)}
            dyn.append(el("h4", "", {Leveller: "Optical leveller", Compressor: "FET compressor", Limiter: "Peak limiter"}[kind]), kinds)
            if (kind === "Leveller") {
                const lamp = el("canvas", "lampwin"); lamp.dataset.tip = "hw:lamp"; dyn.append(lamp); this.lampWin = lamp
                const m = el("canvas", "vu"); m.style.alignSelf = "center"; dyn.append(m); this.grMeter = m
                const k = el("div", "knobs"); k.append(K("Peak reduction", () => s().amount, v => {s().amount = v}, {min: 0, max: 1, rest: 0, fmt: v => v < .005 ? "off" : `${Math.round(v * 100)}`, size: 52, tip: "hw:peakred"}), K("Gain", () => s().out, v => {s().out = v}, {min: -12, max: 12, rest: 0, fmt: v => `${dbs(v)} dB`, size: 52, tip: "hw:gain"}))
                dyn.append(k)
            } else if (kind === "Compressor") {
                const m = el("canvas", "vu"); m.style.alignSelf = "center"; dyn.append(m); this.grMeter = m; this.lampWin = null
                const curve = el("canvas"); curve.style.cssText = "width:100%;height:60px"; curve.dataset.tip = "hw:transfer"; dyn.append(curve); this.transfer = curve
                const k = el("div", "knobs"); k.append(K("Input", () => s().amount, v => {s().amount = v}, {min: 0, max: 1, rest: 0, fmt: v => v < .005 ? "off" : `+${Math.round(v * 36)} dB`, cap: "grey", tip: "hw:input-drive"}), K("Speed", () => s().speed, v => {s().speed = v}, {min: 0, max: 1, rest: .5, fmt: v => v > .66 ? "fast" : v < .33 ? "slow" : "medium", cap: "grey", tip: "hw:speed"}), K("Output", () => s().out, v => {s().out = v}, {min: -12, max: 12, rest: 0, fmt: v => `${dbs(v)} dB`, cap: "grey", tip: "hw:gain"}))
                const r = el("div", "ratios"); for (const q of RATIOS) {const b = el("button", "hwbtn", String(q === "All" ? "All in" : q)); b.type = "button"; b.dataset.tip = q === "All" ? "hw:allin" : "hw:ratio"; b.ariaPressed = String(s().ratio === q); b.onclick = () => {start(); s().ratio = q; ch(); [...r.children].forEach((c, i) => {c.ariaPressed = String(RATIOS[i] === q)})}; r.append(b)}
                dyn.append(r, k)
            } else {
                const ladder = el("canvas"); ladder.style.cssText = "width:100%;height:70px"; ladder.dataset.tip = "hw:ceiling"; dyn.append(ladder); this.ladder = ladder; this.grMeter = null; this.lampWin = null
                const k = el("div", "knobs"); k.append(K("Ceiling", () => s().amount, v => {s().amount = v}, {min: 0, max: 1, rest: 0, fmt: v => v < .005 ? "off" : `${dbs(12 - v * 24)} VU`, cap: "red", tip: "hw:ceiling"}), K("Release", () => s().speed, v => {s().speed = v}, {min: 0, max: 1, rest: .5, fmt: v => v > .66 ? "fast" : v < .33 ? "slow" : "medium", cap: "red", tip: "hw:speed"}), K("Output", () => s().out, v => {s().out = v}, {min: -12, max: 12, rest: 0, fmt: v => `${dbs(v)} dB`, cap: "red", tip: "hw:gain"}))
                dyn.append(k)
            }
        }
        face(); this.face = face
        // out to a bus, at the foot of the input unit
        const bus = el("div"); bus.dataset.tip = "hw:bus"; bus.style.cssText = "display:flex;flex-direction:column;gap:4px;margin-top:auto"; bus.append(el("h4", "", "Out to"))
        const br = el("div", "busrow"); const paint = () => [...br.children].forEach(b => {b.ariaPressed = String(b.dataset.v === (s().bus || ""))})
        for (const v of ["", ...BUSES]) {const b = el("button", "hwbtn", v || "Master"); b.type = "button"; b.dataset.v = v; b.onclick = () => {start(); s().bus = v; app.scene.buses ??= BUSES.map(newBus); ch(); paint()}; br.append(b)}
        paint(); bus.append(br); this.busMeter = null; inp.append(bus)
        // what you will hear
        const hear = el("div", "unit u-hear"); hear.dataset.tip = "hw:hear"
        hear.append(el("h4", "", "What you will hear"))
        const legend = el("div", "legend"); legend.append(el("span", "", "In the room"), el("span", "", "On a UHJ stereo print")); hear.append(legend)
        const pic = el("canvas", "hear"); hear.append(pic); const say = el("div", "hearsay"); hear.append(say); this.hearPic = pic; this.hearSay = say
        this.el.append(inp, eq, dyn, hear)
        this.units = [{show: () => {trim.show(); [...ks, ...fs, ...qs].forEach(k => k.show()); eqIn.show(); bellL.show(); bellH.show(); paint()}}]
        this.st = {}; this.vuIn = vuIn
    }

    // the EQ's window: the curve, what each region is called, and dots you can drag
    eqWindow(c, o, start, ch, refreshKnobs) {
        const s = () => o.strip, fx = f => Math.log(f / 20) / Math.log(1000), xf = u => 20 * Math.pow(1000, u), gy = (g, h) => h / 2 - g / 18 * (h / 2 - 8)
        const handles = [["hp", "hp"], ["lf", "lf"], ["lmf", "lmf"], ["hmf", "hmf"], ["hf", "hf"], ["lp", "lp"]]
        const pos = (k, w, h) => k === "hp" ? [fx(Math.max(20, s().hp)) * w, h / 2] : k === "lp" ? [fx(Math.min(20000, s().lp)) * w, h / 2] : [fx(s()[k].f) * w, gy(s()[k].g, h)]
        let held = null
        c.addEventListener("pointerdown", e => {
            const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 18
            for (const [k] of handles) {const [hx, hy] = pos(k, r.width, r.height), d = Math.hypot(hx - x, hy - y); if (d < bd) {bd = d; best = k}}
            if (best) {e.preventDefault(); c.setPointerCapture(e.pointerId); start(); held = best}
        })
        c.addEventListener("pointermove", e => {
            const r = c.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width), y = e.clientY - r.top
            if (!held) {let near = false; for (const [k] of handles) {const [hx, hy] = pos(k, r.width, r.height); if (Math.hypot(hx - x * r.width, hy - y) < 14) {near = true}} c.style.cursor = near ? "grab" : "crosshair"; return}
            const f = xf(x), g = clamp(-(y - r.height / 2) / (r.height / 2 - 8) * 18, -15, 15)
            if (held === "hp") {s().hp = clamp(f, 20, 800)} else if (held === "lp") {s().lp = clamp(f, 1500, 20000)} else {const lim = {lf: [20, 600], lmf: [60, 3000], hmf: [400, 12000], hf: [1500, 20000]}[held]; s()[held].f = clamp(f, ...lim); s()[held].g = Math.abs(g) < .4 ? 0 : g}
            ch(); this.eqKey = null; refreshKnobs()
        })
        const up = () => {held = null}; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up)
        this.eqCanvas = c; this.eqPos = pos; this.eqKey = null; this.eqMaps = {fx, gy}
    }
    drawEq() {
        const c = this.eqCanvas, o = this.for; if (!c || !o?.strip) {return}
        const s = o.strip, key = JSON.stringify(s) + (this.st.air ?? 0).toFixed(2); if (key === this.eqKey) {return} this.eqKey = key
        const g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) {return}
        if (c.width !== w * dpr) {c.width = w * dpr; c.height = h * dpr}
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
        const {fx, gy} = this.eqMaps
        // what each part of the range is called, and the part your ears read height and behind from
        const regions = [[20, 60, "rumble", "#3b2a4a"], [60, 250, "weight", "#2a334a"], [250, 500, "mud, box", "#2d3b3a"], [500, 2000, "body", "#2b3a2e"], [2000, 5000, "presence", "#3a3a28"], [5000, 10000, "air, ess", "#3a2e28"], [10000, 20000, "sparkle", "#32282e"]]
        g.font = "600 9px 'Barlow Semi Condensed', system-ui"; g.textAlign = "center"
        for (const [a, b, name, col] of regions) {const x0 = fx(a) * w, x1 = fx(b) * w; g.fillStyle = col + "aa"; g.fillRect(x0, 0, x1 - x0, h); g.fillStyle = "#c3cdcd99"; g.fillText(name, (x0 + x1) / 2, h - 4)}
        const c0 = fx(4000) * w, c1 = fx(10000) * w; g.strokeStyle = "#ffd9a0aa"; g.setLineDash([3, 3]); g.strokeRect(c0, 3, c1 - c0, h - 18); g.setLineDash([]); g.fillStyle = "#ffd9a0"; g.fillText("height and behind", (c0 + c1) / 2, 13)
        g.strokeStyle = "#ffffff18"; g.lineWidth = 1; for (const d of [-12, -6, 6, 12]) {g.beginPath(); g.moveTo(0, gy(d, h)); g.lineTo(w, gy(d, h)); g.stroke()}
        g.strokeStyle = "#ffffff40"; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke()
        for (const f of [100, 1000, 10000]) {g.strokeStyle = "#ffffff22"; g.beginPath(); g.moveTo(fx(f) * w, 0); g.lineTo(fx(f) * w, h); g.stroke(); g.fillStyle = "#c3cdcd88"; g.textAlign = "left"; g.fillText(hz(f), fx(f) * w + 2, 24)}
        // the curve
        const st = stagesOf(s); g.beginPath(); for (let x = 0; x <= w; x += 2) {const f = 20 * Math.pow(1000, x / w), d = clamp(responseAt(s, f, st), -18, 18), y = gy(d, h); x ? g.lineTo(x, y) : g.moveTo(x, y)}
        g.strokeStyle = s.eqOn || s.hp > 20.5 || s.lp < 19900 ? "#ffd9a0" : "#ffd9a055"; g.lineWidth = 2; g.stroke()
        g.lineTo(w, h / 2); g.lineTo(0, h / 2); g.closePath(); g.fillStyle = "#ffd9a018"; g.fill()
        // handles
        const cols = {hp: "#e9d7a6", lf: "#5b8fd1", lmf: "#d16a5b", hmf: "#d16a5b", hf: "#5b8fd1", lp: "#e9d7a6"}
        for (const k of Object.keys(cols)) {const [x, y] = this.eqPos(k, w, h); g.fillStyle = cols[k]; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.strokeStyle = "#000"; g.lineWidth = 1; g.stroke()}
    }
    drawLamp(lamp, mem) {
        const c = this.lampWin; if (!c) {return}
        const g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) {return}
        if (c.width !== w * dpr) {c.width = w * dpr; c.height = h * dpr} g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
        // the lamp on the left, the photocell on the right, light between them
        const lx = w * .3, cx = w * .7, y = h / 2, glow = lamp
        g.fillStyle = `rgba(255,${200 + glow * 40},${120 + glow * 100},${.08 + glow * .5})`; g.beginPath(); g.moveTo(lx + 10, y - 10); g.lineTo(cx - 12, y - 16); g.lineTo(cx - 12, y + 16); g.lineTo(lx + 10, y + 10); g.fill()
        const halo = g.createRadialGradient(lx, y, 1, lx, y, 26 + glow * 14); halo.addColorStop(0, `rgba(255,240,210,${.15 + glow * .85})`); halo.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = halo; g.fillRect(0, 0, w, h)
        g.fillStyle = `rgb(${150 + glow * 105},${140 + glow * 100},${110 + glow * 80})`; g.beginPath(); g.roundRect(lx - 9, y - 7, 18, 14, 3); g.fill()
        // the cell: dark when rested, lit while working, and its memory of long work shown as a slow warm ring
        g.fillStyle = "#2a2622"; g.beginPath(); g.roundRect(cx - 12, y - 16, 24, 32, 3); g.fill()
        g.fillStyle = `rgba(214,170,90,${.2 + glow * .8})`; g.beginPath(); g.roundRect(cx - 8, y - 12, 16, 24, 2); g.fill()
        g.strokeStyle = `rgba(255,140,60,${mem})`; g.lineWidth = 2; g.beginPath(); g.roundRect(cx - 14, y - 18, 28, 36, 4); g.stroke()
        g.fillStyle = "#c3cdcdaa"; g.font = "600 9px 'Barlow Semi Condensed', system-ui"; g.textAlign = "center"; g.fillText("lamp", lx, h - 4); g.fillText(mem > .3 ? "cell (remembering)" : "cell", cx, h - 4)
    }
    drawTransfer(s, inVu) {
        const c = this.transfer; if (!c) {return}
        const g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) {return}
        if (c.width !== w * dpr) {c.width = w * dpr; c.height = h * dpr} g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
        g.fillStyle = "#0d0f10"; g.fillRect(0, 0, w, h)
        const lo = -30, hi = 20, X = v => (v - lo) / (hi - lo) * w, Y = v => h - (v - lo) / (hi - lo) * h
        const all = s.ratio === "All", r = all ? 12 : s.ratio, drive = s.amount * 36, th = 6 - drive, make = drive * .8 * (1 - 1 / r) * (all ? 1.15 : 1)
        const out = v => (v > th ? th + (v - th) / r : v) + make + s.out
        g.strokeStyle = "#ffffff22"; g.beginPath(); g.moveTo(X(lo), Y(lo)); g.lineTo(X(hi), Y(hi)); g.stroke()
        g.strokeStyle = "#ffd9a0"; g.lineWidth = 1.6; g.beginPath(); for (let v = lo; v <= hi; v += 1) {const y = Y(clamp(out(v), lo, hi)); v === lo ? g.moveTo(X(v), y) : g.lineTo(X(v), y)} g.stroke()
        const dot = clamp(inVu, lo, hi); g.fillStyle = "#ff5a4a"; g.beginPath(); g.arc(X(dot), Y(clamp(out(dot), lo, hi)), 3.5, 0, TAU); g.fill()
        g.fillStyle = "#c3cdcd99"; g.font = "600 8px 'Barlow Semi Condensed'"; g.fillText("in", w - 12, h - 3); g.fillText("out", 2, 9)
    }
    drawLadder(gr) {
        const c = this.ladder; if (!c) {return}
        const g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) {return}
        if (c.width !== w * dpr) {c.width = w * dpr; c.height = h * dpr} g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
        g.fillStyle = "#120a0a"; g.beginPath(); g.roundRect(0, 0, w, h, 4); g.fill()
        const n = 12; for (let i = 0; i < n; i++) {const on = gr > i * 1.5 + .2, x = 8 + i * (w - 16) / n; g.fillStyle = on ? (i < 4 ? "#ffcc33" : "#ff3b2e") : "#3a1d1d"; g.fillRect(x, 14, (w - 16) / n - 3, 22)}
        g.fillStyle = "#f3ead6"; g.font = "600 10px 'Barlow Semi Condensed'"; g.textAlign = "center"; g.fillText(gr > .1 ? `holding ${gr.toFixed(1)} dB under the ceiling` : "nothing reaches the ceiling", w / 2, 54)
    }
    drawHear(o, s, meter) {
        const c = this.hearPic; if (!c) {return}
        const g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) {return}
        if (c.width !== w * dpr) {c.width = w * dpr; c.height = h * dpr} g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
        const pose = this.app.rackPose?.(o) ?? o, E = explain(pose, s, meter)
        // the room, from above: you in the middle, nose up
        const half = w / 2, cx = half / 2, cy = h / 2 + 4, R = Math.min(half / 2, h / 2) - 8, scale = R / 6
        g.strokeStyle = "#5a4a3655"; g.lineWidth = 1; for (const r of [R / 3, R * 2 / 3, R]) {g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke()}
        g.fillStyle = "#2a2118"; g.beginPath(); g.arc(cx, cy, 4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(cx - 3, cy - 3); g.lineTo(cx, cy - 9); g.lineTo(cx + 3, cy - 3); g.fill()
        const d0 = Math.min(6, Math.cos(E.el) * E.dist), dShown = Math.min(6, d0 * (1 - E.near * .35) * (1 - E.depthFlat * .3) + E.depthFlat * .3 * 2.5), px = (d, a) => [cx + Math.sin(a) * d * scale, cy - Math.cos(a) * d * scale]
        const [ox, oy] = px(d0, E.az), [nx, ny] = px(dShown, E.az)
        // where it is, faint; where it will seem to be, with its blur; and the ghost in front if behind is lost
        g.fillStyle = "#2a211844"; g.beginPath(); g.arc(ox, oy, 4, 0, TAU); g.fill()
        const blurR = 5 + E.blur * 22, blob = g.createRadialGradient(nx, ny, 1, nx, ny, blurR); blob.addColorStop(0, "#c8372dee"); blob.addColorStop(1, "#c8372d00"); g.fillStyle = blob; g.beginPath(); g.arc(nx, ny, blurR, 0, TAU); g.fill()
        if (Math.hypot(nx - ox, ny - oy) > 3) {g.strokeStyle = "#c8372d"; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(ox, oy); g.lineTo(nx, ny); g.stroke(); g.setLineDash([])}
        if (E.ghost > .05) {const [gx, gy] = px(dShown, Math.PI - E.az); g.fillStyle = `rgba(200,55,45,${E.ghost * .55})`; g.beginPath(); g.arc(gx, gy, 5 + E.blur * 10, 0, TAU); g.fill(); g.fillStyle = "#5a4a36"; g.font = "italic 600 9px 'Barlow Semi Condensed'"; g.textAlign = "center"; g.fillText("may seem here", gx, gy - 9)}
        // height: a little column at the side
        const hx = half - 10, top = 12, bot = h - 12, ear = (top + bot) / 2, hy = e => ear - e / (Math.PI / 2) * (bot - top) / 2
        g.strokeStyle = "#5a4a3666"; g.beginPath(); g.moveTo(hx, top); g.lineTo(hx, bot); g.stroke(); g.fillStyle = "#5a4a36"; g.font = "600 8px 'Barlow Semi Condensed'"; g.textAlign = "right"; g.fillText("ear", hx - 4, ear + 3)
        g.fillStyle = "#2a211844"; g.beginPath(); g.arc(hx, hy(E.el), 3, 0, TAU); g.fill(); g.fillStyle = "#c8372d"; g.beginPath(); g.arc(hx, hy(E.el - E.sink), 3.5, 0, TAU); g.fill()
        // the UHJ stereo print: where it lands between two speakers, how far out of step they are, what mono keeps
        let U = null; try {U = reading(pose)} catch (e) {}
        const sx = half + 14, sw = half - 28, sy = h * .3, side = U?.side ?? 0, pan = clamp(-side / 18, -1, 1), lx = sx + (pan + 1) / 2 * sw, step = U?.step ?? 0, mono = U?.mono ?? 0
        g.fillStyle = "#2a2118"; for (const x of [sx, sx + sw]) {g.beginPath(); g.roundRect(x - 6, sy - 10, 12, 18, 2); g.fill()}
        g.strokeStyle = "#5a4a36aa"; g.beginPath(); g.moveTo(sx + 8, sy); g.lineTo(sx + sw - 8, sy); g.stroke()
        const depth = clamp((E.dist / 6) * (1 - E.near * .35) * (1 - E.depthFlat * .3) + E.depthFlat * .12, 0, 1) * (h - sy - 40), dyy = sy + 8 + depth, spread = 5 + E.blur * 10 + clamp(step / 180) * 26
        const sb = g.createRadialGradient(lx, dyy, 1, lx, dyy, spread); sb.addColorStop(0, "#c8372dee"); sb.addColorStop(1, "#c8372d00"); g.fillStyle = sb; g.beginPath(); g.ellipse(lx, dyy, spread * (1 + clamp(step / 180) * 1.5), spread, 0, 0, TAU); g.fill()
        g.fillStyle = "#5a4a36"; g.font = "600 9px 'Barlow Semi Condensed'"; g.textAlign = "center"
        g.fillText(step < 12 ? "speakers in step: a clear image" : step < 45 ? "nearly in step" : step < 95 ? "partly out of step: wide, vaguer" : "out of step: how UHJ carries behind", half + half / 2, h - 18)
        g.fillText(mono > -.3 ? "full strength in mono" : `${(-mono).toFixed(1)} dB weaker in mono`, half + half / 2, h - 6)
        const lines = E.lines.slice(0, 2).map(([a, b]) => `<p>${a}<i>${b}</i></p>`).join("") + (U && U.step > 60 ? `<p><i>In the UHJ print it is carried by the speakers being ${Math.round(U.step)}° out of step. A UHJ decoder turns that back into behind; plain stereo hears it as wide.</i></p>` : "")
        if (lines !== this.hearShown) {this.hearShown = lines; this.hearSay.innerHTML = lines}
    }

    // every track out through the bus that suits it (drums, bass, keys, voices, effects)
    sortAll() {const app = this.app, sc = app.scene; this.mark(); for (const o of sc.objects) {o.strip ??= newStrip(); o.strip.bus = busFor(o)} this.touch(); this.mode = null; app.say?.("Every track now goes out through a bus that suits it. Change any of them on its strip.")}
    // gain staging for the whole desk: every strip trimmed so its loud parts meet it at 0 VU
    stageAll() {
        const app = this.app, sc = app.scene, start = () => this.mark(), ch = () => {this.touch(); this.mode = null}
        const heard = Object.entries(this.levels ?? {}).filter(([, v]) => v.n > 40)
        if (!heard.length) {app.say?.("Play the song for a few seconds first, so every strip can hear how loud its track is."); return}
        start(); let n = 0
        for (const [id, v] of heard) {const o = sc.objects.find(q => q.id === id); if (!o) {continue} o.strip ??= newStrip(); o.strip.trim = Math.max(-24, Math.min(24, o.strip.trim - v.avg)); v.avg = 0; n++}
        ch(); app.say?.(`${n} tracks trimmed so their loud parts meet their strips at 0 VU (-18 dBFS): every plug-in after works where its knobs say.`)
    }

    deskUnits() {
        const app = this.app, sc = app.scene, start = () => this.mark(), ch = () => this.touch()
        sc.buses ??= BUSES.map(newBus); sc.desk.master ??= newMaster()
        const K = (label, getter, setter, opts) => knob({label, get: getter, set: v => {setter(v); ch()}, onStart: start, ...opts})
        this.busUnits = []
        for (const bus of sc.buses) {
            const u = el("div", "unit u-tape"); u.dataset.tip = "hw:busunit"; u.append(el("h4", "", bus.name))
            const reels = el("canvas", "reels"); u.append(reels)
            const m = el("canvas", "vu"); u.append(m)
            const k = el("div", "knobs"); k.append(K("Tape", () => bus.tape, v => {bus.tape = v}, {min: 0, max: 1, rest: .25, fmt: v => `${Math.round(v * 100)}`, cap: "cream", tip: "hw:tapedrive"}), K("Glue", () => bus.glue, v => {bus.glue = v}, {min: 0, max: 1, rest: 0, fmt: v => v < .005 ? "off" : `${Math.round(v * 100)}`, cap: "grey", tip: "hw:glue"}))
            const who = el("small"); u.append(k, who)
            this.busUnits.push({bus, reels, m, who, spin: 0})
            this.el.append(u)
        }
        const sort = el("button", "hwbtn", "Sort every track into a bus"); sort.type = "button"; sort.dataset.tip = "hw:sort"
        sort.onclick = () => this.sortAll()
        if (this.el.firstChild) {sort.style.cssText = "font-size:10px;padding:3px 4px"; this.el.firstChild.append(sort)}
        // gain staging for the whole desk: every strip trimmed so its loud parts meet it at 0 VU
        const stage = el("button", "hwbtn", "Set every track to 0 VU"); stage.type = "button"; stage.dataset.tip = "hw:stageall"; stage.style.cssText = "font-size:10px;padding:3px 4px;margin-top:4px"
        stage.onclick = () => this.stageAll()

        this.el.firstChild?.append(stage)
        // master
        const M = sc.desk.master, mu = el("div", "unit u-master"); mu.dataset.tip = "hw:master"; mu.append(el("h4", "", "Master section"))
        const kinds = el("div", "kinds"); for (const k of KINDS) {const b = el("button", "hwbtn", k); b.type = "button"; b.ariaPressed = String(M.kind === k); b.onclick = () => {start(); M.kind = k; ch(); [...kinds.children].forEach((c, i) => {c.ariaPressed = String(KINDS[i] === k)})}; kinds.append(b)}
        const mm = el("canvas", "vu"); mm.style.cssText = "width:104px;height:58px"; this.masterMeter = mm
        const mk = el("div", "knobs"); mk.append(K("Amount", () => M.amount, v => {M.amount = v}, {min: 0, max: 1, rest: 0, fmt: v => v < .005 ? "off" : `${Math.round(v * 100)}`, tip: "hw:masteramount"}), K("Tape", () => sc.desk.tape, v => {sc.desk.tape = v}, {min: 0, max: 1, rest: .35, fmt: v => `${Math.round(v * 100)}`, cap: "cream", tip: "hw:mastertape"}))
        const row = el("div"); row.style.cssText = "display:flex;gap:6px;align-items:center;justify-content:center"; row.append(mm, mk); mu.append(kinds, row)
        // meters
        const mt = el("div"); mt.dataset.tip = "hw:meters"; mt.style.cssText = "display:flex;flex-direction:column;gap:3px"
        const km = el("canvas", "kmeter"); mt.append(km); this.kMeter = km
        const ksay = el("div", "hearsay"); ksay.style.cssText = "color:#c3cdcd;font-size:11px;min-height:0"; mt.append(ksay); this.kSay = ksay
        mu.append(mt); this.el.append(mu)
    }
    drawReels(u, playing) {
        const c = u.reels, g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) {return}
        if (c.width !== w * dpr) {c.width = w * dpr; c.height = h * dpr} g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
        if (playing) {u.spin += .06 + u.bus.tape * .02}
        const R = h / 2 - 2, heat = u.bus.tape
        for (const x of [R + 4, w - R - 4]) {
            g.save(); g.translate(x, h / 2); g.rotate(u.spin)
            g.fillStyle = `rgb(${70 + heat * 90},${40 + heat * 30},${26})`; g.beginPath(); g.arc(0, 0, R * .8, 0, TAU); g.fill()
            g.fillStyle = "#b9c0c4"; g.beginPath(); g.arc(0, 0, R, 0, TAU); for (let i = 0; i < 3; i++) {const a = i * TAU / 3; g.moveTo(Math.cos(a - .7) * R * .35, Math.sin(a - .7) * R * .35); g.arc(0, 0, R - 2, a - .7, a + .7); g.arc(0, 0, R * .35, a + .7, a - .7, true); g.closePath()} g.fill("evenodd")
            g.fillStyle = "#222"; g.beginPath(); g.arc(0, 0, R * .25, 0, TAU); g.fill(); g.restore()
        }
        // the tape between them glows warmer the harder it is pushed
        g.strokeStyle = `rgba(${150 + heat * 105},${90 + heat * 60},40,.9)`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(R + 4, h - 3); g.lineTo(w - R - 4, h - 3); g.stroke()
        if (heat > .02) {g.shadowColor = "#ffb060"; g.shadowBlur = 8 * heat; g.stroke(); g.shadowBlur = 0}
    }
    drawK(k14, corr) {
        const c = this.kMeter; if (!c) {return}
        const g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) {return}
        if (c.width !== w * dpr) {c.width = w * dpr; c.height = h * dpr} g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
        // K-14: a long bar, 0 at the 14 dB mark; green to 0, amber to +4, red above
        const lo = -24, hi = 8, X = v => 10 + (clamp(v, lo, hi) - lo) / (hi - lo) * (w - 20)
        g.fillStyle = "#0d0f10"; g.fillRect(0, 0, w, h)
        g.fillStyle = "#1f3a24"; g.fillRect(X(lo), 16, X(0) - X(lo), 18); g.fillStyle = "#4a3c18"; g.fillRect(X(0), 16, X(4) - X(0), 18); g.fillStyle = "#4a1c18"; g.fillRect(X(4), 16, X(hi) - X(4), 18)
        const v = this.st.k = (this.st.k ?? -40) + (k14 - (this.st.k ?? -40)) * .15
        g.fillStyle = v > 4 ? "#ff4a3a" : v > 0 ? "#ffc040" : "#5fd47a"; g.fillRect(X(lo), 18, X(v) - X(lo), 14)
        g.fillStyle = "#c3cdcd"; g.font = "600 9px 'Barlow Semi Condensed'"; g.textAlign = "center"; for (const t of [-20, -12, -6, 0, 4, 8]) {g.fillText(t > 0 ? `+${t}` : `${t}`, X(t), 45)} g.fillText("K-14", 22, 11)
        // correlation: a needle from -1 to +1
        const cy = h - 22, cx0 = 10, cx1 = w - 10, CX = q => cx0 + (q + 1) / 2 * (cx1 - cx0)
        g.fillStyle = "#4a1c18"; g.fillRect(cx0, cy - 8, CX(0) - cx0, 14); g.fillStyle = "#1f3a24"; g.fillRect(CX(0), cy - 8, cx1 - CX(0), 14)
        const q = this.st.c = (this.st.c ?? 1) + (corr - (this.st.c ?? 1)) * .1
        g.fillStyle = "#f3ead6"; g.fillRect(CX(q) - 1.5, cy - 11, 3, 20)
        g.fillStyle = "#c3cdcd"; g.fillText("−1", cx0 + 6, cy + 18); g.fillText("0", CX(0), cy + 18); g.fillText("+1", cx1 - 6, cy + 18); g.fillText("correlation", w / 2, cy - 14)
        const say = v < -18 ? "Play the song to read the meters." : `<p>${v > 4 ? "Loud: past +4 on K-14 a mix starts to lose its punch." : v > -2 ? "Right at 0 on K-14: as loud as a mix can be and still breathe." : "Under 0 on K-14: room to spare."}</p><p>${q < -.3 ? "Below −0.3: parts cancel when played in mono. In a UHJ print, sounds behind you push this down; bring them round to the sides." : q < .25 ? "Wide. In UHJ the sounds round and behind you are carried in this width; it still plays in mono." : "Mostly the same on both sides: solid in mono."}</p>`
        if (say !== this.kShown) {this.kShown = say; this.kSay.innerHTML = say}
    }

    tick() {
        const app = this.app, playing = !!app.isPlaying
        if ((this.frames = (this.frames ?? 0) + 1) % 15 === 0) {this.refresh()}
        if (this.mode?.startsWith("strip") && this.for) {
            const o = this.for, s = o.strip, v = app.sound?.state?.voices?.[o.id], sm = v?.at(-1), meter = sm ? {in: sm[0], out: sm[1], gr: sm[2], lamp: sm[3], mem: sm[4], bus: sm[5], air: sm[6]} : null
            const vin = ballistic(this.st, "in", meter && playing ? meter.in : -40), gr = ballistic(this.st, "gr", meter?.gr ?? 0)
            if (meter && playing && meter.in > -40) {this.st.inAvg = this.st.inAvg == null ? meter.in : this.st.inAvg + (meter.in - this.st.inAvg) * .01}
            this.st.air = meter?.air
            const VU = [[-20, "-20"], [-10, "-10"], [-7, "-7"], [-5, ""], [-3, "-3"], [-1, ""], [0, "0"], [1, ""], [2, ""], [3, "+3"]]
            needle(this.vuIn, VU, 0, vin, "VU  (0 = −18 dBFS)")
            const GR = [[-20, "20"], [-15, ""], [-10, "10"], [-5, "5"], [-3, "3"], [0, "0"]]
            if (this.grMeter) {needle(this.grMeter, GR, 1, -gr, "gain reduction, dB")}
            this.drawLamp(meter?.lamp ?? 0, meter?.mem ?? 0); this.drawTransfer(s, vin); this.drawLadder(gr); this.drawEq()
            if (this.busMeter) {needle(this.busMeter, GR, 1, -ballistic(this.st, "bus", meter?.bus ?? 0), s.bus ? `${s.bus} bus glue` : "straight to the master")}
            this.drawHear(o, s, meter)
        } else if (this.mode === "desk") {
            const sc = app.scene, voices = app.sound?.state?.voices ?? {}
            // how loud each strip's input runs while the song plays: the loud parts, not the gaps
            if (playing) {this.listen(voices)}
            for (const u of this.busUnits ?? []) {
                this.drawReels(u, playing)
                const members = sc.objects.filter(o => o.strip?.bus === u.bus.name), gr = members.reduce((m, o) => Math.max(m, voices[o.id]?.at(-1)?.[5] ?? 0), 0)
                needle(u.m, [[-12, "12"], [-6, "6"], [-3, "3"], [0, "0"]], 1, -ballistic(this.st, "b" + u.bus.name, gr), "glue, dB")
                const names = members.map(o => o.name).join(", ") || "nothing yet"; if (u.who.textContent !== names) {u.who.textContent = names}
            }
            const md = app.sound?.masterDyn
            if (this.masterMeter) {needle(this.masterMeter, [[-12, "12"], [-6, "6"], [-3, "3"], [0, "0"]], 1, -ballistic(this.st, "m", md?.gr ?? 0), "master, dB")}
            const m = app.sound?.master ?? []; this.drawK(m[4] ?? -60, m[5] ?? 1)
        }
    }
}

// which bus a track belongs on, by its name
export const busFor = o => {
    const n = (o.name + " " + (o.look ?? "")).toLowerCase()
    if (/kick|snare|drum|hat|tom|cymbal|perc|clap|overhead|ride|crash|beat|loop/.test(n)) {return "Drums"}
    if (/bass|sub|808/.test(n)) {return "Bass"}
    if (/vox|vocal|voice|sing|lead v|choir|bv|backing|harmony/.test(n)) {return "Vocals"}
    if (/fx|effect|riser|sweep|noise|ambien|room|verb|delay|echo/.test(n)) {return "Effects"}
    return "Music"
}
