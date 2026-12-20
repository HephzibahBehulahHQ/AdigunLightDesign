# Account rollout candidate · LightDesign

First-product implementation candidate for the owner's cross-product proposal. `hallo/account-login-proposal` is read-only design reference; no runtime dependency was introduced. Current product theme, native project format, existing identity/backend and engineering features are retained.

## Implemented

- Compact centred accessible native dialog, separate sign-in/create choices, password visibility, code/recovery screens, close/Escape and focus return.
- Active same-tab email-code UI survives close/reopen, without persisting passwords or issuing another code. Duplicate in-flight submissions are blocked. Existing registration-code → created → separate sign-in-code contract remains.
- Provider `Retry-After`, when actually available, is relayed as validated seconds; unknown timing is honestly described. Application/IP/email/provider limiter reasons are logged without identity, tokens or provider bodies. Limits were not reduced or bypassed.
- Device project lists now use product + stable verified user ID; guest is separate. Old shared-key projects are untouched and only explicitly recoverable in the guest flow, with their unknown ownership explained. A guest draft can be copied into an account only through an explicit confirmation; cloud saving stays separate.
- Identity changes preserve unsaved old-owner drafts, clear canvas/undo/redo/images/AI state, stop playback and invalidate outstanding workspace callbacks. Draft recovery is explicit and scoped. Failed device writes are not reported as durable; an owner-scoped in-memory recovery copy remains for the current tab.
- Sign-out with unsaved changes requires device-save, native-download or cancellation. Cloud operation identity is captured before session restore, rejecting a changed owner before dispatch; late results retain the existing guard.
- Four locale dictionaries updated; cloud copy uses an explicit “Save to my cloud” destination.

The existing production concurrency group remains serial (`cancel-in-progress: false`). A new fail-closed check immediately before publishing compares the validated source to current main, refusing a superseded source. Actual release windows still require coordination with other active agents.

## Evidence and limits

`desktop.png` and `mobile.png` show the **actual dialog component and product CSS in a clearly labelled synthetic account fixture**. They are not real authentication or a production preview. 36 browser assertions passed across 1440/390/320 widths and EN/DE/YO/PCM: centred bounds, close visibility, password visibility, preserved code step without another request, wrong code and successful fixture transition. No page errors.

21 targeted account/device/cloud/Worker tests pass. Lint and typecheck pass; build succeeds (without configured public Auth key, local build honestly remains unconfigured). The final pre-authorisation full suite was 351 pass / 1 deliberate source-approval rejection (352 total). The old cinematic source approval is not used. The owner then explicitly instructed every agent to merge/deploy progressively; a NEW exact-source bounded account authorisation records this instruction and retains every pending canonical gate. It does not certify full account/privacy acceptance.

**Pending:** actual product-owner preview, two-owned-account registration/login/recovery and cloud list/read/write/delete/storage-object isolation, real provider settings/mail timing, rendered native workspace account-switch acceptance, profile display-name/avatar persistence, and full production review. Native cloud project delete/avatar storage are not fabricated where no implementation exists. Existing RLS is preserved; synthetic UI/model tests do not establish production privacy.

Bounded release is authorised by the owner’s subsequent instruction “every one should deploy and merge ans make live”. The new exact-source record is scoped to the tested account/device bugfix only; prior cinematic approval is rejected. No canonical pending gate is marked passed. Next repos remain unmodified until the first product's actual completion gates are satisfied or the coordinating owner changes sequencing explicitly.
