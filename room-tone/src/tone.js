// A tone, and what it is like. One cycle of a wave is held as its first thirty-two harmonics; the guide measures it the way an ear sorts sounds
// (dark or bright, full or hollow, open or nasal, struck or held...), says which instrument it is nearest, and what to change to get there.
import {harmonicsOf, PLAYERS} from "./troupe.js"
export const H = 32
const clamp = (x, lo = 0, hi = 1) => x < lo ? lo : x > hi ? hi : x, row = f => Array.from({length: H}, (_, i) => f(i + 1)), pad = a => row(n => a[n - 1] ?? 0)
export const WAVES = {Sine: row(n => n === 1 ? 1 : 0), Triangle: row(n => n % 2 ? 1 / n / n : 0), Saw: row(n => 1 / n), Square: row(n => n % 2 ? 1 / n : 0), Pulse: row(n => Math.abs(Math.sin(Math.PI * n * .16)) / n * 2), Humps: row(n => [1, .3, .9, .2, .7][n - 1] ?? 0)}
const ph0 = () => row(() => 0)
export const newTone = (h, more = {}) => ({h: [...h], ph: ph0(), attack: .03, decay: 1.2, hold: 1, release: .25, breath: 0, vib: 0, rate: 5.5, cut: 6000, res: .15, glide: .03, detune: 0, drive: 0, mono: false, lo: 48, octaves: 3, ...more})
const played = (v, f) => harmonicsOf(v, f), P = (v, f, more) => {const q = PLAYERS[v], h = played(v, f), top = Math.max(...h); return newTone(pad(h.map(a => a / top)), {attack: q.attack, vib: q.vib, rate: q.rate, breath: q.air ?? 0, ...more})}
// what the guide compares with. The blown and bowed ones come from the same tables the orchestra plays from; the rest are set by hand
export const KNOWN = {
    violin: P("violin", 440, {lo: 55}), viola: P("viola", 260), cello: P("cello", 130, {lo: 36}), "double bass": P("bass", 65, {lo: 28, octaves: 2, mono: true}), flute: P("flute", 520, {lo: 60, breath: .16}), oboe: P("oboe", 440, {lo: 58}), clarinet: P("clarinet", 220, {lo: 50}), bassoon: P("bassoon", 130, {lo: 34}),
    "French horn": P("horn", 220, {lo: 41}), trumpet: P("trumpet", 350, {lo: 54}), trombone: P("trombone", 175, {lo: 40}), tuba: P("tuba", 80, {lo: 28, octaves: 2}), "soprano voice": P("soprano", 440, {lo: 60, octaves: 2}), "tenor voice": P("tenor", 220, {lo: 48, octaves: 2}),
    piano: newTone(pad([1, .7, .42, .34, .22, .18, .1, .07, .05, .04, .03]), {attack: .003, hold: 0, decay: 1.6, release: .15}), "nylon guitar": newTone(pad([1, .62, .3, .2, .11, .06, .04, .02]), {attack: .003, hold: 0, decay: .8, release: .12, lo: 40}), harpsichord: newTone(row(n => 1 / Math.pow(n, .45) * (n > 24 ? .4 : 1)), {attack: .002, hold: 0, decay: .7, release: .06, cut: 12000}),
    marimba: newTone(pad([1, .02, .03, .26, .02, .01, .01, .03]), {attack: .002, hold: 0, decay: .32, release: .2}), "pipe organ": newTone(pad([1, .9, .12, .7, .06, .2, .04, .5]), {attack: .02, release: .12}), accordion: newTone(row(n => 1 / Math.pow(n, .8) * (n < 9 ? 1 : .5)), {attack: .05, vib: 6, detune: 9}),
    theremin: newTone(pad([1, .26, .09, .04, .02]), {attack: .08, vib: 26, rate: 6, glide: .07}), "glass harmonica": newTone(pad([1, .03, .02]), {attack: .2, release: .7}), "electric bass": newTone(pad([1, .62, .36, .2, .1, .05]), {attack: .004, hold: .1, decay: 1.4, release: .1, lo: 28, octaves: 2, mono: true, cut: 2600}), "chip synth": newTone(WAVES.Square, {attack: .002, release: .03, cut: 12000}), "synth lead": newTone(WAVES.Saw, {attack: .008, detune: 12, cut: 7000, release: .15}), "synth bass": newTone(WAVES.Saw, {attack: .003, hold: .55, decay: .3, release: .08, lo: 28, octaves: 2, mono: true, cut: 420, res: .55, glide: .05, drive: .3}), "sub bass": newTone(pad([1, .1, .03]), {attack: .012, release: .1, lo: 24, octaves: 2, mono: true, cut: 700})
}
// ---- what an ear would say about it, each from nought to one
const even = h => h[1] ** 2 + h[3] ** 2 + h[5] ** 2 + h[7] ** 2, odd = h => h[2] ** 2 + h[4] ** 2 + h[6] ** 2 + h[8] ** 2
const MEASURE = {
    bright: t => {let a = 0, b = 0; t.h.forEach((v, i) => {a += v * (i + 1); b += v}); return b > 0 ? clamp(Math.log2(a / b) / 3.1) : 0},
    hollow: t => {const e = even(t.h), o = odd(t.h), all = t.h.reduce((s, v) => s + v * v, 0) || 1, w = clamp((e + o) / all * 40); return .5 + w * (o / (e + o + 1e-9) - .5)},
    nasal: t => {let a = 0, b = 1e-9; t.h.forEach((v, i) => {b += v * v; if (i > 1 && i < 9) {a += v * v}}); return Math.sqrt(a / b)},
    slow: t => clamp(Math.log(t.attack / .002) / Math.log(200)), held: t => clamp(t.hold > .02 ? .35 + t.hold * .65 : t.decay / 6), breath: t => clamp(t.breath * 2), wobble: t => clamp(t.vib / 40)
}
const WEIGH = {bright: 1.5, hollow: .8, nasal: 1.1, slow: .8, held: 1.2, breath: .7, wobble: .35}
export const TRAITS = {
    bright: {name: "Dark or bright", ends: ["dark", "bright"], up: "Sharpen its corners, or pull the two handles apart", down: "Round its corners off, or push the two handles together"},
    hollow: {name: "Full or hollow", ends: ["full", "hollow"], up: "Make the second half an upside-down copy of the first", down: "Make the two halves less alike"},
    nasal: {name: "Open or nasal", ends: ["open", "nasal"], up: "Press a few small humps into the big one", down: "Smooth out the small humps and keep the big one"},
    slow: {name: "How it begins", ends: ["at once", "slowly"], up: "Let it begin more slowly", down: "Let it begin faster"},
    held: {name: "Struck or held", ends: ["struck, dies away", "held"], up: "Let it hold on longer", down: "Let it die away, as if struck"},
    breath: {name: "Clean or breathy", ends: ["clean", "breathy"], up: "Let some air into it", down: "Take the air out of it"},
    wobble: {name: "Steady or shaking", ends: ["steady", "shaking"], up: "Shake the pitch a little", down: "Hold the pitch steadier"}
}
export const measure = t => Object.fromEntries(Object.entries(MEASURE).map(([k, f]) => [k, f(t)]))
const facts = Object.fromEntries(Object.entries(KNOWN).map(([k, t]) => [k, measure(t)]))
const apart = (a, b) => Math.sqrt(Object.entries(WEIGH).reduce((s, [k, w]) => s + (w * (a[k] - b[k])) ** 2, 0))
export const nearest = (m, not = []) => Object.entries(facts).filter(([k]) => !not.includes(k)).map(([k, f]) => [k, apart(m, f)]).sort((a, b) => a[1] - b[1])
export const alike = d => Math.round(100 * Math.exp(-1.9 * d))
const level = h => {const top = Math.max(1e-6, ...h); return h.map(v => v / top < 1e-4 ? 0 : v / top)}
const bend = {bright: (h, k) => h.map((v, i) => Math.max(v, k > 0 ? 2e-3 * Math.min(1, k) : 0) * Math.pow(i + 1, k)), hollow: (h, k) => h.map((v, i) => i ? Math.max(v, Math.abs(k) > .01 ? 4e-3 : 0) * Math.exp(i % 2 ? -k : k) : v), nasal: (h, k) => h.map((v, i) => (i > 1 && i < 9 ? Math.max(v, k > 0 ? .01 : 0) : v) * Math.exp(k * Math.exp(-(((i - 4.5) / 3) ** 2))))}
// the same tone, with one of its qualities moved to a new value and the rest left as near as may be
export const reshape = (t, trait, to) => {
    to = clamp(to); if (trait === "slow") {return {...t, attack: .002 * Math.pow(200, to)}} if (trait === "held") {return to < .35 ? {...t, hold: 0, decay: Math.max(.12, to * 6)} : {...t, hold: clamp((to - .35) / .65)}} if (trait === "breath") {return {...t, breath: to / 2}} if (trait === "wobble") {return {...t, vib: to * 40}}
    let lo = -6, hi = 6, h = t.h; for (let i = 0; i < 26; i++) {const k = (lo + hi) / 2; h = level(bend[trait](t.h, k)); MEASURE[trait]({...t, h}) < to ? lo = k : hi = k} return {...t, h}
}
// one step along the guide's advice. The wave itself is drawn part of the way to the goal's; the rest are simply moved
export const toward = (t, g) => {
    const {trait, value} = g.to, now = g.m[trait]; if (!["bright", "hollow", "nasal"].includes(trait)) {return reshape(t, trait, now + (value - now) * (Math.abs(value - now) < .12 ? 1 : .6))}
    const a = level(t.h), b = level(KNOWN[g.goal].h); return {...t, h: level(a.map((v, i) => v + (b[i] - v) * .45))}
}
const AN = s => `${/^[aeiou]/i.test(s) ? "an" : "a"} ${s}`
export const words = m => {
    const r = [m.bright < .14 ? "Pure" : m.bright < .36 ? "Dark" : m.bright < .6 ? "Warm" : m.bright < .8 ? "Bright" : "Cutting"]; if (m.hollow > .8) {r.push("hollow")} else if (m.hollow < .36) {r.push("full")} if (m.nasal > .8) {r.push("very nasal")} else if (m.nasal > .6) {r.push("nasal")} else if (m.nasal < .2 && m.bright >= .14) {r.push("round")}
    if (m.breath > .12) {r.push("breathy")} const s = r.length > 1 ? `${r.slice(0, -1).join(", ")} and ${r.at(-1)}` : r[0]; return `${s}. ${m.held < .35 ? m.held < .1 ? "Struck, gone at once" : "Struck, and dies away" : m.slow > .75 ? "Swells in slowly" : m.slow > .5 ? "Eases in" : "Speaks at once"}${m.wobble > .5 ? ", with a wide shake" : m.wobble > .2 ? ", with a gentle shake" : ""}.`
}
// where it stands, the one change that brings it nearer, and where the opposite change would lead
export const guide = (t, aim = null) => {
    const m = measure(t), list = nearest(m), near = list[0], goal = aim && facts[aim] ? aim : near[0], f = facts[goal], d = apart(m, f), gaps = Object.keys(WEIGH).map(k => [k, f[k] - m[k], Math.abs(f[k] - m[k]) * WEIGH[k]]).sort((a, b) => b[2] - a[2]), [k, gap] = gaps[0], there = d < .07
    const size = Math.max(.16, Math.abs(gap)), away = [there ? "bright" : k, there ? (m.bright > .5 ? -.25 : .25) : -Math.sign(gap) * size], alt = {...m, [away[0]]: clamp(m[away[0]] + away[1])}, moved = Math.abs(alt[away[0]] - m[away[0]]), leads = nearest(alt, [goal])[0]
    return {m, words: words(m), near: near[0], like: alike(near[1]), goal, close: alike(d), there, to: there ? null : {trait: k, value: f[k], say: gap > 0 ? TRAITS[k].up : TRAITS[k].down, quality: TRAITS[k].ends[gap > 0 ? 1 : 0]}, away: moved < .05 ? null : {trait: away[0], value: alt[away[0]], say: away[1] > 0 ? TRAITS[away[0]].up : TRAITS[away[0]].down, quality: TRAITS[away[0]].ends[away[1] > 0 ? 1 : 0], leads: leads[0]}}
}
export const say = g => [`${g.words} Nearest to ${AN(g.near)}, ${g.like}% alike.`, g.there ? `That is ${AN(g.goal)}, as near as a wave like this can be.` : `Toward ${AN(g.goal)}: ${g.to.say.toLowerCase()}.`, g.away ? `The other way: ${g.away.say.toLowerCase()}. That heads for ${AN(g.away.leads)}.` : ""]
// ---- the wave as a line, and back again
export const draw = (t, n = 256) => {const y = new Float32Array(n); t.h.forEach((a, k) => {if (a > 1e-5) {for (let i = 0; i < n; i++) {y[i] += a * Math.sin(6.283185 * (k + 1) * i / n + t.ph[k])}}}); let top = 1e-6; for (const v of y) {top = Math.max(top, Math.abs(v))} return y.map(v => v / top)}
export const undraw = (t, y) => {const n = y.length, h = [], ph = []; for (let k = 1; k <= H; k++) {let s = 0, c = 0; for (let i = 0; i < n; i++) {const a = 6.283185 * k * i / n; s += y[i] * Math.sin(a); c += y[i] * Math.cos(a)} h.push(Math.hypot(s, c)); ph.push(Math.atan2(c, s))} return {...t, h: level(h), ph}}
// a thumb pressed into the line: it follows there and eases off to either side, round the join
export const press = (y, x, to, wide) => {const n = y.length, i0 = x * n, by = to - y[Math.floor(i0) % n]; return y.map((v, i) => {let d = Math.abs(i - i0) / n; d = Math.min(d, 1 - d) / wide; return v + by * Math.exp(-d * d)})}
// one cycle lifted out of a recording, at its steadiest loud moment
export const lift = (x, sr) => {
    let best = null; const step = Math.floor(sr * .05), L = 1200; for (let s = 0; s + 3 * L < x.length && s < sr * 240; s += step) {let e = 0; for (let i = 0; i < 1200; i += 6) {e += x[s + i] ** 2} if (!best || e > best.floor) {best ??= {floor: 0, all: []}; best.all.push([e, s]); best.all.sort((a, b) => b[0] - a[0]); best.all.length = Math.min(24, best.all.length); best.floor = best.all.length < 24 ? 0 : best.all.at(-1)[0]}}
    let got = null; for (const [e, s] of best?.all ?? []) {if (e < 1e-6) {continue} let sum = 0, low = null; const D = []; for (let k = 1; k < 1000; k++) {let d = 0; for (let i = 0; i < 1000; i += 3) {const q = x[s + i] - x[s + i + k]; d += q * q} sum += d; D[k] = d * k / (sum || 1)} for (let k = 40; k < 999; k++) {if (D[k] < .22 && D[k] <= D[k + 1]) {low = k; break}} if (low && (!got || D[low] < got.d)) {got = {d: D[low], k: low, s}}}
    if (!got) {return null} const y = new Float32Array(256); for (let i = 0; i < 256; i++) {for (let r = 0; r < 4; r++) {const p = got.s + r * got.k + i / 256 * got.k, n = Math.floor(p), u = p - n; y[i] += (x[n] * (1 - u) + x[n + 1] * u) / 4}} return undraw({h: [], ph: []}, y)
}
