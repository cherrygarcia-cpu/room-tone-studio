// The building: control room, glass, booth, the big hall around them, and the console.
import * as T from "three"
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js"

let seed = 7
export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
export const FONT = "'Barlow Semi Condensed','Arial Narrow',sans-serif"
export const canvasTexture = (w, h, paint, {repeat, srgb = true} = {}) => {
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h
    paint(canvas.getContext("2d"), w, h)
    const texture = new T.CanvasTexture(canvas)
    if (srgb) {texture.colorSpace = T.SRGBColorSpace}
    if (repeat) {texture.wrapS = texture.wrapT = T.RepeatWrapping; texture.repeat.set(...repeat)}
    texture.anisotropy = 8
    return texture
}
const speckle = (g, w, h, n, colors, size = 2) => {for (let i = 0; i < n; i++) {g.fillStyle = colors[i % colors.length]; g.fillRect(rnd() * w, rnd() * h, rnd() * size + .5, rnd() * size + .5)}}
export const wood = (base, dark, rows = 1) => (g, w, h) => {
    for (let r = 0; r < rows; r++) {
        const y0 = r * h / rows, rh = h / rows
        g.save(); g.beginPath(); g.rect(0, y0, w, rh); g.clip()
        g.fillStyle = base; g.fillRect(0, y0, w, rh)
        g.fillStyle = dark; g.globalAlpha = rnd() * .28; g.fillRect(0, y0, w, rh)
        g.strokeStyle = dark
        for (let i = 0; i < 46 / rows + 12; i++) {
            g.globalAlpha = .05 + rnd() * .25; g.lineWidth = .4 + rnd() * 1.8
            const y = y0 + rnd() * rh, a = (rnd() - .5) * 14
            g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + a, w * .7, y - a, w, y); g.stroke()
        }
        g.globalAlpha = .8; g.fillStyle = "#0c0806"; if (rows > 1) {g.fillRect(0, y0, w, 1.5); g.fillRect(rnd() * w, y0, 2, rh)}
        g.restore()
    }
    g.globalAlpha = 1
}
const mat = (color, roughness = .8, metalness = 0, extra = {}) => new T.MeshStandardMaterial({color, roughness, metalness, ...extra})
// a grey copy of a colour canvas, for the bump of what it pictures: dark grain sits lower
const greyOf = (canvas, lift = 0) => {
    const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; const g = c.getContext("2d"); g.drawImage(canvas, 0, 0)
    const img = g.getImageData(0, 0, c.width, c.height), d = img.data
    for (let i = 0; i < d.length; i += 4) {const y = Math.min(255, (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) * 1.6 + lift); d[i] = d[i + 1] = d[i + 2] = y}
    g.putImageData(img, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t
}
// Figured hardwood for the console's cheeks and armrest: long grain, the rays across it, open pores and an oiled sheen
const consoleWood = (w = 2048, h = 1024) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")
    const base = g.createLinearGradient(0, 0, 0, h); base.addColorStop(0, "#7a4322"); base.addColorStop(.5, "#8d5129"); base.addColorStop(1, "#6e3a1c"); g.fillStyle = base; g.fillRect(0, 0, w, h)
    // growth rings, wandering
    for (let i = 0; i < 220; i++) {
        const y = rnd() * h, a = (rnd() - .5) * 60, f = 2 + rnd() * 4, ph = rnd() * 6.28
        g.strokeStyle = rnd() < .5 ? "#3a1a08" : "#a8653a"; g.globalAlpha = .05 + rnd() * .22; g.lineWidth = .6 + rnd() * 3.5
        g.beginPath(); for (let x = 0; x <= w; x += 16) {const yy = y + Math.sin(x / w * f * 6.28 + ph) * a * .3 + Math.sin(x / 90 + ph) * 2; x ? g.lineTo(x, yy) : g.moveTo(x, yy)} g.stroke()
    }
    // medullary rays: short pale flecks across the grain
    for (let i = 0; i < 1600; i++) {g.globalAlpha = .06 + rnd() * .12; g.fillStyle = "#c8885a"; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 26, 1 + rnd() * 2)}
    // pores
    for (let i = 0; i < 26000; i++) {g.globalAlpha = .25 + rnd() * .35; g.fillStyle = "#24100a"; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, .8)}
    g.globalAlpha = 1
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 8
    return {map, bumpMap: greyOf(c), bumpScale: 1.2, roughness: .38}
}
// Brushed steel and anodised aluminium: fine streaks one way, a few deeper scratches, and how shiny each streak is
const brushed = (tint = "#9aa3a8", w = 1024, h = 1024) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.fillStyle = tint; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 9000; i++) {const y = rnd() * h, l = 40 + rnd() * w * .6, x = rnd() * w; g.globalAlpha = .03 + rnd() * .07; g.fillStyle = rnd() < .5 ? "#ffffff" : "#20262a"; g.fillRect(x, y, l, .7 + rnd() * .8)}
    for (let i = 0; i < 60; i++) {g.globalAlpha = .12; g.strokeStyle = "#e8edf0"; g.lineWidth = .6; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 120, y + (rnd() - .5) * 30); g.stroke()}
    g.globalAlpha = 1
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 16
    return {map, roughnessMap: greyOf(c, -60), roughness: .55, metalness: .85}
}
const box = (w, h, d, material, x = 0, y = 0, z = 0) => {const m = new T.Mesh(new T.BoxGeometry(w, h, d), material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m}
const instanced = (geometry, material, places) => {
    const mesh = new T.InstancedMesh(geometry, material, places.length), o = new T.Object3D()
    places.forEach(({p, r = [0, 0, 0], s = [1, 1, 1]}, i) => {o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix)})
    mesh.receiveShadow = true
    return mesh
}

