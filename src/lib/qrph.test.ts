import { describe, expect, it } from "vitest";
import { crc16, maskName, parseQrPh, QRPH_MAX } from "./qrph";

const t = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;
/** Builds a payload from body TLVs and appends the correct CRC. */
const withCrc = (body: string) => body + "6304" + crc16(body + "6304");

const account = t("00", "com.p2pqrpay") + t("01", "GXCHPHM2XXX") + t("02", "09171234567");
const body = (over: { account?: string; country?: string; currency?: string; name?: string } = {}) =>
  t("00", "01") + t("01", "11") + t("27", over.account ?? account) + t("52", "6016") + (over.currency ?? t("53", "608")) + (over.country ?? t("58", "PH")) + t("59", over.name ?? "JUAN DELA CRUZ") + t("60", "MANILA");
const valid = withCrc(body());

describe("crc16", () => {
  it("matches the CRC-16/CCITT-FALSE check value", () => expect(crc16("123456789")).toBe("29B1"));
});

describe("parseQrPh", () => {
  it("accepts a QR Ph payload and returns the account name", () => expect(parseQrPh(valid)).toEqual({ name: "JUAN DELA CRUZ" }));
  it("trims whitespace around the payload", () => expect(parseQrPh(`  ${valid}\n`)).not.toBeNull());
  it("accepts a lowercase CRC", () => expect(parseQrPh(valid.slice(0, -4) + valid.slice(-4).toLowerCase())).not.toBeNull());
  it("accepts a payload without a currency or name", () => {
    const p = withCrc(t("00", "01") + t("27", account) + t("58", "PH"));
    expect(parseQrPh(p)).toEqual({ name: "" });
  });
  it("accepts an account tag anywhere in 26–51, whatever its GUID", () => {
    expect(parseQrPh(withCrc(t("00", "01") + t("51", t("00", "ph.ppmi.p2p")) + t("58", "PH")))).not.toBeNull();
  });

  it("rejects a wrong CRC", () => expect(parseQrPh(valid.slice(0, -1) + (valid.endsWith("0") ? "1" : "0"))).toBeNull());
  it("rejects a payload edited after the CRC was made", () => expect(parseQrPh(valid.replace("JUAN", "JOAN"))).toBeNull());
  it("rejects another country", () => expect(parseQrPh(withCrc(body({ country: t("58", "SG") })))).toBeNull());
  it("rejects a missing country", () => expect(parseQrPh(withCrc(body({ country: "" })))).toBeNull());
  it("rejects a currency other than PHP", () => expect(parseQrPh(withCrc(body({ currency: t("53", "840") })))).toBeNull());
  it("rejects a payload with no account tag", () => expect(parseQrPh(withCrc(t("00", "01") + t("58", "PH") + t("59", "X")))).toBeNull());
  it("rejects an empty account tag", () => expect(parseQrPh(withCrc(t("00", "01") + "2700" + t("58", "PH")))).toBeNull());
  it("rejects a URL QR", () => expect(parseQrPh("https://ambag-ph.vercel.app/app/join/abc")).toBeNull());
  it("rejects text that is not a QR payload", () => {
    expect(parseQrPh("")).toBeNull();
    expect(parseQrPh("000201")).toBeNull();
  });
  it("rejects a truncated TLV", () => expect(parseQrPh(valid.slice(0, 40))).toBeNull());
  it("rejects a length that overruns the payload", () => expect(parseQrPh(withCrc(body().replace("5914", "5990")))).toBeNull());
  it("rejects a repeated tag", () => expect(parseQrPh(withCrc(body() + t("58", "US")))).toBeNull());
  it("rejects a CRC that isn't the last tag", () => expect(parseQrPh(valid + t("64", "x"))).toBeNull());
  it("rejects a payload over 512 characters", () => {
    const big = withCrc(body({ name: "A".repeat(99) }) + t("62", "B".repeat(QRPH_MAX)));
    expect(big.length).toBeGreaterThan(QRPH_MAX);
    expect(parseQrPh(big)).toBeNull();
  });
});

describe("maskName", () => {
  it("masks the inside of each word and leaves short words alone", () => {
    expect(maskName("JUAN DELA CRUZ")).toBe("J**N D**A C**Z");
    expect(maskName("Al Bo")).toBe("Al Bo");
  });
});
