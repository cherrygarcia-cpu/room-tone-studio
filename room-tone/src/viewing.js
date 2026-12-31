// What you see, and how many sounds are in hand.
//
// The chosen sound wears a thick dark ring with a bright edge, drawn over everything, so that it can never be missed;
// sounds chosen along with it wear a thinner one. The View button (or I) opens switches for the specks, the cones that
// show which way each sound points, the lines down to the floor, the names, the drawn paths and the ring, and J (just this one) shows
// only the sound in hand (and any chosen with it), so that you can work on it with nothing else in the way. Nothing here
// changes what is heard.
//
// In the list down the side, Ctrl (Cmd on a Mac) and a click adds a sound to the ones in hand or takes it away, and Shift
// and a click takes in every sound between. With several in hand, moving or turning the chosen one moves and turns them
// all together, M and O mute and solo them all, and a bar at the top of the list says how many are held.
import * as T from "three"

const KEY = "earlift.seeing"
export const SEEING = [
    ["specks", "Specks", "The points a sound is broken into, and copies drawn as a crowd."],
    ["beams", "Which way each sound points", "The pale cone in front of a sound that aims somewhere."],
    ["drops", "Lines to the floor", "The line and the spot under each sound, to judge height."],
    ["names", "Names over the sounds", "The name and distance over each one."],
    ["paths", "Drawn paths", "The track a sound follows when its moves were drawn."],
    ["ring", "Ring round the chosen sound", "The dark ring that marks the sound in hand."],
    ["dim", "Fade the sounds not in hand", "Everything else goes pale while one sound is chosen."],
]

function ringTexture(thin) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), m = 128
    const stroke = (r, w, style) => {g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.lineWidth = w; g.strokeStyle = style; g.stroke()}
    if (thin) {stroke(112, 12, "rgba(8,8,8,.85)"); stroke(112, 3, "#ffd23c")}
    else {
        stroke(114, 20, "rgba(6,6,6,.92)"); stroke(126, 4, "#fff6d8"); stroke(103, 4, "#ffd23c")
        // four notches, like the corners of a viewfinder, so the ring reads even when it is small
        g.fillStyle = "#ffd23c"; for (let i = 0; i < 4; i++) {g.save(); g.translate(m, m); g.rotate(i * Math.PI / 2); g.fillRect(-5, -127, 10, 18); g.restore()}
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t
}
function ringSprite(tex) {
    const s = new T.Sprite(new T.SpriteMaterial({map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false}))
    s.renderOrder = 40; s.visible = false; s.raycast = () => {}; return s
}

