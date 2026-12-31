// The picture: a video to mix to, on a screen standing in the room, kept in step with the song. A 360 video goes all the
// way round you and a 180 video across the front, as a sky you stand inside, so sounds can be placed where things are
// in the picture. A 180 picture shows the half UHJ carries most clearly; behind you stays open for sounds in the dark.
// Stereo pictures (top and bottom, or side by side) give each eye its own half in the headset. Choose one in Session,
// or drop a video file on the room. It starts at a time in the song you choose (0 by default), plays, pauses and follows
// every scrub, and can also be watched in a window over the room. Its own soundtrack can come in as a sound. In the
// headset, squeeze the screen to carry it anywhere, and point at it and push the stick up and down to size it.
import * as T from "three"

export const VIDEO = /\.(mp4|m4v|mov|webm|mkv|ogv)$/i
export const isVideo = f => /^video\//.test(f.type) || VIDEO.test(f.name ?? "")

export function installVideo(app) {
    const el = document.createElement("video"); el.muted = true; el.playsInline = true; el.preload = "auto"; el.crossOrigin = "anonymous"
    el.id = "picturewindow"; el.setAttribute("aria-label", "The picture"); el.hidden = true
    el.style.cssText = "position:fixed;left:12px;bottom:96px;width:360px;z-index:33;border:2px solid #000;border-radius:6px;background:#000;resize:both;overflow:hidden;box-shadow:0 6px 24px #000a"
    document.body.append(el)
    // the window's own ×, kept on its top right corner
    const shut = document.createElement("button"); shut.type = "button"; shut.textContent = "×"; shut.setAttribute("aria-label", "Close the picture window"); shut.hidden = true; shut.style.cssText = "position:fixed;z-index:34;width:26px;height:26px;padding:0;font-size:17px;line-height:1"; document.body.append(shut)
    shut.onclick = () => {S.window = false; el.hidden = true; shut.hidden = true; app.paneStale = true}
    setInterval(() => {shut.hidden = el.hidden; if (!el.hidden) {const r = el.getBoundingClientRect(); shut.style.left = `${r.right - 30}px`; shut.style.top = `${r.top + 4}px`}}, 200)
    const input = document.createElement("input"); input.type = "file"; input.accept = "video/*,.mp4,.m4v,.mov,.webm,.mkv"; input.hidden = true; document.body.append(input)
    const map = new T.VideoTexture(el); map.colorSpace = T.SRGBColorSpace
    const group = new T.Group(); group.name = "picture screen"; group.visible = false
    const screen = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map, toneMapped: false}))
    const frame = new T.Mesh(new T.BoxGeometry(1.04, 1.04, .04), new T.MeshStandardMaterial({color: "#16191b", roughness: .5}))
    frame.position.z = -.025; group.add(frame, screen); app.world.add(group)
    const S = {file: null, url: null, at: 0, width: 6, shown: true, window: false, placed: false, aspect: 16 / 9, name: "", kind: "Flat", eyes: "One picture", turn: 0, bare: true}
    // the sky the picture is painted on when it goes round you: one mesh per eye, drawn behind everything else
    const sky = new T.Group(); sky.name = "picture sky"; sky.visible = false; app.world.add(sky)
    const eyes = [0, 1].map(i => {const m = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({map: new T.VideoTexture(el), toneMapped: false, depthTest: false, depthWrite: false})); m.material.map.colorSpace = T.SRGBColorSpace; m.renderOrder = -10; m.frustumCulled = false; sky.add(m); return m})
    const shape = () => {
        const half = S.kind === "180", g = new T.SphereGeometry(80, 96, 48, half ? Math.PI : Math.PI / 2, half ? Math.PI : Math.PI * 2); g.scale(-1, 1, 1)
        eyes.forEach((m, i) => {m.geometry.dispose(); m.geometry = g; const t = m.material.map; if (S.eyes === "Top and bottom") {t.repeat.set(1, .5); t.offset.set(0, i ? 0 : .5)} else if (S.eyes === "Side by side") {t.repeat.set(.5, 1); t.offset.set(i ? .5 : 0, 0)} else {t.repeat.set(1, 1); t.offset.set(0, 0)}})
    }
    // a guess from the file: 2:1 is a 360 picture, 1:1 a stereo one; names often say which
    const guess = () => {
        const n = S.name.toLowerCase(), a = S.aspect
        S.kind = /180/.test(n) ? "180" : /360|equirect|vr/.test(n) || Math.abs(a - 2) < .05 || Math.abs(a - 1) < .05 ? "360" : "Flat"
        S.eyes = /_tb|[-_ ]tb\b|top.?bottom|over.?under|_ou\b/.test(n) ? "Top and bottom" : /_lr|sbs|side.?by.?side|180/.test(n) ? "Side by side" : S.kind === "360" && Math.abs(a - 1) < .05 ? "Top and bottom" : "One picture"
    }

    const fit = () => {const w = S.width, h = w / S.aspect; group.scale.set(w, h, 1)}
    const place = () => {group.position.set(0, 1.4 + S.width / S.aspect / 2, -9); group.rotation.set(0, 0, 0); S.placed = true}
    const load = async file => {
        if (S.url) {URL.revokeObjectURL(S.url)}
        S.file = file; S.name = file.name; S.url = URL.createObjectURL(file); el.src = S.url
        await new Promise((ok, no) => {el.onloadedmetadata = ok; el.onerror = () => no(new Error("this browser cannot play that video"))})
        S.aspect = el.videoWidth && el.videoHeight ? el.videoWidth / el.videoHeight : 16 / 9; guess(); shape(); fit(); if (!S.placed) {place()}
        group.visible = S.shown; el.hidden = !S.window; app.picturing = true
        app.say(`${file.name}: ${Math.round(el.duration)} seconds of picture, ${S.kind === "Flat" ? "standing in front of you" : S.kind === "360" ? "all the way round you" : "across the front of you"}. It follows the song from ${S.at.toFixed(1)} seconds.`); app.paneStale = true
    }
    const choose = () => {input.value = ""; input.onchange = () => {const f = input.files?.[0]; if (f) {load(f).catch(e => app.say(`The picture did not open: ${e.message}`))}}; input.click()}
    // its own soundtrack, as a sound in the room starting where the picture does
    const takeSound = async () => {
        if (!S.file) {return}
        try {
            const b = await app.sound.context.decodeAudioData(await S.file.arrayBuffer()), planes = Array.from({length: Math.min(2, b.numberOfChannels)}, (_, i) => new Float32Array(b.getChannelData(i)))
            const o = app.addSound(S.name.replace(/\.[^.]+$/, "") || "Picture sound", planes, {pos: [0, 1.6, -4]}); o.clips[0].at = S.at; app.edited?.(); app.select(o.id, true); app.say("The picture's own sound is a sound in the room now.")
        } catch (e) {app.say(`Its sound did not come out: ${e.message}`)}
    }
    const remove = () => {sky.visible = false; bareRoom(false); el.pause(); el.removeAttribute("src"); el.load(); if (S.url) {URL.revokeObjectURL(S.url)} S.file = S.url = null; S.name = ""; group.visible = false; el.hidden = true; app.picturing = false; app.paneStale = true}

    // with the picture round you, the ground and the walls step out of the way (the sounds and the desk stay)
    let bared = false
    const bareRoom = on => {if (on === bared && !on) {return} bared = on; for (const k of ["space", "platform", "walls", "hall", "guideFloor"]) {const m = app[k]; if (m && on) {m.visible = false}} if (!on) {app.shown = null; app.showSpace?.()}}
    // every frame: the picture is where the song is
    const frameTick = () => {
        if (!S.file || !el.duration) {return}
        const round = S.kind !== "Flat"
        group.visible = S.shown && !round; el.hidden = !S.window; sky.visible = S.shown && round
        if (sky.visible) {
            // centred on your head, so it stays at the distance of the sky; each eye its own half in the headset
            app.camera.getWorldPosition(sky.position); sky.rotation.set(0, S.turn * Math.PI / 180, 0)
            const xr = app.renderer?.xr?.isPresenting, stereo = S.eyes !== "One picture"
            eyes[0].visible = true; eyes[1].visible = xr && stereo
            if (xr && stereo) {eyes[0].layers.set(1); eyes[1].layers.set(2)} else {eyes[0].layers.set(0); eyes[0].layers.enable(5)}
            if (S.bare) {bareRoom(true)} else if (bared) {bareRoom(false)}
        } else if (bared) {bareRoom(false)}
        const t = app.now() - S.at, inside = t >= 0 && t < el.duration
        if (!inside) {if (!el.paused) {el.pause()} const to = Math.max(0, Math.min(el.duration - .05, t)); if (Math.abs(el.currentTime - to) > .1) {el.currentTime = to} return}
        if (app.isPlaying && !app.scrubbing) {
            if (el.paused) {el.currentTime = t; el.play().catch(() => {})} else if (Math.abs(el.currentTime - t) > .12) {el.currentTime = t}
        } else {if (!el.paused) {el.pause()} if (Math.abs(el.currentTime - t) > .03 && !el.seeking) {el.currentTime = t}}
    }

    // the rows in Session
    const rows = () => {
        const out = [{t: "buttons", opts: [{name: S.file ? "Choose another video" : "Choose a video to watch with the mix", do: choose}]}]
        if (S.file) {out.push({t: "choice", label: "Kind of picture", get: () => S.kind, set: v => {S.kind = v; shape(); app.paneStale = true}, opts: [{v: "Flat", name: "A screen", say: "an ordinary video on a screen in the room"}, {v: "360", name: "360, all round you", say: "place each sound where its thing is in the picture"}, {v: "180", name: "180, across the front", say: "the half UHJ carries most clearly; behind you stays open, dark, for sounds of your own"}]})
            if (S.kind !== "Flat") {out.push({t: "choice", label: "Its eyes", get: () => S.eyes, set: v => {S.eyes = v; shape()}, opts: [{v: "One picture", name: "One picture"}, {v: "Top and bottom", name: "Top and bottom", say: "a stereo picture, left eye above"}, {v: "Side by side", name: "Side by side", say: "a stereo picture, left eye on the left"}]},
                {t: "slider", k: "vturn", label: "Turn the picture", min: -180, max: 180, get: () => S.turn, set: v => {S.turn = v}, fmt: v => `${Math.round(v)}°`, mid: 1, say: "so its front is the front of the mix"},
                {t: "toggle", label: "Hide the ground and walls", say: "the sounds, the desk and the guide lines stay", get: () => S.bare, set: v => {S.bare = v}},
                {t: "note", text: S.kind === "180" ? "Place each sound where its thing is in the picture. The front half is what UHJ carries most clearly; behind you is open for sounds you add in the dark." : "Place each sound where its thing is in the picture: the guide lines on the floor show how each place will print."})}}
        if (!S.file) {out.push({t: "note", text: "Or drop a video file on the room. It plays on a screen in the room, in step with the song."}); return out}
        out.push({t: "read", label: "picture", get: () => `${S.name}, ${el.duration ? Math.round(el.duration) : "?"} seconds, ${el.videoWidth}×${el.videoHeight}`},
            {t: "slider", k: "vat", label: "Starts in the song at", min: 0, max: Math.max(10, app.seconds), get: () => S.at, set: v => {S.at = v}, fmt: v => `${v.toFixed(1)} s`},
            {t: "buttons", opts: [{name: "Start it here", do: () => {S.at = Math.max(0, app.now()); app.paneStale = true; app.say(`The picture starts at ${S.at.toFixed(1)} seconds.`)}}, {name: "Its sound as a sound", do: takeSound}]},
            {t: "toggle", label: "Show the picture in the room", get: () => S.shown, set: v => {S.shown = v; group.visible = v}},
            {t: "toggle", label: "In a window too", say: "drag its corner to size it", get: () => S.window, set: v => {S.window = v; el.hidden = !v}},
            ...(S.kind !== "Flat" ? [] : [{t: "slider", k: "vwide", label: "Screen size", min: 1, max: 30, get: () => S.width, set: v => {S.width = v; fit()}, fmt: v => `${v.toFixed(1)} m wide`, log: 1},
            {t: "slider", k: "vfar", label: "How far away", min: 2, max: 60, get: () => -group.position.z, set: v => {group.position.z = -v}, fmt: v => `${v.toFixed(1)} m`, log: 1},
            {t: "slider", k: "vhigh", label: "How high", min: 0, max: 20, get: () => group.position.y, set: v => {group.position.y = v}, fmt: v => `${v.toFixed(1)} m`},
            {t: "buttons", opts: [{name: "Put it back in front", do: () => {place(); fit()}}]}]), {t: "buttons", opts: [{name: "Remove the picture", do: remove}]})
        return out
    }
    // in the headset the screen is a thing you can take hold of
    const pick = ray => {if (!group.visible) {return null} if (S.kind !== "Flat") {return null} const h = ray.intersectObjects([screen, frame], false)[0]; return h ? {screen: true, distance: h.distance, point: h.point} : null}
    const stick = (ay, dt) => {S.width = Math.min(30, Math.max(1, S.width * Math.exp(-ay * dt * 1.2))); fit()}
    return {load, choose, rows, frame: frameTick, pick, stick, remove, group, get on() {return !!S.file}}
}
