// The opening picture: a listener caught by surprise, eyes wide and following an ambisonic sphere that drifts above his
// head. Two strings run from the sphere down to the tips of his ears, so wherever it floats it lifts them, and his eyes go
// after it. Drawn here as SVG (an original figure, not a likeness of anyone): skin with pores, blotches and stubble made
// from noise, forehead creases, wet eyes, a grimace with teeth, and hair laid down strand by strand. Only the sphere, the
// ears, the strings and the irises move, so the filtered skin is drawn once. It stops when the door opens.
const NS = "http://www.w3.org/2000/svg"
const rnd = (() => {let s = 7; return () => {s = (s * 16807) % 2147483647; return (s - 1) / 2147483646}})()

const hair = () => {
    // laid round the skull from a parting: each strand follows the curve of the head, and those that reach the sides fall on
    // past the jaw; a short fringe sweeps across the forehead; a few flyaways catch the light. None crosses the eyes.
    let out = ""; const tones = ["#2b1a0f", "#3a2414", "#4a2f1a", "#5c3a1f", "#24160c", "#6b4424", "#7a4e2a"]
    const C = [300, 440], line = (pts, w, c, o) => {let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`; for (let k = 1; k < pts.length - 1; k++) {const m = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2]; d += ` Q${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`} const L = pts[pts.length - 1]; d += ` L${L[0].toFixed(1)} ${L[1].toFixed(1)}`; out += `<path d="${d}" stroke="${c}" stroke-width="${w.toFixed(2)}" opacity="${o.toFixed(2)}"/>`}
    const at = (phi, R) => [C[0] + R * Math.sin(phi), C[1] - R * Math.cos(phi) * 1.04]
    for (let i = 0; i < 300; i++) {
        const part = -.32 + (rnd() - .5) * .08, end = (rnd() * 2 - 1) * 2.05, R0 = 128 + rnd() * 8, R1 = 136 + rnd() * 16, n = 9, pts = []
        for (let k = 0; k <= n; k++) {const u = k / n, phi = part + (end - part) * u; pts.push(at(phi, R0 + (R1 - R0) * u + Math.sin(u * 9 + i) * 1.5))}
        if (Math.abs(end) > 1.35) {const last = pts[pts.length - 1], side = Math.sign(end), drop = 60 + rnd() * 120; pts.push([last[0] + side * (6 + rnd() * 10), last[1] + drop * .5], [last[0] + side * (2 + rnd() * 18) + (rnd() - .5) * 10, last[1] + drop])}
        line(pts, 1.6 + rnd() * 3, tones[(rnd() * tones.length) | 0], .6 + rnd() * .4)
    }
    for (let i = 0; i < 46; i++) {    // the fringe, swept to one side
        const x0 = 262 + rnd() * 24, y0 = 312 + rnd() * 6, x1 = 214 + rnd() * 120, y1 = 334 + rnd() * 30, pts = [[x0, y0], [(x0 + x1) / 2 - 10, y0 + 4 + rnd() * 6], [x1, y1]]
        line(pts, 1.4 + rnd() * 2.2, tones[(rnd() * tones.length) | 0], .7 + rnd() * .3)
    }
    for (let i = 0; i < 36; i++) {    // flyaways
        const phi = (rnd() * 2 - 1) * 1.6, a = at(phi, 140), b = at(phi + (rnd() - .5) * .5, 156 + rnd() * 26)
        line([a, [(a[0] + b[0]) / 2 + (rnd() - .5) * 20, (a[1] + b[1]) / 2], b], .8, "#b07e4e", .3 + rnd() * .3)
    }
    return out
}
const brow = (cx, flip) => {
    // a raised, startled brow, hair by hair, over a soft dark base
    const a = cx - 38 * flip, b = cx + 38 * flip
    let out = `<path d="M${a} ${388 - (flip > 0 ? 0 : 6)} Q${cx} ${356} ${b} ${388 - (flip > 0 ? 6 : 0)} Q${cx} ${370} ${a} ${388 - (flip > 0 ? 0 : 6)} Z" fill="#3a2414" opacity=".55" filter="url(#dfsoft)"/>`
    for (let i = 0; i < 110; i++) {
        const u = rnd(), x = cx + (u - .5) * 76 * flip, arch = 384 - Math.sin(u * Math.PI) * 18 - (flip > 0 ? u : 1 - u) * 6, y = arch + (rnd() - .5) * 6
        out += `<path d="M${x.toFixed(1)} ${(y + 4).toFixed(1)} l${(7 * flip + (rnd() - .5) * 3).toFixed(1)} ${(-5 - rnd() * 3).toFixed(1)}" stroke="${rnd() > .3 ? "#2a190e" : "#4b301b"}" stroke-width="${(1.3 + rnd() * 1.5).toFixed(2)}" stroke-linecap="round"/>`
    }
    return out
}
const lashes = (cx, cy, rx) => {let out = ""; for (let i = 0; i < 18; i++) {const u = i / 17, x = cx - rx + u * rx * 2, y = cy - Math.sin(u * Math.PI) * 21 - 1; out += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${((u - .5) * 6).toFixed(1)} -6" stroke="#1d120a" stroke-width="1.3" stroke-linecap="round"/>`} return out}
const eye = (id, cx) => `
<g>
  <path d="M${cx - 38} 448 Q${cx} 428 ${cx + 38} 446" fill="none" stroke="#7a4a33" stroke-width="2" opacity=".5"/>
  <ellipse cx="${cx}" cy="458" rx="40" ry="14" fill="#6b3a26" opacity=".18"/>
  <path id="${id}white" d="M${cx - 33} 446 Q${cx} 420 ${cx + 33} 444 Q${cx} 470 ${cx - 33} 446 Z" fill="url(#dfsclera)"/>
  <clipPath id="${id}clip"><path d="M${cx - 33} 446 Q${cx} 420 ${cx + 33} 444 Q${cx} 470 ${cx - 33} 446 Z"/></clipPath>
  <g clip-path="url(#${id}clip)">
    <path d="M${cx - 30} 449 q9 -3 15 1 M${cx + 18} 450 q6 -4 12 -2 M${cx - 26} 442 q6 2 10 0" stroke="#c9605a" stroke-width=".9" fill="none" opacity=".55"/>
    <g id="${id}iris"><circle cx="${cx}" cy="445" r="13.5" fill="url(#dfiris)"/><circle cx="${cx}" cy="445" r="13.5" fill="none" stroke="#1d2a2a" stroke-width="2"/>
      <circle cx="${cx}" cy="445" r="5.6" fill="#070707"/><circle cx="${cx - 4}" cy="440" r="3" fill="#fff" opacity=".95"/><circle cx="${cx + 4}" cy="449" r="1.3" fill="#fff" opacity=".6"/></g>
    <path d="M${cx - 33} 446 Q${cx} 420 ${cx + 33} 444" fill="none" stroke="#3a1e12" stroke-width="6" opacity=".35"/>
  </g>
  <path d="M${cx - 34} 446 Q${cx} 419 ${cx + 34} 444" fill="none" stroke="#2a160c" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M${cx - 31} 448 Q${cx} 469 ${cx + 31} 446" fill="none" stroke="#8a4f3a" stroke-width="1.4" opacity=".8"/>
  <path d="M${cx - 28} 451 Q${cx} 470 ${cx + 28} 450" fill="none" stroke="#f6d2c0" stroke-width="1.2" opacity=".5"/>
  ${lashes(cx, 446, 33)}
</g>`
const ear = (id, flip) => `<g id="${id}"><path class="rim" fill="url(#dfear)" stroke="#7d4630" stroke-width="2.4"/><path class="cup" fill="#a95b44" opacity=".75"/><path class="fold" fill="none" stroke="#7d4630" stroke-width="1.6" opacity=".7"/></g>`

const SVG = `<svg id="doorface" viewBox="0 0 600 760" xmlns="${NS}" role="img" aria-label="A startled listener, eyes wide, following a glowing sphere of sound that floats above his head and lifts his ears on two strings">
<defs>
  <radialGradient id="dfskin" cx="46%" cy="36%" r="72%"><stop offset="0" stop-color="#f3c7a2"/><stop offset=".45" stop-color="#dfa47c"/><stop offset=".8" stop-color="#c0805a"/><stop offset="1" stop-color="#93573a"/></radialGradient>
  <radialGradient id="dfshade" cx="50%" cy="42%" r="62%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3a1608" stop-opacity=".55"/></radialGradient>
  <linearGradient id="dfear" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c98a64"/><stop offset=".6" stop-color="#e2a27e"/><stop offset="1" stop-color="#ec9e86"/></linearGradient>
  <radialGradient id="dfsclera" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fffdf7"/><stop offset=".75" stop-color="#f1e6d8"/><stop offset="1" stop-color="#cdb5a2"/></radialGradient>
  <radialGradient id="dfiris" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#c9a457"/><stop offset=".35" stop-color="#7f8a5e"/><stop offset=".8" stop-color="#4a6a72"/><stop offset="1" stop-color="#243a40"/></radialGradient>
  <radialGradient id="dforb" cx="38%" cy="32%" r="68%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".3" stop-color="#ffd84d" stop-opacity=".92"/><stop offset=".75" stop-color="#ff8f2e" stop-opacity=".45"/><stop offset="1" stop-color="#ff7a1a" stop-opacity=".15"/></radialGradient>
  <radialGradient id="dfglow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd23c" stop-opacity=".5"/><stop offset="1" stop-color="#ffd23c" stop-opacity="0"/></radialGradient>
  <radialGradient id="dfwarm" cx="50%" cy="20%" r="80%"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".22"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient>
  <linearGradient id="dfshirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b896"/><stop offset="1" stop-color="#7d6e55"/></linearGradient>
  <filter id="dfpores" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="1.25" numOctaves="2" seed="4" result="fine"/>
    <feDiffuseLighting in="fine" surfaceScale="1.4" lighting-color="#fff2e6" result="lit"><feDistantLight azimuth="230" elevation="58"/></feDiffuseLighting>
    <feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="9" result="blot"/>
    <feColorMatrix in="blot" type="matrix" values="0 0 0 0 .75  0 0 0 0 .25  0 0 0 0 .2  1.2 0 0 0 -.45" result="red"/>
    <feBlend in="SourceGraphic" in2="lit" mode="multiply" result="pored"/>
    <feComposite in="red" in2="SourceGraphic" operator="in" result="redin"/>
    <feBlend in="redin" in2="pored" mode="multiply" result="skin"/>
    <feComposite in="skin" in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="dfstubble" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="1" seed="2" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .16  0 0 0 0 .1  0 0 0 0 .06  0 0 0 9 -4.6"/>
  </filter>
  <filter id="dfweave"><feTurbulence type="turbulence" baseFrequency=".9 .12" numOctaves="2" seed="5" result="w"/><feColorMatrix in="w" type="saturate" values="0" result="g"/><feBlend in="SourceGraphic" in2="g" mode="multiply"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <filter id="dfsoft"><feGaussianBlur stdDeviation="3"/></filter>
  <clipPath id="dfface"><path d="M300 312 C384 312 424 372 424 446 C424 508 410 552 384 588 C360 620 330 638 300 638 C270 638 240 620 216 588 C190 552 176 508 176 446 C176 372 216 312 300 312 Z"/></clipPath>
  <filter id="dfmaskblur"><feGaussianBlur stdDeviation="7"/></filter>
  <mask id="dfbeard"><rect width="600" height="760" fill="#000"/><g filter="url(#dfmaskblur)">
    <path d="M190 520 C200 600 250 640 300 640 C350 640 400 600 410 520 C396 560 372 588 348 596 C336 560 318 548 300 548 C282 548 264 560 252 596 C228 588 204 560 190 520 Z" fill="#fff"/>
    <path d="M262 528 C280 518 320 518 338 528 C330 536 318 538 300 536 C282 538 270 536 262 528 Z" fill="#fff"/>
    </g></mask>
  <linearGradient id="dfbeardfade" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#000" stop-opacity=".4"/><stop offset=".8" stop-color="#000" stop-opacity="0"/></linearGradient>
</defs>
<g id="dfstrings" stroke="#e6dcc4" stroke-width="1.6" opacity=".8" fill="none"><path id="dfsl"/><path id="dfsr"/></g>
<!-- shoulders, rough linen shirt, neck -->
<path d="M36 760 C56 664 166 622 244 612 L356 612 C434 622 544 664 564 760 Z" fill="url(#dfshirt)" filter="url(#dfweave)"/>
<path d="M244 612 L284 690 L300 660 L316 690 L356 612" fill="#9b8a6c" stroke="#5e5140" stroke-width="2"/>
<path d="M252 560 L250 626 Q300 664 350 626 L348 560 Z" fill="#b97a55"/>
<path d="M252 600 Q300 640 348 600 L348 580 Q300 616 252 580 Z" fill="#7d4a30" opacity=".45"/>
<path d="M290 676 q10 30 4 60" stroke="#2a1a10" stroke-width="2" fill="none" opacity=".7"/>
<!-- the back of the hair, then the ears -->
<path d="M164 430 C156 330 220 290 300 290 C380 290 444 330 436 430 C446 500 456 560 444 610 C424 590 414 540 410 480 L190 480 C186 540 176 590 156 610 C144 560 154 500 164 430 Z" fill="#24160c"/>
<!-- the face -->
<g clip-path="url(#dfface)">
  <rect x="170" y="300" width="260" height="345" fill="url(#dfskin)" filter="url(#dfpores)"/>
  <rect x="170" y="300" width="260" height="345" fill="url(#dfshade)"/>
  <rect x="170" y="300" width="260" height="345" fill="#2a1a10" filter="url(#dfstubble)" mask="url(#dfbeard)"/>
  <!-- forehead creases, lifted with the brows -->
  <g fill="none" stroke-linecap="round">
    <path d="M232 352 Q266 340 300 346 Q334 340 368 352" stroke="#8a4f34" stroke-width="2.4" opacity=".55"/><path d="M232 355 Q266 343 300 349 Q334 343 368 355" stroke="#ffe0c4" stroke-width="1.4" opacity=".35"/>
    <path d="M222 368 Q262 354 300 362 Q338 354 378 368" stroke="#8a4f34" stroke-width="2.6" opacity=".6"/><path d="M222 371 Q262 357 300 365 Q338 357 378 371" stroke="#ffe0c4" stroke-width="1.4" opacity=".35"/>
    <path d="M238 383 Q270 374 300 380 Q330 374 362 383" stroke="#8a4f34" stroke-width="2" opacity=".45"/>
    <path d="M292 398 q8 -8 16 0" stroke="#8a4f34" stroke-width="1.6" opacity=".45"/>
  </g>
  <!-- cheekbones and the hollows under them -->
  <ellipse cx="226" cy="500" rx="30" ry="18" fill="#e07c64" opacity=".25" filter="url(#dfsoft)"/><ellipse cx="374" cy="500" rx="30" ry="18" fill="#e07c64" opacity=".25" filter="url(#dfsoft)"/>
  <path d="M196 520 Q214 560 240 580" stroke="#7a3f28" stroke-width="10" opacity=".14" fill="none" filter="url(#dfsoft)"/><path d="M404 520 Q386 560 360 580" stroke="#7a3f28" stroke-width="10" opacity=".14" fill="none" filter="url(#dfsoft)"/>
  <!-- the nose: a lit bridge, a round tip, nostrils pulled wide -->
  <path d="M292 430 C290 470 282 494 278 508" stroke="#8a4f34" stroke-width="3" fill="none" opacity=".45"/>
  <path d="M304 428 C306 466 312 490 316 500" stroke="#ffe2c8" stroke-width="5" fill="none" opacity=".4" filter="url(#dfsoft)"/>
  <ellipse cx="300" cy="508" rx="20" ry="15" fill="#e59c78" opacity=".55"/><ellipse cx="303" cy="502" rx="7" ry="5" fill="#fff0de" opacity=".55"/>
  <path d="M272 512 C266 500 272 492 282 498 M328 512 C334 500 328 492 318 498" stroke="#7d4630" stroke-width="2.4" fill="none"/>
  <ellipse cx="286" cy="517" rx="7" ry="3.5" fill="#3c1a10"/><ellipse cx="314" cy="517" rx="7" ry="3.5" fill="#3c1a10"/>
  <!-- the folds from the nose to the mouth, deep with the grimace -->
  <path d="M268 506 C252 530 250 552 256 572" stroke="#7d4630" stroke-width="3" fill="none" opacity=".55"/><path d="M332 506 C348 530 350 552 344 572" stroke="#7d4630" stroke-width="3" fill="none" opacity=".55"/>
  <!-- the mouth: lips drawn back over clenched, parted teeth -->
  <path d="M256 566 C272 548 290 546 300 550 C310 546 328 548 344 566 C330 590 314 598 300 598 C286 598 270 590 256 566 Z" fill="#5a2018"/>
  <path d="M262 565 C278 556 322 556 338 565 L336 574 C320 568 280 568 264 574 Z" fill="#f2eadb"/>
  <path d="M276 558 v14 M288 556 v15 M300 555 v15 M312 556 v15 M324 558 v14" stroke="#b9ab94" stroke-width="1.2"/>
  <path d="M268 584 C282 590 318 590 332 584 L328 578 C316 582 284 582 272 578 Z" fill="#e6dccb"/>
  <path d="M256 566 C272 548 290 546 300 550 C310 546 328 548 344 566 C326 554 274 554 256 566 Z" fill="#b5654f"/>
  <path d="M260 572 C276 600 324 600 340 572 C326 606 274 606 260 572 Z" fill="#b5654f"/>
  <path d="M282 594 Q300 600 318 594" stroke="#f0b49a" stroke-width="2" fill="none" opacity=".6"/>
  <path d="M286 530 q14 6 28 0" stroke="#8a4f34" stroke-width="1.6" fill="none" opacity=".5"/>
  <!-- brows and eyes -->
  ${brow(250, -1)}${brow(350, 1)}
  ${eye("dfel", 252)}${eye("dfer", 348)}
</g>
<path d="M300 312 C384 312 424 372 424 446 C424 508 410 552 384 588 C360 620 330 638 300 638 C270 638 240 620 216 588 C190 552 176 508 176 446 C176 372 216 312 300 312 Z" fill="none" stroke="#6e3c27" stroke-width="2"/>
<!-- the hair over all, strand by strand -->
<g fill="none" stroke-linecap="round">${hair()}</g>
<!-- the ears, poking out through the hair -->
${ear("dfearl", 1)}${ear("dfearr", -1)}
<!-- the sphere -->
<g id="dfsphere">
  <circle r="140" fill="url(#dfglow)"/>
  <g fill="none" stroke="#ffd23c" stroke-width="2"><circle id="dfring1" r="70"/><circle id="dfring2" r="70"/></g>
  <circle r="58" fill="url(#dforb)" stroke="#fff3c4" stroke-width="2"/>
  <g fill="none" stroke="#7a3d10" stroke-width="1.3" opacity=".6"><ellipse rx="58" ry="17"/><ellipse cy="-21" rx="50" ry="13"/><ellipse cy="21" rx="50" ry="13"/><ellipse id="dfm1" rx="40" ry="58"/><ellipse id="dfm2" rx="20" ry="58"/><ellipse id="dfm3" rx="5" ry="58"/></g>
  <g fill="#fff8e0" opacity=".32"><ellipse cx="-22" rx="20" ry="11"/><ellipse cx="22" rx="20" ry="11"/><ellipse cy="-22" rx="10" ry="18"/><ellipse cy="22" rx="10" ry="18"/></g>
  <ellipse cx="-18" cy="-24" rx="15" ry="8" fill="#fff" opacity=".6" transform="rotate(-30 -18 -24)"/>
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
    const ears = [{g: $("dfearl"), base: [176, 490], root: [178, 418], side: -1}, {g: $("dfearr"), base: [424, 490], root: [422, 418], side: 1}]
    const strings = [$("dfsl"), $("dfsr")], irises = [{g: $("dfeliris"), c: [252, 445]}, {g: $("dferiris"), c: [348, 445]}]
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    let look = [0, 0]
    const frame = now => {
        if (door.hidden || !svg.isConnected) {return}
        const t = still ? 2 : now / 1000
        // the sphere wanders above his head
        const x = 300 + Math.sin(t * .42) * 128 + Math.sin(t * 1.1) * 18, y = 150 + Math.sin(t * .73 + 1) * 46 + Math.cos(t * .31) * 14
        sphere.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
        const ph = t * .9; m.forEach((e, i) => e.setAttribute("rx", (Math.abs(Math.cos(ph + i * Math.PI / 3)) * 58).toFixed(1)))
        rings.forEach((r, i) => {const u = ((t / 3.2) + i / 2) % 1; r.setAttribute("r", (62 + u * 90).toFixed(1)); r.setAttribute("opacity", ((1 - u) * .55).toFixed(2))})
        ;[...motes.children].forEach((c, i) => {const a = t * (.6 + i * .07) + i * 2.1, r = 72 + (i % 5) * 9; c.setAttribute("cx", (Math.cos(a) * r).toFixed(1)); c.setAttribute("cy", (Math.sin(a) * r * .45).toFixed(1)); c.setAttribute("opacity", (.35 + .5 * Math.abs(Math.sin(a * 1.7))).toFixed(2))})
        // the strings pull each ear tip toward the sphere: the ears stretch and lean as it goes
        ears.forEach((E, i) => {
            const [bx, by] = E.base, [rx, ry] = E.root, hx = x + E.side * 34, hy = y + 44, dx = hx - bx, dy = hy - by, len = Math.hypot(dx, dy), reach = Math.min(len - 26, Math.max(120, len * .78)), ux = dx / len, uy = dy / len
            const tx = bx + ux * reach, ty = by + uy * reach, nx = -uy * E.side, ny = ux * E.side, w = 52
            const rim = `M${bx} ${by} C${bx + nx * w + ux * 40} ${by + ny * w + uy * 40} ${tx + nx * 30 - ux * 70} ${ty + ny * 30 - uy * 70} ${tx} ${ty} C${tx - nx * 10 - ux * 60} ${ty - ny * 10 - uy * 60} ${rx - nx * 8 + ux * 30} ${ry - ny * 8 + uy * 30} ${rx} ${ry} Z`
            const cx = bx + ux * reach * .5 + nx * 14, cy = by + uy * reach * .5 + ny * 14
            const cup = `M${bx + nx * 4 + ux * 20} ${by + ny * 4 + uy * 20} C${bx + nx * 32 + ux * 60} ${by + ny * 32 + uy * 60} ${tx + nx * 16 - ux * 50} ${ty + ny * 16 - uy * 50} ${tx - ux * 14} ${ty - uy * 14} C${cx - nx * 4} ${cy - ny * 4} ${rx + ux * 30} ${ry + uy * 30} ${bx + nx * 4 + ux * 20} ${by + ny * 4 + uy * 20} Z`
            const fold = `M${bx + nx * 10 + ux * 26} ${by + ny * 10 + uy * 26} Q${cx + nx * 18} ${cy + ny * 18} ${tx - ux * 30 + nx * 4} ${ty - uy * 30 + ny * 4}`
            const [r1, c1, f1] = E.g.children; r1.setAttribute("d", rim); c1.setAttribute("d", cup); f1.setAttribute("d", fold)
            strings[i].setAttribute("d", `M${tx.toFixed(1)} ${ty.toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)}`)
        })
        // and his eyes follow it, a little behind
        const want = irises.map(({c}) => {const dx = x - c[0], dy = y - c[1], d = Math.hypot(dx, dy); return [dx / d, dy / d]})
        look = look.map((v, i) => v + ((want[0][i] + want[1][i]) / 2 - v) * .12)
        irises.forEach(({g, c}, k) => {const own = want[k], ox = (look[0] * .7 + own[0] * .3) * 15, oy = Math.max(-10, (look[1] * .7 + own[1] * .3) * 11); g.setAttribute("transform", `translate(${ox.toFixed(1)} ${oy.toFixed(1)})`)})
        if (!still) {requestAnimationFrame(frame)}
    }
    requestAnimationFrame(frame)
}
