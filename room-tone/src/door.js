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
<linearGradient id="dfhair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e4628"/><stop offset=".55" stop-color="#4a2e19"/><stop offset="1" stop-color="#2e1c0f"/></linearGradient>
<linearGradient id="dftooth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9dcc0"/><stop offset=".35" stop-color="#fbf6ea"/><stop offset="1" stop-color="#d9ccb2"/></linearGradient>
<radialGradient id="dftongue" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#e2737a"/><stop offset=".6" stop-color="#b8434a"/><stop offset="1" stop-color="#7c2430"/></radialGradient>
<radialGradient id="dfsocket" cx="50%" cy="50%" r="50%"><stop offset=".45" stop-color="#6b3422" stop-opacity=".42"/><stop offset="1" stop-color="#6b3422" stop-opacity="0"/></radialGradient>
<radialGradient id="dfshade" cx="46%" cy="40%" r="60%"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#4a1c0c" stop-opacity=".45"/></radialGradient>
<filter id="dfpores" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="fine"/>
  <feDiffuseLighting in="fine" surfaceScale="1.1" lighting-color="#fff4ea" result="lit"><feDistantLight azimuth="230" elevation="62"/></feDiffuseLighting>
  <feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="3" seed="9" result="blot"/>
  <feColorMatrix in="blot" type="matrix" values="0 0 0 0 .8  0 0 0 0 .35  0 0 0 0 .3  1 0 0 0 -.42" result="red"/>
  <feBlend in="SourceGraphic" in2="lit" mode="multiply" result="pored"/>
  <feComposite in="red" in2="SourceGraphic" operator="in" result="redin"/>
  <feBlend in="redin" in2="pored" mode="multiply" result="skin"/>
  <feComposite in="skin" in2="SourceGraphic" operator="in"/>
