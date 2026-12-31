// Ways of moving, taken from things that really move: animals, people, and a few objects. Each gives a place, in parts of the reach, for any
// moment, always the same for the same moment, so that a print moves exactly as it did when you listened.
const TAU = Math.PI * 2, hash = (a, b) => {let h = Math.imul(a | 0, 374761393) ^ Math.imul(b + 11 | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 2147483648 - 1}
const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), {sin, cos, abs, floor, PI} = Math
const drift = (t, k) => {const i = floor(t), u = ease(t - i); return hash(i, k) * (1 - u) + hash(i + 1, k) * u}
// off to a new spot every so often, quickly, and then still
const dart = (t, every, dash, k) => {const i = floor(t / every), u = ease((t / every - i) * every / dash); return hash(i, k) * (1 - u) + hash(i + 1, k) * u}
// up and down a path, slowing to turn at each end
const pace = u => {const f = u - floor(u), v = f < .5 ? f * 2 : 2 - f * 2; return v * 2 - 1 + .06 * sin(TAU * v)}
const hop = u => {const f = u - floor(u); return 4 * f * (1 - f)}
const G = (group, say, step, at) => ({group, say, step, at})
// step: how many footfalls, wing beats or strokes a second it takes at its natural pace, for putting it in time with a song
export const GAITS = {
    "Bee": G("Animals", "hangs, buzzes, and is suddenly somewhere else", 1.1, t => [dart(t, .9, .28, 1) * .8 + .07 * sin(TAU * 7 * t), dart(t, .9, .28, 2) * .35 + .05 * sin(TAU * 8.3 * t), dart(t, .9, .28, 3) * .8 + .07 * cos(TAU * 6.1 * t)]),
    "Dragonfly": G("Animals", "perfectly still, then a straight dash", .6, t => [dart(t, 1.65, .36, 4), dart(t, 1.65, .36, 5) * .3, dart(t, 1.65, .36, 6)]),
    "Butterfly": G("Animals", "wanders and bobs, never straight", 3, t => [drift(t * .55, 7) * .9 + .1 * sin(TAU * 1.5 * t), drift(t * .7, 8) * .3 + .2 * abs(sin(PI * 3 * t)), drift(t * .5, 9) * .9]),
    "Hawk": G("Animals", "wide slow circles, climbing and sinking", .07, t => [cos(TAU * .07 * t), .35 + .3 * sin(TAU * .023 * t), sin(TAU * .07 * t)]),
    "Swallow": G("Animals", "long swoops, low in the middle", .32, t => [sin(TAU * .16 * t), .5 * (1 - cos(TAU * .32 * t)) - .3, .6 * sin(TAU * .32 * t)]),
    "Bat": G("Animals", "a jagged flicker of turns", 2.8, t => [dart(t, .36, .34, 10) * .8, dart(t, .36, .34, 11) * .4, dart(t, .36, .34, 12) * .8]),
    "Fish": G("Animals", "a flick, a glide, a flick", .9, t => {const b = floor(t * .9) + 1 - Math.pow(1 - (t * .9 - floor(t * .9)), 2.6); return [drift(b * .5, 13), drift(b * .3, 14) * .3 + .02 * sin(TAU * 2 * t), drift(b * .5, 15)]}),
    "Dolphin": G("Animals", "runs back and forth in leaps", .8, t => [pace(t * .1), hop(t * .8) * .45 - .15, .12 * sin(TAU * .1 * t)]),
    "Jellyfish": G("Animals", "a pulse up, a long sink", .4, t => {const f = t * .4 - floor(t * .4); return [drift(t * .13, 16) * .6, .5 * sin(TAU * .05 * t) + .22 * (f < .28 ? ease(f / .28) : 1 - ease((f - .28) / .72)), drift(t * .11, 17) * .6]}),
    "Snake": G("Animals", "side to side as it goes forward", .8, t => [pace(t * .06), 0, .22 * sin(TAU * .8 * t)]),
    "Frog": G("Animals", "sits, then one big jump", .55, t => {const i = floor(t * .55), f = t * .55 - i, u = clamp01((f - .7) / .3); return [hash(i, 18) * (1 - u) + hash(i + 1, 18) * u, 4 * u * (1 - u) * .5, hash(i, 19) * (1 - u) + hash(i + 1, 19) * u]}),
    "Rabbit": G("Animals", "three quick hops and a freeze", 3, t => {const c = floor(t / 2.2), f = t / 2.2 - c, h = Math.min(3, f * 2.2 * 3), u = (floor(h) + ease(h - floor(h))) / 3; return [hash(c, 20) * (1 - u) + hash(c + 1, 20) * u, h < 3 ? hop(h) * .18 : 0, hash(c, 21) * (1 - u) + hash(c + 1, 21) * u]}),
    "Cat": G("Animals", "creeps, freezes, pounces", .16, t => {const c = floor(t * .16), f = t * .16 - c, a = hash(c, 22), b = hash(c + 1, 22), p = hash(c, 23), q = hash(c + 1, 23), u = f < .55 ? .35 * f / .55 : f < .86 ? .35 : .35 + .65 * ease((f - .86) / .1), j = clamp01((f - .86) / .1); return [a + (b - a) * u, 4 * j * (1 - j) * .3, p + (q - p) * u]}),
    "Horse": G("Animals", "gallops round and round, three beats and a breath", 1.9, t => {const s = t * 1.9, f = s - floor(s); return [cos(TAU * .11 * t), .11 * Math.pow(sin(PI * f), 2) + .035 * sin(TAU * 3 * f) * (f < .75 ? 1 : 0) * sin(PI * f / .75), .6 * sin(TAU * .11 * t)]}),
    "Elephant": G("Animals", "slow, heavy, swaying", .8, t => [pace(t * .035), -.05 * Math.pow(abs(sin(PI * .8 * t)), 3), .12 * sin(PI * .8 * t)]),
    "Crab": G("Animals", "scuttles sideways and stops dead", .9, t => [dart(t, 1.1, .55, 24), 0, .06 * drift(t, 25)]),
    "Penguin": G("Animals", "waddles, tipping side to side", 1.6, t => [pace(t * .05) + .02 * sin(PI * 1.6 * t), .03 * abs(sin(PI * 1.6 * t)), .13 * sin(PI * 1.6 * t)]),
    "Stroll": G("People", "back and forth with an easy step", 1.8, t => [pace(t * .06), .035 * abs(sin(PI * 1.8 * t)), .03 * sin(PI * 1.8 * t)]),
    "March": G("People", "every step lands and holds", 2, t => {const s = t * 2, n = 16, k = floor(s), u = ease((s - k) / .45), at = i => {const m = (i % (n * 2) + n * 2) % (n * 2); return (m < n ? m : n * 2 - m) / n * 2 - 1}; return [at(k) * (1 - u) + at(k + 1) * u, .06 * hop(Math.min(.999, (s - k) / .45)), 0]}),
    "Run": G("People", "quick, light and bounding", 2.9, t => [pace(t * .14), .09 * abs(sin(PI * 2.9 * t)), .04 * sin(PI * 2.9 * t)]),
    "Tiptoe": G("People", "a step, a listen, a step", 1, t => {const s = t, k = floor(s), u = ease((s - k) / .35), n = 14, at = i => {const m = (i % (n * 2) + n * 2) % (n * 2); return (m < n ? m : n * 2 - m) / n * 2 - 1}; return [at(k) * (1 - u) + at(k + 1) * u, .07 * hop(Math.min(.999, (s - k) / .35)), .02 * sin(t)]}),
    "Limp": G("People", "one long step, one short", 1.5, t => {const s = t * .75, f = s - floor(s), u = f < .62 ? f / .62 * .72 : .72 + (f - .62) / .38 * .28; return [pace((floor(s) + u) * .05), -.07 * hop(f < .62 ? f / .62 : (f - .62) / .38) * (f < .62 ? 1 : .35), .04 * sin(TAU * s)]}),
    "Stagger": G("People", "forward, sideways, nearly over", 1.3, t => [pace(t * .035) * .8 + drift(t * .8, 26) * .2, .03 * abs(sin(PI * 1.3 * t)), drift(t * .55, 27) * .5 + drift(t * 1.3, 28) * .12]),
    "Waltz": G("People", "turning, and rising on two and three", 3, t => {const b = t * 3, f = b / 3 - floor(b / 3); return [.8 * cos(TAU * .05 * t) + .2 * cos(TAU * .5 * t), .07 * Math.pow(sin(PI * f), 2) - .03, .8 * sin(TAU * .05 * t) + .2 * sin(TAU * .5 * t)]}),
    "Skater": G("People", "long leaning strokes, left and right", .7, t => [pace(t * .07), .03 * abs(sin(PI * .7 * t)), .32 * sin(PI * .7 * t)]),
    "Swimmer": G("People", "surges with each stroke", .9, t => [pace(t * .05 + .012 * sin(TAU * .9 * t) / 1.2), .035 * sin(TAU * .9 * t), .02 * sin(PI * .9 * t)]),
    "Toddler": G("People", "a rush, a wobble, a sudden sit", 2.6, t => {const c = floor(t * .3), f = t * .3 - c, u = ease(f / .6); return [hash(c, 29) * (1 - u) + hash(c + 1, 29) * u + .05 * sin(PI * 2.6 * t) * (f < .6 ? sin(PI * f / .6) : 0), f > .72 ? -.12 * ease((f - .72) / .06) * (1 - ease((f - .93) / .07)) : 0, hash(c, 30) * (1 - u) + hash(c + 1, 30) * u]}),
    "Falling leaf": G("Things", "slides one way, then the other, down and down", .5, t => {const c = t / 7, f = c - floor(c), up = f > .9 ? ease((f - .9) / .1) : 0; return [.55 * sin(TAU * .5 * t) * (1 - up * .5), (1 - 2 * f) * (1 - up) + up + .1 * cos(TAU * t), .2 * sin(TAU * .31 * t)]}),
    "Dropped ball": G("Things", "bounces lower and quicker until it stops", 1, t => {let f = t - floor(t / 5) * 5, h = 1, d = .62, s = f; if (f > 4.4) {return [0, ease((f - 4.4) / .6) * 1, 0]} s += d / 2; while (s > d && h > .004) {s -= d; h *= .62; d *= .787} return [0, h > .004 ? 4 * h * s / d * (1 - s / d) : 0, 0]}),
    "Table tennis": G("Things", "across, a click, and back", 2, t => {const s = t * 1, u = s - floor(s), back = floor(s) % 2; return [(back ? -1 : 1) * (u * 2 - 1), u < .68 ? .28 * hop(u / .68) : .12 * hop((u - .68) / .32001), .15 * drift(t, 32)]}),
    "Small boat": G("Things", "lifts, tips and swings on its rope", .22, t => [.35 * sin(TAU * .05 * t) + .06 * sin(TAU * .22 * t), .16 * sin(TAU * .22 * t) + .07 * sin(TAU * .37 * t + 1), .3 * sin(TAU * .037 * t + 2)])
}
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v
// a speed of .1 is its natural pace
export const inStep = (name, bpm, each = 1) => {const g = GAITS[name], want = bpm / 60 / each; let k = want / g.step; while (k > 1.42) {k /= 2} while (k < .71) {k *= 2} return .1 * k}
