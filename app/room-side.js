// The room's half of the link: every SoundCraft track stands in the room, and where it stands is what SoundCraft plays.
const EAR = 1.48, app = await new Promise(yes => {const look = () => globalThis.roomTone?.ready ? yes(globalThis.roomTone) : setTimeout(look, 100); look()})
const post = (at, v) => fetch(at, {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(v)}).then(async r => {const j = await r.json(); if (!r.ok) {throw new Error(j.error)} return j}), get = () => fetch("/session").then(r => r.json())
const known = new Map(), round = v => Math.round(v * 1e3) / 1e3
// On a headset the room plays the session itself, from a copy of each track the computer sends; on the computer it stays
// silent and the computer makes the sound.
const remote = !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
const placeOf = o => {const q = app.poseNow(o), mean = Math.cbrt(o.size[0] * o.size[1] * o.size[2]); return {x: round(q.pos[0]), y: round(q.pos[1] - EAR), z: round(q.pos[2]), size: round(mean)}}
const same = (a, b) => a && b && ["x", "y", "z", "size"].every(k => Math.abs(a[k] - b[k]) < 2e-3)
let first = true, lost = false, hands = 0, rate = 48000, carry = Date.now(), moved = 0, grabbed = true
for (const k of ["pointerdown", "keydown"]) {addEventListener(k, e => {grabbed ||= !e.repeat}, true)}
const play = app.play.bind(app), seek = app.seek.bind(app)
// the tour of effects plays in the room alone: Room Tone Studio's transport is left where it is meanwhile
app.playHere = play
const settle = async () => {
    const s = await get(); if (s.error) {throw new Error(s.error)} if (s.master != null) {master = s.master}
    rate = s.rate; if (first) {first = false; app.play(false); app.dropAll(); app.scene.props = []; app.title = s.name; app.scene.loop = null; app.toggleLoop(false); if (!/ambisonics/i.test(s.format)) {await post("/run", {command: "setup.main_format", params: {format: "3rd Order Ambisonics"}})}}
    // the session's own length: the stand-ins for tracks are a tenth of a second long, and must not make the room loop that
    app.linkedSeconds = s.seconds; if (Math.abs(app.seconds - Math.max(1, s.seconds)) > .05) {app.seconds = Math.max(1, s.seconds); app.span()}
    if (!app.touring && (!hands || performance.now() - hands > 1500)) {if (s.playing !== !!app.isPlaying) {play(s.playing)} if (Math.abs(app.now() - s.at) > .35) {seek(s.at)}}
    const live = new Set(s.tracks.map(t => t.id)); for (const [id, k] of known) {if (!live.has(id)) {app.scene.objects = app.scene.objects.filter(o => o !== k.o); known.delete(id); app.touch(true)}}
    s.tracks.forEach((t, i) => {
        let k = known.get(t.id)
        if (!k) {
            // until its own copy arrives (on a headset), or for good (on the computer), the room keeps this one silent
            const o = app.addSound(t.name, [new Float32Array(4800)]), n = s.tracks.length, a = (n < 2 ? 0 : (i / (n - 1) - .5) * 130) * Math.PI / 180; o.pos = t.place ? [t.place.x, t.place.y + EAR, t.place.z] : [Math.sin(a) * 2.6, EAR, -Math.cos(a) * 2.6]; if (t.place) {o.size = o.size.map(() => t.place.size)} o.mute = t.mute; o.solo = t.solo; k = {o, place: t.place, mute: t.mute, solo: t.solo}; known.set(t.id, k); app.touch(true); return
        }
        const o = app.scene.objects.find(q => q.id === k.o.id); if (!o) {return} k.o = o
        // changed over there, and not by us
        if (o.name !== t.name && !(k.renamed && Date.now() - k.renamed < 4000)) {o.name = t.name; app.touch(true)}
        if (!k.busy && t.place && k.place && !same(t.place, k.place) && same(placeOf(o), k.place) && o.motion === "Still") {o.pos = [t.place.x, t.place.y + EAR, t.place.z]; o.size = o.size.map(() => t.place.size); k.place = t.place; app.touch()}
        for (const w of ["mute", "solo"]) {if (t[w] !== k[w] && !k.busy) {k[w] = o[w] = t[w]; app.touch(true)}}
    })
}
const tell = () => {
    const now = performance.now(), out = []; for (const [id, k] of known) {const o = app.scene.objects.find(q => q.id === k.o.id); if (!o) {continue} k.o = o; const p = placeOf(o); if (!same(p, k.place)) {k.place = p; k.busy = true; clearTimeout(k.rest); k.rest = setTimeout(() => {k.busy = false}, 1500); out.push({track: id, ...p})} for (const w of ["mute", "solo"]) {if (!!o[w] !== k[w]) {k[w] = !!o[w]; k.busy = true; clearTimeout(k.rest); k.rest = setTimeout(() => {k.busy = false}, 1500); post("/run", {command: "mix." + w, params: {tracks: [id], value: k[w]}}).catch(() => {})}}}
    if (out.length) {if (grabbed || now - moved > 3000) {carry++; grabbed = false} moved = now; for (const p of out) {p.carry = carry} post("/place", out).catch(() => {})}
}
// ---- each track's channel strip, as SoundCraft's own plug-ins in the three slots kept for it (7 EQ, 8 dynamics, 9 bus tape)
// The room's strip runs in the headset itself; on the computer SoundCraft makes the sound, so the same settings go to its
// plug-ins. Headset stems are bounced without these slots, so nothing is applied twice.
const REF = -18, toggle = v => v ? 1 : 0
const FLAT = {trim: 0, hp: 20, lp: 20000, eqOn: false, lf: {g: 0, f: 90}, lmf: {g: 0, f: 400, q: 1}, hmf: {g: 0, f: 2500, q: 1}, hf: {g: 0, f: 9000}, kind: "Leveller", amount: 0, speed: .5, ratio: 4, out: 0, bus: ""}
let master = null, masterKey = "", masterHad = [null, null, null], masterBusy = false
// the master section and the tape on the whole mix, on the master track's three kept slots
const masterSync = () => {
    const d = app.scene.desk; if (master == null || !d || masterBusy) {return}
    const M = d.master ?? {kind: "Leveller", amount: 0}, dyn = stripPlugins({...FLAT, kind: M.kind, amount: M.amount}, null)[1]
    const wire = d.type === "Straight wire", t = wire ? 0 : d.tape ?? 0
    const tape = t > .002 ? {plugin: "saturator", params: {drive: t * 10, bias: 15 * t, tone: 20000 - t * 4000, mix: Math.min(100, t * 160), output: -t * 3}} : null
    const want = [null, dyn, tape], key = JSON.stringify(want); if (key === masterKey) {return}
    masterBusy = true
    ;(async () => {
        for (let i = 1; i < 3; i++) {
            const slot = 7 + i, w = want[i], h = masterHad[i]
            try {
                if (!w && h) {await post("/run", {command: "mix.insert_remove", params: {track: master, slot}})}
                else if (w && (!h || h.plugin !== w.plugin)) {if (h) {await post("/run", {command: "mix.insert_remove", params: {track: master, slot}})} await post("/run", {command: "mix.insert", params: {track: master, slot, plugin: w.plugin, params: w.params}})}
                else if (w && JSON.stringify(w.params) !== JSON.stringify(h.params)) {await post("/run", {command: "mix.insert_params", params: {track: master, slot, params: w.params}})}
            } catch (e) {}
        }
        masterHad = want; masterKey = key; masterBusy = false
    })()
}
setInterval(masterSync, 400)
const stripPlugins = (s, bus, o = null) => {
    const eqOn = s.eqOn !== false, g = b => eqOn ? b.g : 0
    const needEq = s.trim !== 0 || s.hp > 20.5 || s.lp < 19900 || (eqOn && (s.lf.g || s.lmf.g || s.hmf.g || s.hf.g)) || (!(s.amount > 0) && s.out !== 0)
    const eq = needEq ? {plugin: "eq_7band", params: {input_gain: s.trim, hpf_on: toggle(s.hp > 20.5), hpf_freq: Math.max(10, s.hp), hpf_slope: 1, low_shelf_freq: Math.min(1000, s.lf.f), low_shelf_gain: g(s.lf), low_shelf_q: s.lf.bell ? 1.4 : .707,
        low_mid_freq: Math.min(2000, s.lmf.f), low_mid_gain: g(s.lmf), low_mid_q: s.lmf.q, mid_gain: 0, high_mid_freq: s.hmf.f, high_mid_gain: g(s.hmf), high_mid_q: s.hmf.q, high_shelf_freq: s.hf.f, high_shelf_gain: g(s.hf), high_shelf_q: s.hf.bell ? 1.4 : .707,
        lpf_on: toggle(s.lp < 19900), lpf_freq: Math.max(120, s.lp), lpf_slope: 1, output_gain: s.amount > 0 ? 0 : s.out}} : null
    let dyn = null; const a = s.amount
    if (a > 0) {
        if (s.kind === "Limiter") {dyn = {plugin: "maximizer", params: {threshold: 0, ceiling: Math.max(-30, Math.min(0, REF + 12 - a * 24 + Math.max(0, a * 24 - 12) + s.out)), release: 60 + (1 - s.speed) * 300}}}
        else if (s.kind === "Compressor") {const r = s.ratio === "All" ? 12 : s.ratio, make = a * 36 * .8 * (1 - 1 / r) * (s.ratio === "All" ? 1.15 : 1); dyn = {plugin: "compressor", params: {threshold: Math.max(-60, REF + 6 - a * 36), ratio: r, attack: .02 + (1 - s.speed) * .8, release: 50 + (1 - s.speed) * 1050, knee: 2, makeup: Math.max(0, Math.min(40, make + s.out)), limiter: 0, lookahead: 0, mix: 100}}}
        else {const make = Math.max(0, a * 30 - 10) * (2 / 3) * .9; dyn = {plugin: "compressor", params: {threshold: Math.max(-60, REF + 10 - a * 30), ratio: 3, attack: 10, release: 450, knee: 10, makeup: Math.max(0, Math.min(40, make + s.out)), limiter: 0, lookahead: 0, mix: 100}}}
    }
    // the desk's own amplifier on every strip, then the bus's tape: one tape stage on the Mac does both
    const desk = app.scene.desk, push = desk && desk.type !== "Straight wire" ? (desk.drive ?? .45) * (desk.type === "Class A iron" ? 1.5 : 1) * (1 + (o?.hot ?? 0) * 3) : 0
    const t = Math.min(1, (s.bus ? bus?.tape ?? 0 : 0) + push * .18), tape = t > .002 ? {plugin: "saturator", params: {drive: t * 14, bias: 20 * t, tone: 20000 - t * 6000, mix: Math.min(100, t * 200), output: -t * 5}} : null
    return [eq, dyn, tape]
}
const stripSync = () => {
    for (const [id, k] of known) {
        const o = k.o, s = o?.strip; if (!o) {continue}
        const want = s || app.scene.desk ? stripPlugins(s ?? FLAT, (app.scene.buses ?? []).find(b => b.name === s?.bus), o) : [null, null, null], key = JSON.stringify(want)
        if (key === k.stripKey || k.stripBusy) {continue}
        k.stripBusy = true; const had = k.strip ?? [null, null, null]
        ;(async () => {
            for (let i = 0; i < 3; i++) {
                const slot = 7 + i, w = want[i], h = had[i]
                try {
                    if (!w && h) {await post("/run", {command: "mix.insert_remove", params: {track: id, slot}})}
                    else if (w && (!h || h.plugin !== w.plugin)) {if (h) {await post("/run", {command: "mix.insert_remove", params: {track: id, slot}})} await post("/run", {command: "mix.insert", params: {track: id, slot, plugin: w.plugin, params: w.params}})}
                    else if (w && JSON.stringify(w.params) !== JSON.stringify(h.params)) {await post("/run", {command: "mix.insert_params", params: {track: id, slot, params: w.params}})}
                } catch (e) {if (!k.stripSaid) {k.stripSaid = true; app.say("The strip could not reach Room Tone Studio: " + e.message)}}
            }
            k.strip = want; k.stripKey = key; k.stripBusy = false
        })()
    }
}
setInterval(stripSync, 250)
// SoundCraft has no place for the strips, the buses or the master section, so the room keeps them beside the session
let extras = null, extrasKey = ""
const extrasAt = () => `/extras?name=${encodeURIComponent(app.title || "untitled")}`
const collect = () => {const strips = {}; for (const [id, k] of known) {if (k.o?.strip) {strips[id] = k.o.strip}} return {strips, buses: app.scene.buses ?? null, master: app.scene.desk?.master ?? null}}
const loadExtras = async () => {
    try {
        const x = await fetch(extrasAt()).then(r => r.json())
        for (const [id, st] of Object.entries(x.strips ?? {})) {const k = known.get(+id); if (k?.o) {k.o.strip = st}}
        if (x.buses) {app.scene.buses = x.buses} if (x.master && app.scene.desk) {app.scene.desk.master = x.master}
        app.touch(); if (app.rack) {app.rack.mode = null}
    } catch (e) {}
    extras = true; extrasKey = JSON.stringify(collect())
}
setInterval(() => {if (extras !== true) {return} const now = collect(), key = JSON.stringify(now); if (key !== extrasKey) {extrasKey = key; post(extrasAt(), now).catch(() => {})}}, 1000)
const loop = async () => {try {await settle(); if (!extras && known.size) {extras = "loading"; await loadExtras()} if (lost) {lost = false; app.say("Room Tone Studio is back.")}} catch (e) {if (!lost) {lost = true; app.say("Room Tone Studio is not answering. " + e.message)}} setTimeout(loop, 400)}
// ---- the headset's own copy of every track
// A 16-bit WAV, one plane per channel (one for a track whose two sides are the same).
const planesOf = buf => {
    const v = new DataView(buf); let at = 12, fmt = null, data = null
    while (at + 8 <= v.byteLength) {const id = String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3)), n = v.getUint32(at + 4, true); if (id === "fmt ") {fmt = {ch: v.getUint16(at + 10, true), rate: v.getUint32(at + 12, true), bits: v.getUint16(at + 22, true)}} else if (id === "data") {data = [at + 8, Math.min(n, v.byteLength - at - 8)]} at += 8 + n + (n & 1)}
    if (!fmt || !data || fmt.bits !== 16) {throw new Error("a track came in a form the room cannot read")}
    const frames = Math.floor(data[1] / (2 * fmt.ch)), all = new Int16Array(buf, data[0], frames * fmt.ch), planes = Array.from({length: Math.min(fmt.ch, 2)}, () => new Int16Array(frames))
    for (let i = 0; i < frames; i++) {for (let c = 0; c < planes.length; c++) {planes[c][i] = all[i * fmt.ch + c]}}
    return {planes, rate: fmt.rate}
}
const versions = new Map()
const fetchTracks = async () => {
    const list = await fetch("/stems").then(async r => {const j = await r.json(); if (!r.ok) {throw new Error(j.error)} return j})
    let fresh = 0
    for (const st of list.stems) {
        if (versions.get(st.track) === st.url) {continue}
        const k = known.get(st.track); if (!k) {continue}
        app.say(`Bringing over ${st.name} (${Math.max(1, Math.round(st.bytes / 1e6))} MB)…`)
        const {planes, rate} = planesOf(await fetch(st.url).then(r => r.arrayBuffer()))
        if (rate !== 48000) {app.say(`${st.name} is at ${rate} Hz; the room plays at 48 kHz, so it is pitched a little off. Set the session to 48 kHz for the headset.`)}
        const old = app.scene.objects.find(q => q.id === k.o.id), o = app.addSound(st.name, planes)
        if (old) {o.pos = [...old.pos]; o.size = [...old.size]; o.rot = [...old.rot]; o.mute = old.mute; o.solo = old.solo; o.color = old.color; if (old.strip) {o.strip = old.strip}; app.scene.objects = app.scene.objects.filter(q => q !== old)}
        k.o = o; versions.set(st.track, st.url); fresh++; app.touch(true)
    }
    if (fresh) {app.say(fresh === 1 ? "One track is new from your computer." : `${fresh} tracks came over from your computer. You are hearing the room from here now.`)}
}
// After an edit on the computer (a cut, a plug-in, a level), only the tracks it touched come over again, when it is stopped.
const keepUp = async () => {try {if (!app.isPlaying) {const c = await fetch("/stems?check").then(r => r.json()); if (c.changed) {await fetchTracks()}}} catch (e) {} setTimeout(keepUp, 4000)}

