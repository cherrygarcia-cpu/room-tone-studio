// The chosen sound's amps and pedals, in the rack: each pedal a stompbox with its knobs, a lit footswitch and a window
// that draws what its clipping does to the wave; each amp a head with its channel, its knobs, its cabinet and microphone,
// and a window that draws the tone stack and the cabinet's curve. Arrows change the order, × takes a unit out, and the
// bar along the bottom adds gear or a whole starting tone. The same gear as the desktop app's, so a tone sounds the
// same in both.
import {GEAR, TONES, fresh, toneChain, curve, pedalClip, pedalGain, ampStages, stackDb, cabDb, design, magDb, isAmp} from "./amprig.js"
import {knob} from "./hardware.js"

const el = (tag, cls = "", text) => {const e = document.createElement(tag); if (cls) {e.className = cls} if (text != null) {e.textContent = text} return e}
const btn = (label, tip, fn) => {const b = el("button", "hwbtn", label); b.type = "button"; if (tip) {b.dataset.tip = tip; b.title = tip.startsWith("rig:") ? "" : tip} b.onclick = fn; return b}
const fmtOf = q => v => `${q.unit === "Hz" ? Math.round(v) : Math.abs(v) >= 10 || q.unit === "%" ? v.toFixed(0) : v.toFixed(1)}${q.unit ? (q.unit === ":1" ? ":1" : ` ${q.unit}`) : ""}`

const CSS = `
#rack .rigwrap{display:flex;gap:8px;align-items:stretch}
#rack .pedal{width:150px;background:linear-gradient(var(--c),color-mix(in srgb,var(--c) 70%,#000));color:var(--ink);border-radius:10px;padding:12px 10px 10px}
#rack .pedal h4,#rack .amp h4{color:var(--ink)}
#rack .pedal .kn label,#rack .amp .kn label,#rack .pedal .kn output,#rack .amp .kn output{color:var(--ink)}
#rack .pedal.off{filter:saturate(.35) brightness(.7)}
#rack .led{width:12px;height:12px;border-radius:50%;margin:0 auto;background:#3a0b0b;box-shadow:inset 0 0 0 1px #0008}
#rack .led.on{background:#ff3b2f;box-shadow:0 0 8px #ff3b2f,inset 0 0 0 1px #0008}
#rack .foot{display:block;margin:4px auto 0;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f2f2f2,#7c8186 60%,#3b3f43);border:2px solid #222;cursor:pointer}
#rack .foot:focus-visible{outline:3px solid #ffd23c}
#rack .amp{width:430px;background:linear-gradient(#262626,#141414);border-radius:10px;padding:12px}
#rack .amp .panel{background:linear-gradient(var(--c2),color-mix(in srgb,var(--c2) 70%,#000));border-radius:6px;padding:8px;display:flex;flex-direction:column;gap:6px}
#rack .amp .grill{height:14px;border-radius:4px;background:repeating-linear-gradient(45deg,#2c2a26 0 3px,#1d1b18 3px 6px)}
#rack .seg{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:center}
#rack .seg b{font:700 10px 'Barlow Semi Condensed',system-ui;letter-spacing:.1em;text-transform:uppercase;color:var(--ink);margin-right:4px}
#rack .seg .hwbtn{padding:2px 7px;font-size:12px}
#rack .unitbar{display:flex;gap:3px;justify-content:center}
#rack .unitbar button{padding:0 7px;min-height:22px;font-size:13px}
#rack canvas.rigwin{width:100%;height:64px;border-radius:4px;background:#0b0e10;box-shadow:inset 0 0 0 2px #111}
#rack .rigadd{flex:none;width:230px;display:flex;flex-direction:column;gap:6px}
#rack .rigadd .hwbtn{text-align:left}
#rack .rigadd .tones{display:flex;flex-direction:column;gap:3px}`

