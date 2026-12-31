// The panel you hold in the headset: the same controls, drawn on a canvas and worked with a ray.
import * as T from "three"
import {FONT} from "./studio.js"
import {drawPicture} from "./instruments.js"
import {ICONS} from "./icons.js"
import {buildPanel, toUnit, fromUnit} from "./panels.js"

const W = 900, H = 1200, PAD = 34, HEAD = 176
const MODES = [["sound", "Sound"], ["play", "Play"], ["space", "Space"], ["desk", "Desk"], ["way", "Build"], ["setups", "Setups"], ["match", "Match"], ["lab", "Lab"]]
export class Slate {
    constructor(app) {
        this.app = app; this.mode = "sound"; this.scroll = 0; this.hits = []; this.hover = null; this.grip = null
        this.canvas = document.createElement("canvas"); this.canvas.width = W; this.canvas.height = H
        this.texture = new T.CanvasTexture(this.canvas); this.texture.colorSpace = T.SRGBColorSpace
        this.mesh = new T.Mesh(new T.PlaneGeometry(.45, .6), new T.MeshBasicMaterial({map: this.texture}))
        const back = new T.Mesh(new T.BoxGeometry(.48, .63, .014), new T.MeshStandardMaterial({color: "#5a3018", roughness: .5})); back.position.z = -.009; this.mesh.add(back)
        this.mesh.visible = false; this.stale = true
    }
    draw() {
        const g = this.canvas.getContext("2d"), app = this.app, hits = this.hits = []
        const panel = buildPanel(app, this.mode)
        const type = (s, x, y, size, color = "#ece6d4", align = "left", weight = 600, max) => {g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y, max)}
        const plate = (x, y, w, h, color, r = 10) => {g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill()}
        g.fillStyle = "#2f3f47"; g.fillRect(0, 0, W, H)
        let y = HEAD + 24 - this.scroll
        const inner = W - PAD * 2, hit = (x, hy, w, h, run, row) => {if (hy + h > HEAD && hy < H) {hits.push({x, y: hy, w, h, run, row})}}
        for (const r of panel.rows) {
            if (r.t === "slider") {
                const off = r.away?.(); type(r.label, PAD, y + 26, 29); type(r.fmt(r.get()), W - PAD - 58, y + 26, 29, "#ffd9a0", "right"); if (off) {plate(W - PAD - 48, y - 4, 48, 40, this.hover === "back" + r.k ? "#56707c" : "#43565f", 8); type("\u21BA", W - PAD - 24, y + 27, 32, "#ece6d4", "center"); hit(W - PAD - 48, y - 8, 48, 44, r.back, {label: "back" + r.k})}
                const u = toUnit(r, r.get()); plate(PAD, y + 42, inner, 22, "#1a2429", 11); r.mid ? plate(PAD + inner * Math.min(.5, u), y + 42, Math.max(4, inner * Math.abs(u - .5)), 22, "#c8372d", 4) : plate(PAD, y + 42, Math.max(22, inner * u), 22, "#c8372d", 11)
                plate(PAD + inner * u - 12, y + 34, 24, 38, "#ece6d4", 6); hit(PAD, y + (off ? 37 : 22), inner, off ? 43 : 58, null, r); y += 92
            } else if (r.t === "choice") {
                type(r.label, PAD, y + 26, 29); y += 40
                const cols = r.icons ? 4 : 3, gap = 10, cw = (inner - gap * (cols - 1)) / cols, ch = r.icons ? 92 : 54
                r.opts.forEach((opt, i) => {
                    const x = PAD + (i % cols) * (cw + gap), cy = y + Math.floor(i / cols) * (ch + gap), on = r.many ? r.get().includes(opt.v) : r.get() === opt.v
                    plate(x, cy, cw, ch, on ? "#ece6d4" : this.hover === r.label + opt.v ? "#56707c" : "#43565f")
                    if (r.faces) {drawPicture(g, opt.v || opt.auto, x + cw / 2 - 33, cy + 2, 66)} else if (r.icons) {g.save(); g.translate(x + cw / 2 - 22, cy + 8); g.scale(1.85, 1.85); g.strokeStyle = on ? "#1a2429" : "#ece6d4"; g.lineWidth = 1.5; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(ICONS[opt.icon] ?? "")); g.restore()}
                    type(opt.name, x + cw / 2, cy + ch - (r.icons ? 12 : 17), r.icons ? 24 : 28, on ? "#1a2429" : "#ece6d4", "center", 600, cw - 12)
                    hit(x, cy, cw, ch, () => r.set(opt.v), {label: r.label + opt.v})
                })
                y += Math.ceil(r.opts.length / cols) * (ch + gap) + 16
            } else if (r.t === "text") {type(`Name: ${r.get()}`, PAD, y + 26, 29); y += 50
            } else if (r.t === "toggle") {
                const on = r.get(); plate(PAD, y, 84, 46, on ? "#c8372d" : "#1a2429", 23); g.fillStyle = "#ece6d4"; g.beginPath(); g.arc(PAD + (on ? 61 : 23), y + 23, 18, 0, 7); g.fill()
                type(r.label, PAD + 104, y + 33, 29); hit(PAD, y, inner, 50, () => r.set(!on), r); y += 70
            } else if (r.t === "buttons" || r.t === "tabs") {
                const opts = r.t === "tabs" ? r.opts.map(name => ({name, on: r.get() === name, do: () => {r.set(name); this.scroll = 0}})) : r.opts, gap = 10, cw = (inner - gap * (opts.length - 1)) / opts.length
                opts.forEach((b, i) => {const x = PAD + i * (cw + gap); plate(x, y, cw, 58, b.on ? "#ece6d4" : "#43565f"); type(b.name, x + cw / 2, y + 39, 28, b.on ? "#1a2429" : "#ece6d4", "center", 600, cw - 10); hit(x, y, cw, 58, b.do, {label: b.name})}); y += 80
            } else if (r.t === "card") {
                plate(PAD, y, inner, 104, "#43565f"); type(r.name, PAD + 22, y + 44, 34); type(r.say, PAD + 22, y + 82, 26, "#cfdadd", "left", 400, inner - 44); hit(PAD, y, inner, 104, r.do, {label: r.name}); y += 120
            } else if (r.t === "plot") {g.save(); g.translate(PAD, y); const k = inner / 330; g.scale(k, k); r.draw(g, 330, r.h); g.restore(); y += r.h * k + 18
            } else if (r.t === "file") {type("Choose a song on the screen first, then compare here.", PAD, y + 26, 25, "#cfdadd", "left", 400, inner); y += 46
            } else if (r.t === "note" || r.t === "read") {
                g.font = `400 26px ${FONT}`; g.fillStyle = "#cfdadd"; g.textAlign = "left"; let line = ""
                for (const word of (r.text ?? r.get()).split(" ")) {if (g.measureText(line + word).width > inner) {g.fillText(line, PAD, y + 24); y += 32; line = ""} line += word + " "} g.fillText(line, PAD, y + 24); y += 48
            }
        }
        this.height = y + this.scroll
        plate(0, 0, W, HEAD, "#22303a", 0)
        const mw = W / MODES.length; MODES.forEach(([m, name], i) => {const on = m === this.mode || (m === "sound" && this.mode === "look"); plate(i * mw + 6, 8, mw - 12, 62, on ? "#ece6d4" : "#33464f"); type(name, i * mw + mw / 2, 50, 31, on ? "#1a2429" : "#ece6d4", "center"); hits.unshift({x: i * mw, y: 0, w: mw, h: 74, run: () => {this.mode = m; this.scroll = 0}, row: {label: m}, top: 1})})
        if (panel.kind) {drawPicture(g, panel.kind, PAD - 14, 76, 88)} type(panel.title, PAD + (panel.kind ? 80 : 0), 122, 42, "#ece6d4", "left", 600, panel.kind ? 250 : 330); [["Record moves", W - 452, app.armed, () => app.arm()], ["Tracks", W - 274, app.tracksOpen, () => app.showTracks()], ["Tape", W - 536, app.tape.on, () => app.showTape()]].forEach(([name, x, on, run], i) => {const bw = i === 2 ? 76 : i ? 92 : 172; plate(x, 86, bw, 44, on ? i ? "#ece6d4" : "#c8372d" : "#43565f"); type(name, x + bw / 2, 117, 26, on && i ? "#1a2429" : "#ece6d4", "center"); hits.unshift({x, y: 86, w: bw, h: 44, run, row: {label: name}, top: 1})}); type(panel.say, PAD + (panel.kind ? 80 : 0), 158, 25, "#cfdadd", "left", 400, 700)
        if (this.mode === "sound" && app.scene.objects.length) {for (const [x, s, d] of [[W - 176, "‹", -1], [W - 92, "›", 1]]) {plate(x, 86, 72, 64, "#43565f"); type(s, x + 36, 134, 52, "#ece6d4", "center"); hits.unshift({x, y: 86, w: 72, h: 64, run: () => app.step(d), row: {label: s}, top: 1})}}
        if (panel.color) {g.fillStyle = panel.color; g.fillRect(0, HEAD - 6, W, 6)}
        this.texture.needsUpdate = true; this.stale = false
    }
    at(uv) {const x = uv.x * W, y = (1 - uv.y) * H; return this.hits.find(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h && (h.top || y > HEAD))}
    press(uv) {
        const h = this.at(uv); if (!h) {return}
        if (h.row?.t === "slider") {this.app.mark(); this.grip = h.row; this.drag(uv)} else if (h.run) {this.app.mark(); h.run(); this.app.touch()}
        this.stale = true
    }
    drag(uv) {if (this.grip) {this.grip.set(fromUnit(this.grip, (uv.x * W - PAD) / (W - PAD * 2))); this.app.touch(); this.stale = true}}
    release() {this.grip = null}
    move(uv) {const label = this.at(uv)?.row?.label ?? null; if (label !== this.hover) {this.hover = label; this.stale = true}}
    roll(d) {this.scroll = Math.max(0, Math.min(Math.max(0, (this.height ?? 0) - H + 30), this.scroll + d)); this.stale = true}
}
