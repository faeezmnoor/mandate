import { Project } from "./common";
import { repoFiles } from "./mdfiles";
import { ownerNames, phoneKey, publicEmails, publicPhones, wordRe } from "./technical";
import { archiveIndex } from "./archive";
import { pinnedRecords } from "./declared";

const EMAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g;
// Secret shapes (STANDARD.md §12): a bare prefix in prose is not a secret, so the prefixed forms need their value characters.
const SECRETS: [RegExp, string, ((m: RegExpMatchArray) => boolean)?][] = [
  [/(?<![\w])\d{8,10}:[A-Za-z0-9_-]{35}(?![\w-])/, "Telegram bot token"],
  [/\bsk_live_[A-Za-z0-9]{10,}/, "Stripe live key"], [/\bwhsec_[A-Za-z0-9]{10,}/, "Stripe webhook secret"],
  [/\bghp_[A-Za-z0-9]{20,}/, "GitHub token"], [/\bxox[bap]-[A-Za-z0-9-]{10,}/, "Slack token"],
  [/\bAKIA[0-9A-Z]{16}\b/, "AWS access key id"],
  [/ExponentPushToken\[[A-Za-z0-9_-]{10,}\]/, "Expo push token"], [/\beas_[A-Za-z0-9]{20,}/, "Expo access token"],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, "Google API key"], [/\bfal_[A-Za-z0-9_-]{20,}/, "fal key"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, "JWT"],
  [/\b[a-z][a-z0-9+.-]*:\/\/([^\s:@\/<>\[\]{}$*]+):([^\s@\/<>\[\]{}$*]+)@([^\s\/]+)/i, "connection string with credentials", (m) => placeholderPassword(m[2]) || placeholderName(m[1]) || placeholderName(m[3]) || reservedHost(m[3])],
];