export const GLASS_Z = -2.9
export const buildRooms = () => {
    const walls = new T.Group(), hall = new T.Group()
    // --- control room shell
    const cloth = canvasTexture(256, 256, (g, w, h) => {g.fillStyle = "#3a4a50"; g.fillRect(0, 0, w, h); speckle(g, w, h, 5200, ["#2c3a40", "#475a61", "#33434a"], 1.6)}, {repeat: [3, 2]})
    const floor = canvasTexture(1024, 1024, wood("#5b3a24", "#1d0f07", 14), {repeat: [2, 2]})
    const cedar = canvasTexture(256, 512, (g, w, h) => {g.translate(w, 0); g.rotate(Math.PI / 2); wood("#a5673a", "#3b1d0c", 1)(g, h, w)})
    const clothM = mat("#ffffff", .96, 0, {map: cloth}), foamM = mat("#23282b", .97), slatM = mat("#ffffff", .55, 0, {map: cedar}), dark = mat("#14181a", .9)
    const X = 3.6, H = 3.1, F = GLASS_Z, B = 3.7
    const roomFloor = box(X * 2, .06, B - F, mat("#ffffff", .5, 0, {map: floor}), 0, -.03, (B + F) / 2)
    const rug = new T.Mesh(new T.PlaneGeometry(3.6, 2.7), mat("#ffffff", 1, 0, {map: canvasTexture(512, 384, (g, w, h) => {
        g.fillStyle = "#6d1f1c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d9b777"; g.lineWidth = 5; g.strokeRect(20, 20, w - 40, h - 40); g.lineWidth = 2; g.strokeRect(34, 34, w - 68, h - 68)
        for (let y = 0; y < 5; y++) {for (let x = 0; x < 8; x++) {const cx = 75 + x * 52, cy = 72 + y * 60, s = (x + y) % 2 ? 17 : 11; g.fillStyle = (x + y) % 2 ? "#1f3a4a" : "#d9b777"; g.beginPath(); g.moveTo(cx, cy - s); g.lineTo(cx + s, cy); g.lineTo(cx, cy + s); g.lineTo(cx - s, cy); g.fill(); g.fillStyle = "#6d1f1c"; g.fillRect(cx - 3, cy - 3, 6, 6)}}
        speckle(g, w, h, 9000, ["#00000022", "#ffffff11"], 2)})}))
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, .006, .9); rug.receiveShadow = true
    walls.add(roomFloor, rug, box(X * 2, .1, B - F, dark, 0, H + .05, (B + F) / 2))
    // side walls: cloth below, a window to the hall on the left, wedge foam above
    const back = box(X * 2, H, .12, clothM, 0, H / 2, B + .06), right = box(.12, H, B - F, clothM, X + .06, H / 2, (B + F) / 2)
    walls.add(back, right, box(.12, 1.0, B - F, clothM, -X - .06, .5, (B + F) / 2), box(.12, .6, B - F, clothM, -X - .06, H - .3, (B + F) / 2), box(.12, H, 1.6, clothM, -X - .06, H / 2, F + .8), box(.12, H, 1.7, clothM, -X - .06, H / 2, B - .85))
    // front wall around the glass, the glass itself tilted the way studio glass is
    walls.add(box(X * 2, .98, .18, clothM, 0, .49, F), box(X * 2, .55, .18, clothM, 0, H - .275, F), box(.7, H, .18, slatM, -X + .35, H / 2, F), box(.7, H, .18, slatM, X - .35, H / 2, F))
    const trim = mat("#2a1810", .5)
    walls.add(box(X * 2 - 1.4, .06, .34, trim, 0, 1.0, F + .02), box(X * 2 - 1.4, .06, .34, trim, 0, H - .56, F + .02))
    const paneM = new T.MeshStandardMaterial({color: "#cfe6e8", roughness: .03, metalness: .2, transparent: true, opacity: 1, depthWrite: false, envMapIntensity: 1.4, map: canvasTexture(512, 128, (g, w, h) => {g.clearRect(0, 0, w, h); g.fillStyle = "rgba(190,220,222,.05)"; g.fillRect(0, 0, w, h); for (const [x, b, a] of [[60, 46, .13], [130, 12, .1], [350, 70, .09], [445, 16, .12]]) {g.fillStyle = `rgba(230,244,245,${a})`; g.beginPath(); g.moveTo(x, h); g.lineTo(x + b, h); g.lineTo(x + b + 70, 0); g.lineTo(x + 70, 0); g.fill()}})})
    const pane = new T.Mesh(new T.PlaneGeometry(X * 2 - 1.4, 1.52), paneM); pane.position.set(0, 1.79, F + .07); pane.rotation.x = .09
    const side = new T.Mesh(new T.PlaneGeometry(3.4, 1.5), paneM); side.position.set(-X, 1.75, .4); side.rotation.y = Math.PI / 2
    walls.add(pane, side)
    // wedge foam: tiles of six wedges, turned like a chequerboard
    const wedge = new T.BufferGeometry(), u = .1
    wedge.setAttribute("position", new T.Float32BufferAttribute([-.3, -u / 2, 0, .3, -u / 2, 0, .3, 0, .09, -.3, -u / 2, 0, .3, 0, .09, -.3, 0, .09, -.3, 0, .09, .3, 0, .09, .3, u / 2, 0, -.3, 0, .09, .3, u / 2, 0, -.3, u / 2, 0, .3, -u / 2, 0, .3, u / 2, 0, .3, 0, .09, -.3, -u / 2, 0, -.3, 0, .09, -.3, u / 2, 0], 3)); wedge.computeVertexNormals()
    const tile = mergeGeometries(Array.from({length: 6}, (_, i) => wedge.clone().translate(0, -.25 + i * u, 0))), foam = []
    const lay = (n, m, at) => {for (let i = 0; i < n; i++) {for (let j = 0; j < m; j++) {foam.push(at(i, j, (i + j) % 2 ? Math.PI / 2 : 0))}}}
    lay(10, 4, (i, j, r) => ({p: [X - .001, .42 + j * .62, F + .55 + i * .62], r: [0, -Math.PI / 2, r]}))
    lay(5, 4, (i, j, r) => ({p: [-1.24 + i * .62, .42 + j * .62, B - .001], r: [0, Math.PI, r]}))
    lay(2, 4, (i, j, r) => ({p: [-X + .001, .42 + j * .62, F + .55 + i * .62], r: [0, Math.PI / 2, r]}))
    lay(2, 4, (i, j, r) => ({p: [-X + .001, .42 + j * .62, B - 1.2 + i * .62], r: [0, Math.PI / 2, r]}))
    foam.forEach(f => {if (f.r[2]) {f.r = f.r[1] === Math.PI ? [0, Math.PI, f.r[2]] : [f.r[1] > 0 ? -f.r[2] : f.r[2], f.r[1], 0]}})
    const euler = (p, yaw, spin) => {const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), spin)), e = new T.Euler().setFromQuaternion(q); return [e.x, e.y, e.z]}
    foam.forEach((f, i) => {const x = f.p[0], yaw = Math.abs(f.p[2] - B) < .01 ? Math.PI : x > 0 ? -Math.PI / 2 : Math.PI / 2; f.r = euler(f.p, yaw, i % 2 ? Math.PI / 2 : 0)})
    walls.add(instanced(tile, foamM, foam))
    // rear diffuser of cedar blocks, side slats, ceiling cloud
    const blocks = []
    for (let i = 0; i < 9; i++) {for (let j = 0; j < 14; j++) {const d = [.05, .22, .12, .3, .08, .17, .26][(i * 3 + j * 5) % 7]; blocks.push({p: [1.75 + i * .19, .35 + j * .19, B - d / 2], s: [.182, .182, d]}, {p: [-1.75 - i * .19, .35 + j * .19, B - d / 2], s: [.182, .182, d]})}}
    walls.add(instanced(new T.BoxGeometry(1, 1, 1), slatM, blocks))
    walls.add(instanced(new T.BoxGeometry(1, 1, 1), slatM, Array.from({length: 26}, (_, i) => ({p: [-2.5 + i * .2, H - .28, .2], s: [.05, .13, 4.6]}))))
    const lampM = new T.MeshBasicMaterial({color: "#ffd9a0"})
    const lamps = Array.from({length: 6}, (_, i) => ({p: [-1.8 + (i % 3) * 1.8, H - .24, -1.4 + Math.floor(i / 3) * 2.6], s: [1, 1, 1]}))
    walls.add(instanced(new T.CylinderGeometry(.07, .07, .05, 16), lampM, lamps))
    // near-field speakers on stands either side of the glass
    const monitor = x => {
        const g = new T.Group(), body = box(.27, .42, .3, mat("#17191a", .55)), cone = mat("#d8d2c4", .75), ring = mat("#0b0c0d", .6)
        const woofer = new T.Mesh(new T.SphereGeometry(.16, 24, 10, 0, Math.PI * 2, 0, .62), cone); woofer.rotation.x = Math.PI / 2; woofer.position.set(0, -.07, .035); woofer.scale.z = 1; woofer.scale.y = -.6; woofer.position.z = .2
        const surround = new T.Mesh(new T.TorusGeometry(.094, .012, 8, 28), ring); surround.position.set(0, -.07, .152)
        const tweeter = new T.Mesh(new T.SphereGeometry(.026, 16, 10), ring); tweeter.position.set(0, .13, .145)
        g.add(body, surround, woofer, tweeter); g.position.set(x, 1.32, -1.72); g.rotation.y = -x * .32
        const stand = box(.05, 1.12, .05, dark, x, .56, -1.72)
        walls.add(g, stand)
    }
    monitor(-1.62); monitor(1.62)
    // couch at the back, because there always is one
    const leather = mat("#4a2115", .45)
    walls.add(box(2.1, .24, .85, leather, 0, .3, 3.05), box(2.1, .5, .2, leather, 0, .6, 3.4), box(.2, .36, .85, leather, -1.1, .42, 3.05), box(.2, .36, .85, leather, 1.1, .42, 3.05))

    // --- the booth beyond the glass
    const booth = new T.Group(), z0 = F - .1, z1 = -7.4, bx = 2.9
    booth.add(box(bx * 2, .06, z0 - z1, mat("#ffffff", .6, 0, {map: canvasTexture(1024, 512, wood("#8a5a35", "#2d1507", 10), {repeat: [2, 1]})}), 0, -.03, (z0 + z1) / 2))
    booth.add(box(bx * 2, .1, z0 - z1, dark, 0, 3.15, (z0 + z1) / 2))
    const warm = mat("#6a3626", .95), bw = []
    booth.add(box(.12, 3.1, z0 - z1, warm, bx + .06, 1.55, (z0 + z1) / 2), box(.12, 3.1, z0 - z1, warm, -bx - .06, 1.55, (z0 + z1) / 2))
    booth.add(box(1.5, 3.1, .12, warm, -bx + .75, 1.55, z1), box(1.5, 3.1, .12, warm, bx - .75, 1.55, z1), box(bx * 2, .7, .12, warm, 0, .35, z1), box(bx * 2, .7, .12, warm, 0, 2.75, z1))
    for (let i = 0; i < 7; i++) {for (let j = 0; j < 4; j++) {for (const s of [-1, 1]) {bw.push({p: [s * (bx - .001), .45 + j * .7, z0 - .5 - i * .62], r: euler(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, (i + j) % 2 ? Math.PI / 2 : 0), s: [1, 1, 1]})}}}
    booth.add(instanced(tile, mat("#3d2320", .97), bw))
    const far = new T.Mesh(new T.PlaneGeometry(2.8, 1.7), paneM); far.position.set(0, 1.55, z1 + .05); booth.add(far)
    // microphone on a stand with pop shield, music stand, stool, lamp
    const steel = mat("#b9bfc2", .28, .95), black = mat("#0e1011", .6, .3), mic = new T.Group()
    const cyl = (r, h, m, x, y, z, r2 = r) => {const c = new T.Mesh(new T.CylinderGeometry(r2, r, h, 24), m); c.position.set(x, y, z); return c}
    mic.add(cyl(.16, .02, black, 0, .01, 0), cyl(.011, 1.5, steel, 0, .76, 0), cyl(.028, .1, steel, 0, 1.58, 0), cyl(.034, .11, mat("#caccca", .35, .9), 0, 1.69, 0, .03))
    const cage = new T.Mesh(new T.TorusGeometry(.075, .004, 6, 28), black); cage.position.set(0, 1.63, 0); mic.add(cage)
    const pop = new T.Mesh(new T.CircleGeometry(.075, 28), new T.MeshStandardMaterial({color: "#101112", transparent: true, opacity: .55, side: T.DoubleSide})); pop.position.set(0, 1.68, .17); mic.add(pop)
    mic.position.set(.1, 0, -4.7); booth.add(mic)
    const desk = box(.5, .36, .012, black, .75, 1.22, -4.55); desk.rotation.set(-.35, -.4, 0); booth.add(desk, cyl(.01, 1.1, steel, .75, .55, -4.55))
    const sheet = box(.2, .28, .004, mat("#efe8d6", .9), .72, 1.245, -4.53); sheet.rotation.set(-.35, -.4, 0); booth.add(sheet)
    booth.add(cyl(.17, .05, mat("#7a2a20", .6), -.75, .72, -4.9), cyl(.015, .7, steel, -.75, .36, -4.9), cyl(.18, .02, steel, -.75, .01, -4.9))
    const shade = new T.Mesh(new T.ConeGeometry(.17, .2, 24, 1, true), mat("#e8b465", .7, 0, {emissive: "#e0913a", emissiveIntensity: .9, side: T.DoubleSide})); shade.position.set(-1.9, 1.62, -6.4); booth.add(shade, cyl(.012, 1.55, black, -1.9, .77, -6.4))
    walls.add(booth)

    // --- the hall everything stands in
    const brick = canvasTexture(512, 512, (g, w, h) => {g.fillStyle = "#3b302a"; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) {for (let c = -1; c < 8; c++) {const k = 60 + rnd() * 34; g.fillStyle = `rgb(${k + 42},${k * .72 + 12},${k * .5 + 12})`; g.fillRect(c * 68 + (r % 2 ? 34 : 0) + 2, r * 32 + 2, 64, 28)}} speckle(g, w, h, 6000, ["#0003", "#fff1"], 2)}, {repeat: [6, 2.4]})
    const hallFloor = new T.Mesh(new T.PlaneGeometry(22, 25), mat("#ffffff", .42, 0, {map: canvasTexture(1024, 1024, wood("#6d482c", "#22120a", 18), {repeat: [3, 4]})})); hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.set(0, -.07, -4.5)
    const brickM = mat("#ffffff", .95, 0, {map: brick}), wall = (w, x, z, r) => {const m = new T.Mesh(new T.PlaneGeometry(w, 8), brickM); m.position.set(x, 4, z); m.rotation.y = r; return m}
    const lid = new T.Mesh(new T.PlaneGeometry(22, 25), mat("#101314", 1)); lid.rotation.x = Math.PI / 2; lid.position.set(0, 8, -4.5)
    hall.add(hallFloor, lid, wall(22, 0, -17, 0), wall(22, 0, 8, Math.PI), wall(25, -11, -4.5, Math.PI / 2), wall(25, 11, -4.5, -Math.PI / 2))
    const beams = instanced(new T.BoxGeometry(1, 1, 1), mat("#1b1f21", .5, .6), Array.from({length: 7}, (_, i) => ({p: [0, 7.5, -16 + i * 3.8], s: [22, .28, .12]}))); hall.add(beams); hall.userData.beams = beams
    // tall panels, piano, drums, cabinets, all plain enough to run in a headset
    hall.add(instanced(new T.BoxGeometry(1, 1, 1), mat("#c89b66", .7), [[-10.7, -14], [-10.7, -11], [-10.7, -8], [-10.7, -5], [-10.7, -2], [10.7, -14], [10.7, -11], [10.7, -8], [10.7, -5], [10.7, -2]].map(([x, z]) => ({p: [x, 3, z], s: [.2, 5, 1.7]}))))
    const lacquer = mat("#08090a", .12, .1), lidShape = new T.Shape(); lidShape.moveTo(0, 0); lidShape.lineTo(1.5, 0); lidShape.lineTo(1.5, .5); lidShape.bezierCurveTo(1.5, 1.2, .9, 1.1, .85, 1.7); lidShape.bezierCurveTo(.8, 2.2, 0, 2.2, 0, 1.6)
    const piano = new T.Group(), rim = new T.Mesh(new T.ExtrudeGeometry(lidShape, {depth: .3, bevelEnabled: false}), lacquer), top = new T.Mesh(new T.ExtrudeGeometry(lidShape, {depth: .03, bevelEnabled: false}), lacquer)
    rim.rotation.x = -Math.PI / 2; rim.position.y = .65; top.rotation.set(-Math.PI / 2, -.62, 0); top.position.y = .96
    piano.add(rim, top, box(1.42, .05, .2, mat("#f1ead8", .35), .75, .74, .12), ...[[.15, 0], [1.35, 0], [.4, -1.7]].map(([x, z]) => box(.09, .65, .09, lacquer, x, .33, z)))
    piano.position.set(-6.6, -.07, -9.4); piano.rotation.y = .7; hall.add(piano)
    const kit = new T.Group(), shell = mat("#8d1f1b", .28, .15), skin = mat("#efe9dc", .7), brass = mat("#c9a24a", .3, .95)
    const drum = (r, h, x, y, z, rx = 0) => {const d = new T.Mesh(new T.CylinderGeometry(r, r, h, 28), [shell, skin, skin]); d.position.set(x, y, z); d.rotation.x = rx; return d}
    kit.add(drum(.28, .42, 0, .3, 0, Math.PI / 2), drum(.17, .14, .48, .66, -.4), drum(.16, .22, -.17, .78, -.1, .3), drum(.17, .24, .2, .78, -.1, .3), drum(.21, .36, -.55, .5, -.45), ...[[.75, .95, -.3], [-.7, 1.25, 0], [.55, 1.35, .1]].map(([x, y, z]) => {const c = cyl(.24, .012, brass, x, y, z, .05); c.rotation.set(.15, 0, x * .15); return c}))
    kit.position.set(5.6, -.05, -11); kit.rotation.y = -.4; hall.add(kit, box(3, .02, 2.6, mat("#24424c", 1), 5.6, -.06, -11.2))
    for (const [x, z, r] of [[7.8, -4, -1.2], [8.1, -5.4, -1.2], [-8.2, -3.2, 1.3]]) {const c = box(.75, .8, .34, mat("#1c1a18", .8), x, .36, z); c.rotation.y = r; const g = box(.66, .56, .02, mat("#8d7a58", .95), 0, -.06, .175); c.add(g); hall.add(c)}
    return {walls, hall}
}

