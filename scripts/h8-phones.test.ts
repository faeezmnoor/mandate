import { test, expect } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fixtures, makeRun, fails } from "./lib/fixture-suite";

const script = join(import.meta.dir, "standard-check.ts");

test("H8: public-phones declared with spaces matches the number written with hyphens", () => {
  const d = mkdtempSync(join(tmpdir(), "h8-"));
  try {
    cpSync(join(fixtures, "pass-h8-declared"), d, { recursive: true });
    writeFileSync(join(d, "README.md"), readFileSync(join(d, "README.md"), "utf8") + "\nCall 011-234-5678 today.\n");
    const w = join(d, "docs/workflow.md");
    expect(fails(makeRun(script)(d)).some((x) => x.rule === "H8")).toBe(true);
    writeFileSync(w, readFileSync(w, "utf8").replace("- public-phones: [", "- public-phones: [011 234 5678, "));
    expect(fails(makeRun(script)(d)).filter((x) => x.rule === "H8")).toEqual([]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
