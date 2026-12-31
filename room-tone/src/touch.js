// Phones and tablets, Android and iPhone alike: what the keys and the mouse do, done by fingers. Two sticks walk you
// (left: forward, back and to the sides) and look round (right: turn and tilt) — they always move you, as Shift does.
// A double tap does what a double click does (rename a track, reset a knob, the whole song on the bar). Press and hold
// anything to see its tip. Pinch the song bar to zoom it. The rest is the same buttons as on a computer.
export function installTouch(app) {
    const coarse = matchMedia?.("(pointer: coarse)")?.matches || "ontouchstart" in window
    const on = () => document.body.classList.add("touch")
    if (coarse) {on()} addEventListener("touchstart", on, {once: true, passive: true})
    const style = document.createElement("style")
    style.textContent = `
.stick{position:fixed;bottom:calc(150px + env(safe-area-inset-bottom));width:120px;height:120px;border-radius:50%;background:#12161888;border:2px solid #ffc76655;z-index:28;touch-action:none;display:none}
.stick i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:#ece6d4cc;pointer-events:none}
.stick b{position:absolute;left:0;right:0;top:-20px;text-align:center;font:600 11px 'Barlow Semi Condensed',system-ui;color:#ece6d4;pointer-events:none}
body.touch:not(.xr):not(.console) .stick{display:block}
#stickwalk{left:calc(14px + env(safe-area-inset-left))}#sticklook{right:calc(14px + env(safe-area-inset-right))}
body.touch button,body.touch input[type=range]{min-height:36px}
body.touch #palette{top:150px!important;bottom:auto!important;width:min(320px,80vw)!important}body.touch #palette .palin{max-height:22vh}
@media(max-width:760px){body.touch .stick{bottom:calc(270px + env(safe-area-inset-bottom));width:104px;height:104px}}`
    document.head.append(style)
    // the two sticks
    const stick = (id, label, put) => {
        const el = document.createElement("div"); el.className = "stick"; el.id = id; el.setAttribute("role", "slider"); el.setAttribute("aria-label", label); el.innerHTML = `<b>${label}</b><i></i>`; document.body.append(el)
        const knob = el.querySelector("i"); let held = null
        const move = e => {const r = el.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R), d = Math.hypot(dx, dy), k = d > R ? R / d : 1, x = dx * k / R, y = dy * k / R; knob.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; put({x, y})}
        el.addEventListener("pointerdown", e => {e.preventDefault(); el.setPointerCapture(e.pointerId); held = e.pointerId; move(e)})
        el.addEventListener("pointermove", e => {if (held === e.pointerId) {move(e)}})
        const up = e => {if (held !== e.pointerId) {return} held = null; knob.style.transform = ""; put(null)}
        el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up)
    }
    stick("stickwalk", "Walk", v => {app.touchMove = v})
    stick("sticklook", "Look", v => {app.touchLook = v})
    // a double tap is a double click
    let lastTap = null, madeAt = 0
    addEventListener("pointerup", e => {
        if (e.pointerType !== "touch") {return}
        const now = performance.now(), t = e.target
        // the place counts, not the element: a first tap often redraws what was tapped
        if (lastTap && now - lastTap.at < 500 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 28) {lastTap = null; madeAt = now; const x = e.clientX, y = e.clientY; setTimeout(() => {const at = document.elementFromPoint(x, y) ?? t; at.dispatchEvent(new MouseEvent("dblclick", {bubbles: true, cancelable: true, clientX: x, clientY: y}))}, 40)}
        else {lastTap = {t, at: now, x: e.clientX, y: e.clientY}}
    }, true)
    // the browser's own double tap, if it makes one too, is not counted twice
    addEventListener("dblclick", e => {if (e.isTrusted && performance.now() - madeAt < 450) {e.stopImmediatePropagation()}}, true)
    // press and hold for a tip
    let hold = null
    addEventListener("pointerdown", e => {if (e.pointerType !== "touch" || !app.tips?.on) {return} clearTimeout(hold); const el = e.target, x = e.clientX, y = e.clientY; hold = setTimeout(() => {app.tips.showAt(el, x, y); setTimeout(() => app.tips.hide(), 3500)}, 600)}, true)
    for (const k of ["pointerup", "pointercancel", "pointermove"]) {addEventListener(k, e => {if (e.pointerType === "touch" && (k !== "pointermove" || Math.abs(e.movementX) + Math.abs(e.movementY) > 6)) {clearTimeout(hold)}}, true)}
    return {get on() {return document.body.classList.contains("touch")}}
}
