import { Buffer } from "buffer";
import { decode as decodeJpeg } from "jpeg-js";

/** Decode JPEG bytes to contiguous RGB ({@link bpp} = 3). */

export interface DecodedRgb {
  width: number;
  height: number;
  data: Uint8Array;
}

export const decodeRgbFromJpeg = (bytes: Uint8Array): DecodedRgb => {
  const dec = decodeJpeg(bytes, { useTArray: true });
  const bppFromLength = Math.round(dec.data.length / (dec.width * dec.height));
  if (!dec?.data?.length || !dec.width || !dec.height) {
    throw new Error("Invalid JPEG buffer");
  }
  /** jpeg-js yields RGB888 or RGBA depending on JPEG; normalize to RGB. */

  const bpp = bppFromLength >= 4 ? 4 : 3;
  if (bpp !== 4) {
    return { width: dec.width, height: dec.height, data: dec.data };
  }
  const rgb = new Uint8Array(dec.width * dec.height * 3);
  for (let i = 0, j = 0; i < dec.data.length; i += 4, j += 3) {

    rgb[j] = dec.data[i];

    rgb[j + 1] = dec.data[i + 1];

    rgb[j + 2] = dec.data[i + 2];

  }
  return { width: dec.width, height: dec.height, data: rgb };
};

export const jpegBytesFromBase64 = (b64: string): Uint8Array => {
  const cleaned = b64.trim().replace(/^data:image\/\w+;base64,/, "");
  return new Uint8Array(Buffer.from(cleaned, "base64"));
};
