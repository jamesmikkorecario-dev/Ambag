import { describe, expect, it } from "vitest";
import { DEFAULT_NEXT, safeNext } from "./safe-next";

describe("safeNext", () => {
  it.each(["/app/groups?x=1", "/app/groups/abc/expenses/new", "/app", "/%09/x.com", "/%2F/x.com"])("keeps %s", (path) => {
    expect(safeNext(path)).toBe(path);
  });

  it.each([
    "//x.com",
    "/\\x.com",
    "/\t/x.com",
    "/\n/x.com",
    "/\r/x.com",
    "/ /x.com",
    "/\u0000/x.com",
    "/app\\x.com",
    "https://x.com",
    "x.com",
    "",
    null,
    undefined,
  ])("rejects %j", (path) => {
    expect(safeNext(path)).toBe(DEFAULT_NEXT);
  });

  it("never lets the result resolve off-origin", () => {
    for (const path of ["/\t/evil.example", "/\n/evil.example", "//evil.example"]) {
      expect(new URL(safeNext(path), "https://a.test").origin).toBe("https://a.test");
    }
  });
});
