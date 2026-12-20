# Additional profile/cloud-project candidate · not released

This branch is separate from the bounded account/device release in PR320. It adds product-specific profile persistence and revision-checked cloud deletion, plus separate Profile/Projects views. It must not be deployed as complete until its DRAFT migration is reviewed/applied and the actual account flows are verified.

## Source

`src/cloud/profile.js` uses the existing verified-user guard and product schema. It does not write shared Supabase Auth metadata. Display name and bounded PNG/JPEG/WebP avatar data are private per stable user ID. Missing profile table/schema reports unavailable and does not claim Saved. The actual UI validates file type, signature and 256 kB input limit; SVG is excluded. Cloud delete uses owner ID, project ID and expected revision with an explicit confirmation; downloads and local copies remain independent.

`docs/sql/DRAFT-account-profiles.sql` creates only the product-owned profile table and owner/registered/verified-session RLS. It has not been applied to the hosted database. Do not copy data or credentials into source.

## Verification

- 14 targeted profile/account/cloud/Worker model tests passed, including profile limits, owner-bound persisted values and unavailable schema.
- Lint and typecheck passed.
- `python scripts/test-private-account-sql.py` passed against real PostgreSQL16 in a disposable network-isolated container using fixture identities. It loads the actual existing product-account/projects/session policies plus the proposed profile migration, then verifies A/B listing/direct reads, forbidden cross-owner update/delete/insert, revision checks, profile isolation, anonymous/unverified-session denial and unauthenticated-role denial. Container removed after the run. This does not constitute a hosted Supabase or real-email acceptance test.

Pending: rendered full Profile/Projects UI, upload/remove/refresh/signout races, real two-account backend/mail journeys, actual schema migration, native project round trip, current main integration and source-approved release gates. Do not reuse the previous source fingerprint or represent this branch as production complete.