export function installViewing(app) {
    const S = {specks: true, beams: true, drops: true, names: true, paths: true, ring: true, dim: false}
    try {Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}"))} catch {}
    const save = () => {try {localStorage.setItem(KEY, JSON.stringify(S))} catch {}}
    app.seeing = S; app.onlyOne = false; app.also = new Set()

    // ---- the rings
    const bold = ringTexture(false), thin = ringTexture(true), main = ringSprite(bold), spare = []
    app.things.add(main)
    const extra = i => {while (spare.length <= i) {const s = ringSprite(thin); spare.push(s); app.things.add(s)} return spare[i]}

    // ---- several in hand
    const inHand = () => {const ids = new Set(app.also); if (app.selectedId) {ids.add(app.selectedId)} return ids}
    app.inHand = inHand
    const was = app.select.bind(app); let fromList = false
    app.select = (id, stay) => {if (!fromList) {app.also.clear()} return was(id, stay)}
    app.listClick = (id, e) => {
        const order = app.scene.objects.map(o => o.id), add = e.ctrlKey || e.metaKey
        if (e.shiftKey && app.selectedId && app.selectedId !== id) {
            const a = order.indexOf(app.selectedId), b = order.indexOf(id), [lo, hi] = a < b ? [a, b] : [b, a]
            for (const q of order.slice(lo, hi + 1)) {if (q !== app.selectedId) {app.also.add(q)}}
        } else if (add && app.selected) {
            if (id === app.selectedId) {const next = [...app.also][0]; if (!next) {return} app.also.delete(next); fromList = true; try {was(next, true)} finally {fromList = false}}
            else if (app.also.has(id)) {app.also.delete(id)} else {app.also.add(id)}
        } else {app.also.clear(); fromList = true; try {was(id)} finally {fromList = false}}
        const n = inHand().size; app.say(n > 1 ? `${n} sounds in hand: move or turn ${app.selected.name} and they all go with it; M and O mute and solo them all.` : `${app.selected?.name ?? "Nothing"} in hand.`)
        app.touch(true); app.paneStale = true
    }
    app.letGoOfOthers = () => {app.also.clear(); app.touch(true); app.say("Just the one in hand.")}

    // mute and solo act on every sound in hand
    const quiet = app.quiet.bind(app)
    app.quiet = (what, all = false) => {
        if (all || app.also.size === 0 || !app.selected) {return quiet(what, all)}
        const ids = inHand(), list = app.scene.objects.filter(o => ids.has(o.id)), on = !list.every(o => o[what])
        app.mark(); list.forEach(o => {o[what] = on})
        app.say(`${list.length} sounds ${what === "mute" ? on ? "muted" : "back in" : on ? "soloed" : "no longer soloed"}.`); app.touch(true); app.paneStale = true
    }

    // moving or turning the chosen one carries the others with it
    let last = null; const qa = new T.Quaternion(), qb = new T.Quaternion(), qd = new T.Quaternion(), qo = new T.Quaternion()
    const carry = () => {
        for (const id of app.also) {if (!app.scene.objects.some(o => o.id === id) || id === app.selectedId) {app.also.delete(id)}}
        const o = app.selected; if (!o) {last = null; return}
        if (last && last.id === o.id && last.scene === app.scene && app.also.size) {
            const d = o.pos.map((v, i) => v - last.pos[i]), moved = d.some(v => Math.abs(v) > 1e-7)
            qa.set(...last.rot); qb.set(...o.rot); const turned = 1 - Math.abs(qa.dot(qb)) > 1e-9
            if (moved || turned) {
                qd.copy(qb).multiply(qa.invert())
                for (const q of app.scene.objects) {
                    if (!app.also.has(q.id)) {continue}
                    if (moved) {q.pos = q.pos.map((v, i) => v + d[i])}
                    if (turned) {
                        // swing round the chosen one, and turn in place by the same amount
                        const off = new T.Vector3(...q.pos).sub(new T.Vector3(...o.pos)).applyQuaternion(qd); q.pos = [o.pos[0] + off.x, o.pos[1] + off.y, o.pos[2] + off.z]
                        qo.set(...q.rot).premultiply(qd).normalize(); q.rot = [qo.x, qo.y, qo.z, qo.w]
                    }
                }
                app.dirty = true; app.touch?.()
            }
        }
        last = {id: o.id, scene: app.scene, pos: [...o.pos], rot: [...o.rot]}
    }

    // ---- per frame, after the sounds are drawn
    const draw = app.drawThings.bind(app)
    app.drawThings = t => {
        carry(); draw(t)
        const ids = inHand(), solo = app.onlyOne && ids.size > 0, chosen = app.selectedId, keep = id => {const o = app.scene.objects.find(q => q.id === id); return ids.has(id) || (o?.twin && ids.has(o.twin))}
        let k = 0
        for (const o of app.scene.objects) {
            const b = app.bodies.get(o.id); if (!b) {continue}
            const shown = !solo || keep(o.id)
            if (!shown) {for (const part of [b.group, b.orb, b.actor, b.tag, b.drop, b.foot, b.trail, b.coil]) {if (part) {part.visible = false}} continue}
            if (!S.beams) {b.beam.visible = false}
            if (!S.drops) {b.drop.visible = false; b.foot.visible = false} else {b.drop.visible = true; b.foot.visible = true}
            if (!S.names) {b.tag.visible = false} else {b.tag.visible = true}
            if (!S.paths) {b.trail.visible = false}
            const U = b.orb.material.uniforms; if (S.dim && chosen && !ids.has(o.id) && U?.dim) {U.dim.value = Math.min(U.dim.value, .3); b.tag.material.opacity = Math.min(b.tag.material.opacity, .35)}
            if (S.ring && ids.has(o.id)) {
                const r = o.id === chosen ? main : extra(k++), big = b.orb.scale.x, pulse = o.id === chosen ? 1 + .05 * Math.sin(performance.now() / 260) : 1
                r.position.copy(b.orb.position); r.scale.setScalar(Math.max(big * 2.4, .3) * pulse); r.visible = true
            }
        }
        if (!S.ring || !chosen || !app.bodies.get(chosen)) {main.visible = false}
        // a chosen thing in the room (a board, a cloud of sand) wears the ring too
        if (S.ring && app.selectedProp && !app.selected) {const g = app.props.get(app.selectedProp.id); if (g) {const p = app.selectedProp; main.position.copy(g.position); main.scale.setScalar(Math.max(...p.size) * 1.5 + .2); main.visible = true}}
        for (let i = k; i < spare.length; i++) {spare[i].visible = false}
        for (const p of app.scene.props) {const g = app.props.get(p.id); if (g && solo) {g.visible = false} else if (g && !g.visible && !g.userData.hidden) {g.visible = true}}
    }
    const specks = (who, fn) => {
        const was = who.show.bind(who)
        who.show = (...a) => {
            was(...a); const ids = inHand(), solo = app.onlyOne && ids.size > 0
            for (const [id, m] of who.sets) {const o = app.scene.objects.find(q => q.id === id); m.visible = S.specks && (!solo || ids.has(id) || (o?.twin && ids.has(o.twin)))}
        }
    }
    specks(app.clouds); specks(app.crowds)

    // ---- the View menu
    const btn = document.createElement("button"); btn.type = "button"; btn.id = "seebtn"; btn.textContent = "View"; btn.title = "I. What is drawn in the room: specks, pointing cones, floor lines, names, paths, the ring. J shows only the sound in hand"
    const menu = document.createElement("div"); menu.id = "seemenu"; menu.hidden = true; menu.setAttribute("role", "dialog"); menu.ariaLabel = "What you see"
    const paint = () => {
        menu.replaceChildren()
        const head = document.createElement("div"); head.className = "seehead"; const h = document.createElement("b"); h.textContent = "What you see"; const x = document.createElement("button"); x.type = "button"; x.className = "shutx"; x.textContent = "×"; x.ariaLabel = "Close"; x.onclick = () => open(false); head.append(h, x); menu.append(head)
        const one = document.createElement("button"); one.type = "button"; one.className = "seeone"; one.ariaPressed = app.onlyOne; one.textContent = app.onlyOne ? "Showing only the sound in hand (J)" : "Show only the sound in hand (J)"; one.onclick = () => app.setOnlyOne(); menu.append(one)
        for (const [k, label, say] of SEEING) {
            const row = document.createElement("label"), box = document.createElement("input"); box.type = "checkbox"; box.checked = !!S[k]; box.onchange = () => {S[k] = box.checked; save(); app.dirty = true; app.say(`${label}: ${box.checked ? "shown" : "hidden"}.`)}
            const t = document.createElement("span"); t.textContent = label; const s = document.createElement("small"); s.textContent = say; t.append(s); row.append(box, t); menu.append(row)
        }
        const all = document.createElement("button"); all.type = "button"; all.textContent = "Show everything again"; all.onclick = () => {Object.assign(S, {specks: true, beams: true, drops: true, names: true, paths: true, ring: true, dim: false}); save(); app.setOnlyOne(false); paint()}; menu.append(all)
    }
    const open = (on = menu.hidden) => {if (on) {paint()} menu.hidden = !on; btn.ariaPressed = on}
    btn.onclick = () => open()
    app.viewMenu = open
    app.setOnlyOne = (on = !app.onlyOne) => {
        if (on && !app.selected && !app.selectedProp) {app.say("Choose a sound first, then J shows only it."); return}
        app.onlyOne = on; btn.classList.toggle("solo", on); app.dirty = true; if (!menu.hidden) {paint()}
        app.say(on ? `Only ${inHand().size > 1 ? `the ${inHand().size} sounds in hand` : app.selected?.name ?? "this"} in view. J again shows everything. You still hear the whole mix.` : "Everything in view again.")
    }
    const where = document.getElementById("palettebtn") ?? document.querySelector("#bar button:last-of-type"); where?.after?.(btn)
    document.body.append(menu)

    // the bar over the list, when several sounds are in hand
    const list = document.getElementById("list"), bar = document.createElement("div"); bar.id = "handbar"; bar.hidden = true
    list.parentNode.insertBefore(bar, list)
    const showBar = () => {
        const n = inHand().size; bar.hidden = n < 2; list.style.marginTop = n < 2 ? "" : `${bar.offsetHeight + 4}px`; if (n < 2) {return}
        const key = [n, app.onlyOne].join(); if (bar.dataset.k === key) {return} bar.dataset.k = key; bar.replaceChildren()
        const t = document.createElement("span"); t.textContent = `${n} in hand`; const mk = (label, title, fn) => {const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.title = title; b.onclick = fn; return b}
        bar.append(t, mk("M", "Mute or unmute them all", () => app.quiet("mute")), mk("S", "Solo them all", () => app.quiet("solo")), mk("◎", "Show only these", () => app.setOnlyOne()), mk("×", "Keep just the chosen one", () => app.letGoOfOthers()))
    }
    setInterval(showBar, 200)

    document.addEventListener("keydown", e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) {return} const tag = e.target?.tagName; if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) {return}
        if (e.code === "KeyJ") {e.preventDefault(); app.setOnlyOne()} else if (e.code === "KeyI") {e.preventDefault(); open()} else if (e.code === "Escape" && !menu.hidden) {open(false)}
    })

    const css = document.createElement("style"); css.textContent = `
#seebtn.solo{background:#ffd23c;color:#111}
#seemenu{position:fixed;top:64px;right:max(10px,env(safe-area-inset-right));width:min(330px,calc(100vw - 20px));max-height:calc(100vh - 90px);overflow:auto;z-index:60;background:rgba(18,24,28,.96);border-radius:10px;padding:10px 12px 12px;display:flex;flex-direction:column;gap:6px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
#seemenu[hidden]{display:none}
#seemenu .seehead{display:flex;align-items:center;justify-content:space-between;gap:8px}#seemenu .seehead b{font-size:17px}
#seemenu label{display:flex;gap:10px;align-items:flex-start;padding:5px 2px;cursor:pointer;min-height:40px}#seemenu input{width:20px;height:20px;margin-top:2px;flex:none;accent-color:#ffd23c}
#seemenu label span{display:flex;flex-direction:column;font-weight:600}#seemenu small{font-weight:400;color:#b9c4c4;font-size:13px}
#seemenu .seeone[aria-pressed=true]{background:#ffd23c;color:#111}
#handbar{position:fixed;left:max(10px,env(safe-area-inset-left));top:64px;width:158px;z-index:5;display:flex;gap:3px;align-items:center;background:#ffd23c;color:#111;border-radius:6px;padding:3px 4px;font-weight:700}
#handbar[hidden]{display:none}#handbar span{flex:1;padding-left:3px;font-size:13px;white-space:nowrap}#handbar button{min-height:28px;padding:2px 7px;background:#111;color:#ffd23c}
.snd[aria-pressed=true]{background:#f4efe2;color:#111;box-shadow:0 0 0 3px #111,0 0 0 5px #ffd23c;font-weight:700}
.snd.held{background:#3b3420;box-shadow:inset 0 0 0 2px #ffd23c}
.snd[aria-pressed=true].muted{background:#ff8d7c;color:#111}.snd[aria-pressed=true].soloed{background:#ffe17a;color:#111}
.in #seemenu,.in #handbar{visibility:visible}.xr #seemenu,.xr #handbar{visibility:hidden}
@media(max-width:760px){#handbar{top:58px;right:8px;width:auto}}`
    document.head.append(css)
    return {S, open}
}