</filter>
<filter id="dfenamel" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".35 2.2" numOctaves="2" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .55  0 0 0 0 .48  0 0 0 0 .36  0 0 0 .5 -.12" result="streak"/><feComposite in="streak" in2="SourceGraphic" operator="in" result="s"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/></feMerge></filter>
<filter id="dfpapillae" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="3" result="n"/><feDiffuseLighting in="n" surfaceScale="1.4" lighting-color="#ffd8dc" result="l"><feDistantLight azimuth="250" elevation="55"/></feDiffuseLighting><feBlend in="SourceGraphic" in2="l" mode="multiply" result="b"/><feComposite in="b" in2="SourceGraphic" operator="in"/></filter>
<filter id="dfsoft"><feGaussianBlur stdDeviation="4"/></filter>
<radialGradient id="dfgold" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".45" stop-color="#ffb627"/><stop offset="1" stop-color="#e07a12"/></radialGradient>
<clipPath id="dfsignclip"><path d="M-58 0 a58 58 0 1 0 116 0 a58 58 0 1 0 -116 0 M-29.0 -29.0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-29.0 29.0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-58.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M0.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-29.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 " clip-rule="evenodd"/></clipPath>
<clipPath id="dfbackclip"><path d="M300 226 C200 226 140 280 136 380 C130 470 116 540 110 610 C106 650 96 690 100 720 L180 720 C176 690 190 660 196 630 L404 630 C410 660 424 690 420 720 L500 720 C504 690 494 650 490 610 C484 540 470 470 464 380 C460 280 400 226 300 226 Z"/></clipPath><clipPath id="dflockclip"><path d="M184 318 C156 372 150 452 158 520 C164 580 150 640 158 700 L198 704 C204 650 214 600 206 540 C198 476 196 400 212 330 Z"/><path d="M416 318 C444 372 450 452 442 520 C436 580 450 640 442 700 L402 704 C396 650 386 600 394 540 C402 476 404 400 388 330 Z"/></clipPath>
<clipPath id="dfcap"><path d="M168 404 C152 278 222 238 300 238 C378 238 448 278 432 404 C420 352 398 318 362 304 C336 296 314 292 300 304 C286 292 264 296 238 304 C202 318 180 352 168 404 Z"/></clipPath>
<clipPath id="dfhead"><ellipse cx="300" cy="432" rx="128" ry="160"/></clipPath>
<clipPath id="dfmouthclip"><ellipse cx="300" cy="540" rx="32" ry="40"/></clipPath>
<clipPath id="dfeyeL"><ellipse cx="244" cy="418" rx="31" ry="17"/></clipPath>
<clipPath id="dfeyeR"><ellipse cx="356" cy="418" rx="31" ry="17"/></clipPath>
</defs>
<g id="dfstrings" stroke="#cfc6b0" stroke-width="2" opacity=".75" fill="none"><path id="dfsl"/><path id="dfsr"/></g>
<path d="M300 226 C200 226 140 280 136 380 C130 470 116 540 110 610 C106 650 96 690 100 720 L180 720 C176 690 190 660 196 630 L404 630 C410 660 424 690 420 720 L500 720 C504 690 494 650 490 610 C484 540 470 470 464 380 C460 280 400 226 300 226 Z" fill="url(#dfhair)"/>
<g fill="none" stroke-linecap="round" id="dfback" clip-path="url(#dfbackclip)"></g>
<path d="M40 720 C60 628 168 592 246 582 L354 582 C432 592 540 628 560 720 Z" fill="#2c3a42"/>
<path d="M246 582 L300 642 L354 582" fill="none" stroke="#1b252b" stroke-width="6"/>
<path d="M252 540 L252 600 Q300 630 348 600 L348 540 Z" fill="#b97a55"/>
${ear("dfearl", 1)}${ear("dfearr", -1)}
<g id="dfclips" fill="#c8a24a" stroke="#5b4416" stroke-width="2"><rect id="dfcl" x="-9" y="-13" width="18" height="26" rx="3"/><rect id="dfcr" x="-9" y="-13" width="18" height="26" rx="3"/></g>
<ellipse cx="300" cy="432" rx="128" ry="160" fill="url(#dfskin)" filter="url(#dfpores)"/>
<g clip-path="url(#dfhead)">
  <ellipse cx="300" cy="432" rx="128" ry="160" fill="url(#dfshade)"/>
  <!-- eye sockets, the shadow under the brow bone, and the soft bags under each eye -->
  <ellipse cx="244" cy="414" rx="46" ry="30" fill="url(#dfsocket)"/><ellipse cx="356" cy="414" rx="46" ry="30" fill="url(#dfsocket)"/>
  <path d="M206 400 Q244 384 282 400" stroke="#7a3d26" stroke-width="7" fill="none" opacity=".22" filter="url(#dfsoft)"/><path d="M318 400 Q356 384 394 400" stroke="#7a3d26" stroke-width="7" fill="none" opacity=".22" filter="url(#dfsoft)"/>
  <path d="M218 440 Q244 452 270 440" stroke="#7a3d26" stroke-width="5" fill="none" opacity=".22" filter="url(#dfsoft)"/><path d="M330 440 Q356 452 382 440" stroke="#7a3d26" stroke-width="5" fill="none" opacity=".22" filter="url(#dfsoft)"/>
  <path d="M222 446 Q244 456 266 446" stroke="#8a4f34" stroke-width="1.2" fill="none" opacity=".45"/><path d="M334 446 Q356 456 378 446" stroke="#8a4f34" stroke-width="1.2" fill="none" opacity=".45"/>
  <!-- the light down the nose and on the forehead, the shadow beside the nose -->
  <path d="M302 400 C304 440 310 464 314 480" stroke="#fff0dc" stroke-width="8" fill="none" opacity=".25" filter="url(#dfsoft)"/>
  <ellipse cx="300" cy="350" rx="50" ry="20" fill="#fff0dc" opacity=".14" filter="url(#dfsoft)"/>
  <path d="M286 430 C282 456 276 474 274 486" stroke="#7a3d26" stroke-width="6" fill="none" opacity=".16" filter="url(#dfsoft)"/>
  <!-- the folds from the nose to the open mouth, and under the lower lip -->
  <path d="M266 492 C254 512 252 530 258 548" stroke="#8a4f34" stroke-width="2" fill="none" opacity=".4"/><path d="M334 492 C346 512 348 530 342 548" stroke="#8a4f34" stroke-width="2" fill="none" opacity=".4"/>
  <ellipse cx="300" cy="596" rx="26" ry="8" fill="#7a3d26" opacity=".2" filter="url(#dfsoft)"/>
