<!-- layer: knowledge · status: living · verified: 2026-11-22 -->
# Models per tier — mandate

The one place the current model for each tier is written (STANDARD.md §11 "Model tiers"). Tiers are defined by role and capability; this table names what fills each tier today. Agent files carry only the alias in their `model:` field.

models-verified: 2026-11-22

The date above is the last day someone checked that each alias still names the model family in the table. `scripts/fleet-check.ts` prints it and warns when it is more than 90 days old: re-check the aliases, and if one moved, run the three harness audits before editing the table.

| Tier | Capability | Roles and work (STANDARD.md §11) | Alias in agents' `model:` | Model the alias names |
| --- | --- | --- | --- | --- |
| A | strongest | planner, challenger, reviewer of tier A work; security, privacy, money, migrations, access, core path, public claims | `opus` | the Opus family |
| B | mid, high effort | builder, qa, designer, debugger; screens, copy wiring, tests, refactors, documents, design reviews | `sonnet` | the Sonnet family |
| C | small | bookkeeper, search; bookkeeping, lookups, CI watching | `haiku` | the Haiku family |

## When this table changes
- A model upgrade (a new model adopted for a tier, or an alias that now names a newer model) runs the three harness audits (skills audit-instructions, audit-skills, audit-memory) and a one-slice comparison on the same brief before this table is edited.
- The orchestrator's model is the owner's choice per session and is not a tier.
- Raising a tier for one dispatch is the brief's job (STANDARD.md §11); lowering an agent's default is never allowed.
