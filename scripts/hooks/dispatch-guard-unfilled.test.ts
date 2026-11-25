// dispatch-guard.sh, the unfilled brief's edge cases (spec AC-12): a brief whose only content past its header is an HTML
// comment over several lines is empty; a Goal that is the template's placeholder and a full stop is unfilled; a Goal that
// mentions the placeholder among other words is filled. dispatch-guard.test.ts holds the other cases.
import { describe, expect, test } from "bun:test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { run, tmp } from "./testkit";

const TEMPLATE = readFileSync(join(import.meta.dir, "../../templates/docs/slices/_template/brief.md"), "utf8");
const GOAL = "`<two or three sentences>`";
const scaffold001 = TEMPLATE.replaceAll("<id>", "001").replaceAll("<slug>", "first-slice");
const d = tmp("dg-edge-");
const brief = (rel: string, text: string) => { mkdirSync(join(d, rel, ".."), { recursive: true }); writeFileSync(join(d, rel), text); };
const g = (rel: string) => run("dispatch-guard.sh", { tool_name: "Agent", cwd: d, tool_input: { prompt: `Role: planner\nTier: A\nRead ${rel}` } });

describe("dispatch-guard: unfilled brief edge cases", () => {
  brief("docs/slices/011-x/brief.md", "<!-- layer: knowledge · status: living -->\n# 011 · x — brief\nStatus: INTAKE\n\n<!--\nTo be filled at intake:\n- the goal\n- the scope\n-->\n");
  brief("docs/slices/012-x/brief.md", "# 012 · x — brief\n<!-- one line -->\n<!--\nnotes\n-->\nGoal: add a converter.\n");
  brief("docs/slices/013-x/brief.md", scaffold001.replace(`Goal, restated: ${GOAL}`, `Goal, restated: ${GOAL}.`));
  brief("docs/slices/014-x/brief.md", scaffold001.replace(`Goal, restated: ${GOAL}`, "Goal, restated: <two or three sentences>."));
  brief("docs/slices/015-x/brief.md", scaffold001.replace(`Goal, restated: ${GOAL}`, `Goal, restated: replace ${GOAL} in the template with a goal.`));
  brief("docs/slices/016-x/brief.md", scaffold001.replace(`Goal, restated: ${GOAL}`, "Goal, restated: add a length converter."));
  test("refuses a brief whose only content past the header is a comment over several lines", () => {
    const r = g("docs/slices/011-x/brief.md");
    expect(r.code).toBe(2);
    expect(r.err).toContain("docs/slices/011-x/brief.md");
  });
  test("passes a brief with content after a comment over several lines", () => expect(g("docs/slices/012-x/brief.md").code).toBe(0));
  test("refuses the Goal placeholder followed by a full stop, in a code span or bare", () => {
    for (const p of ["docs/slices/013-x/brief.md", "docs/slices/014-x/brief.md"]) {
      const r = g(p);
      expect(r.code, p).toBe(2);
      expect(r.err, p).toContain("template");
    }
  });
  test("passes a Goal that mentions the placeholder among other words, and a filled Goal", () => {
    expect(g("docs/slices/015-x/brief.md").code).toBe(0);
    expect(g("docs/slices/016-x/brief.md").code).toBe(0);
  });
});
