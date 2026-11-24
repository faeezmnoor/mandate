// gate-check (scripts/gate-check.ts): the shared cases of scripts/lib/gate-check-suite.ts, run on the source.
// The same cases run on the built bundle, dist/gate-check.mjs, in bundle.test.ts.
import { script } from "./lib/gate-check-testkit";
import { gateCheckSuite } from "./lib/gate-check-suite";

gateCheckSuite(script);
