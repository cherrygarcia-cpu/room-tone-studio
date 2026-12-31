// The opening picture: a listener caught by surprise, eyes wide and following an ambisonic sphere that drifts above his
// head. Two strings run from the sphere down to clips on the tips of his ears, so wherever it floats it lifts them, and
// his eyes go after it. An original drawing, in flat warm colours. Only the sphere, the ears, the strings and the irises
// move. It stops when the door opens.
const NS = "http://www.w3.org/2000/svg"
const rnd = (() => {let s = 7; return () => {s = (s * 16807) % 2147483647; return (s - 1) / 2147483646}})()

const ear = (id, flip) => `<g id="${id}"><path class="rim" fill="url(#dfear)" stroke="#8a5236" stroke-width="2.5"/><path class="cup" fill="#b8664c" opacity=".7"/><path class="fold" fill="none" stroke="#8a5236" stroke-width="1.4" opacity=".5"/></g>`

const SVG = `<svg id="doorface" viewBox="0 0 600 720" xmlns="${NS}" role="img" aria-label="A listener, mouth open, his ears pulled straight up on two strings by a glowing sphere of sound that floats above his head, his eyes following it">
<defs>
<radialGradient id="dfskin" cx="45%" cy="38%" r="70%"><stop offset="0" stop-color="#f0c39c"/><stop offset=".65" stop-color="#d4996f"/><stop offset="1" stop-color="#a8694a"/></radialGradient>
<linearGradient id="dfear" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d4996f"/><stop offset="1" stop-color="#e9a07e"/></linearGradient>
<radialGradient id="dforb" cx="40%" cy="35%" r="65%"><stop offset="0" stop-color="#fff8d8"/><stop offset=".35" stop-color="#ffd23c" stop-opacity=".85"/><stop offset=".8" stop-color="#ff8a2a" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a2a" stop-opacity=".1"/></radialGradient>
<radialGradient id="dfglow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd23c" stop-opacity=".45"/><stop offset="1" stop-color="#ffd23c" stop-opacity="0"/></radialGradient>
<radialGradient id="dfmouth" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#5a1616"/><stop offset="1" stop-color="#1c0606"/></radialGradient>
<clipPath id="dfeyeL"><ellipse cx="244" cy="418" rx="31" ry="17"/></clipPath>
<clipPath id="dfeyeR"><ellipse cx="356" cy="418" rx="31" ry="17"/></clipPath>
</defs>
<g id="dfstrings" stroke="#cfc6b0" stroke-width="2" opacity=".75" fill="none"><path id="dfsl"/><path id="dfsr"/></g>
<path d="M40 720 C60 628 168 592 246 582 L354 582 C432 592 540 628 560 720 Z" fill="#2c3a42"/>
<path d="M246 582 L300 642 L354 582" fill="none" stroke="#1b252b" stroke-width="6"/>
<path d="M252 540 L252 600 Q300 630 348 600 L348 540 Z" fill="#b97a55"/>
${ear("dfearl", 1)}${ear("dfearr", -1)}
<g id="dfclips" fill="#c8a24a" stroke="#5b4416" stroke-width="2"><rect id="dfcl" x="-9" y="-13" width="18" height="26" rx="3"/><rect id="dfcr" x="-9" y="-13" width="18" height="26" rx="3"/></g>
<ellipse cx="300" cy="432" rx="128" ry="160" fill="url(#dfskin)" stroke="#8a5236" stroke-width="2.5"/>
<path d="M174 392 C164 286 226 262 300 262 C374 262 436 286 426 392 C410 328 372 304 300 304 C228 304 190 328 174 392 Z" fill="#2a1a10"/>
<path id="dfbl" d="M206 384 Q240 360 276 378" fill="none" stroke="#2a1a10" stroke-width="7" stroke-linecap="round"/>
<path id="dfbr" d="M324 378 Q360 360 394 384" fill="none" stroke="#2a1a10" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="244" cy="418" rx="31" ry="17" fill="#fbf6ea" stroke="#5a3424" stroke-width="2.5"/>
<g clip-path="url(#dfeyeL)"><g id="dfeliris"><circle cx="244" cy="418" r="15" fill="#4b6d7a"/><circle cx="244" cy="418" r="7" fill="#111"/><circle cx="240" cy="414" r="2.6" fill="#fff" opacity=".9"/></g><path d="M220 426 q8-4 14 0 M262 428 q6-5 12-1" stroke="#d98a80" stroke-width="1.2" fill="none"/></g>
<ellipse cx="356" cy="418" rx="31" ry="17" fill="#fbf6ea" stroke="#5a3424" stroke-width="2.5"/>
<g clip-path="url(#dfeyeR)"><g id="dferiris"><circle cx="356" cy="418" r="15" fill="#4b6d7a"/><circle cx="356" cy="418" r="7" fill="#111"/><circle cx="352" cy="414" r="2.6" fill="#fff" opacity=".9"/></g><path d="M332 428 q8-4 14 0 M372 426 q6-5 12-1" stroke="#d98a80" stroke-width="1.2" fill="none"/></g>
<path d="M212 412 Q244 396 276 412" fill="none" stroke="#5a3424" stroke-width="3.5"/><path d="M324 412 Q356 396 388 412" fill="none" stroke="#5a3424" stroke-width="3.5"/>
<path d="M300 424 C296 452 288 474 284 486 C292 494 308 494 316 486" fill="none" stroke="#8a5236" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="222" cy="478" rx="22" ry="12" fill="#e0806a" opacity=".35"/><ellipse cx="378" cy="478" rx="22" ry="12" fill="#e0806a" opacity=".35"/>
<ellipse cx="300" cy="540" rx="34" ry="42" fill="url(#dfmouth)" stroke="#6a2a1c" stroke-width="3"/>
<path d="M272 516 Q300 506 328 516 L326 524 Q300 516 274 524 Z" fill="#f6efe0"/>
<ellipse cx="300" cy="566" rx="20" ry="11" fill="#b8434a"/>
<g id="dfsphere">
  <circle r="120" fill="url(#dfglow)"/>
  <g fill="none" stroke="#ffd23c" stroke-width="2"><circle id="dfring1" r="70"/><circle id="dfring2" r="70"/></g>
  <circle r="58" fill="url(#dforb)" stroke="#fff3c4" stroke-width="2"/>
  <g fill="none" stroke="#7a3d10" stroke-width="1.4" opacity=".55"><ellipse rx="58" ry="18"/><ellipse cy="-20" rx="51" ry="14"/><ellipse cy="20" rx="51" ry="14"/><ellipse id="dfm1" rx="40" ry="58"/><ellipse id="dfm2" rx="20" ry="58"/><ellipse id="dfm3" rx="5" ry="58"/></g>
  <g fill="#fff8e0" opacity=".35"><ellipse cx="-22" rx="20" ry="11"/><ellipse cx="22" rx="20" ry="11"/><ellipse cy="-22" rx="10" ry="18"/><ellipse cy="22" rx="10" ry="18"/></g>
  <ellipse cx="-18" cy="-24" rx="15" ry="8" fill="#fff" opacity=".55" transform="rotate(-30 -18 -24)"/>
  <g id="dfmotes" fill="#fff2b0"></g>
</g>
</svg>`

