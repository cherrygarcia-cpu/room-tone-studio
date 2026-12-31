// The track view: lanes of clips to cut and move, and under the chosen sound, its recorded movement.
// It draws on a canvas of its own, so the page can lay it over the desk and the headset can stand it up in the room.
import {FONT} from "./studio.js"
import {drawPicture, kindOf} from "./instruments.js"
import {ICONS} from "./icons.js"
import {sayHole, sayCover} from "./tricks.js"
import {LANES, laneUnit, laneValue, sample, putPoint, splitClip, wrap180} from "./song.js"
import {metres} from "./panels.js"
import {clamp, uid} from "./field.js"

const HEAD = 172, BAR = 46, RULE = 30, BTN = 34
const INK = "#ece6d4", DIM = "#b9c5c6", WELL = "#1a2429", PLATE = "#2f3f47", KEY = "#43565f", RED = "#c8372d", LAMP = "#ffd9a0"
const tint = (hex, a) => {const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`}
const sayValue = {near: metres, up: metres, size: metres, level: v => `${v.toFixed(1)} dB`, hole: sayHole, cover: sayCover, face: v => {const a = wrap180(v); return Math.abs(a) < 6 ? "faces you" : `${Math.round(a)}°`}, around: v => {const a = wrap180(v); return Math.abs(a) < 4 ? "ahead" : `${Math.abs(Math.round(a))}° ${a < 0 ? "left" : "right"}`}}

export class Tracks {
    constructor(app) {
        this.app = app; this.canvas = document.createElement("canvas"); this.still = document.createElement("canvas")
        this.w = 900; this.h = 320; this.dpr = 1; this.px = 20; this.left = 0; this.top = 0; this.rowH = 50; this.laneH = 104
        this.tool = "Select"; this.snap = "Beat"; this.lane = "near"; this.picked = new Set(); this.stale = true; this.hot = null; this.hits = []; this.fitted = false
    }
    size(w, h, dpr) {if (w === this.w && h === this.h && dpr === this.dpr) {return} this.w = w; this.h = h; this.dpr = dpr; for (const c of [this.canvas, this.still]) {c.width = Math.round(w * dpr); c.height = Math.round(h * dpr)} if (!this.fitted) {this.fit()} this.stale = true}
    fit() {this.px = Math.max(.5, (this.w - HEAD - 24) / Math.max(1, this.app.seconds)); this.left = 0; this.fitted = true; this.stale = true}
    get beat() {return 60 / (this.app.scene.bpm || 120)}
    get step() {return this.snap === "Off" ? 0 : this.snap === "Bar" ? this.beat * 4 : this.beat / (this.px * this.beat > 90 ? 4 : this.px * this.beat > 44 ? 2 : 1)}
    snapped(t) {const s = this.step; return Math.max(0, s ? Math.round(t / s) * s : t)}
    x(t) {return HEAD + (t - this.left) * this.px}
    t(x) {return this.left + (x - HEAD) / this.px}
    zoom(k, at = this.w / 2) {const t = this.t(at); this.px = clamp(this.px * k, Math.min(1, (this.w - HEAD) / this.app.seconds * .5), 1600); this.left = Math.max(0, t - (at - HEAD) / this.px); this.stale = true}
    get rows() {
        const out = []; let y = BAR + RULE - this.top
        for (const o of this.app.scene.objects) {const open = o.id === this.app.selectedId; out.push({o, y, h: this.rowH, open, laneY: y + this.rowH, end: y + this.rowH + (open ? this.laneH : 0)}); y += this.rowH + (open ? this.laneH : 0)}
        this.tall = y + this.top; return out
    }

    // bring the chosen sound, and its movement, into sight
    reveal() {const r = this.rows.find(q => q.open), floor = BAR + RULE; if (r && this.app.tracksOpen) {if (r.y < floor) {this.top -= floor - r.y} else if (r.end > this.h) {this.top += Math.min(r.end - this.h, r.y - floor)} this.top = Math.max(0, this.top)} this.stale = true}

    // -------------------------------------------------------------- drawing
    draw() {
        const g = this.still.getContext("2d"), {app, w, h} = this, hits = this.hits = []; this.stale = false
        g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
        const text = (s, x, y, size, color = INK, align = "left", weight = 600, max) => {g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y, max)}
        const plate = (x, y, pw, ph, color, r = 5) => {g.fillStyle = color; g.beginPath(); g.roundRect(x, y, pw, ph, r); g.fill()}
        g.fillStyle = "#223038"; g.fillRect(0, 0, w, h)
        const beat = this.beat, rows = this.rows, floor = BAR + RULE
        // time behind everything: bars and beats
        const every = [.25, .5, 1, 4, 8, 16, 32, 64, 128, 256].find(n => n * beat * this.px >= 13) ?? 512, label = [1, 4, 8, 16, 32, 64, 128, 256].find(n => n * beat * this.px >= 54) ?? 512
        g.save(); g.beginPath(); g.rect(HEAD, floor, w - HEAD, h - floor); g.clip()
        for (const r of rows) {
            if (r.end < floor || r.y > h) {continue}
            g.fillStyle = r.open ? "#2b3b43" : "#25343c"; g.fillRect(HEAD, r.y, w - HEAD, r.h - 1)
            if (r.open) {g.fillStyle = WELL; g.fillRect(HEAD, r.laneY, w - HEAD, this.laneH - 1)}
        }
        const first = Math.floor(this.left / (every * beat))
        for (let i = first; ; i++) {const x = this.x(i * every * beat); if (x > w) {break} const n = i * every; g.fillStyle = n % 4 === 0 ? "rgba(236,230,212,.2)" : "rgba(236,230,212,.07)"; g.fillRect(Math.round(x), floor, 1, h)}
        for (const r of rows) {
            if (r.end < floor || r.y > h) {continue}
            const quiet = r.o.mute || (app.scene.objects.some(o => o.solo) && !r.o.solo)
            for (const c of r.o.clips) {this.drawClip(g, r, c, quiet, text)}
            if (r.open) {this.drawLane(g, r, text)}
        }
        const end = this.x(app.seconds); if (end < w) {g.fillStyle = "rgba(10,14,16,.45)"; g.fillRect(end, floor, w - end, h)}
        g.restore()
        // the strip of names on the left
        g.fillStyle = PLATE; g.fillRect(0, floor, HEAD, h - floor)
        g.save(); g.beginPath(); g.rect(0, floor, HEAD, h - floor); g.clip()
        for (const r of rows) {
            if (r.end < floor || r.y > h) {continue}
            const {o} = r; if (r.open) {g.fillStyle = "#3a4d56"; g.fillRect(0, r.y, HEAD, r.h + this.laneH - 1)}
            g.fillStyle = o.color; g.fillRect(0, r.y, 6, r.h - 1); drawPicture(g, kindOf(o), HEAD - 48, r.y + (r.h - 44) / 2, 44); text(o.name, 15, r.y + (r.h > 40 ? 20 : r.h / 2 + 5), 16, INK, "left", 600, 106)
            const b = (label, x, on, color, run) => {const by = r.h > 40 ? r.y + 26 : r.y + (r.h - 20) / 2; plate(x, by, 26, 20, on ? color : WELL, 4); text(label, x + 13, by + 15, 14, on ? "#15191b" : DIM, "center"); hits.push({x, y: by, w: 26, h: 20, run: () => {app.mark(); run(); app.touch(true)}})}
            const bx = r.h > 40 ? 15 : 106; b("M", bx, o.mute, "#ff8a70", () => app.flip(o, "mute")); b("S", bx + 30, o.solo, "#ffd23c", () => app.flip(o, "solo"))
            const moves = o.auto && Object.values(o.auto).some(k => k?.length); if (moves && r.h > 40) {text("moves", bx + 64, r.y + 41, 13, LAMP)}
            if (r.open) {
                Object.entries(LANES).forEach(([key, L], i) => {const x = 10 + (i % 2) * 78, y = r.laneY + 5 + Math.floor(i / 2) * 24, on = key === this.lane, has = o.auto?.[key]?.length; plate(x, y, 74, 21, on ? INK : WELL, 4); text(L.name === "Near or far" ? "Near" : L.name, x + 8, y + 15.5, 14, on ? "#15191b" : INK, "left", 600, 52); if (has) {g.fillStyle = on ? RED : LAMP; g.beginPath(); g.arc(x + 65, y + 10.5, 3.5, 0, 7); g.fill()} hits.push({x, y, w: 74, h: 21, run: () => {this.lane = key}})})
                if (o.auto?.[this.lane]?.length) {const y = r.laneY + 78; plate(10, y, 152, 20, WELL, 4); text("Clear this lane", 86, y + 15, 13.5, DIM, "center"); hits.push({x: 10, y, w: 152, h: 20, run: () => {app.mark(); const {[this.lane]: _, ...rest} = o.auto; o.auto = rest; app.touch()}})}
            }
        }
        g.restore()
        // ruler
        g.fillStyle = "#1c272d"; g.fillRect(0, BAR, w, RULE); g.save(); g.beginPath(); g.rect(HEAD, BAR, w - HEAD, RULE); g.clip()
        const loop = app.scene.loop; if (loop) {plate(this.x(loop[0]), BAR + 2, (loop[1] - loop[0]) * this.px, 11, app.sound.loop ? "#7fe0ff" : "#4a6069", 3)}
        for (let i = Math.floor(this.left / (label * beat)); ; i++) {const x = this.x(i * label * beat); if (x > w) {break} const n = i * label; g.fillStyle = DIM; g.fillRect(Math.round(x), BAR + 14, 1, RULE - 14); text(`${Math.floor(n / 4) + 1}${label < 4 ? "." + (n % 4 + 1) : ""}`, x + 5, BAR + 26, 13, INK); if (label * beat * this.px > 96) {text(app.clock(n * beat), x + 32, BAR + 26, 12, "#8fa3a8", "left", 400)}}
        g.restore(); plate(8, BAR + 4, HEAD - 16, RULE - 8, WELL, 4); text(`${Math.round(app.scene.bpm)} beats a minute`, 16, BAR + 20, 13.5, INK); for (const [s, x, d] of [["−", HEAD - 50, -1], ["+", HEAD - 28, 1]]) {text(s, x + 9, BAR + 21, 17, LAMP, "center"); hits.push({x, y: BAR, w: 20, h: RULE, run: () => {app.mark(); app.scene.bpm = clamp(Math.round(app.scene.bpm) + d, 30, 300); app.touch()}})}
        // tools
        g.fillStyle = PLATE; g.fillRect(0, 0, w, BAR); let x = 8
        const button = (name, on, run, {icon, say = name, off = false, color = INK, wide} = {}) => {
            const compact = w < 860 && icon, bw = wide ?? (compact ? 38 : (icon ? 30 : 14) + g.measureText("").width + (g.font = `600 15px ${FONT}`, g.measureText(say).width) + 10)
            if (x + bw > w - 46) {return} plate(x, 6, bw, BTN, on ? color : this.hot === name ? "#546b76" : KEY, 6); g.globalAlpha = off ? .4 : 1
            const ink = on ? (color === RED ? INK : "#15191b") : INK
            if (icon) {g.save(); g.translate(x + (compact ? 9 : 7), 13); g.scale(.84, .84); g.strokeStyle = ink; g.lineWidth = 1.9; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(ICONS[icon])); g.restore()}
            if (!compact) {text(say, x + (icon ? 31 : bw / 2), 28, 15, ink, icon ? "left" : "center")} g.globalAlpha = 1
            hits.push({x, y: 6, w: bw, h: BTN, run: off ? () => {} : run, name}); x += bw + 5
        }
        button("Select", this.tool === "Select", () => {this.tool = "Select"}, {icon: "Select"}); button("Cut", this.tool === "Cut", () => {this.tool = "Cut"}, {icon: "Cut"}); x += 7
        const some = this.picked.size > 0
        button("Split at the line", false, () => this.split(), {icon: "Split"}); button("Copy", false, () => this.copy(), {icon: "Copy", off: !some}); button("Delete", false, () => this.remove(), {icon: "Bin", off: !some}); x += 7
        button("Snap", false, () => {this.snap = {Off: "Beat", Beat: "Bar", Bar: "Off"}[this.snap]}, {icon: "Snap", say: this.snap === "Off" ? "No snap" : `Snap: ${this.snap.toLowerCase()}`}); x += 7
        button("Record moves", app.armed, () => app.arm(), {icon: "Record", say: app.armed ? "Recording moves" : "Record moves", color: RED}); x += 7
        button("Out", false, () => this.zoom(1 / 1.5), {say: "−", wide: 34}); button("In", false, () => this.zoom(1.5), {say: "+", wide: 34}); button("Whole song", false, () => this.fit(), {say: "Fit", wide: 40})
        plate(w - 42, 6, 34, BTN, this.hot === "Close" ? "#546b76" : KEY, 6); text("×", w - 25, 31, 24, INK, "center"); hits.push({x: w - 42, y: 6, w: 34, h: BTN, run: () => app.showTracks(false), name: "Close"})
        if (!app.scene.objects.length) {text("Open some sounds under Session and they appear here.", HEAD + 24, floor + 40, 17, DIM, "left", 400)}
    }
    drawClip(g, r, c, quiet, text) {
        const x0 = this.x(c.at), x1 = this.x(c.at + c.len); if (x1 < HEAD || x0 > this.w) {return}
        const on = this.picked.has(c.id), y = r.y + 2, h = r.h - 5, {color} = r.o, a = Math.max(HEAD, x0), b = Math.min(this.w, x1), wave = this.app.sound.tracks.get(c.src)
        g.globalAlpha = quiet ? .38 : 1; g.fillStyle = tint(color, on ? .52 : .26); g.beginPath(); g.roundRect(x0, y, Math.max(2, x1 - x0), h, 4); g.fill()
        if (wave) {
            const per = 48000 / this.px, {fine, wide} = wave.peaks, big = per > 4096, peaks = big ? wide : fine, bucket = big ? 2048 : 256, mid = y + h / 2, loud = Math.pow(10, c.gain / 20) / 32768 * (h / 2 - 2) * 1.25
            g.fillStyle = color; g.beginPath(); const top = [], low = []
            for (let x = Math.floor(a); x < b; x++) {
                const s0 = (c.from + (x - x0) / this.px) * 48000, i0 = Math.max(0, Math.floor(s0 / bucket)), i1 = Math.min(peaks.length / 2, Math.max(i0 + 1, Math.ceil((s0 + per) / bucket))); let lo = 0, hi = 0
                for (let i = i0; i < i1; i++) {if (peaks[i * 2] < lo) {lo = peaks[i * 2]} if (peaks[i * 2 + 1] > hi) {hi = peaks[i * 2 + 1]}}
                const q = (x - x0) / this.px, f = Math.min(1, c.fi ? q / c.fi : 1, c.fo ? (c.len - q) / c.fo : 1) * loud; top.push(mid - Math.min(h / 2 - 1, hi * f) - .5); low.push(mid + Math.min(h / 2 - 1, -lo * f) + .5)
            }
            const s = Math.floor(a); top.forEach((v, i) => i ? g.lineTo(s + i, v) : g.moveTo(s, v)); for (let i = low.length - 1; i >= 0; i--) {g.lineTo(s + i, low[i])} g.closePath(); g.fill()
        }
        g.strokeStyle = on ? INK : tint(color, .9); g.lineWidth = on ? 2 : 1; g.beginPath(); g.roundRect(x0 + .5, y + .5, Math.max(2, x1 - x0 - 1), h - 1, 4); g.stroke()
        if (c.fi) {g.beginPath(); g.moveTo(x0, y + h); g.lineTo(x0 + c.fi * this.px, y); g.stroke()} if (c.fo) {g.beginPath(); g.moveTo(x1, y + h); g.lineTo(x1 - c.fo * this.px, y); g.stroke()}
        if (on && x1 - x0 > 34) {g.fillStyle = INK; for (const fx of [x0 + c.fi * this.px, x1 - c.fo * this.px]) {g.beginPath(); g.arc(clamp(fx, x0 + 5, x1 - 5), y + 5, 4.5, 0, 7); g.fill()}}
        g.globalAlpha = 1
    }
    // a turning lane is drawn on one circle's worth of height, whatever the count of turns
    laneY(r, v, L) {const pad = 9, u = laneUnit(L, L.turn ? wrap180(v) : clamp(v, L.min, L.max)); return r.laneY + pad + (1 - u) * (this.laneH - 2 * pad)}
    drawLane(g, r, text) {
        const L = LANES[this.lane], keys = r.o.auto?.[this.lane] ?? [], ends = {near: ["at your ear", "far"], around: ["right behind", "left behind"], up: ["high", "floor"], face: ["back to you", "back to you"], size: ["mountain", "coin"], level: ["strong", "silent"], hole: ["wide open", "a pinhole"], cover: ["bare", "buried"]}[this.lane]
        text(ends[0], HEAD + 8, r.laneY + 15, 12, "#8fa3a8", "left", 400); text(ends[1], HEAD + 8, r.laneY + this.laneH - 7, 12, "#8fa3a8", "left", 400)
        if (L.turn) {g.fillStyle = "rgba(236,230,212,.14)"; const y = this.laneY(r, 0, L); g.fillRect(HEAD, y, this.w, 1); text(this.lane === "around" ? "ahead" : "faces you", HEAD + 8, y - 4, 12, "#8fa3a8", "left", 400)}
        if (!keys.length) {if (this.w - HEAD < 460) {text("Tap to add a point", HEAD + 90, r.laneY + this.laneH / 2 - 14, 14, DIM, "left", 400); return} text("Click to add a point, or press Record moves and steer the sound while it plays.", HEAD + 92, r.laneY + this.laneH / 2 + (L.turn ? -14 : 5), 15, DIM, "left", 400, this.w - HEAD - 100); return}
        g.strokeStyle = r.o.color; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); let was
        for (let x = HEAD; x < this.w; x += 2) {const v = sample(keys, this.t(x), L.log), y = this.laneY(r, v, L); if (was === undefined || (L.turn && Math.abs(y - was) > this.laneH * .55)) {g.moveTo(x, y)} else {g.lineTo(x, y)} was = y} g.stroke()
        const from = this.t(HEAD - 8), to = this.t(this.w + 8), dense = keys.filter(k => k[0] > from && k[0] < to).length > (this.w - HEAD) / 7
        g.fillStyle = INK; for (const k of keys) {if (k[0] < from || k[0] > to) {continue} g.beginPath(); g.arc(this.x(k[0]), this.laneY(r, k[1], L), dense ? 1.8 : 4, 0, 7); g.fill()}
    }
    // still picture, then the things that move
    paint(t) {
        if (this.app.playing && !this.drag) {const x = this.x(t); if (x > this.w - 40 || x < HEAD) {if ((this.w - HEAD) / this.px < this.app.seconds) {this.left = Math.max(0, t - (this.w - HEAD) / this.px * .08); this.stale = true}}}
        if (this.stale) {this.draw()}
        const g = this.canvas.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.still, 0, 0); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
        const take = this.app.take
        if (take?.points.length > 1) {
            const r = this.rows.find(q => q.o.id === take.id), L = LANES[this.lane]
            if (r) {g.save(); g.beginPath(); g.rect(HEAD, BAR + RULE, this.w, this.h); g.clip(); const x0 = this.x(take.points[0][0]), x1 = this.x(take.points.at(-1)[0]); g.fillStyle = "rgba(200,55,45,.3)"; g.fillRect(x0, r.laneY, x1 - x0, this.laneH); g.strokeStyle = "#ffb3a6"; g.lineWidth = 2; g.beginPath(); take.points.forEach(([at, v], i) => {const y = this.laneY(r, v[this.lane], L); i ? g.lineTo(this.x(at), y) : g.moveTo(this.x(at), y)}); g.stroke(); g.restore()}
        }
        const x = this.x(t); if (x >= HEAD - 1 && x < this.w) {g.fillStyle = this.app.armed ? "#ff6a55" : INK; g.fillRect(x - .75, BAR + 12, 1.5, this.h); g.beginPath(); g.moveTo(x - 6, BAR + 12); g.lineTo(x + 6, BAR + 12); g.lineTo(x, BAR + 21); g.fill()}
        if (this.tip) {g.font = `600 15px ${FONT}`; const w = g.measureText(this.tip.text).width + 16, tx = clamp(this.tip.x + 12, 4, this.w - w - 4), ty = Math.max(BAR + 4, this.tip.y - 30); g.fillStyle = INK; g.beginPath(); g.roundRect(tx, ty, w, 24, 5); g.fill(); g.fillStyle = "#15191b"; g.textAlign = "left"; g.fillText(this.tip.text, tx + 8, ty + 17)}
    }

    // -------------------------------------------------------------- hands
    find(x, y) {
        const hit = this.hits.find(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h && (q.y < BAR + RULE || y > BAR + RULE)); if (hit) {return {hit}}
        if (y < BAR) {return {}} if (y < BAR + RULE) {return x > HEAD ? {ruler: true} : {}}
        const r = this.rows.find(q => y >= q.y && y < q.end); if (!r) {return {}} if (x < HEAD) {return {row: r, head: true}}
        if (r.open && y >= r.laneY) {
            const L = LANES[this.lane], keys = r.o.auto?.[this.lane] ?? []; let best = 11, key = null
            for (const k of keys) {const d = Math.hypot(this.x(k[0]) - x, this.laneY(r, k[1], L) - y); if (d < best) {best = d; key = k}} return {row: r, lane: true, key}
        }
        for (let i = r.o.clips.length - 1; i >= 0; i--) {
            const c = r.o.clips[i], x0 = this.x(c.at), x1 = this.x(c.at + c.len); if (x < x0 - 3 || x > x1 + 3) {continue}
            const on = this.picked.has(c.id), grip = Math.min(9, (x1 - x0) / 4)
            if (on && y < r.y + 15 && x1 - x0 > 34) {if (Math.abs(x - clamp(x0 + c.fi * this.px, x0 + 5, x1 - 5)) < 9) {return {row: r, clip: c, part: "fi"}} if (Math.abs(x - clamp(x1 - c.fo * this.px, x0 + 5, x1 - 5)) < 9) {return {row: r, clip: c, part: "fo"}}}
            return {row: r, clip: c, part: x < x0 + grip ? "start" : x > x1 - grip ? "end" : "body"}
        }
        return {row: r}
    }
    cursor(x, y) {const f = this.find(x, y), name = f.hit?.name ?? null; if (name !== this.hot) {this.hot = name; this.stale = true} return f.hit ? "pointer" : f.ruler ? "col-resize" : f.key ? "grab" : f.lane ? "crosshair" : f.clip ? this.tool === "Cut" ? "crosshair" : f.part === "body" ? "grab" : f.part[0] === "f" ? "pointer" : "ew-resize" : "default"}
    down(x, y, {shift = false, alt = false} = {}) {
        const {app} = this, f = this.find(x, y); this.stale = true; this.drag = null
        if (f.hit) {f.hit.run(); return}
        if (f.ruler) {const t = this.t(x); this.drag = {kind: "ruler", t, x}; app.seek(clamp(this.snapped(t), 0, app.seconds)); return}
        if (!f.row) {if (!f.hit) {this.picked.clear()} return}
        const {o} = f.row; if (o.id !== app.selectedId) {app.select(o.id)}
        if (f.head) {return}
        app.mark()
        if (f.lane) {
            if (f.key && (alt || this.tool === "Cut")) {o.auto = {...o.auto, [this.lane]: o.auto[this.lane].filter(k => k !== f.key)}; app.touch(); return}
            let key = f.key; if (!key) {const L = LANES[this.lane], t = Math.max(0, this.t(x)); putPoint(o, this.lane, t, this.valueAt(f.row, y)); key = o.auto[this.lane].reduce((a, k) => Math.abs(k[0] - t) < Math.abs(a[0] - t) ? k : a); app.touch()}
            this.drag = {kind: "key", o, key, row: f.row}; return
        }
        if (!f.clip) {if (!shift) {this.picked.clear()} app.seek(clamp(this.snapped(this.t(x)), 0, app.seconds)); return}
        const c = f.clip
        if (this.tool === "Cut") {const made = splitClip(o, c.id, this.snapped(this.t(x))); if (made) {o.clips = [...o.clips]; this.picked = new Set([made.id]); app.edited()} return}
        if (shift) {this.picked.has(c.id) ? this.picked.delete(c.id) : this.picked.add(c.id)} else if (!this.picked.has(c.id)) {this.picked = new Set([c.id])}
        if (alt) {this.copy(true)}
        const held = app.scene.objects.flatMap(q => q.clips.filter(k => this.picked.has(k.id)).map(k => ({o: q, id: k.id, was: {...k}})))
        this.drag = {kind: f.part, x, y, t: this.t(x), lead: held.find(k => k.id === c.id) ?? held[0], held, moved: false}
    }
    valueAt(r, y) {const pad = 9; return laneValue(LANES[this.lane], clamp(1 - (y - r.laneY - pad) / (this.laneH - 2 * pad)))}
    change(held, f) {const c = held.o.clips.find(k => k.id === held.id); if (c) {held.o.clips = held.o.clips.map(k => k === c ? {...c, ...f(held.was)} : k)}}
    move(x, y) {
        const d = this.drag, {app} = this; if (!d) {return} const t = this.t(x), dt = t - d.t
        if (d.kind === "ruler") {if (Math.abs(x - d.x) > 5) {const a = this.snapped(Math.min(d.t, t)), b = this.snapped(Math.max(d.t, t)); if (b - a > .5) {app.mark(); app.scene.loop = [a, b]; app.toggleLoop(true)}} this.stale = true; return}
        if (d.kind === "key") {
            const L = LANES[this.lane], keys = d.o.auto[this.lane], i = keys.indexOf(d.key); if (i < 0) {return}
            let v = this.valueAt(d.row, y); if (L.turn) {v += 360 * Math.round((d.key[1] - v) / 360)} const next = [+clamp(t, i ? keys[i - 1][0] + .01 : 0, i < keys.length - 1 ? keys[i + 1][0] - .01 : 1e5).toFixed(3), v]
            d.o.auto = {...d.o.auto, [this.lane]: keys.map(k => k === d.key ? next : k)}; d.key = next; this.tip = {x, y, text: sayValue[this.lane](v)}; app.touch(); return
        }
        if (!d.lead || (!d.moved && Math.abs(x - d.x) < 3 && Math.abs(y - d.y) < 12)) {return} d.moved = true
        const lead = d.lead.was
        if (d.kind === "body") {
            const shift = Math.max(this.snapped(lead.at + dt) - lead.at, -Math.min(...d.held.map(k => k.was.at))); d.held.forEach(k => this.change(k, w => ({at: w.at + shift}))); this.tip = {x, y, text: app.stamp(lead.at + shift)}
            // up or down onto another sound's lane
            const to = this.rows.find(r => y >= r.y && y < r.y + r.h)?.o; if (to && d.held.length === 1 && to !== d.held[0].o) {const k = d.held[0], c = k.o.clips.find(q => q.id === k.id); k.o.clips = k.o.clips.filter(q => q !== c); to.clips = [...to.clips, c]; k.o = to; if (to.id !== app.selectedId && !d.o) {this.stale = true}}
        } else {
            for (const k of d.held) {
                const w = k.was, total = (app.sound.tracks.get(w.src)?.frames ?? 1e9) / 48000
                if (d.kind === "start") {const at = clamp(this.snapped(w.at + dt), Math.max(0, w.at - w.from), w.at + w.len - .02), cut = at - w.at; this.change(k, () => ({at, from: w.from + cut, len: w.len - cut, fi: Math.min(w.fi, w.len - cut)}))}
                else if (d.kind === "end") {const end = clamp(this.snapped(w.at + w.len + dt), w.at + .02, w.at + total - w.from); this.change(k, () => ({len: end - w.at, fo: Math.min(w.fo, end - w.at)}))}
                else if (d.kind === "fi") {const fi = clamp(w.fi + dt, 0, w.len - w.fo); this.change(k, () => ({fi})); this.tip = {x, y, text: `Fade ${fi.toFixed(2)} s`}}
                else {const fo = clamp(w.fo - dt, 0, w.len - w.fi); this.change(k, () => ({fo})); this.tip = {x, y, text: `Fade ${fo.toFixed(2)} s`}}
            }
        }
        app.edited()
    }
    up() {const d = this.drag; this.drag = null; this.tip = null; this.stale = true; if (d?.kind === "body" && d.moved && d.held.length === 1) {this.app.select(d.held[0].o.id)}}
    twice(x, y) {const f = this.find(x, y), {app} = this; if (f.ruler) {app.mark(); app.scene.loop = null; app.span(); app.say("The loop is the whole song again."); this.stale = true} else if (f.key) {app.mark(); const {o} = f.row; o.auto = {...o.auto, [this.lane]: o.auto[this.lane].filter(k => k !== f.key)}; app.touch()}}
    wheel(x, y, dx, dy, zoom, side) {if (zoom) {this.zoom(Math.exp(-dy * .003), x)} else {const h = Math.abs(dx) > Math.abs(dy) ? dx : side ? dy : 0; if (h) {this.left = clamp(this.left + h / this.px, 0, Math.max(0, this.app.seconds * 1.2))} else {this.top = clamp(this.top + dy, 0, Math.max(0, this.tall - this.h + 10))} this.stale = true}}
    split() {
        const {app} = this, t = app.now(); app.mark(); const made = []
        for (const o of app.scene.objects) {if (this.picked.size === 0 && o.id !== app.selectedId) {continue} for (const c of [...o.clips]) {if ((this.picked.size === 0 || this.picked.has(c.id)) && t > c.at && t < c.at + c.len) {const m = splitClip(o, c.id, t); if (m) {made.push(m.id); o.clips = [...o.clips]}}}}
        if (made.length) {this.picked = new Set(made); app.edited()} else {app.say("The line is not over a clip of this sound.")}
    }
    copy(inPlace = false) {
        const {app} = this; if (!this.picked.size) {return} if (!inPlace) {app.mark()}
        const all = app.scene.objects.flatMap(o => o.clips.filter(c => this.picked.has(c.id)).map(c => ({o, c}))), start = Math.min(...all.map(k => k.c.at)), end = Math.max(...all.map(k => k.c.at + k.c.len)), by = inPlace ? 0 : end - start, fresh = new Set()
        for (const {o, c} of all) {const n = {...c, id: uid("c"), at: c.at + by}; o.clips = [...o.clips, n]; fresh.add(n.id)}
        this.picked = fresh; app.edited()
    }
    remove() {if (!this.picked.size) {return} this.app.mark(); for (const o of this.app.scene.objects) {if (o.clips.some(c => this.picked.has(c.id))) {o.clips = o.clips.filter(c => !this.picked.has(c.id))}} this.picked.clear(); this.app.edited()}
}
