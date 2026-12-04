import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { describe, expect, it } from "vitest";

describe("bundle size", () => {
  it("digest (js)", async () => {
    const code = /* js */ `
      import { digest } from "../src/crypto/js/index";
      digest("")
    `;
    const { bytes, gzipSize } = await getBundleSize(code);
    // console.log({ bytes, gzipSize });
    expect(bytes).toBeLessThanOrEqual(3200); // <3.2kb
    expect(gzipSize).toBeLessThanOrEqual(1750); // <1.75kb
  });

  it("serialize", async () => {
    const code = /* js */ `
      import { serialize } from "../src";
      serialize("")
    `;
    const { bytes, gzipSize } = await getBundleSize(code);
    // console.log({ bytes, gzipSize });
    expect(bytes).toBeLessThanOrEqual(3750); // <3.75kb
    expect(gzipSize).toBeLessThanOrEqual(1700); // <1.7kb
  });

  it("hash", async () => {
    const code = /* js */ `
      import { hash } from "../src";
      hash("")
    `;
    const { bytes, gzipSize } = await getBundleSize(code);
    // console.log({ bytes, gzipSize });
    expect(bytes).toBeLessThanOrEqual(4050); // <4.05kb
    expect(gzipSize).toBeLessThanOrEqual(1850); // <1.85kb
  });

  it("diff", async () => {
    const code = /* js */ `
      import { diff } from "../src/utils";
      diff({}, {})
    `;
    const { bytes, gzipSize } = await getBundleSize(code);
    // console.log({ bytes, gzipSize });
    expect(bytes).toBeLessThanOrEqual(5550); // <5.55kb
    expect(gzipSize).toBeLessThanOrEqual(2350); // <2.35kb
  });
});

async function getBundleSize(code: string) {
  const res = await build({
    bundle: true,
    metafile: true,
    write: false,
    minify: true,
    format: "esm",
    platform: "node",
    outfile: "index.mjs",
    stdin: {
      contents: code,
      resolveDir: fileURLToPath(new URL(".", import.meta.url)),
      sourcefile: "index.mjs",
      loader: "js",
    },
  });
  const { bytes } = res.metafile.outputs["index.mjs"];
  const gzipSize = zlib.gzipSync(res.outputFiles[0].text).byteLength;
  return { bytes, gzipSize };
}
