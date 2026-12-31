// One track as a strip of tape in front of you. Chop down through it to cut it, lift a piece out, carry it along and press it in
// somewhere else: the tape between closes up, so everything outside the move stays in time with the other tracks.
import * as T from "three"
import {clamp, uid} from "./field.js"
import {FONT} from "./studio.js"
const W = 1.6, H = .25, RULE = .05, INK = "#efe9d8", eps = 1e-4
const end = c => c.at + c.len

// ---- the arithmetic of splicing, on plain lists of clips
export const cutAt = (clips, t, name = () => uid("c")) => clips.flatMap(c => t > c.at + .004 && t < end(c) - .004 ? [{...c, len: t - c.at, fo: 0, fi: Math.min(c.fi, t - c.at)}, {...c, id: name(c), at: t, from: c.from + t - c.at, len: end(c) - t, fi: 0, fo: Math.min(c.fo, end(c) - t)}] : [c])
const empty = (clips, a, b) => !clips.some(c => c.at < b - eps && end(c) > a + eps)
// where everything stands if piece goes in at p. rest is the tape without it; copy means the original stays where it was.
export const insertAt = (rest, piece, p, {copy = false, push = false, name} = {}) => {
    const L = piece.len, laid = {...piece, at: p}
    if (empty(rest, p, p + L)) {return [...rest, laid]}
    if (copy && !push) {return [...cutAt(cutAt(rest, p, name), p + L, name).filter(c => c.at < p - eps || c.at >= p + L - eps), laid]}
    const closed = copy ? rest : rest.map(c => c.at >= piece.at + L - eps ? {...c, at: c.at - L} : c)
    return [...cutAt(closed, p, name).map(c => c.at >= p - eps ? {...c, at: c.at + L} : c), laid]
}
// two pieces that belong together, side by side again, become one
export const heal = (clips, times) => {
    let list = [...clips].sort((a, b) => a.at - b.at), healed = 0
    for (const t of times) {for (const a of list) {if (Math.abs(end(a) - t) > .002) {continue} const b = list.find(q => q !== a && Math.abs(q.at - t) < .002 && q.src === a.src && q.gain === a.gain && Math.abs(q.from - a.from - a.len) < .002 && !a.fo && !q.fi); if (b) {list = list.filter(q => q !== b).map(q => q === a ? {...a, len: a.len + b.len, fo: b.fo} : q); healed++; break}}}
    return {list, healed}
}

