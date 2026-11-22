import { expect, test } from "bun:test";

const run = (...args: string[]) => {
  const r = Bun.spawnSync(["bun", "src/cli.ts", ...args]);
  return { code: r.exitCode, out: r.stdout.toString().trim(), err: r.stderr.toString().trim() };
};

test("prints the converted value to five decimal places", () => {
  expect(run("5", "km", "mi")).toEqual({ code: 0, out: "3.10686", err: "" });
});

test("a value that is not a number is refused", () => {
  expect(run("abc", "km", "mi")).toEqual({ code: 1, out: "", err: "not a number: abc" });
});

test("two arguments print the usage line", () => {
  expect(run("5", "km")).toEqual({ code: 1, out: "", err: "usage: bun src/cli.ts <value> <from> <to>" });
});
