# Additional profile/cloud-project candidate · not released

This branch is separate from the bounded account/device release in PR320. It adds product-specific profile persistence and revision-checked cloud deletion, plus separate Profile/Projects views. It must not be deployed as complete until its DRAFT migration is reviewed/applied and the actual account flows are verified.

## Source

`src/cloud/profile.js` uses the existing verified-user guard and product schema. It does not write shared Supabase Auth metadata. Display name and bounded PNG/JPEG/WebP avatar data are private per stable user ID. Missing profile table/schema reports unavailable and does not claim Saved. The actual UI validates file type, signature and 256 kB input limit; SVG is excluded. Cloud delete uses owner ID, project ID and expected revision with an explicit confirmation; downloads and local copies remain independent.

`docs/sql/DRAFT-account-profiles.sql` creates only the product-owned profile table and owner/registered/verified-session RLS. Root applied the exact reviewed SQL SHA256 `381e08baa2e23ca0bb93160c630b6171adfd583299b9c8e3e13655e1b2776899` to the existing shared project `fqcbfnktdvqojyezxeis`, migration `adigunlightdesign_verified_private_profiles`. Root confirmed prerequisites, no duplicate product profile table, RLS enabled, anonymous API SELECT denied and authenticated grant present. Do not replay the historical DDL. Root also applied the separate follow-up SHA256 `5c4e42e64025e0f40e04c895a95bef24ef574cfea6ecce677c764e9798d75629` as `adigunlightdesign_profile_policy_clarity` (two ALTER POLICY statements only). Fresh root advisor checks report no findings targeting `adigunlightdesign.profiles`; existing findings elsewhere remain unchanged. Root alone applied both migrations. Hosted two-account HTTP/mail behaviour remains unverified. Do not copy data or credentials into source.

## Verification

- 30 targeted profile/account/device/cloud/Worker/header model tests passed, including profile limits, owner-bound persisted values, unavailable schema, stale results and safe avatar presentation.
- Full Node suite: 358 passed, 0 failed. Lint, typecheck, project contract and configured production build passed.
- Actual anonymous PostgREST request to the product profiles endpoint returned HTTP401 / code42501 with no returned rows; no credential, email request or private record was used. This confirms anonymous denial, not two-user authenticated isolation.
- `python scripts/test-private-account-sql.py` passed against real PostgreSQL16 in a disposable network-isolated container using fixture identities. It loads the actual existing product-account/projects/session policies plus the proposed profile migration, then verifies A/B listing/direct reads, forbidden cross-owner update/delete/insert, revision checks, profile isolation, anonymous/unverified-session denial and unauthenticated-role denial. Container removed after the run. This does not constitute a hosted Supabase or real-email acceptance test.

- Actual component/CSS browser fixture: 37 checks passed across EN/DE/YO/PCM, dark/light and 1440/390 widths, including profile save, real decoded PNG preview/save/removal, account-change clearing, separate Projects view and cloud copy/delete confirmation. Fixture transport is synthetic and clearly labelled; no mail or hosted save occurred. Screenshot: [profile-mobile.png](profile-mobile.png).

Pending: real two-account backend/mail journeys, production avatar/profile and project round trips, complete native workspace account-switch acceptance and final source-approved release gates. Current verified main is integrated. Do not reuse the previous source fingerprint or represent this branch as production complete.

Reproduce the actual component/CSS fixture checks with `npm run verify:account-profile` after installing the configured Playwright browser. This runs in normal CI alongside the existing native Studio/cinematic checks; it never sends real email. Identity-epoch and failed-read regression tests additionally prevent stale A→B→A responses and blank overwrites after service failure.

## 20 December follow-up: named saves and browser continuity

Adopts the 20 December v1 account-and-saving standard from Brand Rules main
`41f8dcc` as a development requirement, with no runtime dependency. Explicit
owner direction requests named saves, distinct device/cloud/download destinations,
and isolation when accounts share a computer. The third bounded source authority
covers these corrections only; it is not acceptance of all canonical gates.

Manual device Save always asks for the current native title, including renaming
an existing record. The dialog identifies browser-profile storage; native
`.ald.json` download remains a separate actual file operation. Cloud still uses
the editable native document title; no conflicting second title editor is added.

Guest drafts now require tab continuity. A pre-sign-in draft is explicitly
importable only by the first verified account in that continuity. Later accounts
cannot use a generic guest import to access it. Unknown old shared storage is
quarantined without deleting bytes. Intentional guest reload preserves continuity;
interrupted/unknown tab sessions get a fresh scope.

Logout invalidates identity and pending callbacks before fallible network cleanup.
A deny-only Secure cookie blocks durable-session restoration after failed logout;
it grants no access and only fresh verified sign-in removes it. Cross-tab events,
focus and BFCache restoration trigger verified owner revalidation while concealing
private canvas/dialogs; pagehide clears in-memory registered working state after
preserving its owner-scoped draft. These are bounded fixes, not a claim that the
pending two-real-account HTTP/email and owner acceptance gates have passed.