export class Tape {
    constructor(app) {
        this.app = app; this.on = false; this.left = 0; this.span = 16; this.goal = null; this.pieces = new Map(); this.view = null; this.drag = null; this.picked = null; this.over = null; this.copying = false; this.push = false; this.flashes = []; this.last = null; this.id = null; this.hands = new Map(); this.sayings = ""
        const G = this.group = new T.Group(); G.visible = false
        const flat = (w, h, more) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, ...more}))
        this.wall = new T.Mesh(new T.PlaneGeometry(W + 1.4, 1.7), new T.MeshBasicMaterial({visible: false, side: T.DoubleSide})); G.add(this.wall)
        const back = this.back = flat(W + .06, H + .27, {color: "#0f171b", opacity: .86}); back.position.y = -.045; back.renderOrder = 31; G.add(back)
        const board = (w, h, k) => {const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const m = flat(w, h, {map}); m.userData.g = c.getContext("2d"); m.userData.k = k; m.renderOrder = 32; G.add(m); return m}
        this.ruler = board(W, RULE, 1000); this.ruler.position.y = H / 2 + RULE / 2 + .008
        this.strip = board(W, .028, 1000); this.strip.position.y = -H / 2 - .03
        this.keys = board(W, .062, 1000); this.keys.position.y = -H / 2 - .093
        const line = (color, w, h, order) => {const m = flat(w, h, {color}); m.renderOrder = order; G.add(m); return m}
        this.head = line("#fff4dc", .0035, H + .05, 44); this.blade = line("#ff6a55", .003, H + .1, 45); this.slot = line("#fff4dc", .006, H + .03, 43); this.trail = line("#ffffff", .008, 1, 46)
        this.tag = board(.42, .044, 1000); this.tag.renderOrder = 47; this.group.add(this.tag)
    }
    get o() {return this.app.scene.objects.find(q => q.id === this.id) ?? null}
    get beat() {return 60 / (this.app.scene.bpm || 120)}
    get step() {const s = this.app.tracks.snap, px = W / this.span * this.beat; return s === "Off" ? 0 : s === "Bar" ? this.beat * 4 : this.beat / (px > .16 ? 4 : px > .075 ? 2 : 1)}
    x(t) {return (t - this.left) / this.span * W - W / 2}
    t(x) {return this.left + (x + W / 2) / W * this.span}
    snap(t, free) {const s = this.step; return Math.max(0, s && !free ? Math.round(t / s) * s : t)}
    toggle(on = !this.on) {
        this.on = on; this.group.visible = on; this.drag = null; this.view = null; this.copying = false; if (!on) {for (const p of this.pieces.values()) {this.drop(p)} this.pieces.clear(); return}
        this.pick(this.app.selected?.id ?? this.app.scene.objects[0]?.id); this.span = clamp(this.beat * 32, 4, Math.max(4, this.app.seconds * 1.02)); this.left = Math.max(0, this.app.now() - this.span * .25)
    }
    pick(id) {if (id === this.id) {return} this.id = id; this.picked = null; this.view = null; this.drag = null; this.last = null; for (const p of this.pieces.values()) {this.drop(p)} this.pieces.clear()}
    drop(p) {p.mesh.removeFromParent(); p.mesh.geometry.dispose(); p.mesh.material.map?.dispose(); p.mesh.material.dispose()}
    // where it hangs: at arm's length in a headset, a little further off on a screen, and narrower on a narrow one
    hang() {
        const xr = this.app.renderer.xr.isPresenting, c = this.app.camera, G = this.group; if (xr) {this.fitKeys(false); G.position.set(0, 1.3, -.5); G.scale.setScalar(.7); return}
        this.fitKeys(innerWidth < 760); const wide = 2 * Math.tan(c.fov * Math.PI / 360) * c.aspect * 1.15 * (innerWidth < 760 ? .94 : .8); G.position.set(innerWidth < 760 ? 0 : .06, 1.42, -1.15); G.scale.setScalar(Math.min(1, wide / W))
    }

    // on a phone the buttons are bigger and stand in rows
    fitKeys(small) {
        if (this.small === small) {return} this.small = small; const h = small ? .46 : .062, c = this.keys.material.map.image; c.height = h * 1000; this.keys.material.map.dispose(); this.keys.geometry.dispose(); this.keys.geometry = new T.PlaneGeometry(W, h); this.keys.position.y = -H / 2 - .062 - h / 2; this.back.scale.y = small ? 1.75 : 1; this.back.position.y = small ? -.235 : -.045; this.tag.scale.setScalar(small ? 2 : 1); this.keyed = this.ruled = null
    }
    // ---- hands
    hit(ray) {
        if (!this.on) {return null} const h = ray.intersectObject(this.wall, false)[0]; if (!h) {return null} const p = this.group.worldToLocal(h.point.clone())
        return this.drag || Math.abs(p.x) < W / 2 + .03 && p.y < H / 2 + .2 && p.y > -H / 2 - (this.small ? .54 : .13) ? {tape: [p.x, p.y], distance: h.distance, point: h.point} : null
    }
    under(x, y) {if (Math.abs(y) > H / 2 || Math.abs(x) > W / 2 || !this.o) {return null} const t = this.t(x), L = this.o.clips; for (let i = L.length - 1; i >= 0; i--) {if (t >= L[i].at && t <= end(L[i])) {return L[i]}} return null}
    // cuts like a blade at one place. Lands on the beat unless told to be free.
    cut(x, free = false) {
        const {app, o} = this; if (!o) {return false} const t = this.snap(this.t(x), free), made = cutAt(o.clips, t); if (made.length === o.clips.length) {app.say(o.clips.some(c => Math.abs(c.at - t) < .01 || Math.abs(end(c) - t) < .01) ? "Already cut there." : "No tape there to cut."); return false}
        app.mark(); o.clips = made; app.edited(); this.flashes.push({t, at: performance.now(), kind: "cut"}); this.last = t; this.picked = null; return true
    }
    remove(id = this.picked) {const {app, o} = this; if (!o || !o.clips.some(c => c.id === id)) {return false} app.mark(); o.clips = o.clips.filter(c => c.id !== id); this.picked = null; app.edited(); app.say("Off the tape. The gap stays, so the rest is still in time."); return true}
    down(x, y, {alt = false} = {}) {
        this.drag = null; const key = this.button(x, y); if (key) {key.run(); return "key"} const low = y < -H / 2 - .008
        if (low) {this.drag = {kind: "roll", bar: true}; this.roll(x); return "roll"}
        if (y > H / 2) {this.drag = {kind: "blade", x, y, x0: x, y0: y}; return "blade"}
        const c = this.under(x, y); if (!c) {this.drag = {kind: "slide", x, x0: x, left: this.left}; return "slide"}
        this.drag = {kind: "touch", c, copy: this.copying || alt, x0: x, y0: y, grab: this.t(x) - c.at, x, y}; return "piece"
    }
    roll(x) {const all = Math.max(this.app.seconds, .1); this.goal = null; this.left = clamp((x + W / 2) / W * all - this.span / 2, 0, Math.max(0, all - this.span * .5))}
    // the plan while a piece is in the hand: what the tape would look like if it were let go now
    plan(d, free) {
        const {o} = this, L = d.c.len, rest = d.copy ? o.clips : o.clips.filter(c => c !== d.c), p = this.t(d.x) - d.grab; d.away = Math.abs(d.y) > H / 2 + .13; if (d.away) {d.p = null; return rest}
        const near = .022 / W * this.span, closed = d.copy ? rest : rest.map(c => c.at >= d.c.at + L - eps ? {...c, at: c.at - L} : c), joins = [d.c.at, 0, ...rest.flatMap(c => [c.at, end(c)]).filter(t => empty(rest, t, t + L)), ...closed.flatMap(c => [c.at, end(c)])]
        let best = near, at = null; for (const j of joins) {const q = Math.abs(j - p); if (q < best) {best = q; at = j}} d.p = at ?? this.snap(p, free); d.free = free
        return insertAt(rest, {...d.c, id: "held"}, d.p, {copy: d.copy, push: this.push, name: c => "~" + c.id}).filter(c => c.id !== "held")
    }
    move(x, y, {alt = false, depth = 0} = {}) {
        const d = this.drag; if (!d) {return} d.x = x; d.y = y; d.z = depth
        if (d.kind === "roll") {this.roll(x)} else if (d.kind === "slide") {this.left = clamp(d.left - (x - d.x0) / W * this.span, 0, this.app.seconds); this.goal = null}
        else if (d.kind === "blade") {if (y < -H / 2 && d.y0 > H / 2) {d.kind = "spent"; return this.cut((x + d.x0) / 2, alt) ? "cut" : null}}
        else if (d.kind === "touch" && Math.hypot(x - d.x0, y - d.y0) > .014) {d.kind = "carry"; this.app.mark(); this.picked = null; return "lift"}
        if (d.kind === "carry") {const was = d.p; this.view = this.plan(d, alt); return was !== d.p ? "tick" : null}
    }
    up() {
        const d = this.drag, {app, o} = this; this.drag = null; this.view = null; if (!d || !o) {return null}
        if (d.kind === "blade") {if (Math.hypot(d.x - d.x0, d.y - d.y0) < .03) {app.seek(clamp(this.t(d.x), 0, app.seconds))} return null}
        if (d.kind === "touch") {this.picked = this.picked === d.c.id ? null : d.c.id; return null} if (d.kind !== "carry") {return null}
        const copy = d.copy; this.copying = false
        if (d.away) {if (copy) {return null} o.clips = o.clips.filter(c => c !== d.c); app.edited(); app.say("Off the tape. The gap stays, so the rest is still in time. Undo brings it back."); return "gone"}
        const piece = copy ? {...d.c, id: uid("c")} : d.c, rest = copy ? o.clips : o.clips.filter(c => c !== d.c), joints = [d.p, d.p + piece.len], old = copy ? [] : [d.p > d.c.at ? d.c.at : d.c.at + piece.len]
        const {list, healed} = heal(insertAt(rest, piece, d.p, {copy, push: this.push}), [...joints, ...old]), now = performance.now(); o.clips = list
        const held = this.pieces.get("held"); if (held) {held.y = d.y; held.z = d.z ?? 0; const mine = list.find(c => c.id === piece.id) ?? null; if (mine && mine.len === piece.len) {this.pieces.delete("held"); const was = this.pieces.get(mine.id); if (was && was !== held) {this.drop(was)} held.key = ""; held.at = this.t(d.x) - d.grab; this.pieces.set(mine.id, held)}}
        for (const t of [...joints, ...old]) {const touch = list.some(c => Math.abs(end(c) - t) < .002) && list.some(c => Math.abs(c.at - t) < .002), whole = list.some(c => c.at < t - .002 && end(c) > t + .002); if (touch || whole) {this.flashes.push({t, at: now, kind: whole ? "heal" : "glue"})}}
        this.last = d.p; app.edited(); app.say(healed ? "Joined up whole again." : copy ? "Copy glued in." : "Glued in."); return "glue"
    }
    zoom(k, x = 0) {const t = this.t(x); this.span = clamp(this.span / k, .5, Math.max(4, this.app.seconds * 1.1)); this.left = Math.max(0, t - (x + W / 2) / W * this.span); this.goal = null}
    // a bare hand chopping down through the tape, no button pressed. Gives true when it cut.
    chop(id, world, dt) {
        if (!this.on || this.drag) {return false} const p = this.group.worldToLocal(world.clone()), was = this.hands.get(id), now = performance.now(); let k = {y: p.y, x: p.x, top: was?.top ?? 0, tx: was?.tx ?? 0}; this.hands.set(id, k)
        const at = Math.abs(p.z) < .17 && Math.abs(p.x) < W / 2; if (!at) {k.top = 0; return false} if (p.y > H / 2) {k.top = now; k.tx = p.x; return false}
        // it has to start above, go all the way through, and mean it
        if (p.y < -H / 2 * .8 && k.top) {const quick = now - k.top < 420; k.top = 0; if (quick) {return this.cut((k.tx + p.x) / 2)}} return false
    }

    // ---- the picture
    buttons() {
        const {tracks} = this.app, has = !!this.picked
        return [["Cut here", () => this.cut(this.x(this.app.now()), true) , false], [this.copying ? "Copying the next one" : "Copy a piece", () => {this.copying = !this.copying}, this.copying], [this.push ? "Copies push along" : "Copies lay over", () => {this.push = !this.push}, false], [tracks.snap === "Off" ? "No snap" : `Snap: ${tracks.snap.toLowerCase()}`, () => {tracks.snap = {Off: "Beat", Beat: "Bar", Bar: "Off"}[tracks.snap]}, false], ["Hear the join", () => {const t = this.last ?? this.app.now(); this.app.seek(Math.max(0, t - 1.5)); this.app.play(true)}, false, this.last === null], ["Take out", () => this.remove(), false, !has], ["−", () => this.zoom(.6), false], ["+", () => this.zoom(1.6), false], ["Done", () => this.app.showTape(false), false]]
    }
    button(x, y) {const v = y - this.keys.position.y; const r = (this.small ? .23 : .031) - v; if (r < 0 || r > (this.small ? .46 : .062)) {return null} const u = (x + W / 2) * 1000, k = this.spots?.find(q => u >= q.x && u < q.x + q.w && r * 1000 >= q.y && r * 1000 < q.y + q.h); return k && !k.off ? k : null}
    drawKeys() {
        const B = this.buttons(), hot = this.over && this.button(...this.over)?.name, key = JSON.stringify([B.map(b => [b[0], b[2], b[3]]), hot, this.small]); if (key === this.keyed) {return} this.keyed = key; const g = this.keys.userData.g, cw = W * 1000; g.clearRect(0, 0, cw, 460); if (this.small) {this.rowsOf(g, B, cw); return} g.font = `600 27px ${FONT}`; const wide = B.map(b => g.measureText(b[0]).width + 34), spare = (cw - wide.reduce((a, b) => a + b, 0)) / (B.length - 1); let x = 0
        this.spots = B.map(([name, run, on, off], i) => {const w = wide[i], q = {x, w, y: 0, h: 62, name, run, off}; g.fillStyle = on ? INK : name === hot ? "#546b76" : "#33454e"; g.globalAlpha = off ? .4 : 1; g.beginPath(); g.roundRect(x, 3, w, 56, 9); g.fill(); g.fillStyle = on ? "#15191b" : INK; g.textAlign = "center"; g.fillText(name, x + w / 2, 41); g.globalAlpha = 1; x += w + spare; return q}); this.keys.material.map.needsUpdate = true
    }
    rowsOf(g, B, cw) {
        g.font = `600 66px ${FONT}`; let x = 0, y = 0; this.spots = B.map(([name, run, on, off]) => {const w = g.measureText(name).width + 52; if (x + w > cw) {x = 0; y += 118} const q = {x, w, y, h: 106, name, run, off}; g.globalAlpha = off ? .4 : 1; g.fillStyle = on ? INK : "#33454e"; g.beginPath(); g.roundRect(x, y, w, 106, 18); g.fill(); g.fillStyle = on ? "#15191b" : INK; g.textAlign = "center"; g.fillText(name, x + w / 2, y + 75); g.globalAlpha = 1; x += w + 14; return q}); this.keys.material.map.needsUpdate = true
    }
    drawRuler() {
        const key = [this.left.toFixed(3), this.span.toFixed(3), this.app.scene.bpm].join(); if (key === this.ruled) {return} this.ruled = key; const g = this.ruler.userData.g, w = W * 1000, h = RULE * 1000; g.clearRect(0, 0, w, h); g.font = `600 ${this.small ? 44 : 24}px ${FONT}`; g.textAlign = "left"; const px = w / this.span * this.beat, every = px > 9 ? 1 : 4, gap = px * 4 > 60 ? 1 : px * 16 > 60 ? 4 : px * 32 > 60 ? 8 : 16
        for (let b = Math.max(0, Math.floor(this.left / this.beat)); b * this.beat < this.left + this.span; b++) {if (b % every) {continue} const u = (b * this.beat - this.left) / this.span * w, bar = b % 4 === 0; g.fillStyle = bar ? INK : "rgba(239,233,216,.4)"; g.fillRect(u - 1, bar ? 26 : 38, 2, 30); if (bar && b / 4 % gap === 0) {g.fillText(`${b / 4 + 1}`, u + 7, this.small ? 36 : 26)}} this.ruler.material.map.needsUpdate = true
    }
    drawStrip(o) {
        const all = this.app.seconds, key = [o.id, o.color, all, this.left.toFixed(2), this.span.toFixed(2), ...o.clips.map(c => [c.at.toFixed(2), c.len.toFixed(2)])].join(); if (key === this.striped) {return} this.striped = key; const g = this.strip.userData.g, w = W * 1000; g.clearRect(0, 0, w, 28); g.fillStyle = "#22313a"; g.fillRect(0, 6, w, 16); g.fillStyle = o.color; g.globalAlpha = .75; for (const c of o.clips) {g.fillRect(c.at / all * w + 1, 6, Math.max(2, c.len / all * w - 2), 16)} g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(this.left / all * w + 2, 2, Math.min(w, this.span / all * w) - 4, 24); this.strip.material.map.needsUpdate = true
    }
    // the face of one piece: its own stretch of the recording. Only what can be seen, and a little either side.
    face(p, c, o) {
        const scale = this.span, a = Math.max(0, this.left - scale * .3 - c.at), b = Math.min(c.len, this.left + scale * 1.3 - c.at), held = p.held, lo = held ? 0 : a, hi = held ? Math.min(c.len, scale * 1.2) : b, seen0 = Math.max(0, this.left - c.at), seen1 = Math.min(c.len, this.left + scale - c.at)
        const same = p.key === [c.src, c.from, c.len, c.gain, c.fi, c.fo, o.color, this.picked === c.id].join() && Math.abs(p.scale / scale - 1) < .002 && (held || p.lo <= seen0 + eps && p.hi >= seen1 - eps); if (same) {return}
        p.key = [c.src, c.from, c.len, c.gain, c.fi, c.fo, o.color, this.picked === c.id].join(); p.scale = scale; p.lo = lo; p.hi = Math.max(lo + .001, hi)
        const px = 800, w = clamp(Math.round((p.hi - p.lo) / scale * W * px), 4, 2600), h = 200, map = p.mesh.material.map, cv = map?.image ?? document.createElement("canvas"); if (cv.width !== w || cv.height !== h) {cv.width = w; cv.height = h; map?.dispose(); p.mesh.material.map = new T.CanvasTexture(cv); p.mesh.material.map.colorSpace = T.SRGBColorSpace; p.mesh.material.needsUpdate = true}
        const g = cv.getContext("2d"), wave = this.app.sound.tracks.get(c.src), on = this.picked === c.id, sec = (p.hi - p.lo) / w; g.fillStyle = "#e9dfc6"; g.fillRect(0, 0, w, h); g.fillStyle = o.color; g.globalAlpha = on ? .42 : .24; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.fillStyle = "rgba(60,40,24,.35)"; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5)
        if (wave) {const {fine, wide} = wave.peaks, per = sec * 48000, big = per > 4096, peaks = big ? wide : fine, bucket = big ? 2048 : 256, loud = Math.pow(10, c.gain / 20) / 32768 * h * .6; g.fillStyle = "#2a1d14"; for (let x = 0; x < w; x++) {const q = p.lo + x * sec, s = (c.from + q) * 48000, i0 = Math.max(0, Math.floor(s / bucket)), i1 = Math.min(peaks.length / 2, Math.max(i0 + 1, Math.ceil((s + per) / bucket))); let u = 0, v = 0; for (let i = i0; i < i1; i++) {u = Math.min(u, peaks[i * 2]); v = Math.max(v, peaks[i * 2 + 1])} const f = Math.min(1, c.fi ? q / c.fi : 1, c.fo ? (c.len - q) / c.fo : 1) * loud, up = Math.min(h * .46, v * f), dn = Math.min(h * .46, -u * f); g.fillRect(x, h / 2 - up - 1, 1, up + dn + 2)}}
        if (on) {g.strokeStyle = "#fff4dc"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10)} p.mesh.material.map.needsUpdate = true
    }
    piece(id, c, o, held = false) {
        let p = this.pieces.get(id); if (!p) {const parent = id[0] === "~" ? this.pieces.get(id.slice(1)) : null, m = new T.Mesh(new T.PlaneGeometry(1, 1, 18, 1), new T.MeshBasicMaterial({transparent: true, side: T.DoubleSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false})); m.frustumCulled = false; this.group.add(m); p = {mesh: m, key: "", at: parent && this.drag?.c && (this.push || !this.drag.copy) && this.drag.p < this.drag.c.at ? c.at - this.drag.c.len : c.at, y: 0, z: 0, vy: 0, curl: 0, held}; this.pieces.set(id, p)} p.held = held; p.live = true; this.face(p, c, o); return p
    }
    lay(p, c, at, y, z, tilt, curl) {
        // a hair's breadth is left either side, so that a cut can be seen; the part outside the window is trimmed off
        const M = p.mesh, gap = .0028, lo = p.held ? p.lo : Math.max(p.lo, this.left - at), hi = p.held ? p.hi : Math.min(p.hi, this.left + this.span - at); M.visible = hi - lo > .001; if (!M.visible) {return}
        const x0 = this.x(at + lo) + (lo < .001 ? gap : 0), x1 = this.x(at + hi) - (hi > c.len - .001 ? gap : 0), P = M.geometry.attributes.position, U = M.geometry.attributes.uv, u0 = (lo - p.lo) / (p.hi - p.lo), u1 = (hi - p.lo) / (p.hi - p.lo), wide = x1 - x0
        for (let i = 0; i <= 18; i++) {const u = i / 18, bend = curl * (4 * (u - .5) ** 2) * Math.min(.09, wide * .22); for (let k = 0; k < 2; k++) {const n = i + k * 19; P.setXYZ(n, (u - .5) * wide, (k ? -.5 : .5) * H - bend * .9, bend); U.setX(n, u0 + (u1 - u0) * u)}} P.needsUpdate = U.needsUpdate = true
        M.position.set((x0 + x1) / 2, y, z); M.rotation.z = tilt; M.renderOrder = p.held ? 42 : 34; M.material.opacity = p.held && p.fade ? .55 : 1
    }
    show(dt, playing) {
        this.group.visible = this.on; if (!this.on) {return} if (this.app.selectedId && this.app.selectedId !== this.id && !this.drag) {this.pick(this.app.selectedId)} const o = this.o; if (!o) {return}
        this.hang(); const now = this.app.now(), d = this.drag, ease = 1 - Math.exp(-dt * 16)
        if (playing && !d && (now < this.left || now > this.left + this.span * .92) && this.span < this.app.seconds) {this.goal = Math.max(0, now - this.span * .08)} if (this.goal !== null) {this.left += (this.goal - this.left) * ease; if (Math.abs(this.goal - this.left) < this.span * .002) {this.left = this.goal; this.goal = null}}
        // carrying past the edge runs the tape along
        if (d?.kind === "carry" && !d.away && Math.abs(d.x) > W / 2 - .06) {this.left = clamp(this.left + Math.sign(d.x) * this.span * dt * .7, 0, Math.max(0, this.app.seconds - this.span * .4)); this.view = this.plan(d, d.free)}
        for (const p of this.pieces.values()) {p.live = false}
        for (const c of this.view ?? o.clips) {
            const old = this.pieces.get(c.id); if (!old && (end(c) < this.left - this.span || c.at > this.left + this.span * 2)) {continue} const p = this.piece(c.id, c, o); p.at += (c.at - p.at) * ease; if (Math.abs(c.at - p.at) < this.span * 5e-4) {p.at = c.at}
            // it comes down onto the tape like something with weight
            p.vy += (-p.y * 420 - p.vy * 26) * dt; p.y += p.vy * dt; p.z += -p.z * ease; p.curl += -p.curl * ease; if (Math.abs(p.y) < 3e-4 && Math.abs(p.vy) < .01) {p.y = p.vy = 0} this.lay(p, c, p.at, p.y, p.z, 0, p.curl)
        }
        if (d?.kind === "carry") {const p = this.piece("held", {...d.c, id: "held"}, o, true), lift = d.away ? 0 : .055; p.y += (d.y - d.y0 + lift - p.y) * Math.min(1, ease * 1.6); p.z = d.z ?? 0; p.curl += (1 - p.curl) * ease; p.fade = d.away && !d.copy; const at = this.t(d.x) - d.grab; this.lay(p, d.c, at, p.y, .02 + p.z, clamp((at - (p.was ?? at)) / this.span * 6, -.16, .16), p.curl); p.was = (p.was ?? at) + (at - (p.was ?? at)) * ease}
        for (const [id, p] of this.pieces) {if (!p.live) {this.drop(p); this.pieces.delete(id)}}
        this.joints(o); this.drawRuler(); this.drawStrip(o); this.drawKeys()
        const u = this.x(now); this.head.visible = Math.abs(u) <= W / 2; this.head.position.set(u, 0, .002)
        const h = this.over, inside = h && !d && Math.abs(h[0]) < W / 2 && h[1] < H / 2 + RULE && h[1] > -H / 2, bt = d?.kind === "blade" ? this.snap(this.t((d.x + d.x0) / 2)) : inside ? this.snap(this.t(h[0]), this.loose) : null; this.blade.visible = bt !== null && Math.abs(this.x(bt)) <= W / 2; if (this.blade.visible) {this.blade.position.set(this.x(bt), 0, .003); this.blade.material.opacity = d ? 1 : .6}
        this.trail.visible = d?.kind === "blade" && Math.abs(d.y - d.y0) > .02; if (this.trail.visible) {const y0 = Math.max(d.y, -H / 2), dx = d.x - d.x0, dy = y0 - d.y0; this.trail.position.set((d.x + d.x0) / 2, (y0 + d.y0) / 2, .004); this.trail.scale.y = Math.hypot(dx, dy); this.trail.rotation.z = Math.atan2(-dx, dy)}
        this.slot.visible = d?.kind === "carry" && !d.away && d.p !== null; if (this.slot.visible) {this.slot.position.set(this.x(d.p), 0, .003)}
        const words = d?.kind === "carry" ? d.away ? d.copy ? "Let go to forget the copy" : "Let go to take it out" : `Let go: ${this.app.stamp(d.p)}` : bt !== null ? d ? "Down through the tape" : `${this.app.renderer.xr.isPresenting ? "Chop here" : "S cuts"}: ${this.app.stamp(bt)}` : ""
        if (words !== this.sayings) {this.sayings = words; const g = this.tag.userData.g; g.clearRect(0, 0, 420, 44); if (words) {g.font = `600 27px ${FONT}`; const w = g.measureText(words).width + 26; g.fillStyle = INK; g.beginPath(); g.roundRect(0, 1, w, 42, 8); g.fill(); g.fillStyle = "#15191b"; g.textAlign = "left"; g.fillText(words, 13, 32)} this.tag.material.map.needsUpdate = true}
        this.tag.visible = !!words; const tx = d?.kind === "carry" ? d.away ? d.x : this.x(d.p) : bt !== null ? this.x(bt) : 0; this.tag.position.set(clamp(tx, -W / 2, W / 2 - .3) + .21, H / 2 + RULE + .045, .01)
    }
    // splicing tape over every join that is not a natural one, and a glow where something has just been cut or glued
    joints(o) {
        const list = this.view ?? o.clips, spots = [], clock = performance.now(); if (!this.view) {for (const a of list) {const b = list.find(q => q !== a && Math.abs(q.at - end(a)) < .002); if (b && !(a.src === b.src && Math.abs(b.from - a.from - a.len) < .002) && this.pieces.get(a.id)?.y === 0 && this.pieces.get(b.id)?.y === 0) {spots.push({t: b.at, kind: "tape"})}}}
        this.flashes = this.flashes.filter(f => clock - f.at < 900); const all = [...spots.map(s => ({...s, glow: 0})), ...this.flashes.map(f => ({...f, glow: 1 - (clock - f.at) / 900}))].filter(s => Math.abs(this.x(s.t)) < W / 2); this.patches ??= []
        while (this.patches.length < all.length) {const s = new T.Shape(); s.moveTo(-.014, -.5); s.lineTo(.004, -.5); s.lineTo(.014, .5); s.lineTo(-.004, .5); const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false})); this.group.add(m); this.patches.push(m)}
        this.patches.forEach((m, i) => {const s = all[i]; m.visible = !!s; if (!s) {return} const g = s.glow, tape = s.kind === "tape"; m.position.set(this.x(s.t), 0, .003); m.renderOrder = tape ? 39 : 40; m.material.color.set(tape ? "#f7f3e6" : s.kind === "cut" ? "#ff6a55" : "#ffd873"); m.material.opacity = tape ? .82 : g * g; m.scale.set(tape ? 1 : .4 + (1 - g) * (s.kind === "cut" ? 1.5 : 5), H * (tape ? 1 : 1.04 + .15 * g), 1)})
    }
}
