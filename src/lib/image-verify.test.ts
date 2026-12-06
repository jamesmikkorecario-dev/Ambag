import { describe, expect, it } from "vitest";
import { isImageBytes } from "./image-verify";

const bytes = (...v: number[]) => new Uint8Array([...v, ...Array(12).fill(0)]);

describe("isImageBytes", () => {
  it("accepts JPEG, PNG and WebP", () => {
    expect(isImageBytes(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(true);
    expect(isImageBytes(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe(true);
    expect(isImageBytes(new TextEncoder().encode("RIFF\x10\x00\x00\x00WEBPVP8 "))).toBe(true);
  });
  it("rejects text, HTML, other RIFF files and empty data", () => {
    expect(isImageBytes(new TextEncoder().encode("hello world, not an image"))).toBe(false);
    expect(isImageBytes(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBe(false);
    expect(isImageBytes(new TextEncoder().encode("RIFF\x10\x00\x00\x00WAVEfmt "))).toBe(false);
    expect(isImageBytes(new Uint8Array())).toBe(false);
  });
});