// ------------------------------------------------------------------ the console
export const STRIPS = 16, STRIP_W = .108
const LEFT = -1.2
export const stripX = i => LEFT + STRIP_W * (i + .5)
export const MASTER_X = LEFT + STRIP_W * STRIPS + .27
const FADER = {z0: -.5, y0: .73, z1: -.86, y1: .765}, KNOBS = {z0: -.86, y0: .765, z1: -1.29, y1: .93}, METERS = {z0: -1.29, y0: .93, z1: -1.36, y1: 1.1}
const slope = ({z0, y0, z1, y1}) => ({len: Math.hypot(z1 - z0, y1 - y0), angle: Math.atan2(y1 - y0, z0 - z1)})
// the knobs on every strip: what they are called, the colour of their cap, and what they reach for
export const KNOB_ROWS = [["height", "Height"], ["turn", "Turn"], ["size", "Size"], ["wide", "Width"], ["body", "Body"], ["rough", "Texture"], ["spring", "Spring"], ["door", "Door"], ["focus", "Aim"], ["spin", "Spin"]]
const CAPS = ["#b9c0c2", "#b9c0c2", "#2f5f86", "#2f5f86", "#8a2b25", "#8a2b25", "#c9c2ae", "#c9c2ae", "#3b4145", "#3b4145"]
const VMAX = KNOB_ROWS.length / 2

