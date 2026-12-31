// The song bar as a strip of tape: it runs off the left reel, past a fixed head, through the capstan and pinch roller,
// onto the right reel. The head is now: tape left of it has yet to play, tape right of it has played. The reels empty and
// fill with the song. Drag the tape (or wheel over it) to rock it past the head, as you would rock reels by hand to find
// an edit. The range input stays underneath for the keyboard and screen readers.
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
    let w = 0, h = 0, dpr = 1, last = null, spinL = 0, spinR = 0, spinC = 0, held = null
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
    requestAnimationFrame(draw)

    // rock the tape by hand
    const seekBy = dx => {const total = app.seconds || 0; if (!total) {return} const t = Math.min(Math.max((held?.t ?? app.now()) + dx / IPS, 0), total); app.seek(t); scrub.value = t / total * 1000}
    wrap.addEventListener("pointerdown", e => {
        if (e.button !== 0) {return}
        e.preventDefault(); wrap.setPointerCapture(e.pointerId); wrap.classList.add("held"); app.scrubbing = true; held = {x: e.clientX, t: app.now()}
        // a click on a reel jumps: the left reel to the start, the right reel to the end
        const r = wrap.getBoundingClientRect(), x = e.clientX - r.left
        if (x < h) {held.t = 0; seekBy(0)} else if (x > w - h) {held.t = app.seconds; seekBy(0)}
    })
    wrap.addEventListener("pointermove", e => {if (held) {seekBy(e.clientX - held.x)}})
    const let_go = () => {if (held) {held = null; wrap.classList.remove("held"); app.scrubbing = false}}
    wrap.addEventListener("pointerup", let_go); wrap.addEventListener("pointercancel", let_go)
    wrap.addEventListener("wheel", e => {const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (!d) {return} e.preventDefault(); held = null; seekBy(-d * .6)}, {passive: false})
    return {wrap}
}
