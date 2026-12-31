// node build.mjs  ->  dist/room-tone.html (one file) and dist/site/ (a page with its files beside it)
import fs from "fs"; import zlib from "zlib"; import * as esbuild from "esbuild"
const W = "node_modules/@opendaw/studio-core-wasm/dist/", F = "node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-"
const bundle = async (entry, more = {}) => (await esbuild.build({entryPoints: [entry], bundle: true, write: false, format: "iife", target: "es2022", charset: "utf8", logLevel: "warning", ...more})).outputFiles[0].text
const worklet = await bundle("src/engine.worklet.js")
const host = await bundle("src/opendaw-host.js", {globalName: "OpenDawHost", minify: true, footer: {js: "globalThis.OpenDawHost=OpenDawHost;"}, define: {"import.meta.url": "\"\""}, legalComments: "none"})
const app = await bundle("src/main.js", {loader: {".worklet": "text"}, plugins: [{name: "worklet", setup(b) {b.onResolve({filter: /^virtual:worklet$/}, () => ({path: "worklet", namespace: "w"})); b.onLoad({filter: /.*/, namespace: "w"}, () => ({contents: worklet, loader: "text"}))}}], banner: {js: "globalThis.SharedArrayBuffer??=ArrayBuffer;"}, minifySyntax: false, minifyWhitespace: process.argv.includes("--min"), minifyIdentifiers: process.argv.includes("--min")})
const names = ["engine.wasm", "opendrum_wasm.wasm", "stretch_wasm.wasm", ...fs.readdirSync(W + "wasm/plugins").map(n => "plugins/" + n)]
const engine = JSON.stringify(Object.fromEntries(names.map(n => [n, fs.readFileSync(W + "wasm/" + n).toString("base64")])))
const worker = fs.readFileSync(W + "wasm-offline-worker.js", "utf8").replace(/\/\/# sourceMappingURL.*$/m, "")
const fonts = [400, 600].map(w => `@font-face{font-family:'Barlow Semi Condensed';font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`${F}${w}-normal.woff2`).toString("base64")}) format('woff2')}`).join("\n")
const page = fs.readFileSync("src/page.html", "utf8").replace("/*FONTS*/", () => fonts)
const songs = fs.readdirSync("assets").filter(n => n.endsWith(".mp3"))
fs.rmSync("dist", {recursive: true, force: true}); fs.mkdirSync("dist/site/assets", {recursive: true})
const safe = js => js.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--")
const squeezed = (name, text) => `<script type="text/plain" id="asset:${name}" data-squeezed>${zlib.deflateSync(Buffer.from(text), {level: 9}).toString("base64")}</script>`
const inlined = [...songs.map(n => `<script type="text/plain" id="asset:${n}">${fs.readFileSync("assets/" + n).toString("base64")}</script>`), squeezed("opendaw-engine.json", engine), squeezed("opendaw-worker.js", worker), squeezed("opendaw-host.js", host)].join("\n")
fs.writeFileSync("dist/room-tone.html", page.replace("<!--ASSETS-->", () => inlined).replace("<!--SCRIPT-->", () => `<script>${safe(app)}</script>`))
fs.writeFileSync("dist/site/index.html", page.replace("<!--ASSETS-->\n", "").replace("<!--SCRIPT-->", () => `<script src="room-tone.js"></script>`))
fs.writeFileSync("dist/site/room-tone.js", app); fs.writeFileSync("dist/site/assets/worklet.js", worklet)
for (const n of songs) {fs.copyFileSync("assets/" + n, "dist/site/assets/" + n)}
fs.writeFileSync("dist/site/assets/opendaw-engine.json", engine); fs.writeFileSync("dist/site/assets/opendaw-worker.js", worker); fs.writeFileSync("dist/site/assets/opendaw-host.js", host)
for (const f of ["dist/room-tone.html", "dist/site/index.html", "dist/site/room-tone.js", "dist/site/assets/opendaw-host.js"]) {console.log(f, (fs.statSync(f).size / 1e6).toFixed(2) + " MB")}
