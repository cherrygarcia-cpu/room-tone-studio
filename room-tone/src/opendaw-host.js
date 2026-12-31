// The openDAW side. openDAW's own packages read the project files, and openDAW's own WebAssembly engine
// (dist/wasm-offline-worker.js + engine.wasm + the device modules) renders every channel to its own stem,
// which then becomes one sound object in the room.
import {Option, SyncStream, UUID, Terminator} from "@opendaw/lib-std"
import {Communicator, Messenger} from "@opendaw/lib-runtime"
import {AudioData, PPQN, WavFile} from "@opendaw/lib-dsp"
import {AudioUnitType} from "@opendaw/studio-enums"
import {EngineStateSchema, ProjectSkeleton, ScriptCompiler, InstrumentFactories, AudioUnitFactory, TrackType} from "@opendaw/studio-adapters"
import {AudioFileBox, SoundfontFileBox, ApparatDeviceBox, WerkstattDeviceBox, SpielwerkDeviceBox, TrackBox, NoteRegionBox, NoteEventCollectionBox, NoteEventBox} from "@opendaw/studio-boxes"
import {ProjectMigration} from "../node_modules/@opendaw/studio-core/dist/project/ProjectMigration.js"
import {DawProjectImport} from "../node_modules/@opendaw/studio-core/dist/dawproject/DawProjectImporter.js"
import {Xml} from "@opendaw/lib-xml"
import {ProjectSchema} from "@opendaw/lib-dawproject"
import {OggVorbisDecoder} from "@wasm-audio-decoders/ogg-vorbis"
export {OggVorbisDecoder}
import JSZip from "jszip"

export {Option, UUID, PPQN, WavFile, AudioUnitType, ProjectSkeleton, InstrumentFactories, AudioUnitFactory, TrackType, TrackBox, NoteRegionBox, NoteEventCollectionBox, NoteEventBox, JSZip}

const PRELUDE = `self.SharedArrayBuffer??=ArrayBuffer;{let give;const files=new Promise(r=>give=r);self.addEventListener("message",e=>{if(e.data&&e.data.__wasm){e.stopImmediatePropagation();give(e.data.__wasm)}});
self.fetch=async u=>{const m=await files,k=String(u).split("/wasm/").pop(),b=m[k];return b?{ok:true,status:200,arrayBuffer:async()=>b.slice(0)}:{ok:false,status:404,statusText:"missing "+k,arrayBuffer:async()=>new ArrayBuffer(0)}}};\n`