await loop(); setInterval(tell, 33);
if (remote) {app.say("Getting the tracks from your computer. The first time takes a little while."); fetchTracks().catch(e => app.say("The tracks did not come over: " + e.message)).finally(() => setTimeout(keepUp, 4000))}
else {
    // where the headset finds the room
    const tag = document.createElement("div"); tag.id = "headsetlink"; tag.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:30;background:#15171ccc;color:#eee;font:13px/1.4 system-ui,sans-serif;padding:8px 12px;border-radius:8px;max-width:22em;pointer-events:auto"
    const show = async () => {try {const l = await fetch("/link").then(r => r.json()); tag.innerHTML = l.url ? `<b>Headset</b><br>In the Quest browser open <b>${l.url}</b>, accept the certificate once, then enter <b style="letter-spacing:.15em">${l.code}</b>.${l.paired ? `<br><span style="opacity:.7">${l.paired} paired.</span>` : ""}` : `<b>Headset</b><br>${l.error}`} catch (e) {tag.textContent = ""}}
    document.body.append(tag); show(); setInterval(show, 15000); tag.onclick = () => {tag.style.display = "none"}
} app.select(app.scene.objects[0]?.id); app.say("Joined to your session. Move a sound here and you hear it move.")
// Pulling the tape with Scrub sound on: Room Tone Studio plays at the speed it is pulled (backwards in short pieces)
let pulled = null, shuttling = false
const shuttle = speed => post("/run", {command: "transport.shuttle", params: {speed}}).catch(() => {})
app.seek = t => {
    hands = performance.now(); seek(t)
    if (app.scrubbing && app.scrubSound !== false && (shuttling || !app.isPlaying)) {
        const now = performance.now(); if (!pulled) {pulled = {t, at: now}; return}
        const dt = (now - pulled.at) / 1000; if (dt < .05) {return}
        const speed = (t - pulled.t) / dt; pulled = {t, at: now}; shuttling = true; shuttle(Math.abs(speed) < .1 ? .1 * Math.sign(speed || 1) : Math.max(-4, Math.min(4, speed))); return
    }
    post("/run", {command: "transport.locate", params: {at: Math.round(t * rate)}}).catch(() => {})
}
app.onScrub = on => {if (!on && shuttling) {shuttling = false; pulled = null; shuttle(0).then(() => post("/run", {command: "transport.locate", params: {at: Math.round(app.now() * rate)}})).catch(() => {})} else if (!on) {pulled = null}}
// A track renamed in the room is renamed in Room Tone Studio too (a moment after the last key, so typing sends one rename)
app.onRename = o => {for (const [id, k] of known) {if (k.o.id === o.id) {k.renamed = Date.now(); clearTimeout(k.renameSoon); k.renameSoon = setTimeout(() => {k.renamed = Date.now(); post("/run", {command: "track.rename", params: {track: id, name: o.name}}).catch(e => app.say("Room Tone Studio kept the old name: " + e.message))}, 600)}}}
// A take sung or played into the microphone in the room goes into Room Tone Studio as a new track, where it was recorded
const wavOf = (plane, sr) => {const n = plane.length, b = new ArrayBuffer(44 + n * 4), v = new DataView(b), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
    w(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 3, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 32, true); w(36, "data"); v.setUint32(40, n * 4, true)
    new Float32Array(b, 44).set(plane); return b}
