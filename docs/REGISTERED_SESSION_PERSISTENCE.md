# Native registered-session restoration

LightDesign keeps its existing Supabase SDK session in memory (`persistSession:false`). The product Worker now retains the persistent copy in an encrypted, Secure, HttpOnly, SameSite=Lax host-only cookie using the existing ACCOUNT_SECRET with a separate LightDesign session encryption purpose. Browser localStorage/sessionStorage never receives provider credentials.

The existing native password and fresh email-code flow issues that cookie. Studio entry, focus/visibility recovery and protected cloud actions restore the SDK's temporary token state through `/api/account`. Restoration requires the existing zero-argument `adigunlightdesign_has_verified_product_session()` RPC, which checks the authenticated subject, provider session identifier and native registry expiry. Existing private project ownership/RLS checks and stale cloud-result guards remain in place.

The server fixes the registered lifetime at twelve hours from verified sign-in; refresh cannot extend it or switch the authenticated subject. The Worker refreshes the provider token before the pinned SDK's ninety-second expiry margin. Competing automatic SDK refresh is disabled, while the SDK remains memory-only. The integration test uses the real pinned SDK and checks that the Worker performs the refresh before native cloud operations, without an SDK token rotation.

Fresh authentication, product sign-out and disposal cancel older restoration requests. Revision checks reject late responses, and a stale coalescer cannot block a newer protected action. Revoked or expired product membership grants no cloud access. The existing scene remains available behind the access gate and continues after valid native sign-in; the account code does not delete projects or change the project format.

The landing remains free and starts no trial. Studio entry retains the original immutable 240,000 ms guest cookie. Reload/reentry and registered-session restoration cannot renew its deadline. Native Sign out retains the existing local SDK sign-out scope and clears this product's durable cookie. Development tests use only synthetic identities/provider responses; they do not sign out a real user.

No new secret, service, SQL migration or provider setting is needed. This change does not claim that an Admin per-device revocation interface is deployed.

## Validation

`npm test` includes the native Worker, real pinned SDK, encrypted cookie, recreated-client restoration, refresh-margin, tamper/wrong-key, stale-response, original guest deadline and scoped cloud-operation checks. Existing account/guest/cloud guard assertions remain, with fixtures supplying the new restore response. Typecheck, lint, project-contract checks and the original complete native Studio verifier remain release requirements. Separate local HTTPS browser acceptance checks actual cookie delivery, native OTP/reload, draft retention, expiry, another tab, mobile layout and zero landing issuance in Chromium and WebKit.
