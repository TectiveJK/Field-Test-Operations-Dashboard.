function readU16(view: DataView, offset: number) {
  return view.getUint16(offset, true);
}

function readU32(view: DataView, offset: number) {
  return view.getUint32(offset, true);
}

async function inflateZip(bytes: Uint8Array) {
  if (typeof DecompressionStream !== "function") throw new Error("deflate");
  const copy = new Uint8Array(bytes);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function findEocd(view: DataView, length: number) {
  const min = Math.max(0, length - 22 - 65535);
  for (let i = length - 22; i >= min; i--) {
    if (readU32(view, i) === 0x06054b50) return i;
  }
  return -1;
}

async function zipPayload(bytes: Uint8Array, method: number, start: number, compressed: number) {
  const payload = bytes.subarray(start, start + compressed);
  if (method === 0) return payload;
  if (method === 8) return inflateZip(payload);
  throw new Error("zip");
}

async function zipFile(bytes: Uint8Array, name: string) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const latin = new TextDecoder("latin1");
  const eocd = findEocd(view, bytes.length);
  if (eocd >= 0) {
    const entries = readU16(view, eocd + 10);
    let offset = readU32(view, eocd + 16);
    for (let i = 0; i < entries && offset + 46 <= bytes.length; i++) {
      if (readU32(view, offset) !== 0x02014b50) break;
      const method = readU16(view, offset + 10);
      const compressed = readU32(view, offset + 20);
      const nameLen = readU16(view, offset + 28);
      const extraLen = readU16(view, offset + 30);
      const commentLen = readU16(view, offset + 32);
      const localOffset = readU32(view, offset + 42);
      const fileName = latin.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
      if (fileName === name && localOffset + 30 <= bytes.length) {
        const nameLenL = readU16(view, localOffset + 26);
        const extraLenL = readU16(view, localOffset + 28);
        const start = localOffset + 30 + nameLenL + extraLenL;
        return zipPayload(bytes, method, start, compressed);
      }
      offset += 46 + nameLen + extraLen + commentLen;
    }
  }
  let offset = 0;
  while (offset + 30 < bytes.length) {
    if (readU32(view, offset) !== 0x04034b50) break;
    const flags = readU16(view, offset + 6);
    const method = readU16(view, offset + 8);
    const compressed = readU32(view, offset + 18);
    const nameLen = readU16(view, offset + 26);
    const extraLen = readU16(view, offset + 28);
    const fileName = latin.decode(bytes.subarray(offset + 30, offset + 30 + nameLen));
    const start = offset + 30 + nameLen + extraLen;
    if (!(flags & 0x8) && fileName === name) {
      return zipPayload(bytes, method, start, compressed);
    }
    if (flags & 0x8) break;
    offset = start + compressed;
  }
  return null;
}

function xmlToText(xml: string) {
  return xml
    .replace(/<w:tab\b[^>]*\/>/g, "\t")
    .replace(/<w:br\b[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export async function extractDocxText(bytes: Uint8Array): Promise<string> {
  const xml = await zipFile(bytes, "word/document.xml");
  if (!xml) throw new Error("That Word file has no document.xml.");
  return xmlToText(new TextDecoder("utf-8", { fatal: false }).decode(xml));
}
