// lib.sh: fail closed on missing dependencies, non-object payloads and timeouts.
import { describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { bash, dir, pathWith, run, tmp } from "./testkit";

// The tool the guard runs under on this machine: timeout, gtimeout, or sleep for the bash watchdog.
const timeoutTool = Bun.which("timeout") ? "timeout" : Bun.which("gtimeout") ? "gtimeout" : "sleep";

describe("lib.sh", () => {
  test("refuses when jq is missing (timeout present)", () => {
    const r = run("block-dangerous-git.sh", bash("git status"), { PATH: pathWith(timeoutTool) });
    expect(r.code).toBe(2);
    expect(r.err).toContain("BLOCKED [block-dangerous-git]: jq is required");
  });
  test("state guard refuses when git is missing (jq and timeout present)", () => {
    const r = run("state-and-gates-guard.sh", { cwd: "/" }, { PATH: pathWith(timeoutTool, "jq") });
    expect(r.code).toBe(2);
    expect(r.err).toContain("BLOCKED [state-and-gates-guard]: git is required");
  });
  // Stock macOS has neither timeout nor gtimeout: the bash watchdog (sleep and kill) takes their place.
  test("without timeout or gtimeout, a safe command passes", () => {
    const r = run("block-dangerous-git.sh", bash("git status"), { PATH: pathWith("jq", "sleep") });
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
  test("without timeout or gtimeout, a dangerous command is still refused by its rule", () => {
    const r = run("block-dangerous-git.sh", bash("git push --force"), { PATH: pathWith("jq", "sleep") });
    expect(r.code).toBe(2);
    expect(r.err).toContain("BLOCKED [block-dangerous-git]");
    expect(r.err).not.toContain("timeout");
  });
  test("without timeout or gtimeout, a hanging hook is still stopped (exit 2)", async () => {
    const start = Date.now();
    const p = Bun.spawn(["/bin/bash", join(dir, "block-dangerous-git.sh")], {
      stdin: "pipe", stderr: "pipe", env: { ...process.env, HOOK_TIMEOUT: "1", PATH: pathWith("jq", "sleep") },
    });
    const killer = setTimeout(() => p.kill(9), 6000);
    const code = await p.exited;
    clearTimeout(killer);
    expect(code).toBe(2);
    expect(Date.now() - start).toBeLessThan(4000);
    expect(await new Response(p.stderr).text()).toContain("timed out after 1s");
  }, 10000);
  test("refuses when neither a timeout tool nor sleep is on PATH", () => {
    const r = run("block-dangerous-git.sh", bash("git status"), { PATH: pathWith("jq") });
    expect(r.code).toBe(2);
    expect(r.err).toContain("sleep");
  });
  for (const p of ['"str"', "[]", "{}", "42", "not json", ""]) {
    test(`refuses non-object or empty payload: ${p || "(empty)"}`, () => {
      expect(run("block-dangerous-git.sh", p).code).toBe(2);
    });
  }
  test("refuses a command that is not a string", () => {
    expect(run("block-dangerous-git.sh", bash(["git", "push", "--force"])).code).toBe(2);
  });
  test("times out (exit 2) when the hook hangs, instead of hanging", async () => {
    // stdin is never closed, so the hook blocks reading it; the inner timeout must fire.
    const p = Bun.spawn(["/bin/bash", join(dir, "block-dangerous-git.sh")], {
      stdin: "pipe", stderr: "pipe", env: { ...process.env, HOOK_TIMEOUT: "1" },
    });
    const killer = setTimeout(() => p.kill(9), 6000);
    const code = await p.exited;
    clearTimeout(killer);
    expect(code).toBe(2);
    expect(await new Response(p.stderr).text()).toContain("timed out");
  }, 10000);
  test("HOOK_TIMEOUT cannot raise the 8s inner timeout (planted defect 8)", async () => {
    const start = Date.now();
    const p = Bun.spawn(["/bin/bash", join(dir, "block-dangerous-git.sh")], {
      stdin: "pipe", stderr: "pipe", env: { ...process.env, HOOK_TIMEOUT: "60" },
    });
    const killer = setTimeout(() => p.kill(9), 15000);
    const code = await p.exited;
    clearTimeout(killer);
    expect(code).toBe(2);
    expect(Date.now() - start).toBeLessThan(10500);
    expect(await new Response(p.stderr).text()).toContain("timed out after 8s");
  }, 20000);
  for (const p of ['"str"', "[]", "7"]) {
    test(`dispatch-guard and the Stop guard refuse a non-object payload: ${p}`, () => {
      expect(run("dispatch-guard.sh", p).code).toBe(2);
      expect(run("state-and-gates-guard.sh", p).code).toBe(2);
    });
  }
  test("maps any inner exit other than 0 or 2 to a blocking exit 2", () => {
    for (const code of [1, 3, 127]) {
      const f = join(tmp("hk-"), "hook.sh");
      writeFileSync(f, `source "${join(dir, "lib.sh")}"\nguard_init probe\nexit ${code}\n`);
      const r = Bun.spawnSync(["/bin/bash", f], { stdin: Buffer.from("{}") });
      expect(r.exitCode).toBe(2);
      expect(r.stderr.toString()).toContain(`BLOCKED [probe]: internal error (exit ${code})`);
    }
  });
});