app.onTake = async (o, plane, sr, at) => {
    try {
        const r = await fetch(`/take?name=${encodeURIComponent(o.name || "Voice")}&at=${at.toFixed(3)}&ext=wav`, {method: "POST", headers: {"content-type": "audio/wav"}, body: wavOf(plane, Math.round(sr))}), j = await r.json(); if (!r.ok || j.error) {throw new Error(j.error ?? r.status)}
        // the track Room Tone Studio made stands in the room in its place; the room's own copy goes
        app.scene.objects = app.scene.objects.filter(q => q !== o); app.touch(true); app.say("The take is in Room Tone Studio, on a new track.")
    } catch (e) {app.say("The take stays in the room: Room Tone Studio did not take it. " + e.message)}
}
app.play = (on = !app.isPlaying) => {hands = performance.now(); play(on); post("/run", {command: on ? "transport.play" : "transport.stop", params: {}}).catch(e => app.say(e.message))}
globalThis.roomLink = {known, print: () => post("/print", {})}
// Print makes the mix where the sound is made
app.print = async () => {app.say("Printing the mix. This can take a while."); try {const r = await post("/print", {}); app.say(`Saved as UHJ stereo and ambisonics in ${r.folder}`)} catch (e) {app.say("The mix was not printed: " + e.message)}}
