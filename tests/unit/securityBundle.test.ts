import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

describe("frontend source and bundle privacy check", () => {
  it("contains no GAS_WEBAPP_URL, Apps Script /exec URL, or unapproved Mumbaiwala spelling in src/", () => {
    const files = walkFiles(path.resolve("src")).filter((f) =>
      /\.(ts|tsx|css|html)$/.test(f),
    );
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      expect(text).not.toContain("GAS_WEBAPP_URL");
      expect(text).not.toContain("ADMIN_KEY");
      expect(text).not.toContain("ADMIN_SESSION_SECRET");
      expect(text).not.toContain("GAS_ADMIN_SECRET");
      expect(text).not.toContain("mwf_admin_key");
      expect(text).not.toContain("script.google.com");
      expect(text).not.toContain("AKfycb");
      expect(text).not.toContain("Mumbaiwala");
    }
  });

  it("contains no GAS_WEBAPP_URL, Apps Script /exec URL, admin secrets, or unapproved Mumbaiwala spelling in built dist/ (when built)", () => {
    const distDir = path.resolve("dist");
    if (!fs.existsSync(distDir)) return;

    const files = walkFiles(distDir).filter((f) => /\.(js|css|html)$/.test(f));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      expect(text).not.toContain("GAS_WEBAPP_URL");
      expect(text).not.toContain("ADMIN_KEY");
      expect(text).not.toContain("ADMIN_SESSION_SECRET");
      expect(text).not.toContain("GAS_ADMIN_SECRET");
      expect(text).not.toContain("mwf_admin_key");
      expect(text).not.toContain("script.google.com");
      expect(text).not.toContain("AKfycb");
      expect(text).not.toContain("Mumbaiwala");
    }
  });
});