// the board as a solid thing: where it is, its underside, and how high its top is at a given depth
export const DESK = {x: LEFT + (STRIP_W * STRIPS + .6) / 2 - .03, w: (STRIP_W * STRIPS + .6) / 2 + .06, under: .52}
export const DESK_TOP = z => {const P = [[-.4, .77], [-.86, .81], [-1.29, .975], [-1.37, 1.16], [-1.54, 1.16]]; if (z > P[0][0] || z < P[4][0]) {return null} const i = P.findIndex(p => z >= p[0]); const [z0, y0] = P[Math.max(0, i - 1)], [z1, y1] = P[Math.max(1, i)]; return y0 + (y1 - y0) * (z - z0) / (z1 - z0)}
export const buildConsole = () => {
    const group = new T.Group(), controls = []
    const width = STRIP_W * STRIPS + .6, mid = LEFT + width / 2 - .03
    const paint = "#465963", face = (area, draw, w = width, px = 1500) => {
        const {len, angle} = slope(area), k = px / w
        const texture = canvasTexture(Math.round(w * k), Math.round(len * k), (g, cw, ch) => {
            g.fillStyle = paint; g.fillRect(0, 0, cw, ch); speckle(g, cw, ch, Math.round(cw * ch / 160), ["#3f515a", "#4e626c", "#425661"], 1.5)
            // the enamel wears through where hands rest, and catches light along the strip edges
            const wear = g.createLinearGradient(0, ch, 0, 0); wear.addColorStop(0, "rgba(160,175,180,.10)"); wear.addColorStop(.35, "rgba(0,0,0,0)"); g.fillStyle = wear; g.fillRect(0, 0, cw, ch)
            for (let i = 0; i < cw * ch / 9000; i++) {g.globalAlpha = .05 + rnd() * .06; g.fillStyle = "#c9d3d6"; g.fillRect(rnd() * cw, rnd() * ch, 2 + rnd() * 10, .7)} g.globalAlpha = 1
            g.save(); g.scale(k, k); g.translate(-(mid - w / 2), 0); draw(g, len); g.restore()
        })
        const plane = new T.Group(); plane.position.set(0, area.y0, area.z0); plane.rotation.x = -(Math.PI / 2 - angle)
        const mesh = new T.Mesh(new T.PlaneGeometry(w, len), mat("#ffffff", .55, .3, {map: texture, bumpMap: texture, bumpScale: .25})); mesh.position.set(mid, len / 2, 0); mesh.receiveShadow = true
        plane.add(mesh); group.add(plane)
        return {plane, len}
    }
    const text = (g, s, x, y, size, color = "#e9e2cf", align = "center", weight = 600) => {g.fillStyle = color; g.font = `${weight} ${size * 100}px ${FONT}`; g.textAlign = align; g.save(); g.translate(x, y); g.scale(.01, .01); g.fillText(s, 0, 0); g.restore()}
    const rule = g => {g.strokeStyle = "#27343a"; g.lineWidth = .0016; for (let i = 0; i <= STRIPS; i++) {g.beginPath(); g.moveTo(LEFT + i * STRIP_W, 0); g.lineTo(LEFT + i * STRIP_W, 1); g.stroke()}}
    const TOP = 1500
    const knobY = row => .055 + row * .083, colX = [-.026, .026]
    const knobFace = face(KNOBS, (g, len) => {
        rule(g)
        for (let i = 0; i < STRIPS; i++) {KNOB_ROWS.forEach(([, label], k) => {
            const x = stripX(i) + colX[k % 2], y = len - knobY(Math.floor(k / 2))
            g.strokeStyle = "#e9e2cf"; g.lineWidth = .0008
            for (let a = 0; a <= 10; a++) {const t = (-225 + a * 27) * Math.PI / 180; g.beginPath(); g.moveTo(x + Math.cos(t) * .0195, y + Math.sin(t) * .0195); g.lineTo(x + Math.cos(t) * .0228, y + Math.sin(t) * .0228); g.stroke()}
            text(g, label, x, y + .032, .0105)
        })}
        ;[["Tail", 0], ["Walls soft", 1], ["Room size", 2], ["Air", 3], ["Drive", 4], ["Tape", 5]].forEach(([s, k]) => text(g, s, MASTER_X - .1 + (k % 2) * .2, len - knobY(Math.floor(k / 2) * 1.6 + .5) + .05, .014))
        text(g, "The room", MASTER_X, .05, .024)
    }, width, 3600)
    const FY0 = .06, FY1 = .255
    const faderFace = face(FADER, (g, len) => {
        rule(g)
        for (let i = 0; i < STRIPS; i++) {
            const x = stripX(i)
            g.fillStyle = "#c9d0d3"; g.fillRect(x - .0042, len - FY1 - .004, .0084, FY1 - FY0 + .008)
            g.fillStyle = "#050607"; g.fillRect(x - .0028, len - FY1 - .002, .0056, FY1 - FY0 + .004)
            g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(x - .0028, len - FY1 - .002, .0012, FY1 - FY0 + .004)
            g.strokeStyle = "#e9e2cf"; g.lineWidth = .0007
            ;[["at your ear", 1], ["1 m", .862], ["3 m", .695], ["10 m", .513], ["30 m", .347], ["100 m", .165], ["far", 0]].forEach(([s, v]) => {const y = len - (FY0 + v * (FY1 - FY0)); g.beginPath(); g.moveTo(x + .012, y); g.lineTo(x + .02, y); g.stroke(); text(g, s, x + .023, y + .003, .0085, "#cfd6d2", "left", 400)})
            text(g, "Left / right", x, .062, .0095)
        }
        text(g, "Listen", MASTER_X, .05, .014); text(g, "Transport", MASTER_X, .19, .014)
    }, width, 3600)
    const meterFace = face(METERS, g => rule(g), width, 1200)
    // body, cheeks, armrest, legs
    const teak = mat("#ffffff", .38, 0, consoleWood()), hide = mat("#121314", .62, 0, {bumpMap: canvasTexture(256, 256, (g, w, h) => {g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ["#5a5a5a", "#a0a0a0"], 2)}), bumpScale: .6}), metal = mat("#ffffff", .55, .85, brushed("#56646b"))
    const cheek = new T.Shape([[-.44, .52], [-.44, .77], [-.86, .81], [-1.29, .975], [-1.37, 1.16], [-1.5, 1.16], [-1.5, .52]].map(([z, y]) => new T.Vector2(-z, y)))
    for (const x of [mid - width / 2 - .04, mid + width / 2]) {const m = new T.Mesh(new T.ExtrudeGeometry(cheek, {depth: .04, bevelEnabled: false}), teak); teak.map.repeat.set(1.2, 1.2); m.rotation.y = Math.PI / 2; m.position.x = x; m.castShadow = true; group.add(m)}
    const rest = new T.Mesh(new T.CapsuleGeometry(.036, width, 6, 14), hide); rest.rotation.z = Math.PI / 2; rest.scale.z = 1.4; rest.position.set(mid, .725, -.455); group.add(rest)
    group.add(box(width, .2, 1.0, metal, mid, .6, -.98), box(width, .05, .15, teak, mid, 1.115, -1.43), box(width, .55, .03, metal, mid, .85, -1.5), box(.12, .52, .8, teak, mid - .95, .26, -1), box(.12, .52, .8, teak, mid + .95, .26, -1))
    // moving parts are instanced: all caps in one draw, all pointers in another
    const o = new T.Object3D(), skirt = new T.CylinderGeometry(.0135, .0165, .016, 20).rotateX(Math.PI / 2).translate(0, 0, .008)
    const nib = new T.BoxGeometry(.0028, .013, .003).translate(0, .0075, .0168)
    const knobs = []
    for (let i = 0; i < STRIPS; i++) {KNOB_ROWS.forEach(([key], k) => knobs.push({strip: i, key, x: stripX(i) + colX[k % 2], y: knobY(Math.floor(k / 2)), color: CAPS[k], scale: 1, plane: knobFace.plane}))}
    ;[["answer", 0], ["softness", 1], ["roomSize", 2], ["air", 3], ["drive", 4], ["tape", 5]].forEach(([key, k]) => knobs.push({strip: -1, key, x: MASTER_X - .1 + (k % 2) * .2, y: knobY(Math.floor(k / 2) * 1.6 + .5), color: k > 3 ? "#2f5f86" : "#8a2b25", scale: 1.7, plane: knobFace.plane}))
    const pans = Array.from({length: STRIPS}, (_, i) => ({strip: i, key: "pan", x: stripX(i), y: .315, color: "#b9c0c2", scale: 1.1, plane: faderFace.plane}))
    const makeKnobs = (list, plane) => {
        const caps = new T.InstancedMesh(skirt, mat("#ffffff", .38, .1), list.length), nibs = new T.InstancedMesh(nib, new T.MeshBasicMaterial({color: "#f4efe2"}), list.length)
        list.forEach((k, i) => caps.setColorAt(i, new T.Color(k.color)))
        caps.userData.controls = list; caps.castShadow = true; plane.add(caps, nibs)
        const set = (i, v) => {const k = list[i]; if (k.shown === v) {return} k.shown = v; o.position.set(k.x, k.y, 0); o.rotation.set(0, 0, (135 - v * 270) * Math.PI / 180); o.scale.setScalar(k.scale); o.updateMatrix(); caps.setMatrixAt(i, o.matrix); nibs.setMatrixAt(i, o.matrix); caps.instanceMatrix.needsUpdate = nibs.instanceMatrix.needsUpdate = true}
        list.forEach((_, i) => set(i, .5)); caps.computeBoundingSphere(); caps.frustumCulled = nibs.frustumCulled = false
        controls.push(caps)
        return {list, set}
    }
    const knobSet = makeKnobs(knobs, knobFace.plane), panSet = makeKnobs(pans, faderFace.plane)
    const ridges = [-.012, -.006, .006, .012].map(y => new T.BoxGeometry(.0235, .0016, .0172).translate(0, y, .0098))
    const capG = mergeGeometries([new T.BoxGeometry(.023, .04, .015).translate(0, 0, .0095), new T.BoxGeometry(.0238, .0024, .0168).translate(0, 0, .0098), new T.BoxGeometry(.006, .003, .02).translate(0, 0, .0025), ...ridges]), faders = new T.InstancedMesh(capG, mat("#ffffff", .32, .08), STRIPS)
    faders.userData.controls = Array.from({length: STRIPS}, (_, i) => ({strip: i, key: "fader", x: stripX(i), plane: faderFace.plane, y0: FY0, y1: FY1})); faders.castShadow = true; faders.frustumCulled = false
    faders.userData.controls.forEach((_, i) => faders.setColorAt(i, new T.Color("#e8e2d2"))); faderFace.plane.add(faders); controls.push(faders)
    const capColor = new T.Color(), setFaderColor = (i, c) => {faders.setColorAt(i, capColor.set(c)); faders.instanceColor.needsUpdate = true}
    const setFader = (i, v) => {o.position.set(stripX(i), FY0 + v * (FY1 - FY0), 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); faders.setMatrixAt(i, o.matrix); faders.instanceMatrix.needsUpdate = true}
    // lit push buttons
    const buttons = []
    for (let i = 0; i < STRIPS; i++) {buttons.push({strip: i, key: "mute", x: stripX(i) - .033, y: .279, w: .022, on: "#ff5a3c"}, {strip: i, key: "solo", x: stripX(i) - .033, y: .247, w: .022, on: "#ffd23c"}, {strip: i, key: "select", x: stripX(i) - .033, y: .215, w: .022, on: "#7fe0ff"})}
    ;[["binaural", 0], ["uhj", 1], ["pair", 2]].forEach(([key, k]) => buttons.push({strip: -1, key, group: "listen", x: MASTER_X - .1 + k * .1, y: .262, w: .055, on: "#8fffb0"}))
    ;[["home", 0, "#ffe9b0"], ["play", 1, "#8fffb0"], ["loop", 2, "#7fe0ff"]].forEach(([key, k, on]) => buttons.push({strip: -1, key, x: MASTER_X - .1 + k * .1, y: .13, w: .055, on}))
    ;[["rec", 0, "#ff5a3c"], ["tracks", 1, "#ece6d4"]].forEach(([key, k, on]) => buttons.push({strip: -1, key, x: MASTER_X - .1 + k * .1, y: .066, w: .055, on}))
    const pad = new T.InstancedMesh(new T.BoxGeometry(1, 1, .01).translate(0, 0, .005), new T.MeshStandardMaterial({color: "#ffffff", roughness: .5}), buttons.length), light = new T.InstancedMesh(new T.PlaneGeometry(.8, .62).translate(0, 0, .0106), new T.MeshBasicMaterial({color: "#ffffff"}), buttons.length)
    buttons.forEach((b, i) => {o.position.set(b.x, b.y, 0); o.rotation.set(0, 0, 0); o.scale.set(b.w, b.w * .8, 1); o.updateMatrix(); pad.setMatrixAt(i, o.matrix); light.setMatrixAt(i, o.matrix); pad.setColorAt(i, new T.Color("#20282c")); light.setColorAt(i, new T.Color("#39454b"))})
    pad.userData.controls = buttons; pad.frustumCulled = light.frustumCulled = false; faderFace.plane.add(pad, light); controls.push(pad)
    const colour = new T.Color(), setButton = (i, on) => {const b = buttons[i]; if (b.lit === on) {return} b.lit = on; light.setColorAt(i, colour.set(on ? b.on : "#4c5a61")); light.instanceColor.needsUpdate = true}
    // little printed words on the buttons
    const words = canvasTexture(1024, 512, (g, w, h) => {g.clearRect(0, 0, w, h); g.fillStyle = "#101416"; g.font = `600 64px ${FONT}`; g.textAlign = "center"; ["Head", "UHJ", "Mics", "Start", "Play", "Loop"].forEach((s, i) => g.fillText(s, 171 + (i % 3) * 341, i < 3 ? 150 : 400))})
    const wordsMesh = new T.Mesh(new T.PlaneGeometry(.3, .26), new T.MeshBasicMaterial({map: words, transparent: true, depthWrite: false})); wordsMesh.position.set(MASTER_X, .1965, .0125); faderFace.plane.add(wordsMesh)
    const more = canvasTexture(512, 128, (g, w) => {g.fillStyle = "#101416"; g.font = `600 44px ${FONT}`; g.textAlign = "center"; ["Record", "Tracks"].forEach((s, i) => g.fillText(s, w / 4 + i * w / 2, 80))}), moreMesh = new T.Mesh(new T.PlaneGeometry(.2, .05), new T.MeshBasicMaterial({map: more, transparent: true, depthWrite: false})); moreMesh.position.set(MASTER_X - .05, .066, .0125); faderFace.plane.add(moreMesh)
    // meters
    const dial = canvasTexture(256, 192, (g, w, h) => {
        const glow = g.createRadialGradient(w / 2, h, 10, w / 2, h * .7, 170); glow.addColorStop(0, "#fff0c2"); glow.addColorStop(1, "#e9c886"); g.fillStyle = glow; g.fillRect(0, 0, w, h)
        const arc = (a, b, c, l) => {g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(w / 2, h + 10, 138, a, b); g.stroke()}
        arc(-2.36, -1.18, "#2b1d12", 3); arc(-1.18, -.78, "#b3261b", 8)
        g.fillStyle = "#2b1d12"; g.font = `600 24px ${FONT}`; g.textAlign = "center"; ["20", "10", "5", "0", "3"].forEach((s, i) => {const a = [-2.36, -1.95, -1.55, -1.18, -.78][i]; g.fillText(s, w / 2 + Math.cos(a) * 160, h + 14 + Math.sin(a) * 160)}); g.fillText("VU", w / 2, h - 34)
    })
    const lens = new T.MeshBasicMaterial({map: dial}), dialM = new T.InstancedMesh(new T.PlaneGeometry(1, .75), lens, STRIPS + 2), hand = new T.InstancedMesh(new T.BoxGeometry(.0016, 1, .001).translate(0, .5, 0), new T.MeshBasicMaterial({color: "#1a0f08"}), STRIPS + 2)
    const meterAt = i => i < STRIPS ? {x: stripX(i), y: .118, w: .092} : {x: MASTER_X + (i === STRIPS ? -.1 : .1), y: .1, w: .17}
    for (let i = 0; i < STRIPS + 2; i++) {const m = meterAt(i); o.position.set(m.x, m.y, .002); o.rotation.set(0, 0, 0); o.scale.set(m.w, m.w, 1); o.updateMatrix(); dialM.setMatrixAt(i, o.matrix)}
    meterFace.plane.add(dialM, hand); hand.frustumCulled = dialM.frustumCulled = false
    const needle = new Float32Array(STRIPS + 2)
    const setMeter = (i, level) => {
        const vu = Math.min(1.05, Math.max(0, (20 * Math.log10(level + 1e-5) + 38) / 38)); needle[i] += (vu - needle[i]) * .3
        const m = meterAt(i); o.position.set(m.x, m.y - m.w * .375, .004); o.rotation.set(0, 0, .79 - needle[i] * 1.58); o.scale.set(1, m.w * .56, 1); o.updateMatrix(); hand.setMatrixAt(i, o.matrix); hand.instanceMatrix.needsUpdate = true
    }
    // name strip, written with a marker on white tape
    const tapeCanvas = document.createElement("canvas"); tapeCanvas.width = 2048; tapeCanvas.height = 64
    const tapeTexture = new T.CanvasTexture(tapeCanvas); tapeTexture.colorSpace = T.SRGBColorSpace; tapeTexture.anisotropy = 8
    const tape = new T.Mesh(new T.PlaneGeometry(STRIP_W * STRIPS, .054), new T.MeshStandardMaterial({map: tapeTexture, roughness: .9})); tape.position.set(LEFT + STRIP_W * STRIPS / 2, .03, .003); meterFace.plane.add(tape)
    const setNames = list => {
        const g = tapeCanvas.getContext("2d"); g.fillStyle = "#ece6d4"; g.fillRect(0, 0, 2048, 64)
        for (let i = 0; i < STRIPS; i++) {
            const it = list[i]; if (!it) {continue}
            g.fillStyle = it.color; g.fillRect(i * 128 + 4, 52, 120, 10)
            g.fillStyle = "#1b1b1d"; let size = 34; g.textAlign = "center"
            do {g.font = `600 ${size}px ${FONT}`; size -= 2} while (g.measureText(it.name).width > 116 && size > 12)
            g.fillText(it.name, i * 128 + 64, 40)
        }
        tapeTexture.needsUpdate = true
    }
    return {group, controls, knobSet, panSet, setFader, setFaderColor, buttons, setButton, setMeter, setNames, faderPlane: faderFace.plane, FY0, FY1}
}
