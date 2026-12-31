// The palette's +: every effect that can go on one sound, sorted into trees, so nothing has to be hunted for.
//
//   Standard effects   the ones every mixer knows, each done with a real thing (they stack)
//   Effects by hand    each effect as its own control: tone, loudness, dirt, movement, space and time
//   Things in the room boards, reflectors, domes, rooms to stand it in, elements in the air
//   The sound itself   an amplifier, specks, copies, what it is made of, how it moves
//
// Click a leaf to put it on the chosen sound (a standard effect clicked again comes off); a leaf already on is ticked,
// and clicking it opens its controls. The box at the top finds a leaf by name or by what it does.
import {EFFECTS} from "./advice.js"
import {STANDARD, specOf} from "./stdfx.js"
import {PROPS} from "./field.js"
import {layer, unlayer} from "./recipes.js"
import {double, twins} from "./tricks.js"
import {split} from "./swarm.js"
import {GEAR, TONES, fresh, toneChain} from "./amprig.js"

const THINGS = {wall: "Walls and boards", steer: "Steering the sound", built: "Built shapes to play into", room: "Rooms to stand it in", air: "Elements in the air"}

export function addTree(app, changed) {
    const box = document.createElement("section"); box.id = "paltree"; box.hidden = true; box.setAttribute("aria-label", "Add to this sound")
    document.body.append(box)
    const css = document.createElement("style"); css.textContent = `
#paltree{position:fixed;left:372px;bottom:calc(var(--foot,130px) + 10px);z-index:30;width:340px;max-height:64vh;display:flex;flex-direction:column;background:#17110b;color:#f3e6cf;border-radius:12px;box-shadow:0 10px 28px #000b,0 0 0 2px #c98f52;font:14px 'Barlow Semi Condensed',system-ui;padding:10px 12px}
#paltree[hidden]{display:none}
#paltree .pthead{display:flex;align-items:center;gap:8px}#paltree .pthead b{flex:1;font-size:16px;color:#ffd23c}
#paltree input[type=search]{margin:8px 0;padding:6px 9px;border-radius:6px;border:1px solid #6a4a2a;background:#0d0a07;color:#f3e6cf;font:inherit}
#paltree .ptbody{overflow:auto;scrollbar-width:thin}
#paltree details{margin:2px 0}#paltree summary{cursor:pointer;padding:5px 4px;font-weight:700;border-radius:5px;list-style:none;display:flex;gap:6px;align-items:center}
#paltree summary::before{content:"▸";width:12px;color:#c98f52}#paltree details[open]>summary::before{content:"▾"}
#paltree summary:hover{background:#2a1d10}#paltree summary span{margin-left:auto;font-weight:400;color:#a8916f;font-size:12px}
#paltree details details{margin-left:14px;border-left:1px solid #4a321a;padding-left:6px}#paltree details details summary{font-weight:600}
#paltree .leaf{display:flex;gap:8px;align-items:flex-start;width:100%;text-align:left;background:none;color:inherit;padding:5px 6px 5px 22px;border-radius:5px;min-height:0}
#paltree .leaf:hover{background:#2f2112}#paltree .leaf i{flex:none;width:14px;font-style:normal;color:#ffd23c;font-weight:700}
#paltree .leaf b{display:block;font-weight:600}#paltree .leaf small{display:block;color:#b9a27e;font-size:12px;line-height:1.25}
#paltree .leaf.on{background:#3a2a10}
@media(max-width:860px){#paltree{left:8px;right:8px;width:auto;bottom:auto;top:64px;max-height:46vh}}
.console #paltree,.xr #paltree{display:none}`
    document.head.append(css)

    let open = false, who = null, find = "", key = ""
    const remember = new Set(["Standard effects"])   // which branches are open, kept while the tree is redrawn
    const done = (o, say) => {app.touch?.(true); app.paneStale = true; app.say?.(say); key = ""; changed()}
    const panel = (mode, before) => () => {before?.(); app.open(mode, false); app.paneStale = true}

    // the whole tree for one sound: [branch, [twig, [leaf...]]...]; a leaf is {name, say, on, put}
    const grow = o => {
        const std = Object.entries(STANDARD).map(([group, list]) => [group, Object.entries(list).map(([n, x]) => {
            const on = (o.layers ?? []).includes(n)
            return {name: n, say: `In a mixer: ${x.is}. Here: ${x.how}.`, on, put: () => {app.mark(); if (on) {unlayer(app, o, n, specOf); done(o, `${n} off ${o.name}.`)} else {layer(app, o, n, x.a); done(o, `${n} on ${o.name}: ${x.how}.`)}}}
        })])
        const byHand = {}
        for (const [n, e] of Object.entries(EFFECTS)) {
            let on = false; try {on = !!e.on?.(o, app)} catch {}
            const show = panel("effects", () => {app.kit.effect = n});
            (byHand[e.g ?? "Other"] ??= []).push({name: n, say: `${e.is ? `Here it is ${e.is}. ` : ""}${e.does ?? ""}`, on, put: () => {if (!on && e.start) {app.mark(); try {e.start(o, app)} catch {} done(o, `${n} on ${o.name}. Its controls are open.`)} show()}})
        }
        const things = {}
        for (const [n, P] of Object.entries(PROPS)) {
            const near = app.scene.props.some(p => p.type === n && (p.ride?.id === o.id || p.only?.includes(o.id) || Math.hypot(...p.pos.map((v, i) => v - o.pos[i])) < Math.max(...p.size) / 2 + 1.2));
            (things[THINGS[P.group] ?? "Other things"] ??= []).push({name: n, say: P.say ?? "", on: near, put: () => {const keep = [...(app.inHand?.() ?? [o.id])]; app.addProp(n); app.select(o.id, true); keep.forEach(id => id !== o.id && app.also?.add(id)); done(o, `${n} put by ${o.name}. Click it in the room to move it.`)}})
        }
        const copies = twins(app, o).length
        const self = [
            ["Its body", [
                {name: "Play it through an amplifier", say: "Its size becomes the cabinet's size; push it for crunch.", on: !!o.amp, put: () => {app.mark(); o.amp = !o.amp; done(o, o.amp ? `${o.name} through an amplifier. Sound › Body sets how hard it is pushed and the cabinet.` : `${o.name} off the amplifier.`); if (o.amp) {panel("sound", () => {app.tab = "Body"})()}}},
                {name: "What it is made of, and its surface", say: "Wood, metal, glass, stone; smooth, rough, gravel, liquid.", on: o.material !== "Air" || o.texture !== "Smooth", put: panel("sound", () => {app.tab = "Body"})},
                {name: "Its shape and size", say: "A sphere, a sheet, a horn, a spiral; a coin to a mountain.", on: o.shape !== "Sphere", put: panel("sound", () => {app.tab = "Shape"})}]],
            ["More of it", [
                {name: "A copy beside it", say: "A second one a little apart: doubling and chorus are made this way.", on: copies > 0, put: () => {app.mark(); double(app, o, !copies); done(o, copies ? "The copies are gone." : `A copy of ${o.name} stands beside it.`)}},
                {name: "Break it into specks", say: "A cloud of points, each carrying its own part of the sound.", on: !!o.swarm, put: () => {app.mark(); split(o, !o.swarm); done(o, o.swarm ? `${o.name} is a cloud of specks. Particles shapes it.` : `${o.name} is whole again.`)}},
                {name: "Copies round the room", say: "A troupe of it placed about the room, a choir of one.", on: !!o.troupe, put: panel("sound", () => {app.tab = "Many"})}]],
            ["How it moves", [
                {name: "Its moves", say: "Circling, swinging, drifting, or a path you draw.", on: !!(o.motion && o.motion !== "Still"), put: panel("sound", () => {app.tab = "Flight"})},
                {name: "The forces on it", say: "A spring, a door, heat: what pushes it about.", on: (o.spring ?? 0) > .02 || (o.door ?? 0) > .02, put: panel("sound", () => {app.tab = "Forces"})}]],
        ]
        const openRig = () => {if (app.rack) {app.rack.closed = false; app.rack.mode = null} if (document.body.classList.contains("console")) {app.consoleRack = "rig"; document.body.classList.add("rackopen")} else {app.rigOpen = true}}
        const have = t => (o.rig?.chain ?? []).some(u => u.type === t)
        const gear = [
            ["Pedals", Object.entries(GEAR).filter(([, G]) => G.kind === "pedal").map(([t, G]) => ({name: G.name, say: G.what, on: have(t), put: () => {if (!have(t)) {app.mark(); o.rig = {chain: [...(o.rig?.chain ?? []).filter(u => GEAR[u.type]?.kind === "pedal"), fresh(t), ...(o.rig?.chain ?? []).filter(u => GEAR[u.type]?.kind !== "pedal")]}; done(o, `${G.name} on ${o.name}, before any amp.`)} openRig()}}))],
            ["Amps", Object.entries(GEAR).filter(([, G]) => G.kind === "amp").map(([t, G]) => ({name: G.name, say: G.what, on: have(t), put: () => {if (!have(t)) {app.mark(); o.rig = {chain: [...(o.rig?.chain ?? []), fresh(t)]}; done(o, `${G.name} on ${o.name}.`)} openRig()}}))],
            ["Starting tones", TONES.map(t => ({name: t.name, say: t.why, on: false, put: () => {app.mark(); o.rig = {chain: toneChain(t)}; done(o, `${t.name} on ${o.name}.`); openRig()}}))],
        ]
        return [
            ["Amps and pedals", gear],
            ["Standard effects", std],
            ["Effects by hand", Object.entries(byHand)],
            ["Things in the room", Object.entries(things)],
            ["The sound itself", self],
        ]
    }

    const draw = () => {
        const o = who; if (!o) {return}
        const T = grow(o), k = JSON.stringify([o.id, find, T.map(([, tw]) => tw.map(([, l]) => l.map(x => x.on ? 1 : 0)))]); if (k === key) {return} key = k
        const top = box.querySelector(".ptbody")?.scrollTop ?? 0
        box.replaceChildren()
        const head = document.createElement("div"); head.className = "pthead"; const h = document.createElement("b"); h.textContent = `Add to ${o.name}`
        const x = document.createElement("button"); x.type = "button"; x.className = "shutx"; x.textContent = "×"; x.ariaLabel = "Close"; x.onclick = () => toggle(false); head.append(h, x)
        const q = document.createElement("input"); q.type = "search"; q.placeholder = "Find an effect: echo, wide, gritty…"; q.value = find; q.oninput = () => {find = q.value; key = ""; draw(); box.querySelector("input")?.focus()}
        const body = document.createElement("div"); body.className = "ptbody"
        const want = find.trim().toLowerCase(), fits = l => !want || (l.name + " " + l.say).toLowerCase().includes(want)
        for (const [branch, twigs] of T) {
            const all = twigs.flatMap(([, l]) => l).filter(fits); if (!all.length) {continue}
            const d = document.createElement("details"); d.open = !!want || remember.has(branch); d.ontoggle = () => {d.open ? remember.add(branch) : remember.delete(branch)}
            const s = document.createElement("summary"); s.textContent = branch; const c = document.createElement("span"); const lit = all.filter(l => l.on).length; c.textContent = `${all.length}${lit ? ` · ${lit} on` : ""}`; s.append(c); d.append(s)
            for (const [twig, leaves] of twigs) {
                const shown = leaves.filter(fits); if (!shown.length) {continue}
                const name = branch + "/" + twig, t = document.createElement("details"); t.open = !!want || remember.has(name); t.ontoggle = () => {t.open ? remember.add(name) : remember.delete(name)}
                const ts = document.createElement("summary"); ts.textContent = twig; const tc = document.createElement("span"); tc.textContent = shown.length; ts.append(tc); t.append(ts)
                for (const l of shown) {
                    const b = document.createElement("button"); b.type = "button"; b.className = "leaf" + (l.on ? " on" : ""); b.title = l.on ? "On: click for its controls" + (branch === "Standard effects" ? " (or to take it off)" : "") : "Click to put it on"
                    const mark = document.createElement("i"); mark.textContent = l.on ? "✓" : "+"; const txt = document.createElement("span"); const n = document.createElement("b"); n.textContent = l.name; const w = document.createElement("small"); w.textContent = l.say; txt.append(n, w); b.append(mark, txt)
                    b.onclick = () => l.put(); t.append(b)
                }
                d.append(t)
            }
            body.append(d)
        }
        if (!body.children.length) {const p = document.createElement("p"); p.textContent = "Nothing by that name. Try a plainer word: echo, room, wide, dull, gritty."; body.append(p)}
        box.append(head, q, body); body.scrollTop = top
    }
    const toggle = (on = !open) => {open = on; key = ""; if (on && who) {box.hidden = false; draw()} else {box.hidden = true} changed()}
    setInterval(() => {if (open && who && !box.hidden && document.activeElement?.type !== "search") {draw()}}, 600)
    return {
        get open() {return open}, toggle,
        follow(o) {if (o !== who) {who = o; key = ""} if (open) {box.hidden = false; draw()}},
        hide() {box.hidden = true},
    }
}
