// The decision index as gen-decision-index builds it (STANDARD.md §9, §12); shared with the K3 check so both regenerate the same rows.
import { frontmatter } from "./gen-common";

export type DecisionRow = { no: string; title: string; status: string; date: string };

/** Rows for decision files given as (file name, text) pairs: files named NNNN-*.md, newest date first, then highest number. */
export function decisionRows(files: { name: string; text: string }[]): DecisionRow[] {
  return files
    .filter((f) => /^\d+-.*\.md$/.test(f.name))
    .map((f) => {
      const { fm, body } = frontmatter(f.text);
      const title = body.match(/^# (.+)$/m)?.[1].trim() ?? f.name.replace(/\.md$/, "");
      return { no: f.name.match(/^\d+/)![0], title, status: fm.status ?? "unknown", date: fm.date ?? "" };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no));
}

export function decisionTable(rows: DecisionRow[]): string {
  return ["| No. | Title | Status | Date |", "| --- | --- | --- | --- |",
    ...rows.map((r) => `| ${r.no} | ${r.title.replace(/\|/g, "\\|")} | ${r.status} | ${r.date} |`)].join("\n");
}
