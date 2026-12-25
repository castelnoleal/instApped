/* instApped builder: a small ZIP reader and writer for importing and exporting HTML projects.
   Reading uses the browser's own DecompressionStream for deflated files; writing stores files
   without compression, which every unzip tool and the instApped build service accept. */
(function (root) {
  "use strict";
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") return Promise.reject(new Error("This browser can't open compressed ZIP files. Try Chrome, Edge, Firefox or Safari 16.4 or newer."));
    var ds = new DecompressionStream("deflate-raw");
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  var dec = new TextDecoder("utf-8"), dec437 = null;
  function nameOf(bytes, utf8) {
    if (utf8) return dec.decode(bytes);
    // Most ZIP tools write plain ASCII names; fall back to UTF-8 for anything else, which is what nearly all of them use in practice.
    try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch (e) { if (!dec437) dec437 = new TextDecoder("latin1"); return dec437.decode(bytes); }
  }
  /** Reads a ZIP and resolves to [{name, data: Uint8Array}], folders left out. */
  function read(buf, opts) {
    opts = opts || {};
    var maxTotal = opts.maxTotal || 60 * 1024 * 1024, maxFiles = opts.maxFiles || 2000;
    var u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    var eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 22 - 65557); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) return Promise.reject(new Error("This isn't a ZIP file, or it's damaged."));
    var count = dv.getUint16(eocd + 10, true), cdOff = dv.getUint32(eocd + 16, true);
    if (count === 0xFFFF || cdOff === 0xFFFFFFFF) return Promise.reject(new Error("This ZIP is too large to open here. Make one under 60 MB."));
    if (count > maxFiles) return Promise.reject(new Error("This ZIP has more than " + maxFiles + " files."));
    var entries = [], p = cdOff, total = 0;
    for (var e = 0; e < count; e++) {
      if (dv.getUint32(p, true) !== 0x02014b50) return Promise.reject(new Error("This ZIP is damaged."));
      var flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true);
      var csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
      var nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      var lho = dv.getUint32(p + 42, true);
      var name = nameOf(u8.subarray(p + 46, p + 46 + nlen), flags & 0x800);
      p += 46 + nlen + xlen + clen;
      if (/\/$/.test(name)) continue;
      if (flags & 1) return Promise.reject(new Error("This ZIP is password-protected. Make one without a password."));
      total += usize;
      if (total > maxTotal) return Promise.reject(new Error("The files in this ZIP add up to more than " + Math.round(maxTotal / 1048576) + " MB."));
      if (dv.getUint32(lho, true) !== 0x04034b50) return Promise.reject(new Error("This ZIP is damaged."));
      var start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      entries.push({ name: name, method: method, data: u8.subarray(start, start + csize), size: usize });
    }
    return Promise.all(entries.map(function (en) {
      if (en.method === 0) return Promise.resolve({ name: en.name, data: en.data.slice() });
      if (en.method === 8) return inflateRaw(en.data).then(function (d) { return { name: en.name, data: d }; });
      return Promise.reject(new Error("This ZIP uses a kind of compression the builder can't open (" + en.name + ")."));
    }));
  }
  /** Writes a ZIP (stored, not compressed) from [{name, data: Uint8Array|string}] and returns a Uint8Array. */
  function write(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    var now = new Date(), dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (n, c) { return n + c.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    var all = parts.concat(central, [new Uint8Array(end.buffer)]);
    var out = new Uint8Array(all.reduce(function (n, c) { return n + c.length; }, 0)), o = 0;
    all.forEach(function (c) { out.set(c, o); o += c.length; });
    return out;
  }
  var api = { read: read, write: write, crc32: crc32 };
  root.IAZip = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