export function drawDoor() {
    const door = document.getElementById("door"), old = document.getElementById("doorface"); if (!door) {return}
    const box = document.createElement("div"); box.innerHTML = SVG; const svg = box.firstElementChild
    if (old) {old.replaceWith(svg)} else {door.prepend(svg)}
    const $ = id => svg.getElementById ? svg.getElementById(id) : svg.querySelector("#" + id)
    const sphere = $("dfsphere"), motes = $("dfmotes"), m = [$("dfm1"), $("dfm2"), $("dfm3")], rings = [$("dfring1"), $("dfring2")]
    for (let i = 0; i < 14; i++) {const c = document.createElementNS(NS, "circle"); c.setAttribute("r", (1 + rnd() * 1.8).toFixed(1)); motes.append(c)}
    const ears = [{g: $("dfearl"), base: [182, 470], root: [186, 412], side: -1}, {g: $("dfearr"), base: [418, 470], root: [414, 412], side: 1}]
    const strings = [$("dfsl"), $("dfsr")], irises = [{g: $("dfeliris"), c: [244, 418]}, {g: $("dferiris"), c: [356, 418]}], clips = [$("dfcl"), $("dfcr")]
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    let look = [0, 0]
    const frame = now => {
        if (door.hidden || !svg.isConnected) {return}
        const t = still ? 2 : now / 1000
        // the sphere wanders above his head
        const x = 300 + Math.sin(t * .42) * 96 + Math.sin(t * 1.1) * 14, y = 140 + Math.sin(t * .73 + 1) * 40 + Math.cos(t * .31) * 12
        sphere.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
        const ph = t * .9; m.forEach((e, i) => e.setAttribute("rx", (Math.abs(Math.cos(ph + i * Math.PI / 3)) * 58).toFixed(1)))
        rings.forEach((r, i) => {const u = ((t / 3.2) + i / 2) % 1; r.setAttribute("r", (62 + u * 90).toFixed(1)); r.setAttribute("opacity", ((1 - u) * .55).toFixed(2))})
        ;[...motes.children].forEach((c, i) => {const a = t * (.6 + i * .07) + i * 2.1, r = 72 + (i % 5) * 9; c.setAttribute("cx", (Math.cos(a) * r).toFixed(1)); c.setAttribute("cy", (Math.sin(a) * r * .45).toFixed(1)); c.setAttribute("opacity", (.35 + .5 * Math.abs(Math.sin(a * 1.7))).toFixed(2))})
        // the strings pull each ear tip toward the sphere: the ears stretch and lean as it goes
        ears.forEach((E, i) => {
            const [bx, by] = E.base, [rx, ry] = E.root
            // the ear stands up from the side of his head, leaning a little after the sphere; the string runs from its tip to the sphere
            const tx = bx + E.side * 62 + (x - 300) * .32, ty = Math.max(130, Math.min(262, y + 66 + Math.abs(x - 300) * .1)), hx = x + E.side * 40, hy = y + 30
            const dx = tx - bx, dy = ty - by, reach = Math.hypot(dx, dy), ux = dx / reach, uy = dy / reach, nx = -uy * E.side, ny = ux * E.side, w = 40
            const rim = `M${bx} ${by} C${bx + nx * w + ux * 40} ${by + ny * w + uy * 40} ${tx + nx * 30 - ux * 70} ${ty + ny * 30 - uy * 70} ${tx} ${ty} C${tx - nx * 10 - ux * 60} ${ty - ny * 10 - uy * 60} ${rx - nx * 8 + ux * 30} ${ry - ny * 8 + uy * 30} ${rx} ${ry} Z`
            const cx = bx + ux * reach * .5 + nx * 14, cy = by + uy * reach * .5 + ny * 14
            const cup = `M${bx + nx * 4 + ux * 20} ${by + ny * 4 + uy * 20} C${bx + nx * 32 + ux * 60} ${by + ny * 32 + uy * 60} ${tx + nx * 16 - ux * 50} ${ty + ny * 16 - uy * 50} ${tx - ux * 14} ${ty - uy * 14} C${cx - nx * 4} ${cy - ny * 4} ${rx + ux * 30} ${ry + uy * 30} ${bx + nx * 4 + ux * 20} ${by + ny * 4 + uy * 20} Z`
            const fold = `M${bx + nx * 10 + ux * 26} ${by + ny * 10 + uy * 26} Q${cx + nx * 18} ${cy + ny * 18} ${tx - ux * 30 + nx * 4} ${ty - uy * 30 + ny * 4}`
            const [r1, c1, f1] = E.g.children; r1.setAttribute("d", rim); c1.setAttribute("d", cup); f1.setAttribute("d", fold)
            strings[i].setAttribute("d", `M${tx.toFixed(1)} ${ty.toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)}`); clips[i].setAttribute("transform", `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${(Math.atan2(hy - ty, hx - tx) * 180 / Math.PI + 90).toFixed(1)})`)
        })
        // and his eyes follow it, a little behind
        const want = irises.map(({c}) => {const dx = x - c[0], dy = y - c[1], d = Math.hypot(dx, dy); return [dx / d, dy / d]})
        look = look.map((v, i) => v + ((want[0][i] + want[1][i]) / 2 - v) * .12)
        irises.forEach(({g, c}, k) => {const own = want[k], ox = (look[0] * .7 + own[0] * .3) * 15, oy = Math.max(-14, (look[1] * .7 + own[1] * .3) * 15); g.setAttribute("transform", `translate(${ox.toFixed(1)} ${oy.toFixed(1)})`)})
        if (!still) {requestAnimationFrame(frame)}
    }
    requestAnimationFrame(frame)
}