// assets(): Promise<{worker: string, wasm: {[path]: ArrayBuffer}}>
export const createEngineHost = assets => {
    const renderStems = async (skeleton, sampleSource, {sampleRate = 48000, onProgress = () => {}, tailSeconds = 4, maxSeconds = 600} = {}) => {
        const {boxGraph, mandatoryBoxes: {timelineBox}} = skeleton
        const units = boxGraph.boxes()
            .filter(box => box.name === "AudioUnitBox" && box.type.getValue() === AudioUnitType.Instrument)
            .sort((a, b) => a.index.getValue() - b.index.getValue())
        if (units.length === 0) {throw new Error("This project has no instrument or audio channels.")}
        let end = 0
        for (const box of boxGraph.boxes()) {
            if (/RegionBox$/.test(box.name)) {end = Math.max(end, box.position.getValue() + regionPulses(box, timelineBox))}
        }
        const seconds = Math.min(maxSeconds, PPQN.pulsesToSeconds(end || PPQN.Bar * 4, timelineBox.bpm.getValue()))
        boxGraph.beginTransaction()
        timelineBox.loopArea.enabled.setValue(false)
        boxGraph.endTransaction()
        const names = units.map((unit, index) => {
            const input = unit.input.pointerHub.incoming().at(0)?.box
            return (input?.label?.getValue?.() || "").trim() || `Channel ${index + 1}`
        })
        const stems = {}
        units.forEach((unit, index) => stems[UUID.toString(unit.address.uuid)] =
            {includeAudioEffects: true, includeSends: false, useInstrumentOutput: false, fileName: names[index]})
        const {worker: code, wasm} = await assets()
        const url = URL.createObjectURL(new Blob([PRELUDE, code.replace(/import\.meta/g, "({url:self.location.href})")], {type: "text/javascript"}))
        const worker = new Worker(url) // a classic worker: browsers refuse module workers to a page opened from disk
        worker.postMessage({__wasm: wasm})
        const failed = new Promise((_, reject) => worker.onerror = event => reject(new Error(event.message || "The openDAW engine worker stopped.")))
        failed.catch(() => {})
        const terminator = new Terminator()
        try {
            const port = messenger => messenger
            const protocol = Communicator.sender(port(Messenger.for(worker, "offline")).channel("offline-engine"), dispatcher => new class {
                initialize(enginePort, config) {return dispatcher.dispatchAndReturn(this.initialize, enginePort, config)}
                addModule(source) {return dispatcher.dispatchAndReturn(this.addModule, source)}
                step(samples) {return dispatcher.dispatchAndReturn(this.step, samples)}
            })
            const channel = new MessageChannel()
            const engine = Messenger.for(channel.port2, "engine")
            const silent = () => {}
            const missing = new Set()
            const host = {
                log: message => console.debug("openDAW", message), error: reason => console.warn("openDAW", reason),
                notice: silent, ready: silent, deviceMessage: silent,
                fetchAudio: async uuid => (await sampleSource.audio(UUID.toString(uuid))) ?? (missing.add(UUID.toString(uuid)), AudioData.create(sampleRate, 128, 2)),
                fetchSample: async uuid => ({format: "float32", ...await host.fetchAudio(uuid)}),
                fetchSoundfont: () => Promise.reject(new Error("Soundfonts are not carried over.")),
                fetchNamWasm: () => Promise.reject(new Error("no nam")), fetchWclapBundle: () => Promise.reject(new Error("no wclap"))
            }
            for (const name of ["wclapSend", "wclapState", "wclapParams", "wclapParam", "wclapHovered", "wclapResizeGui", "wclapShowGui", "wclapHideGui", "wclapStatus", "wclapRequestSave", "notifyClipSequenceChanges", "switchMarkerState", "recordingStarted", "transportAnchors"]) {host[name] = silent}
            terminator.own(Communicator.executor(engine.channel("engine-to-client"), host))
            const commands = Communicator.sender(engine.channel("engine-commands"), dispatcher => new class {
                play() {dispatcher.dispatchAndForget(this.play)}
                setPosition(position) {dispatcher.dispatchAndForget(this.setPosition, position)}
                queryLoadingComplete() {return dispatcher.dispatchAndReturn(this.queryLoadingComplete)}
            })
            for (const box of boxGraph.boxes()) {
                const kind = box instanceof WerkstattDeviceBox ? "werkstatt" : box instanceof SpielwerkDeviceBox ? "spielwerk" : box instanceof ApparatDeviceBox ? "apparat" : null
                if (kind === null) {continue}
                const match = new RegExp(`^// @${kind} (\\w+) (\\d+) (\\d+)\\n`).exec(box.code.getValue())
                if (match === null) {continue}
                await protocol.addModule(ScriptCompiler.wrap({headerTag: kind, registryName: `${kind}Processors`, functionName: kind},
                    UUID.toString(box.address.uuid), parseInt(match[3]), box.code.getValue().slice(match[0].length))).catch(reason => console.warn(reason))
            }
            const shared = bytes => typeof SharedArrayBuffer === "undefined" ? new ArrayBuffer(bytes) : new SharedArrayBuffer(bytes)
            const initialized = protocol.initialize(channel.port1, {
                sampleRate, numberOfChannels: units.length * 2,
                syncStreamBuffer: shared(EngineStateSchema().bytesTotal + 1 + 8), controlFlagsBuffer: shared(4),
                project: ProjectSkeleton.encode(boxGraph), exportConfiguration: {stems}, variant: {wasmUrl: ""}, fetchSample: true
            })
            await Promise.race([initialized, failed])
            await Promise.race([commands.queryLoadingComplete(), failed])
            commands.setPosition(0)
            commands.play()
            const frames = Math.ceil((seconds + tailSeconds) * sampleRate), chunk = sampleRate * 2
            const out = names.map(() => [new Float32Array(frames), new Float32Array(frames)])
            for (let at = 0; at < frames; at += chunk) {
                const count = Math.min(chunk, frames - at)
                const planes = await Promise.race([protocol.step(count), failed])
                planes.forEach((plane, index) => {if (index >> 1 < out.length) {out[index >> 1][index & 1].set(plane.subarray(0, count), at)}})
                onProgress((at + count) / frames)
            }
            return {sampleRate, bpm: timelineBox.bpm.getValue(), seconds, missing: missing.size, stems: names.map((name, index) => ({name, channels: out[index]}))}
        } finally {
            terminator.terminate()
            worker.terminate()
            URL.revokeObjectURL(url)
        }
    }
    const regionPulses = (box, timelineBox) => {
        const duration = box.duration.getValue()
        return box.timeBase?.getValue?.() === "seconds" ? PPQN.secondsToPulses(duration, timelineBox.bpm.getValue()) : duration
    }
    // Bundles (.odb) carry their samples. A bare .od only names them.
    const sampleZip = (zip, decode) => {
        const cache = new Map()
        return {
            audio: uuid => {
                if (!cache.has(uuid)) {cache.set(uuid, (async () => {
                    const file = zip?.file(`samples/${uuid}/audio.wav`) ?? null
                    if (file === null) {return undefined}
                    const bytes = await file.async("arraybuffer")
                    try {return WavFile.decodeFloats(bytes)} catch (_) {return decode(bytes)}
                })())}
                return cache.get(uuid)
            }
        }
    }
    const migrate = async (skeleton, source) => {
        const loader = uuid => ({
            uuid, state: {type: "loaded"}, get data() {return Option.None}, meta: Option.None, peaks: Option.None,
            subscribe: observer => {observer({type: "loaded"}); return {terminate: () => {}}}, invalidate: () => {}
        })
        const env = {sampleManager: {getOrCreate: loader}, soundfontManager: {getOrCreate: loader}, audioContext: {sampleRate: 48000}}
        await ProjectMigration.migrate(env, skeleton)
        return skeleton
    }
    return {
        renderStems,
        openProject: async (bytes, options, decode) => {
            const skeleton = ProjectSkeleton.decode(bytes)
            const source = sampleZip(null, decode)
            return renderStems(await migrate(skeleton, source), source, options)
        },
        openBundle: async (bytes, options, decode) => {
            const zip = await JSZip.loadAsync(bytes)
            const source = sampleZip(zip, decode)
            const project = zip.file("project.od")
            if (project === null) {throw new Error("No openDAW project inside this bundle.")}
            return renderStems(await migrate(ProjectSkeleton.decode(await project.async("arraybuffer")), source), source, options)
        },
        openDawProject: async (bytes, options, decode) => {
            const zip = await JSZip.loadAsync(bytes)
            const xml = await zip.file("project.xml")?.async("string")
            if (xml === undefined) {throw new Error("No project.xml inside this .dawproject file.")}
            const {value: schema} = Xml.read(xml, ProjectSchema)
            const resources = await Promise.all(Object.values(zip.files).filter(file => !file.dir && !file.name.endsWith(".xml")).map(async file => {
                const buffer = await file.async("arraybuffer")
                const match = /^samples\/([0-9a-f-]{36})\//.exec(file.name)
                return {uuid: match ? UUID.parse(match[1]) : await UUID.sha256(buffer.slice(0)), path: file.name, name: file.name.split("/").pop(), buffer}
            }))
            const pick = test => {const found = resources.find(test); if (!found) {throw new Error("Resource not found")} return found}
            const {skeleton} = await DawProjectImport.read(schema, {
                fromPath: path => pick(resource => resource.path === path), fromUUID: uuid => pick(resource => UUID.equals(resource.uuid, uuid))
            })
            const audio = {audio: async uuid => {
                const found = resources.find(resource => UUID.toString(resource.uuid) === uuid)
                if (!found) {return undefined}
                try {return WavFile.decodeFloats(found.buffer)} catch (_) {return decode(found.buffer.slice(0))}
            }}
            return renderStems(skeleton, audio, options)
        }
    }
}
