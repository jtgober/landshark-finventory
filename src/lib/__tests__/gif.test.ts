import { describe, expect, it } from "vitest";
import { encodeGif } from "../gif";

/** A plain GIF reader, written apart from the encoder, so the test checks real decoding. */
function decode(gif: Uint8Array) {
  const word = (i: number) => gif[i] | (gif[i + 1] << 8);
  const frames: { delayMs: number; pixels: number[] }[] = [];
  let p = 13 + 256 * 3;
  let delayMs = 0;
  const blocks = () => {
    const data: number[] = [];
    while (gif[p] !== 0) {
      for (let i = 1; i <= gif[p]; i++) data.push(gif[p + i]);
      p += gif[p] + 1;
    }
    p++;
    return data;
  };
  while (gif[p] !== 0x3b) {
    if (gif[p] === 0x21) {
      if (gif[p + 1] === 0xf9) delayMs = word(p + 4) * 10;
      p += 2;
      blocks();
      continue;
    }
    if (gif[p] !== 0x2c) throw new Error(`Unexpected byte at ${p}`);
    p += 11; // descriptor (10 bytes) and the minimum code size
    const data = blocks();
    const pixels: number[] = [];
    let table: number[][] = [];
    let size = 9;
    let prev: number[] | null = null;
    const reset = () => {
      table = Array.from({ length: 258 }, (_, i) => [i]);
      size = 9;
      prev = null;
    };
    reset();
    let ended = false;
    for (let bit = 0; bit + size <= data.length * 8; ) {
      let code = 0;
      for (let i = 0; i < size; i++, bit++) code |= ((data[bit >> 3] >> (bit & 7)) & 1) << i;
      if (code === 256) {
        reset();
        continue;
      }
      if (code === 257) {
        ended = true;
        break;
      }
      const last: number[] | null = prev;
      if (code > table.length || (code === table.length && !last)) throw new Error(`Bad code ${code}`);
      const entry: number[] = code < table.length ? table[code] : [...last!, last![0]];
      for (const v of entry) pixels.push(v);
      if (last && table.length < 4096) table.push([...last, entry[0]]);
      if (table.length === 1 << size && size < 12) size++;
      prev = entry;
    }
    if (!ended) throw new Error("No end code");
    frames.push({ delayMs, pixels });
  }
  return { width: word(6), height: word(8), frames };
}

function noise(length: number, colors: number, seed: number) {
  let x = seed;
  return Uint8Array.from({ length }, () => (x = (x * 1103515245 + 12345) % 2147483648) % colors);
}

describe("encodeGif", () => {
  it("round-trips frames and delays", () => {
    const one = Uint8Array.from([0, 1, 1, 0, 2, 2]);
    const two = new Uint8Array(6);
    const out = decode(encodeGif(3, 2, [[0, 0, 0]], [{ pixels: one, delayMs: 60 }, { pixels: two, delayMs: 4000 }]));
    expect(out).toEqual({
      width: 3,
      height: 2,
      frames: [
        { delayMs: 60, pixels: [...one] },
        { delayMs: 4000, pixels: [...two] },
      ],
    });
  });

  it("stays readable at every length, where code widths change just before the end", () => {
    const source = noise(1200, 51, 7);
    for (let n = 1; n <= source.length; n++) {
      const pixels = source.slice(0, n);
      expect(decode(encodeGif(n, 1, [], [{ pixels, delayMs: 60 }])).frames[0].pixels).toEqual([...pixels]);
    }
  });

  it("survives filling the code table and starting over", () => {
    const pixels = noise(30000, 200, 3);
    expect(decode(encodeGif(300, 100, [], [{ pixels, delayMs: 60 }])).frames[0].pixels).toEqual([...pixels]);
  });
});
