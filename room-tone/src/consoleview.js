// Console only: the mixing board and the multitrack, nothing else. The camera sits back from the desk so every fader is in
// reach, and above it the session runs on a reel of two-inch tape: one lane per track, its waveform printed on the oxide,
// passing a head block in the middle that is now. Each lane's label has its mute, solo and gang switches, so a mix can be
// done on faders alone. K or the Console button goes in and out.
import {SEAT} from "./field.js"

const IPS0 = 60                                     // pixels of tape per second of song
const LANE_MAX = 24
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

function reel(g, x, y, R, rPack, angle) {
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

// The tape machine drawn into any 2D canvas: on the screen over the desk, or on the machine standing in the headset.
// `st` keeps each machine's own reel spin, zoom and footer. Answers the places that can be pressed.
export function paint(app, g, w, h, st) {
    const total = Math.max(app.seconds || 0, .1), t = Math.min(Math.max(app.now?.() ?? 0, 0), total), f = t / total
    const IPS = st.ips ?? IPS0, moved = st.last == null ? 0 : (t - st.last) * IPS; st.last = t
    g.clearRect(0, 0, w, h); const hits = []
    const R = Math.min(h * .46, 150), cy = h / 2, lx = R + 14, rx = w - R - 14
    const packOf = share => Math.sqrt((R * .3) ** 2 + share * ((R * .92) ** 2 - (R * .3) ** 2)), rL = packOf(1 - f), rR = packOf(f)
    st.spinL = (st.spinL ?? 0) + moved / Math.max(rL, 1); st.spinR = (st.spinR ?? 0) + moved / Math.max(rR, 1)
    // the tape: as wide as there are tracks, between the reels
    const list = app.scene.objects.slice(0, LANE_MAX), n = Math.max(1, list.length), x0 = lx + R + 22, x1 = rx - R - 22, top = 20, bottom = h - (st.foot ?? 26), lane = (bottom - top) / n, head = (x0 + x1) / 2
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
    reel(g, lx, cy, R, rL, -st.spinL); reel(g, rx, cy, R, rR, -st.spinR)
    // lane labels on the left of the tape: name, mute, solo, gang
    list.forEach((o, i) => {
        const y = top + i * lane, lh = Math.min(lane - 2, 22), ly = y + (lane - lh) / 2, lx0 = x0 + 6
        g.fillStyle = "rgba(14,16,17,.86)"; g.beginPath(); g.roundRect(lx0, ly, 190, lh, 4); g.fill()
        g.fillStyle = o.color || "#d9d4c5"; g.fillRect(lx0, ly, 4, lh)
        g.fillStyle = o.id === app.selectedId ? "#ffd9a0" : "#ece6d4"; g.font = `600 ${Math.max(9, Math.min(13, lh - 7))}px 'Barlow Semi Condensed', system-ui`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(o.name.slice(0, 18), lx0 + 9, ly + lh / 2)
        hits.push({x: lx0, y: ly, w: 110, h: lh, run: () => app.select(o.id), o})
        ;[["M", "mute", "#ff5a3c"], ["S", "solo", "#ffd23c"], ["G", "ganged", "#ffc766"]].forEach(([k, key, col], j) => {
            const bx = lx0 + 116 + j * 24, lit = !!o[key]
            g.fillStyle = lit ? col : "#2a3034"; g.beginPath(); g.roundRect(bx, ly + 2, 21, lh - 4, 3); g.fill()
            g.fillStyle = lit ? "#111" : "#c3cdcd"; g.textAlign = "center"; g.fillText(k, bx + 10.5, ly + lh / 2)
            hits.push({x: bx, y: ly, w: 21, h: lh, run: () => {app.mark?.(); if (key === "ganged") {o.ganged = !o.ganged} else {app.flip(o, key)} app.touch()}})
        })
    })
    g.textBaseline = "alphabetic"
    g.fillStyle = "#c3cdcd"; g.font = "600 11px 'Barlow Semi Condensed', system-ui"; g.textAlign = "center"
    g.fillText(st.say ?? `${clock(t)} / ${clock(total)}  ·  drag the tape to move through the song  ·  K to leave`, w / 2, h - 8)
    if (st.glow) {g.fillStyle = "rgba(255,199,102,.35)"; g.fillRect(head - 16, top - 10, 32, bottom - top + 20)}
    return hits
}

export function installConsoleOnly(app) {
    const $ = id => document.getElementById(id)
    const style = document.createElement("style")
    style.textContent = `
#reelview{position:fixed;left:0;right:0;top:56px;height:min(36vh,330px);z-index:25;display:none;background:linear-gradient(#1a1d1f,#0e1011);border-bottom:2px solid #000;box-shadow:0 8px 30px #000a}
#reelview canvas{width:100%;height:100%;display:block;touch-action:none}
body.console:not(.paneopen) #pane,body.console #list,body.console #hands,body.console #pad,body.console #airboard,body.console:not(.rackopen) #rack{display:none!important}
body.console #bar [data-m],body.console #dust,body.console #viewbtn,body.console #walkonly,body.console #steer,body.console #tapebtn{display:none!important}
#consolebar{display:none;gap:6px;align-items:center;flex-wrap:nowrap;overflow-x:auto}
body.console #consolebar{display:flex;position:fixed;top:56px;left:0;right:0;height:42px;padding:4px 12px;background:#121618;border-bottom:1px solid #000;z-index:27}
#consolebar button{padding:4px 10px;font-size:13px;white-space:nowrap}
body.console #reelview{top:98px}
#consolebar .lab{font:700 12px 'Barlow Semi Condensed',system-ui;color:#ffc766;letter-spacing:.08em;margin-right:4px}
#consolebar button[aria-pressed=true]{background:#ffc766;color:#111}
#consolebar .rec[aria-pressed=true]{background:#e2452f;color:#fff}
body.console #reelview{display:block}
body.console.tapehidden #reelview{display:none}
#reelctl{position:absolute;top:6px;right:10px;display:flex;gap:6px;z-index:2}
#reelctl button{padding:3px 10px;font-size:12px}
body:not(.tapehidden) #tapeback,body:not(.console) #tapeback{display:none!important}
body.console.paneopen #reelview{right:350px}
body.console.tapehidden #tapeback{display:inline-flex}
#consolebtn[aria-pressed=true]{outline:2px solid #ffc766;outline-offset:-2px}`
    document.head.append(style)
    const box = document.createElement("section"); box.id = "reelview"; box.setAttribute("aria-label", "The multitrack, on a reel of tape")
    const canvas = document.createElement("canvas"); box.append(canvas); document.body.append(box)
    // the room switch (on, its backdrop alone, or darkness: only the desk and the tape stay) and putting the tape away
    const ctl = document.createElement("div"); ctl.id = "reelctl"
    const roomBtn = document.createElement("button"); roomBtn.type = "button"; roomBtn.textContent = "Room: on"; roomBtn.title = "Show the room, only its backdrop, or darkness. The desk and the tape stay."
    const hideBtn = document.createElement("button"); hideBtn.type = "button"; hideBtn.textContent = "Put the tape away"; hideBtn.title = "Hide the tape machine. The Tape button brings it back."
    const back = document.createElement("button"); back.type = "button"; back.id = "tapeback"; back.textContent = "Show the tape machine"; back.title = "Bring the tape machine back"
    ctl.append(roomBtn, hideBtn)
    const showTape = v => {tapeHidden = !v; document.body.classList.toggle("tapehidden", tapeHidden)}
    hideBtn.onclick = () => showTape(false); back.onclick = () => showTape(true)
    roomBtn.onclick = () => {app.deck?.nextMode(); roomBtn.textContent = {room: "Room: on", backdrop: "Room: backdrop", dark: "Room: dark"}[app.deck?.mode ?? "room"]}
    const g = canvas.getContext("2d")
    const bar = $("bar"), btn = document.createElement("button"); btn.type = "button"; btn.id = "consolebtn"; btn.textContent = "Console"; btn.title = "K. Only the mixing board and the multitrack on tape"
    if (bar) {const tips = $("tipsbtn"); tips ? tips.before(btn) : bar.append(btn); btn.after(back)}
    // ---- Console only has its own tools: the things a mix on faders needs, and nothing else
    const tools = document.createElement("div"); tools.id = "consolebar"; tools.setAttribute("role", "toolbar"); tools.setAttribute("aria-label", "Console")
    const lab = document.createElement("span"); lab.className = "lab"; lab.textContent = "CONSOLE"; tools.append(lab)
    const tool = (text, tip, run, cls = "") => {const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.title = tip; b.dataset.tip = "con:" + text; if (cls) {b.className = cls} b.onclick = () => {run(b); paintTools()}; tools.append(b); return b}
    const objs = () => app.scene.objects
    const rec = tool("Record moves", "R. Off: fader moves are a ride and are not kept. On: every fader you move is recorded with the song.", () => app.arm(), "rec")
    const scrubTool = tool("Scrub sound: on", "On: pulling the tape plays the song at the speed you pull it, backwards too, as rocking a tape machine's reels. Off: pulling only moves the place in the song.", () => {app.scrubSound = app.scrubSound === false; app.say?.(app.scrubSound ? "Scrubbing is heard." : "Scrubbing is silent.")})
    tool("Effects", "The chosen track's effects: low cut, top cut, EQ, de-ess, limit, echo", () => {const o = app.selected ?? objs()[0]; if (!o) {return} app.consoleRack = null; rackShown(); app.select(o.id, true); document.body.classList.add("paneopen"); app.open?.("effects", false); app.paneStale = true; const pane = $("pane"); if (pane) {pane.hidden = false}})
    tool("Desk", "How the desk is built (solid state, Class A iron, straight wire), strip drive, tape on the whole mix, crosstalk, the thickness of the air, the guide floor and the glass", () => {app.consoleRack = null; rackShown(); document.body.classList.add("paneopen"); app.open?.("desk", false); const pane = $("pane"); if (pane) {pane.hidden = false}})
    tool("Rename", "Rename the chosen track (or double-click a name on the tape)", b => {const o = app.selected ?? objs()[0]; if (o) {const r = b.getBoundingClientRect(); app.renameAt(o, r.left, r.bottom + 20)}})
    tool("Mutes off", "Every track back in", () => app.quiet?.("mute", true))
    tool("Solos off", "Nothing soloed", () => app.quiet?.("solo", true))
    const gangBtn = tool("Gang all", "Gang every fader, so moving one moves them all. Press again to let them go. Shift-click one fader to gang just it.", () => {const any = objs().some(o => o.ganged); app.mark?.(); objs().forEach(o => {o.ganged = !any}); app.touch?.(true); app.say?.(any ? "No faders are ganged." : "Every fader is ganged: moving one moves them all.")})
    const stripBtn = tool("Strip", "The chosen track's channel strip: input, filters, EQ, dynamics, and where it goes", () => {app.consoleRack = app.consoleRack === "strip" ? null : "strip"; if (app.consoleRack && !app.selected && objs()[0]) {app.select(objs()[0].id, true)} rackShown()})
    const rigBtn = tool("Amps and pedals", "The chosen track's amps and pedals: the same gear as the desktop app's, in the order you chain them", () => {app.consoleRack = app.consoleRack === "rig" ? null : "rig"; if (app.consoleRack && !app.selected && objs()[0]) {app.select(objs()[0].id, true)} rackShown()})
    const busBtn = tool("Buses and master", "The buses' tape, the master section, K-14 and correlation", () => {app.consoleRack = app.consoleRack === "desk" ? null : "desk"; rackShown()})
    tool("Set every track to 0 VU", "Play a few seconds first. Trims every strip so its loud parts meet it at -18 dBFS.", () => app.rack?.stageAll())
    tool("Sort into buses", "Every track out through the bus that suits it", () => app.rack?.sortAll())
    const roomTool = tool("Room: on", "Show the room, only its backdrop, or darkness: only the desk and the tape stay", () => app.deck?.nextMode())
    const tapeTool = tool("Put the tape away", "Hide or show the tape machine", () => showTape(tapeHidden))
    const boardTool = tool("Board only", "Just the mixing board, close up, every fader in reach: no tape, no room. Press again to bring them back.", () => setBoardOnly(!boardOnly))
    tool("Close to the board", "Put me back at the board, every fader in sight", () => toBoard())
    tool("Leave", "K. Back to the whole room", () => set(false))
    const rackShown = () => {document.body.classList.toggle("rackopen", !!app.consoleRack); if (app.consoleRack) {document.body.classList.remove("paneopen")}}
    const paintTools = () => {
        rec.ariaPressed = String(!!app.armed); const any = objs().some(o => o.ganged); gangBtn.textContent = any ? "Let go of the gang" : "Gang all"
        stripBtn.ariaPressed = String(app.consoleRack === "strip"); rigBtn.ariaPressed = String(app.consoleRack === "rig"); busBtn.ariaPressed = String(app.consoleRack === "desk")
        const m = {room: "Room: on", backdrop: "Room: backdrop", dark: "Room: dark"}[app.deck?.mode ?? "room"]; roomTool.textContent = m; roomBtn.textContent = m
        tapeTool.textContent = tapeHidden ? "Bring the tape back" : "Put the tape away"
        boardTool.ariaPressed = String(boardOnly)
        scrubTool.textContent = app.scrubSound === false ? "Scrub sound: off" : "Scrub sound: on"; scrubTool.ariaPressed = String(app.scrubSound !== false)
    }
    setInterval(() => {if (on) {paintTools()}}, 400)
    if (bar) {btn.before(tools)}
    let on = false, was = null, hits = [], held = null, tapeHidden = false
    const screen = {}
    // You are put close to the board, where every fader is in reach and in sight; walk on from there. With the tape
    // above, the board sits under it; with the board alone it fills the view. In the headset you are moved to stand at it.
    let boardOnly = false, before = null
    const toBoard = () => {
        if (app.renderer?.xr?.isPresenting) {
            const head = new app.camera.position.constructor(); app.camera.getWorldPosition(head); app.rig.position.x += SEAT[0] - .03 - head.x; app.rig.position.z += SEAT[2] + .34 - head.z; return
        }
        const alone = boardOnly || tapeHidden
        app.seat.set(SEAT[0] - .03, SEAT[1] + .22, SEAT[2] + (alone ? .32 : .42)); app.look = {yaw: 0, pitch: -.8}; app.camera.fov = Math.max(app.camera.fov, alone ? 70 : 72); app.camera.updateProjectionMatrix()
    }
    const setBoardOnly = v => {
        if (v === boardOnly) {return} boardOnly = v
        if (v) {before = {tape: tapeHidden, room: app.deck?.mode ?? "room"}; showTape(false); app.consoleRack = null; document.body.classList.remove("rackopen", "paneopen"); app.deck?.setMode("backdrop"); app.say?.("Just the board. Press Board only again to bring the tape and the room back.")}
        else if (before) {showTape(!before.tape); app.deck?.setMode(before.room); before = null}
        toBoard()
    }
    const set = v => {
        if (v === on) {return}
        on = v; btn.ariaPressed = String(on); document.body.classList.toggle("console", on)
        if (on) {
            was = {view: app.view, look: {...app.look}, seat: app.seat?.clone?.(), fov: app.camera.fov}
            if (app.tracksOpen) {app.showTracks(false)} if (app.waves?.on) {app.showWaves(false)}
            app.setView("seat")
            // back from the desk and looking down at it, so all sixteen strips and the master are in view
            toBoard()
            app.say?.("Console only: the faders and the tape, and the console's own tools along the top. Fader moves are a ride unless Record moves is on. K to come back.")
        } else if (was) {
            if (app.deck && app.deck.mode !== "room") {app.deck.setMode("room"); roomBtn.textContent = "Room: on"}
            app.consoleRack = null; document.body.classList.remove("rackopen", "paneopen"); if (boardOnly) {boardOnly = false; before = null}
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


    const draw = () => {
        requestAnimationFrame(draw)
        if (!on || tapeHidden || app.renderer?.xr?.isPresenting) {screen.last = null; return}
        const w = box.clientWidth, h = box.clientHeight; if (!w) {return}
        hits = paint(app, g, w, h, screen)
    }
    requestAnimationFrame(draw)

    canvas.addEventListener("dblclick", e => {const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, hit = hits.find(q => q.o && x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (hit) {app.renameAt(hit.o, e.clientX, e.clientY)}})
    canvas.addEventListener("pointerdown", e => {
        const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
        const hit = hits.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (hit) {hit.run(); return}
        canvas.setPointerCapture(e.pointerId); held = {x: e.clientX, t: app.now()}; app.scrubbing = true
    })
    canvas.addEventListener("pointermove", e => {if (held) {const total = app.seconds || 0; app.seek(Math.min(Math.max(held.t + (e.clientX - held.x) / IPS0, 0), total))}})
    const up = () => {held = null; app.scrubbing = false}; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up)
    // only a sideways scroll (or Shift and the wheel) rolls the tape: an ordinary scroll that lands on it must not move the song
    canvas.addEventListener("wheel", e => {const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (!d) {return} e.preventDefault(); app.seek(Math.min(Math.max(app.now() - d / IPS0, 0), app.seconds || 0))}, {passive: false})
    return {set, toBoard, get on() {return on}}
}