// a pedal's window: a sine through the clipping, grey in, amber out
function drawPedal(c, u) {
    const w = c.width = c.clientWidth * devicePixelRatio || 260, h = c.height = c.clientHeight * devicePixelRatio || 128, g = c.getContext("2d"); g.clearRect(0, 0, w, h)
    const t = u.type, p = u.p
    let f
    if (t === "compressor") {const thr = Math.pow(10, p.threshold / 20); f = x => {const a = Math.abs(x); return Math.sign(x) * (a > thr ? thr + (a - thr) / p.ratio : a)}}
    else if (t === "boost") {const k = Math.pow(10, p.gain / 20); f = x => x * k}
    else {const [kind, bias, gate] = pedalClip(t, p.bias ?? 0), k = pedalGain(t, p.drive); f = x => curve(kind, x * k * .3, bias, gate)}
    const pts = n => [...Array(n + 1).keys()].map(i => i / n)
    const peak = Math.max(1e-6, ...pts(120).map(u => Math.abs(f(Math.sin(u * Math.PI * 2) * .5))))
    g.strokeStyle = "#ffffff55"; g.lineWidth = devicePixelRatio; g.beginPath(); pts(120).forEach((u, i) => {const x = u * w, y = h / 2 - Math.sin(u * Math.PI * 2) * h * .38; i ? g.lineTo(x, y) : g.moveTo(x, y)}); g.stroke()
    g.strokeStyle = "#ffb060"; g.lineWidth = 2 * devicePixelRatio; g.beginPath(); pts(120).forEach((u, i) => {const x = u * w, y = h / 2 - f(Math.sin(u * Math.PI * 2) * .5) / peak * h * .38; i ? g.lineTo(x, y) : g.moveTo(x, y)}); g.stroke()
}
// an amp's window: the tone stack (or the EQ) and the cabinet, on a frequency axis from 40 Hz to 12 kHz
function drawAmp(c, u) {
    const w = c.width = c.clientWidth * devicePixelRatio || 800, h = c.height = c.clientHeight * devicePixelRatio || 128, g = c.getContext("2d"); g.clearRect(0, 0, w, h)
    const p = u.p, bass = u.type === "bass_amp", fx = i => 40 * Math.pow(300, i / 200)
    const eq = bass ? f => [["ls", 80, .7, p.bass], ["peak", p.mid_freq, .8, p.mid], ["hs", 3000, .7, p.treble]].reduce((a, [t, fr, q, gg]) => a + magDb(design(t, fr, q, gg, 48000), f), 0) : f => stackDb(p.bass, p.mid, p.treble, f) + 12
    const cab = f => cabDb(bass, Math.round(p.cab), Math.round(p.mic), f)
    g.strokeStyle = "#ffffff22"; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke()
    for (const [fn, col] of [[eq, "#ffb060"], [cab, "#7fb4ff"]]) {g.strokeStyle = col; g.lineWidth = 2 * devicePixelRatio; g.beginPath(); for (let i = 0; i <= 200; i++) {const y = h / 2 - Math.max(-18, Math.min(18, fn(fx(i)))) / 18 * h * .45; i ? g.lineTo(i / 200 * w, y) : g.moveTo(0, y)} g.stroke()}
    g.fillStyle = "#c3cdcd"; g.font = `${10 * devicePixelRatio}px 'Barlow Semi Condensed',system-ui`
    g.fillText(bass ? "amber: the EQ · blue: the cabinet and microphone" : "amber: the tone stack · blue: the cabinet and microphone", 6 * devicePixelRatio, 12 * devicePixelRatio)
    if (!bass) {const st = ampStages(Math.round(p.channel), p.gain); g.fillText(`${st.length} valve stage${st.length > 1 ? "s" : ""} driven`, 6 * devicePixelRatio, h - 6 * devicePixelRatio)}
}

