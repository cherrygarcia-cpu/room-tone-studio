// Console only: the mixing board and the multitrack, nothing else. The camera sits back from the desk so every fader is in
// reach, and above it the session runs on a reel of two-inch tape: one lane per track, its waveform printed on the oxide,
// passing a head block in the middle that is now. Each lane's label has its mute, solo and gang switches, so a mix can be
// done on faders alone. K or the Console button goes in and out.
import {SEAT} from "./field.js"

const IPS = 60                                      // pixels of tape per second of song
const LANE_MAX = 24
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

export function installConsoleOnly(app) {
    const $ = id => document.getElementById(id)
    const style = document.createElement("style")
    style.textContent = `
#reelview{position:fixed;left:0;right:0;top:56px;height:min(36vh,330px);z-index:25;display:none;background:linear-gradient(#1a1d1f,#0e1011);border-bottom:2px solid #000;box-shadow:0 8px 30px #000a}
#reelview canvas{width:100%;height:100%;display:block;touch-action:none}
body.console #pane,body.console #list,body.console #hands,body.console #pad,body.console #airboard,body.console #rack{display:none!important}
body.console #reelview{display:block}
#consolebtn[aria-pressed=true]{outline:2px solid #ffc766;outline-offset:-2px}`
    document.head.append(style)
    const box = document.createElement("section"); box.id = "reelview"; box.setAttribute("aria-label", "The multitrack, on a reel of tape")
    const canvas = document.createElement("canvas"); box.append(canvas); document.body.append(box)
    const g = canvas.getContext("2d")
    const bar = $("bar"), btn = document.createElement("button"); btn.type = "button"; btn.id = "consolebtn"; btn.textContent = "Console"; btn.title = "K. Only the mixing board and the multitrack on tape"
    if (bar) {const tips = $("tipsbtn"); tips ? tips.before(btn) : bar.append(btn)}
    let on = false, was = null, hits = [], spinL = 0, spinR = 0, last = null, held = null
    const set = v => {
        if (v === on) {return}
        on = v; btn.ariaPressed = String(on); document.body.classList.toggle("console", on)
        if (on) {
            was = {view: app.view, look: {...app.look}, seat: app.seat?.clone?.(), fov: app.camera.fov}
            if (app.tracksOpen) {app.showTracks(false)} if (app.waves?.on) {app.showWaves(false)}
            app.setView("seat")
            // back from the desk and looking down at it, so all sixteen strips and the master are in view
            app.seat.set(SEAT[0] - .12, SEAT[1] + .16, SEAT[2] + .72); app.look = {yaw: 0, pitch: -.5}; app.camera.fov = Math.max(app.camera.fov, 66); app.camera.updateProjectionMatrix()
            app.say?.("Console only: the faders and the tape. Shift-click faders to gang them. K to come back.")
        } else if (was) {
            if (was.view !== app.view) {app.setView(was.view)} app.look = was.look; if (was.seat) {app.seat.copy(was.seat)} app.camera.fov = was.fov; app.camera.updateProjectionMatrix()
        }
        app.lay?.()
    }
    btn.onclick = () => set(!on)
    addEventListener("keydown", e => {
        if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.altKey) {return}
        if (e.code === "KeyK") {e.stopImmediatePropagation(); set(!on)}
    }, true)

    const size = () => {const dpr = Math.min(2, devicePixelRatio || 1), w = box.clientWidth, h = box.clientHeight; canvas.width = Math.max(1, w * dpr); canvas.height = Math.max(1, h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0)}
    new ResizeObserver(size).observe(box)

    const reel = (x, y, R, rPack, angle) => {
        g.fillStyle = "#2c1a10"; g.beginPath(); g.arc(x, y, rPack, 0, Math.PI * 2); g.fill()
        g.strokeStyle = "#4a2e1c"; g.lineWidth = .7; for (let r = R * .3; r < rPack; r += 2.5) {g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke()}
        g.save(); g.translate(x, y); g.rotate(angle)
        const m = g.createRadialGradient(-R * .3, -R * .3, 2, 0, 0, R); m.addColorStop(0, "#e2e6e8"); m.addColorStop(.6, "#9aa3a8"); m.addColorStop(1, "#5f686d")
        g.fillStyle = m; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2)
        for (let i = 0; i < 6; i++) {const a = i * Math.PI / 3; g.moveTo(Math.cos(a - .3) * R * .38, Math.sin(a - .3) * R * .38); g.arc(0, 0, R * .9, a - .3, a + .3); g.arc(0, 0, R * .38, a + .3, a - .3, true); g.closePath()}
        g.fill("evenodd")
        g.fillStyle = "#1d2022"; g.beginPath(); g.arc(0, 0, R * .22, 0, Math.PI * 2); g.fill()
        g.fillStyle = "#c9ced1"; for (let i = 0; i < 3; i++) {const a = i * Math.PI * 2 / 3; g.fillRect(Math.cos(a) * R * .12 - 2, Math.sin(a) * R * .12 - 2, 4, 4)}
        g.restore()
    }

    const draw = () => {
        requestAnimationFrame(draw)
        if (!on) {last = null; return}
        const w = box.clientWidth, h = box.clientHeight; if (!w) {return}
        const total = Math.max(app.seconds || 0, .1), t = Math.min(Math.max(app.now?.() ?? 0, 0), total), f = t / total
        const moved = last === null ? 0 : (t - last) * IPS; last = t
        g.clearRect(0, 0, w, h); hits = []
        const R = Math.min(h * .46, 150), cy = h / 2, lx = R + 14, rx = w - R - 14
        const packOf = share => Math.sqrt((R * .3) ** 2 + share * ((R * .92) ** 2 - (R * .3) ** 2)), rL = packOf(1 - f), rR = packOf(f)
        spinL += moved / Math.max(rL, 1); spinR += moved / Math.max(rR, 1)
        // the tape: as wide as there are tracks, between the reels
        const list = app.scene.objects.slice(0, LANE_MAX), n = Math.max(1, list.length), x0 = lx + R + 22, x1 = rx - R - 22, top = 20, bottom = h - 26, lane = (bottom - top) / n, head = (x0 + x1) / 2
        g.fillStyle = "#3b2314"; g.fillRect(x0, top, x1 - x0, bottom - top)
        const sheen = g.createLinearGradient(0, top, 0, bottom); sheen.addColorStop(0, "rgba(255,255,255,.06)"); sheen.addColorStop(.5, "rgba(0,0,0,0)"); sheen.addColorStop(1, "rgba(255,255,255,.04)"); g.fillStyle = sheen; g.fillRect(x0, top, x1 - x0, bottom - top)
        g.save(); g.beginPath(); g.rect(x0, top, x1 - x0, bottom - top); g.clip()
        list.forEach((o, i) => {
            const y = top + i * lane, mid = y + lane / 2, heard = !o.mute && (!app.scene.objects.some(q => q.solo) || o.solo)
            g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y + lane); g.lineTo(x1, y + lane); g.stroke()
            // each clip printed on its lane, earlier to the right of the head: the tape runs left to right
            for (const c of o.clips ?? []) {
                const wave = app.sound?.tracks?.get?.(c.src), a = head + (t - c.at - c.len) * IPS, b = head + (t - c.at) * IPS
                if (b < x0 || a > x1) {continue}
                g.fillStyle = (o.color || "#d9d4c5") + (heard ? "40" : "18"); g.fillRect(Math.max(a, x0), y + 2, Math.min(b, x1) - Math.max(a, x0), lane - 4)
                const peaks = wave?.peaks?.wide; if (!peaks) {continue}
                const loud = Math.pow(10, (c.gain ?? 0) / 20) / 32768 * (lane / 2 - 3) * 1.3; g.fillStyle = heard ? (o.color || "#e8e2d2") : "#6b5a4a"
                for (let x = Math.max(a, x0) | 0; x < Math.min(b, x1); x += 2) {
                    const s = c.from + (b - x) / IPS, k = Math.floor(s * 48000 / 2048); if (k < 0 || k * 2 + 1 >= peaks.length) {continue}
                    const lo = peaks[k * 2] * loud, hi = peaks[k * 2 + 1] * loud; g.fillRect(x, mid - hi, 2, Math.max(1, hi - lo))
                }
            }
        })
        // grease-pencil marks each 10 seconds, written along the top edge
        g.fillStyle = "#f3ead6"; g.font = "italic 600 11px 'Barlow Semi Condensed', system-ui"; g.textAlign = "center"
        for (let s = Math.max(0, Math.floor((t - (head - x0) / IPS) / 10) * 10); s <= Math.min(total, t + (x1 - head) / IPS); s += 10) {const x = head + (t - s) * IPS; g.fillRect(x, top, 1.5, 6); g.fillText(clock(s), x, top + 17)}
        g.restore()
        // the head block, which is now
        const hb = g.createLinearGradient(head - 14, 0, head + 14, 0); hb.addColorStop(0, "#6d767b"); hb.addColorStop(.5, "#eef1f2"); hb.addColorStop(1, "#6d767b")
        g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(head - 16, top - 10, 32, bottom - top + 20); g.fillStyle = hb; g.fillRect(head - 10, top - 8, 20, bottom - top + 16)
        g.fillStyle = "#111"; g.fillRect(head - .75, top - 6, 1.5, bottom - top + 12)
        g.fillStyle = app.isPlaying ? "#ff5a4a" : "#c8372d"; g.beginPath(); g.arc(head, top - 12, 3, 0, Math.PI * 2); g.fill()
        // the reels and the tape running onto them
        g.strokeStyle = "#3b2314"; g.lineWidth = bottom - top; g.lineCap = "butt"
        g.beginPath(); g.moveTo(lx, cy); g.lineTo(x0, cy); g.stroke(); g.beginPath(); g.moveTo(x1, cy); g.lineTo(rx, cy); g.stroke()
        reel(lx, cy, R, rL, -spinL); reel(rx, cy, R, rR, -spinR)
        // lane labels on the left of the tape: name, mute, solo, gang
        list.forEach((o, i) => {
            const y = top + i * lane, lh = Math.min(lane - 2, 22), ly = y + (lane - lh) / 2, lx0 = x0 + 6
            g.fillStyle = "rgba(14,16,17,.86)"; g.beginPath(); g.roundRect(lx0, ly, 190, lh, 4); g.fill()
            g.fillStyle = o.color || "#d9d4c5"; g.fillRect(lx0, ly, 4, lh)
            g.fillStyle = o.id === app.selectedId ? "#ffd9a0" : "#ece6d4"; g.font = `600 ${Math.max(9, Math.min(13, lh - 7))}px 'Barlow Semi Condensed', system-ui`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(o.name.slice(0, 18), lx0 + 9, ly + lh / 2)
            hits.push({x: lx0, y: ly, w: 110, h: lh, run: () => app.select(o.id)})
            ;[["M", "mute", "#ff5a3c"], ["S", "solo", "#ffd23c"], ["G", "ganged", "#ffc766"]].forEach(([k, key, col], j) => {
                const bx = lx0 + 116 + j * 24, lit = !!o[key]
                g.fillStyle = lit ? col : "#2a3034"; g.beginPath(); g.roundRect(bx, ly + 2, 21, lh - 4, 3); g.fill()
                g.fillStyle = lit ? "#111" : "#c3cdcd"; g.textAlign = "center"; g.fillText(k, bx + 10.5, ly + lh / 2)
                hits.push({x: bx, y: ly, w: 21, h: lh, run: () => {app.mark?.(); if (key === "ganged") {o.ganged = !o.ganged} else {app.flip(o, key)} app.touch()}})
            })
        })
        g.textBaseline = "alphabetic"
        g.fillStyle = "#c3cdcd"; g.font = "600 11px 'Barlow Semi Condensed', system-ui"; g.textAlign = "center"
        g.fillText(`${clock(t)} / ${clock(total)}  ·  drag the tape to move through the song  ·  K to leave`, w / 2, h - 8)
    }
    requestAnimationFrame(draw)

    canvas.addEventListener("pointerdown", e => {
        const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
        const hit = hits.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (hit) {hit.run(); return}
        canvas.setPointerCapture(e.pointerId); held = {x: e.clientX, t: app.now()}; app.scrubbing = true
    })
    canvas.addEventListener("pointermove", e => {if (held) {const total = app.seconds || 0; app.seek(Math.min(Math.max(held.t + (e.clientX - held.x) / IPS, 0), total))}})
    const up = () => {held = null; app.scrubbing = false}; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up)
    canvas.addEventListener("wheel", e => {e.preventDefault(); app.seek(Math.min(Math.max(app.now() - (e.deltaY + e.deltaX) / IPS, 0), app.seconds || 0))}, {passive: false})
    return {set, get on() {return on}}
}
