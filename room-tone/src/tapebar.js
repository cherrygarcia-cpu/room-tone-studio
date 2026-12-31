// The song bar as a strip of tape between two reels. Standing, it shows the whole song from start (left) to end (right)
// with the head where you are: click anywhere to go there. Ctrl or Cmd and the wheel zoom in round the pointer, a sideways
// scroll then moves along, a double-click shows the whole song again. Click and drag, and it turns into running tape: the
// head stays put and the tape rocks past it under your hand, as you would rock reels to find an edit. The range input stays
// underneath for the keyboard and screen readers.
const IPS = 22                                                  // pixels of tape per second of song
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

export function installTapeBar(app) {
    const scrub = document.getElementById("scrub"); if (!scrub) {return null}
    const wrap = document.createElement("div"); wrap.id = "tapebar"; wrap.title = "The song on tape. Drag the tape to move through the song."
    const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true")
    scrub.before(wrap); wrap.append(canvas, scrub)
    const style = document.createElement("style")
    style.textContent = `#tapebar{flex:1;position:relative;height:60px;min-width:200px;cursor:grab;touch-action:none}#tapebar.held{cursor:grabbing}
#tapebar canvas{position:absolute;inset:0;width:100%;height:100%}
#tapebar #scrub{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;margin:0}
#tapebar:has(#scrub:focus-visible){outline:2px solid var(--lamp,#ffd9a0);outline-offset:2px;border-radius:8px}`
    document.head.append(style)
    const g = canvas.getContext("2d")
    let w = 0, h = 0, dpr = 1, last = null, spinL = 0, spinR = 0, spinC = 0, held = null, view = null
    // what the standing bar shows: the whole song, or a stretch of it when zoomed in
    const span = total => {if (!view) {return [0, total]} const len = Math.min(total, Math.max(1, view[1] - view[0])), a = Math.min(Math.max(0, view[0]), Math.max(0, total - len)); return [a, a + len]}
    const geom = () => {const R = h / 2 - 1; return {x0: R + 1 + R + 4, x1: w - R - 1 - R - 4}}
    const timeAt = x => {const total = app.seconds || 0, [a, b] = span(total), {x0, x1} = geom(); return Math.min(Math.max(a + (x - x0) / Math.max(1, x1 - x0) * (b - a), 0), total)}
    const size = () => {dpr = Math.min(2, devicePixelRatio || 1); w = wrap.clientWidth; h = wrap.clientHeight; canvas.width = Math.max(1, w * dpr); canvas.height = Math.max(1, h * dpr)}
    new ResizeObserver(size).observe(wrap); size()

    const reel = (x, y, rHub, rPack, angle, played) => {
        // the oxide pack
        g.fillStyle = "#3b2417"; g.beginPath(); g.arc(x, y, rPack, 0, Math.PI * 2); g.fill()
        g.strokeStyle = "#5a3a26"; g.lineWidth = .6
        for (let r = rHub + 2; r < rPack; r += 2.2) {g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke()}
        // the flange: brushed metal with three windows, so you can see the pack through it
        const R = h / 2 - 1
        g.save(); g.translate(x, y); g.rotate(angle)
        const metal = g.createRadialGradient(-R * .3, -R * .3, 1, 0, 0, R); metal.addColorStop(0, "#d9dde0"); metal.addColorStop(.6, "#9aa3a8"); metal.addColorStop(1, "#6d767b")
        g.fillStyle = metal; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2)
        for (let i = 0; i < 3; i++) {const a = i * Math.PI * 2 / 3; g.moveTo(Math.cos(a - .78) * (rHub + 2), Math.sin(a - .78) * (rHub + 2)); g.arc(0, 0, R - 3, a - .78, a + .78); g.arc(0, 0, rHub + 2, a + .78, a - .78, true); g.closePath()}
        g.fill("evenodd")
        g.strokeStyle = "#00000055"; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, R - .5, 0, Math.PI * 2); g.stroke()
        // hub with its three drive dogs
        g.fillStyle = "#2a2e31"; g.beginPath(); g.arc(0, 0, rHub, 0, Math.PI * 2); g.fill()
        g.fillStyle = "#c9ced1"; for (let i = 0; i < 3; i++) {const a = i * Math.PI * 2 / 3; g.fillRect(Math.cos(a) * rHub * .55 - 1.2, Math.sin(a) * rHub * .55 - 1.2, 2.4, 2.4)}
        g.restore()
        void played
    }

    const draw = () => {
        requestAnimationFrame(draw)
        if (!w || !h) {return}
        const total = Math.max(app.seconds || 0, .1), t = Math.min(Math.max(app.now?.() ?? 0, 0), total), f = t / total
        const moved = last === null ? 0 : (t - last) * IPS; last = t
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
        const R = h / 2 - 1, rHub = R * .32, cy = h / 2, lx = R + 1, rx = w - R - 1
        // tape packs: area is conserved, so the radius follows the square root
        const pack = share => Math.sqrt(rHub * rHub + share * ((R - 3) ** 2 - rHub * rHub))
        const rL = pack(1 - f), rR = pack(f)
        spinL += moved / Math.max(rL, 1); spinR += moved / Math.max(rR, 1); spinC += moved / 3
        // the tape path: off the bottom of the left pack, along the deck, onto the bottom of the right pack
        const ty = h - 11, tapeH = 10, headX = w / 2, x0 = lx + R + 4, x1 = rx - R - 4
        g.fillStyle = "#1a2429"; g.fillRect(x0 - 2, ty - tapeH / 2 - 3, x1 - x0 + 4, tapeH + 6)
        g.fillStyle = "#4a2c1b"
        g.beginPath(); g.moveTo(lx, cy + rL); g.lineTo(x0, ty - tapeH / 2); g.lineTo(x0, ty + tapeH / 2); g.lineTo(lx + 2, cy + rL + 1.5); g.fill()
        g.beginPath(); g.moveTo(rx, cy + rR); g.lineTo(x1, ty - tapeH / 2); g.lineTo(x1, ty + tapeH / 2); g.lineTo(rx - 2, cy + rR + 1.5); g.fill()
        const tape = g.createLinearGradient(0, ty - tapeH / 2, 0, ty + tapeH / 2); tape.addColorStop(0, "#6b4128"); tape.addColorStop(.5, "#5a3520"); tape.addColorStop(1, "#40251a")
        g.fillStyle = tape; g.fillRect(x0, ty - tapeH / 2, x1 - x0, tapeH)
        const running = !!held?.dragging
        if (!running) {standing(t, total, x0, x1, ty, tapeH); reel(lx, cy, rHub, rL, -spinL, 1 - f); reel(rx, cy, rHub, rR, -spinR, f); return}
        // marks on the tape, written in grease pencil: every 15 seconds a tick, every minute its time. The tape moves left
        // to right, so what is to the left of the head is still to come.
        g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, h); g.clip()
        g.strokeStyle = "#f3ead6cc"; g.fillStyle = "#f3ead6"; g.lineWidth = 1.6; g.font = "italic 600 11px 'Barlow Semi Condensed', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "bottom"
        const from = Math.max(0, Math.floor((t - (headX - x0) / IPS) / 15) * 15), to = Math.min(total, t + (x1 - headX) / IPS)
        for (let s = from; s <= to + 15; s += 15) {
            if (s > total) {break}
            const x = headX + (t - s) * IPS
            g.beginPath(); g.moveTo(x, ty - tapeH / 2 + 1); g.lineTo(x + 1.5, ty + tapeH / 2 - 1); g.stroke()
            if (s % 60 === 0) {g.fillText(clock(s), x, ty - tapeH / 2 - 2)}
        }
        // leader tape before the start and after the end: white, as real reels have
        g.fillStyle = "#e8e2d2"; const sx = headX + t * IPS, ex = headX - (total - t) * IPS
        if (sx < x1) {g.fillRect(sx, ty - tapeH / 2, x1 - sx, tapeH)} if (ex > x0) {g.fillRect(x0, ty - tapeH / 2, ex - x0, tapeH)}
        g.restore()
        // guide posts, the head block (now), and the capstan with its pinch roller
        const post = x => {g.fillStyle = "#b9c0c4"; g.beginPath(); g.arc(x, ty, 3.2, 0, Math.PI * 2); g.fill(); g.fillStyle = "#6d767b"; g.beginPath(); g.arc(x, ty, 1.2, 0, Math.PI * 2); g.fill()}
        post(x0 + 3); post(x1 - 3)
        const head = g.createLinearGradient(headX - 7, 0, headX + 7, 0); head.addColorStop(0, "#80898e"); head.addColorStop(.5, "#eef1f2"); head.addColorStop(1, "#80898e")
        g.fillStyle = "#0d1113"; g.fillRect(headX - 11, ty - tapeH / 2 - 12, 22, 10)
        g.fillStyle = head; g.beginPath(); g.roundRect(headX - 7, ty - tapeH / 2 - 9, 14, 9 + 1, [6, 6, 1, 1]); g.fill()
        g.fillStyle = "#111"; g.fillRect(headX - .5, ty - tapeH / 2 - 7, 1, 7)
        g.fillStyle = app.isPlaying ? "#ff5a4a" : "#c8372d"; g.beginPath(); g.arc(headX, ty - tapeH / 2 - 15, 2.2, 0, Math.PI * 2); g.fill()
        const cx = headX + 26
        g.fillStyle = "#c9ced1"; g.beginPath(); g.arc(cx, ty, 2.4, 0, Math.PI * 2); g.fill()
        g.save(); g.translate(cx, ty + 7.5); g.rotate(-spinC); g.fillStyle = "#151719"; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#3b4044"; g.lineWidth = 1; g.beginPath(); g.moveTo(-4, 0); g.lineTo(4, 0); g.stroke(); g.restore()
        reel(lx, cy, rHub, rL, -spinL, 1 - f); reel(rx, cy, rHub, rR, -spinR, f)
        // what is left on each reel, so the reels can be read as a clock
        g.fillStyle = "#ece6d4cc"; g.font = "600 10px 'Barlow Semi Condensed', system-ui, sans-serif"; g.textBaseline = "top"
        g.textAlign = "left"; g.fillText(`${clock(t)} played`, headX + 18, 3)
        g.textAlign = "right"; g.fillText(`${clock(total - t)} to come`, headX - 18, 3)
    }
    // the standing bar: the whole song (or the zoomed stretch) left to right, played tape a shade darker, the head at now
    const standing = (t, total, x0, x1, ty, tapeH) => {
        let [a, b] = span(total)
        if (view && app.isPlaying && (t < a || t > b)) {const len = b - a; view = [t - len * .1, t + len * .9]; [a, b] = span(total)}
        const X = s => x0 + (s - a) / Math.max(1e-6, b - a) * (x1 - x0)
        g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, h); g.clip()
        const px = X(t); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x0, ty - tapeH / 2, Math.max(0, px - x0), tapeH)
        const loop = app.scene?.loop; if (loop) {g.fillStyle = app.sound?.loop ? "rgba(127,224,255,.35)" : "rgba(127,224,255,.14)"; g.fillRect(X(loop[0]), ty - tapeH / 2, X(loop[1]) - X(loop[0]), tapeH)}
        const per = (x1 - x0) / Math.max(1e-6, b - a), step = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find(q => q * per >= 34) ?? 600, label = [5, 10, 15, 30, 60, 120, 300, 600, 1200].find(q => q >= step && q * per >= 70) ?? 1200
        g.strokeStyle = "#f3ead6cc"; g.fillStyle = "#f3ead6"; g.lineWidth = 1.4; g.font = "italic 600 11px 'Barlow Semi Condensed', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "bottom"
        for (let s0 = Math.ceil(a / step) * step; s0 <= b; s0 += step) {const x = X(s0); g.beginPath(); g.moveTo(x, ty - tapeH / 2 + 1); g.lineTo(x + 1.2, ty + tapeH / 2 - 1); g.stroke(); if (s0 % label === 0) {g.fillText(clock(s0), x, ty - tapeH / 2 - 2)}}
        g.restore()
        // the head, standing where the song is now
        if (px >= x0 - 1 && px <= x1 + 1) {
            const head = g.createLinearGradient(px - 7, 0, px + 7, 0); head.addColorStop(0, "#80898e"); head.addColorStop(.5, "#eef1f2"); head.addColorStop(1, "#80898e")
            g.fillStyle = head; g.beginPath(); g.roundRect(px - 6, ty - tapeH / 2 - 9, 12, 10, [5, 5, 1, 1]); g.fill()
            g.fillStyle = app.isPlaying ? "#ff5a4a" : "#c8372d"; g.fillRect(px - 1, ty - tapeH / 2 - 1, 2, tapeH + 2)
        }
        g.fillStyle = "#ece6d4cc"; g.font = "600 10px 'Barlow Semi Condensed', system-ui, sans-serif"; g.textBaseline = "top"; g.textAlign = "left"; g.fillText(view ? `${clock(a)} to ${clock(b)}  ·  double-click for the whole song` : `${clock(t)} of ${clock(total)}  ·  click to go there, drag to rock the tape`, x0, 3)
    }
    requestAnimationFrame(draw)

    // rock the tape by hand
    const seekBy = dx => {const total = app.seconds || 0; if (!total) {return} const t = Math.min(Math.max((held?.t ?? app.now()) + dx / IPS, 0), total); app.seek(t); scrub.value = t / total * 1000}
    wrap.addEventListener("pointerdown", e => {
        if (e.button !== 0) {return}
        e.preventDefault(); wrap.setPointerCapture(e.pointerId); wrap.classList.add("held")
        // a click goes to that point; on a reel, to the start or the end
        const r = wrap.getBoundingClientRect(), x = e.clientX - r.left, to = x < h ? 0 : x > w - h ? app.seconds : timeAt(x)
        app.seek(to); scrub.value = to / Math.max(.1, app.seconds) * 1000; held = {x: e.clientX, t: to, dragging: false}
    })
    wrap.addEventListener("pointermove", e => {
        if (!held) {return}
        // dragging turns the bar into running tape that rocks past the head
        if (!held.dragging && Math.abs(e.clientX - held.x) > 4) {held.dragging = true; held.x = e.clientX; held.t = app.now(); app.scrubbing = true}
        if (held.dragging) {seekBy(e.clientX - held.x)}
    })
    const let_go = () => {if (held) {const was = held.dragging; held = null; wrap.classList.remove("held"); if (was) {app.scrubbing = false}}}
    wrap.addEventListener("pointerup", let_go); wrap.addEventListener("pointercancel", let_go)
    wrap.addEventListener("dblclick", () => {view = null})
    // two fingers on the bar pinch it in and out, round the middle of them
    const fingers = new Map(); let pinch = null
    wrap.addEventListener("pointerdown", e => {if (e.pointerType !== "touch") {return} fingers.set(e.pointerId, e.clientX); if (fingers.size === 2) {const [a, b] = [...fingers.values()], total = app.seconds || 0, r = wrap.getBoundingClientRect(); held = null; app.scrubbing = false; pinch = {gap: Math.max(20, Math.abs(a - b)), span: span(total), at: timeAt((a + b) / 2 - r.left)}}}, true)
    wrap.addEventListener("pointermove", e => {if (!fingers.has(e.pointerId)) {return} fingers.set(e.pointerId, e.clientX); if (pinch && fingers.size === 2) {const [a, b] = [...fingers.values()], total = app.seconds || 0, [s0, s1] = pinch.span, len = Math.min(total, Math.max(1, (s1 - s0) * pinch.gap / Math.max(20, Math.abs(a - b)))), k = (pinch.at - s0) / Math.max(1e-6, s1 - s0); view = len >= total - 1e-3 ? null : [pinch.at - k * len, pinch.at - k * len + len]}}, true)
    const lift = e => {fingers.delete(e.pointerId); if (fingers.size < 2) {pinch = null}}; wrap.addEventListener("pointerup", lift, true); wrap.addEventListener("pointercancel", lift, true)
    // Ctrl or Cmd and the wheel zoom round the pointer; once zoomed, a sideways scroll moves along. An ordinary scroll does nothing here.
    wrap.addEventListener("wheel", e => {
        const total = app.seconds || 0; if (!total) {return}
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault(); const r = wrap.getBoundingClientRect(), at = timeAt(e.clientX - r.left), [a, b] = span(total), k = Math.exp(e.deltaY * .004), len = Math.min(total, Math.max(1, (b - a) * k))
            view = len >= total - 1e-3 ? null : [at - (at - a) / (b - a) * len, at - (at - a) / (b - a) * len + len]; return
        }
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (!d || !view) {return}
        e.preventDefault(); const [a, b] = span(total), by = d / Math.max(1, geom().x1 - geom().x0) * (b - a); view = [a + by, b + by]
    }, {passive: false})
    return {wrap}
}
