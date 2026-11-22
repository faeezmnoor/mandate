import { test, expect } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fixtures, makeRun, fails } from "./fixture-suite";

const run = makeRun(join(import.meta.dir, "../standard-check.ts"));
const HEX = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

/** Append one line to the README of a passing fixture and return the H5 and H8 FAIL rules that fire. */
function rulesFor(line: string): string[] {
  const d = mkdtempSync(join(tmpdir(), "hyg-"));
  try {
    cpSync(join(fixtures, "pass-h5-bare-sha"), d, { recursive: true });
    const f = join(d, "README.md");
    writeFileSync(f, readFileSync(f, "utf8") + "\n" + line + "\n");
    return fails(run(d)).map((x) => x.rule).filter((r) => r === "H5" || r === "H8");
  } finally { rmSync(d, { recursive: true, force: true }); }
}

test("H5 connection strings: reserved hosts and placeholder passwords pass", () => {
  for (const l of ["postgres://u:pw@h/db", "http://u:p@evil.example/v1", "postgres://a:b9x2@localhost:5432/app", "x://a:b9x2@127.0.0.1/d", "x://a:b9x2@api.test/d", "x://a:b9x2@example.com/d", "x://a:b9x2@db.invalid/d", "x://a:b9x2@db.localhost/d", "x://a:secret@real.host.net/d", "x://a:REDACTED@real.host.net/d", "x://a:xxxxxx@real.host.net/d", "x://a:PASSWORD@real.host.net/d"])
    expect(rulesFor(l), l).toEqual([]);
});
test("H5 connection strings: real-looking credentials on a real host still fail, even after a placeholder on the same line", () => {
  for (const l of ["postgres://app:s3cretPass@db.internal:5432/app", "x://u:pw@h/db then x://app:s3cretPass@db.prod.net/app", "x://a:b9x2@notexample.com/d"])
    expect(rulesFor(l), l).toEqual(["H5"]);
});
test("H5 hex: a 64-hex value beside a hash word passes; beside key/token/secret alone it fails", () => {
  for (const w of ["sha256", "SHA-256", "sha512", "hash", "checksum", "digest"]) expect(rulesFor(`The key file's ${w} printed: ${HEX}`), w).toEqual([]);
  expect(rulesFor(`Key ${HEX} in the notes.`)).toEqual(["H5"]);
  expect(rulesFor(`token ${HEX}`)).toEqual(["H5"]);
});
// Fake values are assembled at run time so this file itself holds no secret-shaped literal.
const a = (n: number, c = "a") => c.repeat(n);
const KEYS: [string, string][] = [
  ["Expo push token", `ExponentPushToken[${a(22, "x")}]`], ["Expo access token", `eas_${a(24, "b")}`], ["Google API key", `AIza${a(35, "c")}`],
  ["fal key", `fal_${a(24, "d")}`], ["JWT", `eyJ${a(12, "e")}.eyJ${a(12, "f")}.${a(12, "g")}`],
];
test("H5 vendor keys: each shape fails as a whole token", () => {
  for (const [what, v] of KEYS) expect(rulesFor(`The ${what} is ${v} in the notes.`), what).toEqual(["H5"]);
});
test("H5 vendor keys: prose naming a bare prefix, or a value too short, never fires", () => {
  for (const l of ["Expo access tokens start with eas_ and Google keys with AIza.", "fal keys start with fal_ and a JWT with eyJ.", "ExponentPushToken[xxx] is the push token form.", "Use eas_build or the AIzaSyExample name.", `a short eas_${a(10)} id`, `AIza${a(20)} is short`, `AIza${a(35)}z too long`, `eyJ${a(12)}.notajwt`])
    expect(rulesFor(l), l).toEqual([]);
});
test("H8 phones: the + form needs ten digits", () => {
  expect(rulesFor("help.example/en/articles/9945976 (+10468243)")).toEqual([]);
  expect(rulesFor("call +15550100")).toEqual([]);
  expect(rulesFor("call +1555010012")).toEqual(["H8"]);
  expect(rulesFor("call +15550100123")).toEqual(["H8"]);
});

test("H5 connection strings: 3-character password, or a fake/example/test user or host name part, is a placeholder", () => {
  for (const l of ["x://app:abc@db.internal/app", "x://testuser:s3cretPass@db.internal/app", "x://app:s3cretPass@fake-db.internal/app", "x://app:s3cretPass@my-test-db.internal/app", "x://app:s3cretPass@example-corp.internal/app", "x://app:s3cretPass@db.prod.example-prod.com/db"])
    expect(rulesFor(l), l).toEqual([]);
});
test("H5 connection strings: a 4-character password, or lookalike words inside a real name, still fail", () => {
  for (const l of ["x://app:abcd@db.internal/app", "x://app:s3cretPass@notexample.internal/app", "x://latest:s3cretPass@db.internal/app", "x://app:s3cretPass@contest.internal/app", "x://u:longpassword@fakeish.prod/db", "x://testimony:longpassword@db.prod.internal/db", "x://app:s3cretPass@prod.testing.com/db"])
    expect(rulesFor(l), l).toEqual(["H5"]);
});

/** Copy pass-h4-private-pinned (private repo, pinned file with an e-mail), let `edit` change it, and return the H4 rows. */
function h4Rows(edit: (d: string) => void) {
  const d = mkdtempSync(join(tmpdir(), "h4-"));
  try {
    cpSync(join(fixtures, "pass-h4-private-pinned"), d, { recursive: true });
    edit(d);
    return run(d).rows.filter((x) => x.rule === "H4").map((x) => x.level);
  } finally { rmSync(d, { recursive: true, force: true }); }
}
const sub = (d: string, f: string, a: string | RegExp, b: string) => writeFileSync(join(d, f), readFileSync(join(d, f), "utf8").replace(a, b));
test("H4: an e-mail in a pinned record of a private repository is a WARN", () => {
  expect(h4Rows(() => {})).toEqual(["WARN"]);
});
test("H4: the pinned-record WARN is a FAIL when the repository says public, the file is not declared, or workflow.md has no pinned-records", () => {
  expect(h4Rows((d) => sub(d, "docs/README.md", "Visibility: private", "Visibility: public"))).toEqual(["FAIL"]);
  expect(h4Rows((d) => sub(d, "docs/README.md", " · Visibility: private", ""))).toEqual(["FAIL"]);
  expect(h4Rows((d) => sub(d, "docs/workflow.md", "[docs/feasibility-study.md]", "[docs/other-study.md]"))).toEqual(["FAIL"]);
  expect(h4Rows((d) => sub(d, "docs/workflow.md", /^- pinned-records:.*\n/m, ""))).toEqual(["FAIL"]);
});
