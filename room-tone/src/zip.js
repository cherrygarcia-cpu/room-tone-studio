// A plain zip with nothing squeezed: sound does not shrink, and this way a long session saves in a moment.
const table = Array.from({length: 256}, (_, n) => {for (let k = 0; k < 8; k++) {n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1} return n >>> 0})
const check = bytes => {let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) {c = table[(c ^ bytes[i]) & 255] ^ c >>> 8} return (c ^ 0xFFFFFFFF) >>> 0}
export const zipOf = files => {
    const parts = [], index = []; let at = 0
    for (const [name, data] of files) {
        const bytes = new Uint8Array(data), label = new TextEncoder().encode(name), sum = check(bytes)
        const head = (size, sign, extra) => {const v = new DataView(new ArrayBuffer(size)); v.setUint32(0, sign, true); const o = extra ? 6 : 4; if (extra) {v.setUint16(4, 20, true)} v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, bytes.length, true); v.setUint32(o + 18, bytes.length, true); v.setUint16(o + 22, label.length, true); return v}
        const local = head(30, 0x04034b50, false), entry = head(46, 0x02014b50, true); entry.setUint32(42, at, true)
        parts.push(local.buffer, label, bytes); index.push(entry.buffer, label); at += 30 + label.length + bytes.length
    }
    const size = index.reduce((n, p) => n + p.byteLength, 0), end = new DataView(new ArrayBuffer(22))
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true)
    return new Blob([...parts, ...index, end.buffer], {type: "application/zip"})
}
