// Three places a session can be: a .room file of yours on disk (the real one), a safety copy in this browser that
// brings everything back after a refresh, and one step behind it, whatever was open before you opened something else.
const DB = "room-tone", within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, new Error("the browser's storage did not answer")))])
const ask = request => new Promise((yes, no) => {request.onsuccess = () => yes(request.result); request.onerror = () => no(request.error)})
export class Shelf {
    constructor() {this.queue = Promise.resolve(); this.works = null}
    async open() {
        if (this.db) {return this.db}
        if (this.works === false) {throw new Error("no storage here")}
        try {
            const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => {for (const s of ["sounds", "slots"]) {r.result.createObjectStore(s)}}
            this.db = await within(ask(r), 4000); this.db.onversionchange = () => {this.db.close(); this.db = null}; this.works = true; return this.db
        } catch (error) {this.works = false; throw error}
    }
    // everything goes through one line, so a slow write can never land on top of a later one
    line(job) {const run = this.queue.then(job); this.queue = run.catch(() => {}); return run}
    async get(key, store = "slots") {const db = await this.open(); return within(ask(db.transaction(store).objectStore(store).get(key)), 15000)}
    // one trip to the storage, so that little can be lost if the page goes away meanwhile
    put(key, slot, tracks) {
        return this.line(async () => {
            const db = await this.open(), t = db.transaction(["sounds", "slots"], "readwrite"), sounds = t.objectStore("sounds"), slots = t.objectStore("slots"), used = new Set(slot.sounds), stale = []
            const finished = new Promise((yes, no) => {t.oncomplete = yes; t.onerror = t.onabort = () => no(t.error ?? new Error("the browser's storage is full"))})
            slots.put(slot, key)
            sounds.getAllKeys().onsuccess = ({target}) => {
                const have = new Set(target.result); for (const id of used) {const s = tracks.get(id); if (s && !s.demo && !have.has(id)) {sounds.put({blob: s.blob, channels: s.channels, frames: s.frames, float: s.float}, id)}}
                // recordings that neither this session nor the one before it uses any more
                for (const id of have) {if (!used.has(id)) {stale.push(id)}}
                if (stale.length) {
                    // a sound stays while the other slot or any recent copy still uses it
                    const also = new Set(), keys = [key === "now" ? "last" : "now"]
                    slots.get("copies").onsuccess = ({target: list}) => {
                        for (const c of list.result ?? []) {keys.push(c.key)}
                        let left = keys.length
                        for (const k of keys) {slots.get(k).onsuccess = ({target: other}) => {for (const id of other.result?.sounds ?? []) {also.add(id)} if (--left === 0) {for (const id of stale) {if (!also.has(id)) {sounds.delete(id)}}}}}
                    }
                }
            }
            await finished
        })
    }
    // now becomes last
    turn() {return this.line(async () => {const db = await this.open(), s = db.transaction("slots", "readwrite").objectStore("slots"), now = await ask(s.get("now")); if (now) {await ask(s.put(now, "last"))}})}
    // a copy of what is open now, kept in this browser among the recent sessions: the newest of each name, eight at most
    remember(name) {
        return this.line(async () => {
            const db = await this.open(), s = () => db.transaction("slots", "readwrite").objectStore("slots"), now = await ask(s().get("now")); if (!now?.sounds) {return []}
            const key = `copy:${Date.now()}`; await ask(s().put(now, key))
            let list = (await ask(s().get("copies"))) ?? []; const gone = list.filter(c => c.name === name); list = [{key, name, at: Date.now(), n: now.scene?.objects?.length ?? 0}, ...list.filter(c => c.name !== name)]
            gone.push(...list.slice(8)); list = list.slice(0, 8); await ask(s().put(list, "copies")); for (const c of gone) {await ask(s().delete(c.key))}
            return list
        })
    }
    copies() {return this.get("copies").then(l => l ?? [])}
    async recent(handle = null) {
        return this.line(async () => {
            const db = await this.open(), s = () => db.transaction("slots", "readwrite").objectStore("slots"); let list = (await ask(s().get("recent"))) ?? []
            if (handle) {const kept = []; for (const r of list) {if (!(await r.handle.isSameEntry(handle).catch(() => false))) {kept.push(r)}} list = [{handle, name: handle.name.replace(/\.room$/i, ""), at: Date.now()}, ...kept].slice(0, 8); await ask(s().put(list, "recent"))}
            return list
        })
    }
}
// may we write to this file? The browser asks once after each visit.
export const allowed = async (handle, mode = "readwrite") => {try {return (await handle.queryPermission({mode})) === "granted" || (await handle.requestPermission({mode})) === "granted"} catch (_) {return false}}
