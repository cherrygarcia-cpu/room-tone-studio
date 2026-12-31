// Everything the app carries. In the single file it sits in the page itself; on a site it sits beside it.
const inline = name => {const el = document.getElementById("asset:" + name); return el ? el.textContent.trim() : null}
const unpack = async (text, squeezed) => {
    const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer
    return squeezed ? new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer() : bytes
}
export const asset = async name => {
    const text = inline(name)
    if (text !== null) {return unpack(text, document.getElementById("asset:" + name).dataset.squeezed !== undefined)}
    const response = await fetch("assets/" + name); if (!response.ok) {throw new Error(`${name} is missing`)}
    return response.arrayBuffer()
}
const words = async name => new TextDecoder().decode(await asset(name))
let engine
// openDAW's WebAssembly engine: one worker script and its modules
export const engineAssets = () => engine ??= (async () => {
    const pack = JSON.parse(await words("opendaw-engine.json")), wasm = {}
    for (const [name, text] of Object.entries(pack)) {wasm[name] = Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer}
    return {worker: await words("opendaw-worker.js"), wasm}
})()
let host
export const loadHost = () => host ??= (async () => {
    const run = src => new Promise((done, fail) => {const s = document.createElement("script"); s.src = src; s.onload = done; s.onerror = () => fail(new Error("openDAW's libraries did not load")); document.head.append(s)})
    if (inline("opendaw-host.js") !== null) {await run(URL.createObjectURL(new Blob([await words("opendaw-host.js")], {type: "text/javascript"})))} else {await run("assets/opendaw-host.js")}
    return globalThis.OpenDawHost
})()