</g>
<ellipse cx="300" cy="432" rx="128" ry="160" fill="none" stroke="#8a5236" stroke-width="2.5"/>
<path d="M168 404 C152 278 222 238 300 238 C378 238 448 278 432 404 C420 352 398 318 362 304 C336 296 314 292 300 304 C286 292 264 296 238 304 C202 318 180 352 168 404 Z" fill="url(#dfhair)"/>
<g fill="none" stroke-linecap="round" id="dfstrands" clip-path="url(#dfcap)"></g><g fill="none" stroke-linecap="round" id="dffringe"></g>
<path d="M196 290 C226 250 270 240 300 240 C330 240 374 250 404 290" stroke="#b07e52" stroke-width="3" fill="none" opacity=".5"/>
<path d="M184 318 C156 372 150 452 158 520 C164 580 150 640 158 700 L198 704 C204 650 214 600 206 540 C198 476 196 400 212 330 Z" fill="url(#dfhair)"/><path d="M416 318 C444 372 450 452 442 520 C436 580 450 640 442 700 L402 704 C396 650 386 600 394 540 C402 476 404 400 388 330 Z" fill="url(#dfhair)"/>
<g fill="none" stroke-linecap="round" id="dflocks" clip-path="url(#dflockclip)"></g>
<path id="dfbl" d="M206 384 Q240 360 276 378" fill="none" stroke="#2a1a10" stroke-width="7" stroke-linecap="round"/>
<path id="dfbr" d="M324 378 Q360 360 394 384" fill="none" stroke="#2a1a10" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="244" cy="418" rx="31" ry="17" fill="#fbf6ea" stroke="#5a3424" stroke-width="2.5"/>
<g clip-path="url(#dfeyeL)"><g id="dfeliris"><circle cx="244" cy="418" r="15" fill="#4b6d7a"/><circle cx="244" cy="418" r="7" fill="#111"/><circle cx="240" cy="414" r="2.6" fill="#fff" opacity=".9"/></g><path d="M220 426 q8-4 14 0 M262 428 q6-5 12-1" stroke="#d98a80" stroke-width="1.2" fill="none"/></g>
<ellipse cx="356" cy="418" rx="31" ry="17" fill="#fbf6ea" stroke="#5a3424" stroke-width="2.5"/>
<g clip-path="url(#dfeyeR)"><g id="dferiris"><circle cx="356" cy="418" r="15" fill="#4b6d7a"/><circle cx="356" cy="418" r="7" fill="#111"/><circle cx="352" cy="414" r="2.6" fill="#fff" opacity=".9"/></g><path d="M332 428 q8-4 14 0 M372 426 q6-5 12-1" stroke="#d98a80" stroke-width="1.2" fill="none"/></g>
<path d="M212 412 Q244 396 276 412" fill="none" stroke="#5a3424" stroke-width="3.5"/><path d="M324 412 Q356 396 388 412" fill="none" stroke="#5a3424" stroke-width="3.5"/>
<ellipse cx="216" cy="420" rx="4" ry="3" fill="#d98880"/><ellipse cx="384" cy="420" rx="4" ry="3" fill="#d98880"/>
<path d="M214 404 Q244 388 276 402" stroke="#7a4430" stroke-width="1.6" fill="none" opacity=".6"/><path d="M324 402 Q356 388 386 404" stroke="#7a4430" stroke-width="1.6" fill="none" opacity=".6"/>
<path d="M216 426 Q244 440 272 426" stroke="#7a4430" stroke-width="1.6" fill="none" opacity=".7"/><path d="M328 426 Q356 440 384 426" stroke="#7a4430" stroke-width="1.6" fill="none" opacity=".7"/>
<g stroke="#2a160c" stroke-width="1.1" stroke-linecap="round" opacity=".7" id="dflashes"></g>
<path d="M300 424 C296 452 288 474 284 486 C292 494 308 494 316 486" fill="none" stroke="#8a5236" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="222" cy="478" rx="22" ry="12" fill="#e0806a" opacity=".35"/><ellipse cx="378" cy="478" rx="22" ry="12" fill="#e0806a" opacity=".35"/>
<ellipse cx="300" cy="540" rx="34" ry="42" fill="url(#dfmouth)" stroke="#6a2a1c" stroke-width="3"/>
<g clip-path="url(#dfmouthclip)">
  <path d="M266 512 Q300 498 334 512 L334 522 Q300 510 266 522 Z" fill="#c05a5e"/>
  <g id="dfteeth" filter="url(#dfenamel)"></g>
  <ellipse cx="300" cy="534" rx="30" ry="9" fill="#000" opacity=".35" filter="url(#dfsoft)"/>
  <path d="M276 574 Q300 548 324 574 Q326 586 300 590 Q274 586 276 574 Z" fill="url(#dftongue)" filter="url(#dfpapillae)"/>
  <path d="M300 558 Q299 572 300 586" stroke="#7c2430" stroke-width="1.6" fill="none" opacity=".6"/>
  <ellipse cx="292" cy="566" rx="7" ry="3" fill="#ffd0d4" opacity=".4"/>
  <path d="M270 580 Q300 592 330 580 L330 600 L270 600 Z" fill="#c05a5e"/>
