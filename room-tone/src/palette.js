// The palette: everything that is making the chosen sound sound the way it does, listed by what it is in the room. Click
// a sound and it opens beside it: each effect laid on it, each part of the room working on it (the porthole and the
// blanket, the copies beside it, a board behind it, a cliff, a fan, a room it stands in, the way it moves, its specks),
// each with × to take it away and → to open its own controls. The Palette button (or L) switches it on and off. It is
// shaped like a painter's palette, with a dab of paint for each part on it; the + opens every effect that can go on one
// sound, sorted into trees (paladd.js).
import {EFFECTS} from "./advice.js"
import {unlayer, capture, apply, layer} from "./recipes.js"
import {specOf, STANDARD} from "./stdfx.js"
import {PROPS, inside, propPose} from "./field.js"
import {twins, double} from "./tricks.js"
import {split} from "./swarm.js"
import {addTree} from "./paladd.js"
import {GEAR} from "./amprig.js"
import {icon} from "./icons.js"

const KEY = "roomtone.palette"

export function installPalette(app) {
    const box = document.createElement("section"); box.id = "palette"; box.setAttribute("aria-label", "Palette: what is making this sound"); box.hidden = true
    document.body.append(box)
    const css = document.createElement("style"); css.textContent = `
#palette{position:fixed;left:12px;bottom:calc(var(--foot,130px) + 10px);z-index:29;width:340px;color:#2a1a0c;font:13px 'Barlow Semi Condensed',system-ui;
 background:radial-gradient(ellipse at 30% 25%,#e9c48f,#c98f52 70%,#a96f38);border-radius:56% 44% 48% 52% / 46% 54% 46% 54%;
 box-shadow:0 10px 28px #000b,inset 0 2px 0 #fff4,inset 0 -6px 14px #6a3d1655;padding:30px 30px 34px 58px}
#palette::before{content:"";position:absolute;left:16px;top:52%;width:30px;height:38px;border-radius:50%;background:#0c0f11;box-shadow:inset 0 3px 6px #000,0 0 0 3px #8a5a2c}
#palette .palin{max-height:44vh;overflow:auto;scrollbar-width:thin}
#palette .dabs{display:flex;gap:5px;flex-wrap:wrap;margin:2px 0 8px;min-height:20px}
#palette .dab{width:20px;height:16px;border-radius:48% 52% 60% 40%/55% 45% 55% 45%;box-shadow:inset -2px -2px 0 #0003,inset 2px 2px 0 #fff5;cursor:pointer;border:0;padding:0;min-height:0}
#palette button{background:#3a2412;color:#ffe9c4;border-radius:6px}
#palette .palrow{display:flex;align-items:center;gap:6px;padding:5px 0;border-top:1px solid #5a361a40}
#palette .palrow small{display:block;color:#5a3a1c;font-size:12px}
#palette .paladd{width:34px;height:34px;min-height:0;border-radius:50%;padding:0;font:700 24px/1 system-ui;background:#fff6e6;color:#2a1a0c;box-shadow:0 2px 0 #6a3d16,inset 0 -2px 0 #0002}
#palette .paladd[aria-expanded=true]{background:#ffd23c}
@media(max-width:760px){#palette{width:auto;right:8px;padding:22px 20px 26px 50px}}`
    document.head.append(css)
    const DAB = {Effect: "#ffd23c", Part: "#e2483a", Thing: "#3d8fd6", Place: "#4fae5c"}
    const tree = addTree(app, () => {last = ""; refresh()})
    let on = true; try {on = localStorage.getItem(KEY) !== "0"} catch {}
    const btn = document.createElement("button"); btn.type = "button"; btn.id = "palettebtn"; btn.dataset.key = "L"; btn.title = "L. The palette: everything making the chosen sound, each with × to take it away and → for its controls"
    const paint = () => {btn.innerHTML = icon("Palette") + `<span>${on ? "Palette: on" : "Palette: off"}</span>`; btn.ariaPressed = String(on); btn.style.outline = on ? "2px solid #ffc766" : ""}
    const anchor = document.getElementById("tracksbtn"); if (anchor) {anchor.after(btn)} else {document.body.append(btn)}
    const set = v => {on = v; try {localStorage.setItem(KEY, v ? "1" : "0")} catch {} paint(); last = ""; refresh(); app.say?.(v ? "The palette shows what is making the chosen sound. L or the Palette button hides it." : "The palette is hidden. L or the Palette button brings it back.")}
    btn.onclick = () => set(!on); paint()
    addEventListener("keydown", e => {if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.altKey) {return} if (e.code === "KeyL" && !e.repeat) {e.stopImmediatePropagation(); set(!on)}}, true)

    // what is working on this sound, as [name, what it is here, take it away, open its controls]
    const parts = o => {
        const out = [], open = (mode, more) => () => {more?.(); app.open(mode, false); app.paneStale = true}
        for (const n of o.layers ?? []) {out.push({kind: "Effect", name: n, what: "a standard effect", off: () => {unlayer(app, o, n, specOf)}, go: open("effects")})}
        for (const [n, e] of Object.entries(EFFECTS)) {
            let lit = false; try {lit = !!e.on?.(o, app)} catch {}
            if (!lit) {continue}
            out.push({kind: "Part", name: n, what: e.is, off: e.stop ? () => e.stop(o, app) : null, go: open("effects", () => {app.kit.effect = n})})
        }
        const copies = twins(app, o).length; if (copies && !out.some(p => p.name === "Chorus")) {out.push({kind: "Part", name: `${copies} copies`, what: "copies of it standing beside it", off: () => double(app, o, false), go: open("effects")})}
        if (o.swarm && !out.some(p => p.name === "Particles")) {out.push({kind: "Part", name: "Specks", what: "it is split into a cloud of specks", off: () => split(o, false), go: open("particles")})}
        if (o.motion && o.motion !== "Still" && !out.some(p => /Rotary|Auto pan|Panning/.test(p.name))) {out.push({kind: "Part", name: `Moves: ${o.motion.toLowerCase()}`, what: "the way it travels", off: () => {o.motion = "Still"}, go: open("sound", () => {app.tab = "Flight"})})}
        if (o.amp && !out.some(p => p.name === "Distortion")) {out.push({kind: "Part", name: "An amplifier", what: "it plays through a small amp", off: () => {o.amp = false}, go: open("sound", () => {app.tab = "Body"})})}
        for (const u of o.rig?.chain ?? []) {const G = GEAR[u.type]; if (G) {out.push({kind: "Part", name: G.name + (u.on === false ? " (off)" : ""), what: "in its amps and pedals", off: () => {o.rig = {chain: o.rig.chain.filter(q => q !== u)}}, go: () => {if (document.body.classList.contains("console")) {app.consoleRack = "rig"; document.body.classList.add("rackopen")} else {app.rigOpen = true} if (app.rack) {app.rack.closed = false; app.rack.mode = null}}})}}
        if (o.troupe) {out.push({kind: "Part", name: o.troupe.kind ?? "A troupe", what: "copies of it placed round the room", off: () => {o.troupe = null}, go: open("sound", () => {app.tab = "Many"})})}
        // the things in the room that work on it: those it carries with it, those it stands in, those kept for it alone
        const t = app.now?.() ?? 0
        for (const p of app.scene.props) {
            const P = PROPS[p.type]; if (!P) {continue}
            let near = p.ride?.id === o.id || p.only?.includes(o.id)
            if (!near && (P.kind === "pocket" || P.kind === "hush" || P.kind === "drift")) {try {near = inside(p, propPose(p, t), o.pos).depth > 0} catch {}}
            if (!near && !p.only?.length) {const d = Math.hypot(p.pos[0] - o.pos[0], p.pos[1] - o.pos[1], p.pos[2] - o.pos[2]); near = d < Math.max(...p.size) / 2 + 1.2}
            if (near) {out.push({kind: "Thing", name: p.type, what: P.say, off: () => {app.scene.props = app.scene.props.filter(q => q !== p && q.id !== p.mate)}, go: () => {app.select(p.id)}})}
        }
        if (app.scene.space && app.scene.space !== "Open ground") {out.push({kind: "Place", name: app.scene.space, what: "the place the whole mix is in", off: () => app.setSpace("Open ground"), go: open("setups", () => {app.setupTab = "Spaces"})})}
        return out
    }
    // Copy takes every part that makes this sound (the moves of its effects and the things in the room working on it, as
    // they stand round it); Paste over replaces another sound's palette with it, Paste on top adds it to what is there.
    let clip = null
    const copy = o => {
        const things = parts(o).filter(p => p.kind === "Thing").map(p => app.scene.props.find(q => q.type === p.name && !q.ride)).filter(Boolean)
        clip = {from: o.name, fromId: o.id, a: capture(app, o), things: things.map(q => ({...structuredClone(q), rel: q.pos.map((v, i) => v - o.pos[i])}))}
        app.say?.(`Copied ${o.name}'s palette. Choose another sound and paste it over, or on top.`); last = ""; refresh()
    }
    const paste = (o, onTop) => {
        if (!clip || !o) {return} app.mark?.()
        if (onTop) {layer(app, o, `From ${clip.from}`, clip.a)} else {apply(app, o, {name: `From ${clip.from}`, a: clip.a})}
        for (const q of clip.things) {const {rel, id, ...rest} = q, n = {...structuredClone(rest), id: "p" + Math.random().toString(36).slice(2, 9), pos: rel.map((v, i) => o.pos[i] + v)}; delete n.mate; if (n.only?.length) {n.only = [...new Set(n.only.map(id => id === clip.fromId ? o.id : id))]} if (n.ride?.id === clip.fromId) {n.ride = {...n.ride, id: o.id}} app.scene.props.push(n)}
        app.touch?.(true); app.paneStale = true; last = ""; refresh(); app.say?.(`${clip.from}'s palette is ${onTop ? "on top of" : "now"} ${o.name}'s. Undo takes it back.`)
    }
    let last = ""
    const refresh = () => {
        const o = app.selected, show = on && !!o && !app.fromDesk && !document.body.classList.contains("console") && !app.renderer?.xr?.isPresenting && !app.tour?.on
        if (!show) {box.hidden = true; last = ""; tree.hide(); return}
        tree.follow(o)
        const list = parts(o), key = (tree.open ? "+" : "") + o.id + o.name + (clip?.from ?? "") + list.map(p => p.kind + p.name).join("|"); if (key === last && !box.hidden) {return} last = key
        box.replaceChildren(); box.hidden = false
        const head = document.createElement("div"); head.style.cssText = "display:flex;align-items:center;gap:8px;margin-bottom:2px"
        const title = document.createElement("strong"); title.textContent = o.name; title.style.cssText = "flex:1;font-size:16px;color:#2a1a0c"
        const plus = document.createElement("button"); plus.type = "button"; plus.className = "paladd"; plus.textContent = "+"; plus.title = "Add to this sound: every effect that can go on one track, sorted into trees"; plus.setAttribute("aria-label", plus.title); plus.ariaExpanded = String(tree.open); plus.onclick = () => {tree.toggle(); last = ""; refresh()}
        const x = document.createElement("button"); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "Hide the palette"); x.style.cssText = "width:26px;height:26px;min-height:0;padding:0;font-size:17px;line-height:1"; x.onclick = () => set(false)
        head.append(title, plus, x); box.append(head)
        // a dab of paint for every part on it: yellow effects, red parts of the sound, blue things in the room, green the place
        const dabs = document.createElement("div"); dabs.className = "dabs"
        for (const it of list) {const d = document.createElement("button"); d.type = "button"; d.className = "dab"; d.style.background = DAB[it.kind]; d.title = `${it.name}: ${it.what}`; d.setAttribute("aria-label", d.title); d.onclick = it.go; dabs.append(d)}
        if (!list.length) {const e = document.createElement("small"); e.textContent = "No paint on it yet: press + to add some."; e.style.color = "#5a3a1c"; dabs.append(e)}
        box.append(dabs)
        const inner = document.createElement("div"); inner.className = "palin"; box.append(inner)
        const tools = document.createElement("div"); tools.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px"
        const tb = (text, tip, run) => {const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.title = tip; b.style.cssText = "padding:2px 8px;font-size:12px;min-height:26px"; b.onclick = run; tools.append(b)}
        tb("Copy", "Copy everything making this sound, to paste on another (in the headset: bring both palms together)", () => copy(o))
        if (clip && clip.fromId !== o.id) {tb(`Paste over: ${clip.from}`, "Replace this sound's palette with the copied one", () => paste(o, false)); tb("Paste on top", "Add the copied palette to what is already here (in the headset: bring both fists together)", () => paste(o, true))}
        inner.append(tools)
        for (const it of list) {
            const row = document.createElement("div"); row.className = "palrow"
            const dot = document.createElement("i"); dot.style.cssText = `width:10px;height:10px;border-radius:50%;flex:none;background:${DAB[it.kind]}`
            const txt = document.createElement("div"); txt.style.flex = "1"; const n = document.createElement("b"); n.textContent = it.name; const w = document.createElement("small"); w.textContent = `${it.kind === "Effect" ? "effect" : it.kind === "Thing" ? "in the room" : it.kind === "Place" ? "the place" : "part"}: ${it.what}`; txt.append(n, w)
            const go = document.createElement("button"); go.type = "button"; go.textContent = "→"; go.title = `Open the controls for ${it.name}`; go.setAttribute("aria-label", go.title); go.onclick = it.go
            row.append(dot, txt, go)
            if (it.off) {const del = document.createElement("button"); del.type = "button"; del.textContent = "×"; del.title = `Take ${it.name} away`; del.setAttribute("aria-label", del.title); del.onclick = () => {app.mark?.(); it.off(); app.touch?.(true); app.paneStale = true; last = ""; refresh(); app.say?.(`${it.name} taken away. Undo brings it back.`)}; row.append(del)}
            inner.append(row)
        }
    }
    setInterval(refresh, 400)
    return {set, refresh, parts, copy: () => copy(app.selected), paste: onTop => paste(app.selected, onTop), get clip() {return clip}, get on() {return on}}
}
