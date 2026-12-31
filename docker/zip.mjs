// Reads a .zip from disk without loading it whole: stored or deflated entries, each checked against its CRC-32.
import { open } from 'node:fs/promises';
import { crc32, inflateRawSync } from 'node:zlib';

const MAX = 512 * 1024 * 1024;                                     // one entry, unpacked
export async function openZip(path) {
  const fh = await open(path), bad = why => Object.assign(new Error(why), { status: 400, code: 'bad_zip' });
  const at = async (pos, len) => { const b = Buffer.alloc(len), { bytesRead } = await fh.read(b, 0, len, pos); if (bytesRead !== len) throw bad('cut short'); return b; };
  try {
    const { size } = await fh.stat(), tail = await at(Math.max(0, size - 65557), Math.min(size, 65557));
    const e = tail.lastIndexOf(Buffer.from('PK\x05\x06')); if (e < 0) throw bad('not a zip');
    const n = tail.readUInt16LE(e + 10), cdLen = tail.readUInt32LE(e + 12), cdAt = tail.readUInt32LE(e + 16);
    if (n === 0xffff || cdAt === 0xffffffff || cdLen > size) throw bad('zip64 is not supported');
    const cd = await at(cdAt, cdLen), entries = new Map();
    for (let i = 0, p = 0; i < n; i++) {
      if (p + 46 > cd.length || cd.readUInt32LE(p) !== 0x02014b50) throw bad('damaged list');
      const nl = cd.readUInt16LE(p + 28), name = cd.toString('utf8', p + 46, p + 46 + nl);
      if (!name.endsWith('/')) entries.set(name, { method: cd.readUInt16LE(p + 10), crc: cd.readUInt32LE(p + 16), packed: cd.readUInt32LE(p + 20), size: cd.readUInt32LE(p + 24), off: cd.readUInt32LE(p + 42) });
      p += 46 + nl + cd.readUInt16LE(p + 30) + cd.readUInt16LE(p + 32);
    }
    return { names: [...entries.keys()], has: name => entries.has(name), close: () => fh.close(),
      async read(name) {
        const f = entries.get(name); if (!f) throw bad('missing ' + name); if (f.size > MAX) throw bad('too large: ' + name);
        const h = await at(f.off, 30), raw = await at(f.off + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), f.packed);
        let b; try { b = f.method === 0 ? raw : f.method === 8 ? inflateRawSync(raw, { maxOutputLength: f.size || 1 }) : null; } catch { b = null; }
        if (!b || b.length !== f.size || crc32(b) !== f.crc) throw bad('damaged: ' + name);
        return b; } };
  } catch (e) { await fh.close(); throw e; }
}
