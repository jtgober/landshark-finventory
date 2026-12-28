/** A minimal animated GIF89a encoder for flat-colour charts. Frames are palette indexes, one byte per pixel. */
export interface GifFrame {
  pixels: Uint8Array;
  delayMs: number;
}

function lzw(pixels: Uint8Array, out: number[]) {
  const CLEAR = 256;
  const END = 257;
  let dict = new Map<number, number>();
  let next = 258;
  let size = 9;
  let bits = 0;
  let nbits = 0;
  let block: number[] = [];
  const flush = () => {
    if (!block.length) return;
    out.push(block.length, ...block);
    block = [];
  };
  const byte = (b: number) => {
    block.push(b);
    if (block.length === 255) flush();
  };
  const emit = (code: number) => {
    bits |= code << nbits;
    nbits += size;
    while (nbits >= 8) {
      byte(bits & 255);
      bits >>>= 8;
      nbits -= 8;
    }
  };

  out.push(8);
  emit(CLEAR);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i];
    const key = (prefix << 8) | k;
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
      continue;
    }
    emit(prefix);
    if (next === 4096) {
      emit(CLEAR);
      dict = new Map();
      next = 258;
      size = 9;
    } else {
      if (next === 1 << size) size++;
      dict.set(key, next++);
    }
    prefix = k;
  }
  emit(prefix);
  // The decoder adds one more entry on reading that code, which can widen the end code.
  if (next === 1 << size && size < 12) size++;
  emit(END);
  if (nbits > 0) byte(bits & 255);
  flush();
  out.push(0);
}

export function encodeGif(width: number, height: number, palette: number[][], frames: GifFrame[]): Uint8Array<ArrayBuffer> {
  const out: number[] = [];
  const text = (s: string) => out.push(...Array.from(s, (c) => c.charCodeAt(0)));
  const word = (n: number) => out.push(n & 255, (n >> 8) & 255);

  text("GIF89a");
  word(width);
  word(height);
  out.push(0xf7, 0, 0);
  for (let i = 0; i < 256; i++) out.push(...(palette[i] ?? [0, 0, 0]));
  out.push(0x21, 0xff, 11);
  text("NETSCAPE2.0");
  out.push(3, 1, 0, 0, 0);
  for (const frame of frames) {
    out.push(0x21, 0xf9, 4, 4);
    word(Math.round(frame.delayMs / 10));
    out.push(0, 0, 0x2c, 0, 0, 0, 0);
    word(width);
    word(height);
    out.push(0);
    lzw(frame.pixels, out);
  }
  out.push(0x3b);
  return new Uint8Array(out);
}
