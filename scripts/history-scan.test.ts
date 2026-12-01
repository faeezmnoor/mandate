// The challenger's history scan (agents/challenger.md step 7), run as written on a sample repository: its two commands
// and six patterns are read from the role file, so a change to the step is what this test runs. The repository holds
// one sample per pattern in an added line and in a commit message, an owner name in a message only, an agent's
// attribution trailers with a no-reply address (one carrying a declared owner name), and one sample committed only on a second branch not merged into HEAD.
// Samples are assembled at run time, so this file holds no address, key or path the lint would flag.
import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const role = readFileSync(join(import.meta.dir, "../agents/challenger.md"), "utf8");
const step = role.slice(role.indexOf("7. Before a repository is made public"), role.indexOf("\n8. "));
const spans = [...step.replace(/```text\n[\s\S]*?\n\s*```/, "").matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
const commands = spans.filter((s) => s.startsWith("git log") && s.includes("'<pattern>'"));
const emailCount = spans.find((s) => s.includes("'<pattern>'") && /no-\?reply/.test(s));
const nameGrep = spans.find((s) => /^grep -\w*F\w*$/.test(s));
const patterns = (step.match(/```text\n([\s\S]*?)\n\s*```/)?.[1] ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
const EMAIL = patterns.findIndex((p) => p.includes("@"));

const at = "@";
const SAMPLES = [
  "/ho" + "me/robin/notes.txt", // home path
  "robin" + at + "corp-mail.dev", // a plain address
  "api" + "_key = " + "abcdefghijklmnopqrstuvwx", // a secret-shaped assignment
  "-----BEGIN RSA " + "PRIVATE KEY-----", // a private key
  "gh" + "p_" + "a".repeat(24), // a known token prefix
  "+" + "44 20 7946 0958", // a phone number
];
const OWNER = "Robin Quill";
const TRAILER = "Co-Authored-By: Agent <no" + "reply" + at + "vendor.dev>";
const NAMED = "Sam Lark"; // a declared owner name that appears only on an attribution line with a no-reply address
const NAMED_TRAILER = `Co-Authored-By: ${NAMED} <no` + "reply" + at + "vendor.dev>";

const repo = mkdtempSync(join(tmpdir(), "history-scan-"));
afterAll(() => rmSync(repo, { recursive: true, force: true }));
const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
const git = (...a: string[]) => {
  const r = Bun.spawnSync(["git", "-C", repo, "-c", "user.name=fx", "-c", "user.email=fx" + at + "example.com", ...a], { env });
  if (r.exitCode !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr}`);
};
const commit = (file: string, text: string, message: string) => { writeFileSync(join(repo, file), text); git("add", "--", file); git("commit", "-q", "-m", message); };
git("init", "-q", "-b", "main");
commit("samples.txt", SAMPLES.join("\n") + "\n", `Add samples\n\n${SAMPLES.join("\n")}\nReviewed by ${OWNER}`);
commit("notes.txt", "notes\n", `Add notes\n\n${TRAILER}\n${NAMED_TRAILER}`);
git("switch", "-q", "-c", "side");
commit("side.txt", SAMPLES[4] + "\n", `Side work ${SAMPLES[4]}`);
git("switch", "-q", "main");

const quote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
/** The step's command with the pattern in place (the e-mail pattern counted as the step says), run in the sample repository. */
function count(command: string, i: number): number {
  let cmd = command;
  if (i === EMAIL && emailCount) cmd = cmd.replace(/grep -ciE -- '<pattern>'/, () => emailCount); // a function: the command may hold $'
  const r = Bun.spawnSync(["bash", "-c", cmd.replaceAll("'<pattern>'", quote(patterns[i]))], { cwd: repo, env });
  return Number(r.stdout.toString().trim());
}
const [diffPass, messagePass] = commands;

test("step 7 names the two commands, the six patterns, the e-mail count and the owner-names grep", () => {
  expect(commands).toHaveLength(2);
  expect(diffPass).toContain(" -p ");
  expect(messagePass).toContain("--format=%B");
  expect(patterns).toHaveLength(6);
  expect(EMAIL).toBeGreaterThanOrEqual(0);
  expect(emailCount).toBeDefined();
  expect(nameGrep).toBe("grep -ciF");
});

test("each pattern is caught in an added line", () => {
  expect(patterns.map((_, i) => count(diffPass, i))).toEqual(SAMPLES.map((s) => (s === SAMPLES[4] ? 2 : 1)));
});

test("each pattern is caught in a commit message", () => {
  expect(patterns.map((_, i) => count(messagePass, i))).toEqual(SAMPLES.map((s) => (s === SAMPLES[4] ? 2 : 1)));
});

test("an owner name in a commit message is counted, as the step's owner-names pass reads it", () => {
  const run = (c: string) => Number(Bun.spawnSync(["bash", "-c", `${c} | ${nameGrep} -- ${quote(OWNER)}`], { cwd: repo, env }).stdout.toString().trim());
  expect(run(messagePass.replace(/ \| grep -ciE -- '<pattern>'$/, ""))).toBe(1);
  expect(run(diffPass.replace(/ \| grep -ciE -- '<pattern>'$/, ""))).toBe(0);
});

test("a no-reply address on an attribution trailer is not counted; a plain address is", () => {
  const all = Bun.spawnSync(["bash", "-c", messagePass.replace(/ \| grep -ciE -- '<pattern>'$/, "")], { cwd: repo, env }).stdout.toString();
  expect(all).toContain(TRAILER); // the trailer is in the text the pass reads
  expect(count(messagePass, EMAIL)).toBe(1);
});

test("the owner-names pass reads an attribution line, whose no-reply address the e-mail count leaves out", () => {
  const run = (c: string) => Number(Bun.spawnSync(["bash", "-c", `${c} | ${nameGrep} -- ${quote(NAMED)}`], { cwd: repo, env }).stdout.toString().trim());
  expect(run(messagePass.replace(/ \| grep -ciE -- '<pattern>'$/, ""))).toBe(1);
  expect(count(messagePass, EMAIL)).toBe(1);
});

test("a sample committed only on a second branch, not merged into HEAD, is counted by both passes", () => {
  const onHead = Bun.spawnSync(["git", "-C", repo, "log", "--format=%B"], { env }).stdout.toString();
  expect(onHead).not.toContain("Side work");
  const token = SAMPLES.indexOf(SAMPLES[4]);
  expect(count(diffPass, token)).toBe(2);
  expect(count(messagePass, token)).toBe(2);
});

// The exemption is the two exact no-reply forms, matched on the whole address: `noreply@` or `no-reply@` a host, and an
// address at GitHub's users.noreply.github.com host. A lookalike that only holds the word is counted. Counts only.
const LOOKALIKES = ["robin.noreply" + at + "example.org", "no-reply-robin" + at + "example.org", "noreplyrobin" + at + "example.org",
  "robin" + at + "noreply.example.org", "robin" + at + "users.noreply.github.com.example.org",
  // each differs from GitHub's no-reply host at one dot only, so each dot of the exemption is pinned alone
  "robin" + at + "usersxnoreply.github.com", "robin" + at + "users.noreplyxgithub.com", "robin" + at + "users.noreply.githubxcom"];
const EXEMPT = ["no" + "reply" + at + "example.net", "No-Reply" + at + "example.net", "1234+robin" + at + "users.no" + "reply.github.com"];
const look = mkdtempSync(join(tmpdir(), "history-scan-look-"));
afterAll(() => rmSync(look, { recursive: true, force: true }));
for (const a of [["init", "-q", "-b", "main"], ["add", "--", "."], ["commit", "-q", "-m", `Add addresses\n\n${[...LOOKALIKES, ...EXEMPT].join("\n")}`]]) {
  if (a[0] === "add") writeFileSync(join(look, "addresses.txt"), [...LOOKALIKES, ...EXEMPT].join("\n") + "\n");
  const r = Bun.spawnSync(["git", "-C", look, "-c", "user.name=fx", "-c", "user.email=fx" + at + "example.com", ...a], { env });
  if (r.exitCode !== 0) throw new Error(`git ${a[0]} failed`);
}
test("a lookalike address that only holds the word no-reply is counted; the two exact no-reply forms are not", () => {
  const n = (c: string) => Number(Bun.spawnSync(["bash", "-c", c.replace(/grep -ciE -- '<pattern>'/, () => emailCount!).replaceAll("'<pattern>'", quote(patterns[EMAIL]))], { cwd: look, env }).stdout.toString().trim());
  expect(n(diffPass)).toBe(LOOKALIKES.length);
  expect(n(messagePass)).toBe(LOOKALIKES.length);
});
