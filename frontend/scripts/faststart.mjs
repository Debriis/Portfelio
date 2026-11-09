// Lossless MP4 streaming optimization. Moves moov before mdat; never re-encodes media.
// Usage: node frontend/scripts/faststart.mjs <workspace MP4 copy>
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const path = process.argv[2];
if (!path) throw Error("Pass the path to a working MP4 copy.");
const input = readFileSync(path);
function boxes(buffer, start = 0, end = buffer.length) {
  const result = [];
  for (let at = start; at < end;) {
    if (at + 8 > end) throw Error("Truncated MP4 box.");
    const size = buffer.readUInt32BE(at);
    if (size < 8 || at + size > end) throw Error("Unsupported or invalid MP4 box size.");
    result.push({ type: buffer.toString("ascii", at + 4, at + 8), at, size });
    at += size;
  }
  return result;
}
const top = boxes(input);
const moov = top.find(box => box.type === "moov");
const mdat = top.find(box => box.type === "mdat");
if (!moov || !mdat || top.some(box => box.type === "moof")) throw Error("Expected a non-fragmented MP4.");
if (moov.at < mdat.at) {
  console.log("Already optimized for streaming.");
} else {
  const metadata = Buffer.from(input.subarray(moov.at, moov.at + moov.size));
  function update(start, end) {
    for (const box of boxes(metadata, start, end)) {
      if (["moov", "trak", "mdia", "minf", "stbl"].includes(box.type)) update(box.at + 8, box.at + box.size);
      if (box.type !== "stco" && box.type !== "co64") continue;
      const count = metadata.readUInt32BE(box.at + 12);
      const stride = box.type === "stco" ? 4 : 8;
      if (16 + count * stride > box.size) throw Error("Invalid chunk table.");
      for (let i = 0; i < count; i++) {
        const at = box.at + 16 + i * stride;
        const original = stride === 4 ? metadata.readUInt32BE(at) : Number(metadata.readBigUInt64BE(at));
        if (!Number.isSafeInteger(original) || original < mdat.at || original >= moov.at) throw Error("Unsupported media chunk layout.");
        const shifted = original + moov.size;
        if (stride === 4) metadata.writeUInt32BE(shifted, at);
        else metadata.writeBigUInt64BE(BigInt(shifted), at);
      }
    }
  }
  update(0, metadata.length);
  const output = Buffer.concat([
    input.subarray(0, mdat.at), metadata,
    input.subarray(mdat.at, moov.at), input.subarray(moov.at + moov.size),
  ]);
  const media = output.subarray(mdat.at + moov.size, mdat.at + moov.size + mdat.size);
  const hash = bytes => createHash("sha256").update(bytes).digest("hex");
  if (hash(media) !== hash(input.subarray(mdat.at, mdat.at + mdat.size))) throw Error("Media integrity check failed.");
  writeFileSync(path, output);
  console.log(`Streaming metadata moved before media. ${output.length} bytes; media hash unchanged.`);
}