## Urgent correction: cloned guest continuity (supersedes reload claims above)

Independent review reproduced a live defect in the previous v3 continuity design:
a copied reload-safe sessionStorage descriptor could expose the same guest record
to another document, then bind it to a second account. The previous synthetic
single-browser checks did not cover that copied-document case. That release must
not be described as complete account privacy acceptance.

The conservative corrective scope uses a fresh cryptographic guest nonce for
every document/store; sessionStorage is diagnostic only and never transfers
ownership, including reload. Old guest bytes are retained but quarantined. Guest
reopening after reload/closing is deliberately unavailable in this bounded fix.
Guest Save now states “Saved in this page” and warns in all four locales to
Download .ald.json before leaving. Verified-account device namespaces are unchanged.
Actual explicit native file import/export remains functional, including offline;
acceptance now checks quarantine and chosen-file import rather than pretending
that guest reload recovery still exists.

Every guest list/draft (including cached memory), replace, preserve and bind checks
a separate persistent claim/tombstone. Adoption additionally requires this store's
own tracked project provenance. Claim failure fails closed; old pending guest
imports lacking a matching stable owner and new claim nonce remain quarantined.
No cross-document localStorage compare-and-swap or server privacy claim is made:
the guest scope is not reused across documents. Independent agent A reproduced
the original clone and verified fresh scope, forced-shared-token cached-draft
rejection, read/malformed-claim failure and claim-write failure on this source.

A new exact-source bounded v4 authority covers this urgent known-leak correction,
not the earlier approval or all canonical pending evidence. Full two-real-account
hosted acceptance and unified destination chooser remain pending.

## Unified native Save chooser (separate bounded source v5)

Manual Save requires an actual project name and selected destination. Browser
persistence is labelled **Save in this browser**. The one native-file choice is
**Save on this device…** when the browser supports showSaveFilePicker, invoked
synchronously from the user's submit action; otherwise it is **Download a file**
with browser-controlled location text. A successful writable close is a file-save
acknowledgement; an ordinary download request is only “Download started”, does not
claim disk persistence, and does not automatically continue replacing unsaved work.
Cancellation/write failure leaves the native document unchanged. Native format is
.ald.json, with the actual 5,000,000-byte import/save limit and no truncation.

The cloud choice calls the existing real verified-account project store. The
explicitly linked/opened record uses its actual row/revision for update; otherwise
the chooser identifies a new private cloud record. Every unrelated native open,
recovery/import/new workspace clears the old target before installing the new
native document. Explicit Account Projects Update reattaches the selected target;
server native-ID and revision checks remain enforced. The Account Projects copy
and update controls delegate to the same named chooser in the production app.

**Save as a separate copy** alone assigns a new independent native project ID.
Normal rename preserves identity; browser/cloud lists and actual document metadata
use the selected title. A selected file/cloud action does not additionally write a
browser project, and file operations never create a hidden cloud record.

Ordinary focus revalidation conceals dialogs and canvas until the owner is
verified, retaining same-owner dialogs so an OS picker can return. Actual identity
changes/pagehide still close private dialogs, clear state and invalidate callbacks.
A real verified owner is checked again after picker selection before a writable
is opened. The existing document-only guest quarantine remains in force.

Capability/helper tests use explicitly synthetic writable/picker objects to prove
synchronous invocation, cancel/error/owner-change handling and truthful fallback;
they are not evidence of an actual operating-system file picker acceptance.
Native UI fixture transport remains labelled synthetic. Real two-account HTTP/mail
privacy and owner-operated OS file-picker acceptance remain centrally pending.

## Urgent cross-tab deny correction and separate grant receipt (v6)

A confirmed client defect preceded the picker work: observing another tab's shared
logout-deny cookie returned null from restoration while leaving the already
verified in-memory user intact. The four-line corrective guard now cancels pending
restoration and emits a cleared identity before returning, both for restoration
and verification. Native state is consequently cleared under its previous owner
before the checking mask is removed. Prior single-instance denial tests did not
cover an already-verified peer instance.

The actual two-page same-browser synthetic-transport harness now checks peer
logout clears active A, B sees no A Recent/recovery/import, A alone can recover its
own unsaved draft, and a real navigation Back after peer logout cannot reopen A's
private view or expose recovery to B. Eighteen UI checks pass. These are not hosted
two-real-account/mail acceptance; that gate remains centrally pending.

Separately, ROOT applied exact SQL SHA256
`0a8e1819854989c1b7fb1626f41bdf9ea48ae1e6a147ea5cfcb8a1a273d4ea82`
as migration `20261220104325 adigunlightdesign_restore_authenticated_project_grants`.
The included source restores the already committed table ACL intent only: REVOKE
ALL on adigunlightdesign.projects from public and anon. **Already applied; do not
replay as a new provider change.** Hosted metadata after application shows no anon
grants, unchanged authenticated CRUD, RLS on and six unchanged policies. The local
isolated PostgreSQL fixture reproduces the drift, revokes it and proves those
invariants. No hosted row data was tested by this agent.