export function rigUnits(rack, o) {
    if (!document.getElementById("rigcss")) {const s = el("style"); s.id = "rigcss"; s.textContent = CSS; document.head.append(s)}
    const app = rack.app, start = () => rack.mark(), ch = () => {o.rig = {...o.rig}; rack.touch()}
    o.rig ??= {chain: []}
    const wrap = el("div", "rigwrap"), redraw = () => {rack.mode = null; rack.show("rig", o)}
    const shows = []
    o.rig.chain.forEach((u, i) => {
        const G = GEAR[u.type]; if (!G) {return}
        const amp = isAmp(u), box = el("div", `unit ${amp ? "amp" : "pedal"}${u.on === false ? " off" : ""}`)
        box.style.setProperty("--c", G.color); box.style.setProperty("--c2", amp ? (u.type === "bass_amp" ? "#3a4a5a" : "#b89b55") : G.color); box.style.setProperty("--ink", amp ? (u.type === "bass_amp" ? "#e6f2ff" : "#1a1408") : G.ink)
        box.dataset.tip = "rig:" + u.type
        const bar = el("div", "unitbar")
        bar.append(
            btn("◀", "Earlier in the chain", () => {if (i > 0) {start(); const c = o.rig.chain; [c[i - 1], c[i]] = [c[i], c[i - 1]]; ch(); redraw()}}),
            btn("▶", "Later in the chain", () => {const c = o.rig.chain; if (i < c.length - 1) {start(); [c[i + 1], c[i]] = [c[i], c[i + 1]]; ch(); redraw()}}),
            btn("×", `Take the ${G.name.toLowerCase()} out`, () => {start(); o.rig.chain.splice(i, 1); ch(); app.say?.(`${G.name} taken out. Undo puts it back.`); redraw()}))
        const h = el("h4", "", G.name); if (amp) {h.style.color = G.ink} box.append(bar, h)
        const win = el("canvas", "rigwin"); win.dataset.tip = "rig:" + u.type
        const paint = () => (amp ? drawAmp : drawPedal)(win, u)
        const knobs = el("div", "knobs")
        for (const q of G.knobs) {
            const kb = knob({label: q.label, min: q.min, max: q.max, log: q.log, rest: q.rest, size: amp ? 40 : 44, cap: amp ? (u.type === "bass_amp" ? "grey" : "black") : "cream", tip: "rig:" + u.type, fmt: fmtOf(q), onStart: start,
                get: () => u.p[q.id] ?? q.rest, set: v => {u.p[q.id] = v; ch(); paint()}})
            knobs.append(kb); shows.push(kb)
        }
        const segs = (G.choices ?? []).map(q => {
            const row = el("div", "seg"); row.append(el("b", "", q.label))
            const bs = q.choices.map((name, k) => {const b = btn(name, `${q.label}: ${name}`, () => {start(); u.p[q.id] = k; ch(); bs.forEach((x, j) => {x.ariaPressed = String(j === k)}); paint()}); b.ariaPressed = String(Math.round(u.p[q.id] ?? q.rest) === k); return b})
            row.append(...bs); return row
        })
        if (amp) {
            const panel = el("div", "panel"); const chan = segs.find(s => s.firstChild.textContent === "Channel")
            if (chan) {panel.append(chan)} panel.append(knobs, ...segs.filter(s => s !== chan)); box.append(panel, win, el("div", "grill"))
        } else {
            const led = el("div", "led" + (u.on === false ? "" : " on")), foot = el("button", "foot"); foot.type = "button"; foot.setAttribute("aria-label", `${G.name}: ${u.on === false ? "off" : "on"}`); foot.dataset.tip = "rig:foot"
            foot.onclick = () => {start(); u.on = u.on === false; led.classList.toggle("on", u.on); box.classList.toggle("off", !u.on); foot.setAttribute("aria-label", `${G.name}: ${u.on ? "on" : "off"}`); ch()}
            box.append(led, knobs, win, foot)
        }
        wrap.append(box); requestAnimationFrame(paint)
    })
    // adding gear, and whole starting tones
    const add = el("div", "unit rigadd"); add.dataset.tip = "rig:add"
    add.append(el("h4", "", o.rig.chain.length ? "Add to the chain" : "Amps and pedals"))
    if (!o.rig.chain.length) {add.append(el("small", "", "Nothing on this sound yet. Add a pedal or an amp, or start from a tone below."))}
    const put = type => () => {start(); o.rig.chain.push(fresh(type)); ch(); app.say?.(`${GEAR[type].name} on ${o.name}.`); redraw()}
    for (const type of Object.keys(GEAR)) {add.append(btn(`+ ${GEAR[type].name}`, GEAR[type].what, put(type)))}
    add.append(el("h4", "", "Starting tones"))
    const tones = el("div", "tones")
    for (const t of TONES) {tones.append(btn(t.name, t.why, () => {start(); o.rig = {chain: toneChain(t)}; rack.touch(); app.say?.(`${t.name} on ${o.name}: ${t.why}`); redraw()}))}
    add.append(tones)
    rack.el.append(wrap, add)
    rack.units = [{show: () => shows.forEach(k => k.show())}]
}