// A connection string in an example is not a secret when its password is a placeholder or its host is a reserved, test or single-label name.
// A password of three characters or fewer is a placeholder; so is a user or host whose name part is fake, example or test (testdb, my-test-db, fake-host, fakeref; not "notexample", "latest", "fakeish", "testimony").
const placeholderPassword = (pw: string) => pw.length <= 3 || /^(pass|password|secret|redacted|x{3,}\W*)$/i.test(pw);
// A word is the text between dots, hyphens, underscores or colons in the user or host; it must be exactly fake, example or test (or fakeref, testdb, test1): example-corp, my-test-db and fake-host are placeholders; fused forms such as fakeish, testimony and testing are not.
const placeholderName = (s: string) => s.replace(/:\d+$/, "").split(/[.:\-_]/).some((word) => /^(?:fake|example|test)(?:db|user|host|ref|\d+)?$/i.test(word));
function reservedHost(raw: string) {
  const h = raw.replace(/:\d+$/, "").replace(/[.,;:)'"`\]]+$/, "").toLowerCase();
  return !h.includes(".") || h === "127.0.0.1" || /\.(example|test|invalid|localhost)$/.test(h) || h.startsWith("example.");
}

// Phone numbers (H8): a local mobile form (01x-xxx-xxxx) and E.164 (+ then 10-15 digits). The leading 01 or + and the word-boundary guards keep ISO dates and version strings out.
const PHONE = /(?<![\w.+-])(?:01\d[- ]?\d{3,4}[- ]?\d{4}|\+\d{8,15})(?![\w-]|\.\d)/g;
// The + (E.164) form needs at least ten digits; shorter runs are ids (an article number), not phones.
const shortE164 = (n: string) => n.startsWith("+") && n.length - 1 < 10;

// A bare 64-hex value is usually a SHA-256 in prose; it counts as a secret only beside a secret keyword on the same line.
const HEX64 = /(?<![0-9a-fA-F])[0-9a-fA-F]{64}(?![0-9a-fA-F])/, SECRET_WORD = /secret|token|key|password|webhook|bearer/i, HASH_WORD = /sha-?256|sha-?512|hash|checksum|digest/i;

export function visibility(p: Project): "public" | "private" | undefined {
  const line = p.read("docs/README.md").split("\n").find((l) => /^\s*standard:\s*mandate\s/i.test(l)) ?? "";
  return line.match(/\bvisibility:\s*(public|private)\b/i)?.[1].toLowerCase() as "public" | "private" | undefined;
}

// In the plugin repository itself (it has .claude-plugin/plugin.json), skills/, agents/ and templates/ are copied or loaded into every
// project, public ones included: there H6 also matches a word that starts with an owner name (a handle such as <name>dev) and FAILs.
const SHARED_DIR = /^(skills|agents|templates)\//;
const startRe = (names: string[]) => new RegExp(`(?<![\\w])(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "i");

/** Hygiene over every tracked file, STANDARD.md §12: H4 e-mail addresses, H5 secret-shaped values, H6 owner names, H7 archive index rows, H8 phone numbers. */
export function hygieneRepo(p: Project) {
  const names = ownerNames(p);
  const nameRe = names.length ? wordRe(names) : null;
  const sharedRe = names.length && p.exists(".claude-plugin/plugin.json") ? startRe(names) : null;
  const allowed = publicEmails(p);
  const phones = publicPhones(p);
  const level = visibility(p) === "public" ? "FAIL" : "WARN";
  // H4 is a WARN only for a pinned record in a repository that declares Visibility: private (a point-in-time file the project cannot rewrite); everywhere else it FAILs.
  const priv = visibility(p) === "private", pinned = pinnedRecords(p);
  for (const rel of repoFiles(p)) {
    const lines = p.read(rel).split("\n");
    let phone = false, mail = false, secret = false, name = false;
    lines.forEach((t, i) => {
      if (!mail) for (const m of t.matchAll(EMAIL)) if (!/^example\.com$/i.test(m[1]) && !allowed.has(m[0].toLowerCase()) && !t.slice(0, m.index).split(/\s/).pop()!.includes("://")) { p.add(rel, i + 1, "H4", priv && rel.startsWith("docs/") && pinned.some((re) => re.test(rel)) ? "WARN" : "FAIL", `e-mail address ${m[0]}; use example.com or [redacted], or declare it in docs/workflow.md as "- public-emails: [name@domain]"`); mail = true; break; }
      if (!phone) for (const m of t.matchAll(PHONE)) if (!shortE164(m[0]) && !phones.has(phoneKey(m[0]))) { p.add(rel, i + 1, "H8", "FAIL", `phone number ${m[0]}; write [redacted phone], or declare it in docs/workflow.md as "- public-phones: [number]"`); phone = true; break; }
      if (!secret) for (const [re, what, skip] of SECRETS) { if ([...t.matchAll(new RegExp(re.source, re.flags + "g"))].some((m) => !skip?.(m))) { p.add(rel, i + 1, "H5", "FAIL", `secret-shaped value (${what}); redact it and rotate the secret`); secret = true; break; } }
      if (!secret && HEX64.test(t) && SECRET_WORD.test(t) && !HASH_WORD.test(t)) { p.add(rel, i + 1, "H5", "FAIL", "secret-shaped value (64-character hex value beside a secret keyword); redact it and rotate the secret, or drop the keyword if it is a plain hash"); secret = true; }
      if (!name && sharedRe && SHARED_DIR.test(rel) && sharedRe.test(t))
        { p.add(rel, i + 1, "H6", "FAIL", `owner name, or a handle built on it, in a shared plugin file (skills/, agents/ and templates/ reach every project); refer to "the owner"`); name = true; }
      if (!name && nameRe && !(rel === "docs/workflow.md" && /owner-names:/i.test(t)) && nameRe.test(t))
        { p.add(rel, i + 1, "H6", level, `owner name found${level === "FAIL" ? " in a public repository" : " (visibility not declared public)"}; refer to "the owner"`); name = true; }
    });
  }
  archiveIndex(p);
}
