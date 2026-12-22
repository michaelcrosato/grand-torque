
// Pictures a phone would take longest to draw for itself, ready made in one small file (tools/ready.mjs). They are
// fetched and decoded beside everything else. The game asks for each by name and draws what hasn't come.
globalThis.__torqueReady = (() => {
  const { files, stamp } = document.currentScript.dataset, got = {};
  const fetched = !files ? Promise.resolve() : (async () => {
    await globalThis.__torqueGraphics.decided;
    const reply = await fetch(files + (globalThis.__matrixLite ? "phone" : "desk") + ".bin?v=" + stamp, { priority: "low" });
    if (!reply.ok) return;
    const all = await reply.arrayBuffer(), size = new DataView(all).getUint32(0, true);
    let at = 4 + size;
    await Promise.all(JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, size))).map(async ([name, bytes]) => {
      const blob = new Blob([new Uint8Array(all, at, bytes)], { type: "image/webp" });
      at += bytes;
      // The first row of a texture is its bottom one, and what is written under clear pixels counts.
      got[name] = await createImageBitmap(blob, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
    }));
  })().catch(() => {});
  return { fetched, take: (name) => got[name] };
})();
