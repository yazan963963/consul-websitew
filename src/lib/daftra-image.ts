import "server-only";

export async function imageBytes(url: string) {
  const response = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10_000) });
  const contentType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!response.ok || !response.body || (contentType !== "image/png" && contentType !== "image/jpeg" && contentType !== "image/webp")) throw new Error("image");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 10 * 1024 * 1024) throw new Error("image_size");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  // Save only recognized raster formats, without a platform-native image codec.
  const bytes = Buffer.concat(chunks);
  if (contentType === "image/png" && bytes.length >= 45 &&
      bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
      bytes.toString("ascii", 12, 16) === "IHDR" && bytes.toString("ascii", bytes.length - 8, bytes.length - 4) === "IEND") {
    return { bytes, contentType, extension: "png" };
  }
  if (contentType === "image/jpeg" && bytes.length >= 12 &&
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff &&
      bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9) {
    return { bytes, contentType, extension: "jpg" };
  }
  if (contentType === "image/webp" && bytes.length >= 20 &&
      bytes.toString("ascii", 0, 4) === "RIFF" && bytes.readUInt32LE(4) + 8 === bytes.length &&
      bytes.toString("ascii", 8, 12) === "WEBP" && ["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii", 12, 16))) {
    return { bytes, contentType, extension: "webp" };
  }
  throw new Error("image");
}
