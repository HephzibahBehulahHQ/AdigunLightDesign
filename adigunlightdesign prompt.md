# AdigunLightDesign implementation prompt

Continue from the deployed product and the current GitHub main branch in the
existing project checkout. Read AGENTS.md, docs/ARCHITECTURE.md and
docs/MILESTONES.md before changing application code.

## Production baseline

The public landing page and studio share a single HTML entry point. The landing
page provides three editable lighting samples and two studio recordings. The
editor includes 20 room templates, 100 lighting looks, four virtual fixture
profiles across five DMX modes and locale options for English, German, Yorùbá and
Nigerian Pidgin.

The versioned project document is authoritative for palette, scene, fixtures,
virtual DMX and cue data. Use validated operations for human and Lux edits.
Preserve local Guest editing, exports and offline operation after caching.
Cloudflare serves the site and the account API. The shared Supabase project
handles LightDesign sign-in and email verification. Keep product account and
project data scoped to LightDesign, with owner-only access for cloud projects.

## Acceptance rules

- Preserve the Hephzibah Behulah → HB Elektroniker → AdigunLightDesign hierarchy,
  verified corporate logo, compact studio actions and one floating Lux panel.
- Keep the desktop reference and 1440 × 900 verification requirements in
  docs/VISUAL_ALIGNMENT.md. Verify mobile, keyboard and focus behavior.
- Treat room preview as artistic and DMX output as virtual. Track catalog
  licensing, hardware, photometry and advanced interchange in the milestones.
- Keep browser configuration public by design. Keep private credentials in
  deployment secret stores. Validate Lux requests and require approval for
  protected actions. Keep live provider acceptance open until exercised.
- Run lint, typecheck, unit tests, the contract check, build and browser
  acceptance as appropriate. Build before the browser offline test. Record the
  evidence and verify the exact release after Cloudflare deploys.
- Use docs/MILESTONES.md for remaining scope and docs/DELIVERY_PROGRESS.md for
  evidence and unresolved dependencies.
