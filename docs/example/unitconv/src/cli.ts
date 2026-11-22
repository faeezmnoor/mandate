// unitconv <value> <from> <to>: prints the converted length to five decimal places, trailing zeros removed.
import { convert } from "./convert";

const [raw, from, to] = process.argv.slice(2);
try {
  if (to === undefined) throw new Error("usage: bun src/cli.ts <value> <from> <to>");
  const value = Number(raw);
  if (raw.trim() === "" || !Number.isFinite(value)) throw new Error(`not a number: ${raw}`);
  console.log(String(Number(convert(value, from, to).toFixed(5))));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