</g>
<ellipse cx="300" cy="540" rx="34" ry="42" fill="none" stroke="#a04a3a" stroke-width="4" opacity=".7"/>
<path d="M272 504 Q300 494 328 504" stroke="#ffd8c8" stroke-width="1.5" fill="none" opacity=".4"/>
<g id="dfsphere">
  <circle r="120" fill="url(#dfglow)"/>
  <g fill="none" stroke="#ffd23c" stroke-width="2"><circle id="dfring1" r="70"/><circle id="dfring2" r="70"/></g>
  <g id="dfsign">
    <circle r="58" fill="#2a1830" opacity=".55"/>
    <path d="M-58 0 a58 58 0 1 0 116 0 a58 58 0 1 0 -116 0 M-29.0 -29.0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-29.0 29.0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-58.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M0.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-29.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 " fill="url(#dfgold)" fill-rule="evenodd"/>
    <g clip-path="url(#dfsignclip)" opacity=".75"><circle cx="-20" cy="-26" r="9" fill="#fff6c8" filter="url(#dfsoft)"/><circle cx="24" cy="18" r="12" fill="#ffe27a" filter="url(#dfsoft)"/><circle cx="-30" cy="22" r="6" fill="#fff6c8" filter="url(#dfsoft)"/><circle cx="16" cy="-34" r="5" fill="#fff" filter="url(#dfsoft)"/></g>
    <path d="M-58 0 a58 58 0 1 0 116 0 a58 58 0 1 0 -116 0 M-29.0 -29.0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-29.0 29.0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-58.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M0.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 M-29.0 0 a29.0 29.0 0 1 0 58.0 0 a29.0 29.0 0 1 0 -58.0 0 " fill="none" stroke="#fff1b8" stroke-width=".8" opacity=".55"/>
  </g>
  <g id="dfmotes" fill="#fff2b0"></g>
