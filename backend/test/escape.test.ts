import { describe, expect, it } from "vitest";
import { escapeHtml, escapeRegex, sanitizeImText } from "../src/utils/escape";

describe("escape utils", () => {
  it("escapes html", () => {
    expect(escapeHtml(`<b>"x"&'y'</b>`)).toBe(
      "&lt;b&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/b&gt;",
    );
    expect(escapeHtml(undefined)).toBe("");
  });

  it("escapes regex metacharacters", () => {
    const re = new RegExp(escapeRegex("a[b](c)*?$"));
    expect(re.test("xa[b](c)*?$y")).toBe(true);
    expect(() => new RegExp(escapeRegex("["))).not.toThrow();
  });

  it("neutralises ImageMagick annotate tricks", () => {
    expect(sanitizeImText("@/etc/passwd")).toBe("/etc/passwd");
    expect(sanitizeImText("%[pixel:p]")).toBe("%%[pixel:p]");
    expect(sanitizeImText("a\\nb\x00")).toBe("anb");
    expect(sanitizeImText("x".repeat(500), 10)).toHaveLength(10);
  });
});