</g>
</svg>`

// The orb's sound: a slow shimmering chord with a breath of air in it, placed where the figure floats and encoded as UHJ,
// the stereo form of first-order ambisonics. From the angles it makes W, X and Y, then
//   S = 0.9397 W + 0.1856 X,   D = j(-0.3420 W + 0.5099 X) + 0.6555 Y,   L = (S + D) / 2,   R = (S - D) / 2
// where j is a 90 degree shift, made by two chains of all-pass filters whose outputs stay a quarter turn apart.
function orbSound() {
    const C = new AudioContext(), out = C.createGain(); out.gain.value = 0; out.connect(C.destination)
    const src = C.createGain(); src.gain.value = 1
    for (const [f, g] of [[196, .3], [293.66, .22], [392, .16], [587.33, .08], [783.99, .04]]) {
        const o = C.createOscillator(), a = C.createGain(), lfo = C.createOscillator(), dep = C.createGain(); o.type = "sine"; o.frequency.value = f; a.gain.value = g
        lfo.frequency.value = .13 + f / 4000; dep.gain.value = f * .004; lfo.connect(dep).connect(o.frequency); o.connect(a).connect(src); o.start(); lfo.start()
    }
    {   // air: soft noise through a slowly swept band
        const n = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) {d[i] = Math.random() * 2 - 1}
        const b = C.createBufferSource(), bp = C.createBiquadFilter(), g = C.createGain(), sw = C.createOscillator(), sd = C.createGain(); b.buffer = n; b.loop = true; bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 6; g.gain.value = .05
        sw.frequency.value = .07; sd.gain.value = 900; sw.connect(sd).connect(bp.frequency); b.connect(bp).connect(g).connect(src); b.start(); sw.start()
    }
    {   // the slow swell, like the figure breathing
        const t = C.createOscillator(), td = C.createGain(); t.frequency.value = 1.7 / (2 * Math.PI); td.gain.value = .25; t.connect(td).connect(src.gain); t.start()
    }
    const chain = (as, delay) => {let node = C.createGain(), head = node; if (delay) {const dl = C.createDelay(.01); dl.delayTime.value = 1 / C.sampleRate; node.connect(dl); node = dl} for (const a of as) {const f = C.createIIRFilter([a, 0, -1], [1, 0, -a]); node.connect(f); node = f} return {head, tail: node}}
    const quad = chain([.47940086558884, .87621849353931, .97659758950819, .99749925593555], true), ref = chain([.16175849836770, .73302893234149, .94534970032911, .99059915668453], false)
    src.connect(ref.head); src.connect(quad.head)
    const merge = C.createChannelMerger(2), gains = [0, 1, 2, 3].map(() => C.createGain())
    ref.tail.connect(gains[0]).connect(merge, 0, 0); quad.tail.connect(gains[1]).connect(merge, 0, 0); ref.tail.connect(gains[2]).connect(merge, 0, 1); quad.tail.connect(gains[3]).connect(merge, 0, 1)
    merge.connect(out)
    return {
        C,
        place(az, el) {   // az: radians, positive to the left; el: radians, up
            const cx = Math.cos(az) * Math.cos(el), sy = Math.sin(az) * Math.cos(el), w = Math.SQRT1_2, S = .9396926 * w + .185574 * cx, J = -.3420201 * w + .5098604 * cx, Y = .6554516 * sy, t = C.currentTime
            gains[0].gain.setTargetAtTime(.5 * (S + Y), t, .05); gains[1].gain.setTargetAtTime(.5 * J, t, .05); gains[2].gain.setTargetAtTime(.5 * (S - Y), t, .05); gains[3].gain.setTargetAtTime(-.5 * J, t, .05)
        },
        fade(on, slow) {out.gain.setTargetAtTime(on ? .32 : 0, C.currentTime, on ? .6 : slow ? slow / 3 : .25); if (!on) {setTimeout(() => {if (out.gain.value < .01) {C.suspend()}}, (slow ?? 1.5) * 1000 + 600)} else {C.resume().catch(() => {})}},
    }
}

export function drawDoor() {
    const door = document.getElementById("door"), old = document.getElementById("doorface"); if (!door) {return}
    const box = document.createElement("div"); box.innerHTML = SVG; const svg = box.firstElementChild
    if (old) {old.replaceWith(svg)} else {door.prepend(svg)}
    const $ = id => svg.getElementById ? svg.getElementById(id) : svg.querySelector("#" + id)
    {   // hair strands over the cap, lashes, and teeth one by one
        const tones = ["#7a4e2a", "#5c3a1f", "#8a5a32", "#4a2f1a", "#9a6a40", "#3a2414", "#b07e52"]; let h = ""
        const wave = (x0, y0, x1, y1, amp, w, c, o) => {let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`; const n = 6; for (let k = 1; k <= n; k++) {const u = k / n, x = x0 + (x1 - x0) * u + Math.sin(u * 7 + x0) * amp, y = y0 + (y1 - y0) * u, px = x0 + (x1 - x0) * (u - .5 / n) - Math.sin(u * 7 + x0) * amp * .6, py = y0 + (y1 - y0) * (u - .5 / n); d += ` Q${px.toFixed(1)} ${py.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`} return `<path d="${d}" stroke="${c}" stroke-width="${w.toFixed(2)}" opacity="${o.toFixed(2)}"/>`}
        let b = ""; for (let i = 0; i < 140; i++) {const x0 = 140 + rnd() * 320, side = x0 < 300 ? -1 : 1; b += wave(x0, 240 + rnd() * 80, x0 + side * (10 + rnd() * 40), 640 + rnd() * 80, 4 + rnd() * 8, 1.2 + rnd() * 2.4, tones[(rnd() * tones.length) | 0], .4 + rnd() * .5)}
        $("dfback").innerHTML = b; b = ""
        for (let i = 0; i < 90; i++) {const left = i % 2 === 0, x0 = left ? 176 + rnd() * 34 : 390 + rnd() * 34, x1 = left ? 150 + rnd() * 54 : 396 + rnd() * 54; b += wave(x0, 318 + rnd() * 20, x1, 690 + rnd() * 16, 3 + rnd() * 6, 1.1 + rnd() * 2.2, tones[(rnd() * tones.length) | 0], .5 + rnd() * .5)}
        $("dflocks").innerHTML = b
        for (let i = 0; i < 120; i++) {const u = rnd(), a = Math.PI * (1.05 + u * .9), r = 118 + rnd() * 18, x0 = 300 + Math.cos(a) * r * .2, y0 = 262 + rnd() * 10, x1 = 300 + Math.cos(a) * r, y1 = 432 + Math.sin(a) * r * 1.18 + 40 + rnd() * 30, mx = (x0 + x1) / 2 + Math.cos(a) * 26, my = Math.min(y0, y1) + 8; h += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${tones[(rnd() * tones.length) | 0]}" stroke-width="${(1 + rnd() * 1.8).toFixed(2)}" opacity="${(.45 + rnd() * .45).toFixed(2)}"/>`}
        $("dfstrands").innerHTML = h; h = ""
        for (let i = 0; i < 30; i++) {const side = i % 2 ? 1 : -1, x0 = 300 + side * rnd() * 8, y0 = 246 + rnd() * 10; h += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} q${(side * (30 + rnd() * 30)).toFixed(1)} ${(30 + rnd() * 20).toFixed(1)} ${(side * (70 + rnd() * 50)).toFixed(1)} ${(66 + rnd() * 30).toFixed(1)}" stroke="${tones[(rnd() * tones.length) | 0]}" stroke-width="${(1 + rnd() * 1.4).toFixed(2)}" opacity=".8"/>`}
        $("dffringe").innerHTML = h
        let l = ""; for (const [cx, f] of [[244, -1], [356, 1]]) {for (let i = 0; i < 13; i++) {const u = i / 12, x = cx - 31 + u * 62, y = 418 - Math.sin(u * Math.PI) * 17 - 1; l += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${((u - .5) * 5).toFixed(1)} -5"/>`}}
        $("dflashes").innerHTML = l
        let t = ""; const W = 9
        for (let i = -3; i <= 3; i++) {const x = 300 + i * W - W / 2 + .5, top = 512 + Math.abs(i) * 1.6, w = W - 1, h2 = 13 - Math.abs(i) * 1.1; t += `<path d="M${x.toFixed(1)} ${top.toFixed(1)} h${w} v${(h2 - 2).toFixed(1)} q0 2 -2 2.6 h${(-w + 4).toFixed(1)} q-2 -.6 -2 -2.6 Z" fill="url(#dftooth)" stroke="#b8a888" stroke-width=".6"/>`}
        for (let i = -2; i <= 2; i++) {const x = 300 + i * 8.6 - 4.3 + .5, bot = 584 - Math.abs(i) * 1.4, w = 7.6, h2 = 8 - Math.abs(i) * .8; t += `<path d="M${x.toFixed(1)} ${bot.toFixed(1)} h${w} v${(-h2 + 1.5).toFixed(1)} q0 -1.5 -1.6 -2 h${(-w + 3.2).toFixed(1)} q-1.6 .5 -1.6 2 Z" fill="url(#dftooth)" stroke="#b8a888" stroke-width=".6"/>`}
        $("dfteeth").innerHTML = t
    }
    const sphere = $("dfsphere"), motes = $("dfmotes"), sign = $("dfsign"), rings = [$("dfring1"), $("dfring2")]
    for (let i = 0; i < 14; i++) {const c = document.createElementNS(NS, "circle"); c.setAttribute("r", (1 + rnd() * 1.8).toFixed(1)); motes.append(c)}
    const ears = [{g: $("dfearl"), base: [182, 470], root: [186, 412], side: -1}, {g: $("dfearr"), base: [418, 470], root: [414, 412], side: 1}]
    const strings = [$("dfsl"), $("dfsr")], irises = [{g: $("dfeliris"), c: [244, 418]}, {g: $("dferiris"), c: [356, 418]}], clips = [$("dfcl"), $("dfcr")]
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    // the orb sounds as the page opens: floating round your head, in UHJ, where the figure floats round his. Where the
    // browser holds sound back until you touch the page, it starts at the first click or key; it fades out as you go in.
    let orb = null, hearing = false
    const begin = () => {if (hearing || door.hidden) {return} try {orb ??= orbSound(); orb.fade(true); hearing = orb.C.state !== "closed"} catch {}}
    begin(); for (const k of ["pointerdown", "keydown", "touchstart"]) {addEventListener(k, () => {if (orb?.C.state === "suspended" || !hearing) {hearing = false; begin()}}, {capture: true})}
    document.getElementById("enter")?.addEventListener("click", () => {if (orb) {orb.fade(false, 2.4)} hearing = false})
    let look = [0, 0]
    const frame = now => {
        if (door.hidden || !svg.isConnected) {if (hearing) {hearing = false; orb?.fade(false, 2.4)} return}
        const t = still ? 2 : now / 1000
        // the sphere wanders above his head
        const x = 300 + Math.sin(t * .42) * 96 + Math.sin(t * 1.1) * 14, y = 140 + Math.sin(t * .73 + 1) * 40 + Math.cos(t * .31) * 12
        sphere.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
        if (orb) {orb.place(-(x - 300) / 96 * 1.4, (170 - y) / 90 * .6)}
        sign.setAttribute("transform", `rotate(${(t * 9 % 360).toFixed(1)}) scale(${(1 + .03 * Math.sin(t * 1.7)).toFixed(3)})`)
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
