# AdigunLightDesign

AdigunLightDesign is the browser-based color and lighting studio from
**Hephzibah Behulah → HB Elektroniker**.

[Open the live studio](https://adigunlightdesign.hephzibahbehulah.com/).
The site has one HTML entry point with two views, a public landing page and
the editor. The landing page has three editable lighting samples and two
recorded studio demos. The editor includes 20 room templates, 100 lighting
looks, four virtual fixture profiles across five DMX modes, and four locale
options (English, German, Yorùbá and Nigerian Pidgin).

Guest mode can edit, save locally and export projects. A cached release also
supports offline editing. The production Account dialog uses the shared
Supabase platform for LightDesign sign-in and email verification. The studio
offers owner-scoped cloud project operations. Production sign-in was confirmed
on November 28, 2026. Production cloud save and reopen still need end-to-end
acceptance.

The editor combines palette tools, 2D design, artistic WebGL lighting, virtual
DMX patching and cue playback in a versioned project document. Lux supports
local suggestions and an optional service. Physical DMX, calibrated photometry
and advanced interchange remain outside the verified release.

## Development and release

Use Node.js 24 and the committed npm lockfile.

```sh
npm ci --ignore-scripts
npm run lint
npm run typecheck
npm test
npm run check
npm run build
npx playwright install chromium
npm run verify:studio
```

Build before running browser acceptance because its offline test serves
`dist/`. Successful main-branch CI triggers the production Cloudflare
Worker deployment. The Worker serves the static build and handles the account
API. See the [deployment guide](docs/DEPLOYMENT.md) for configuration.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Development](docs/DEVELOPMENT.md) and [testing](docs/TESTING.md)
- [Security](docs/SECURITY.md) and [Supabase setup](docs/SUPABASE_SETUP.md)
- [Studio guide](docs/HELP.md) and [accessibility](docs/ACCESSIBILITY.md)
- [Export formats](docs/EXPORT_FORMATS.md) and [Lux provider](docs/LUX_PROVIDER.md)
- [Milestone acceptance](docs/MILESTONES.md) and [delivery evidence](docs/DELIVERY_PROGRESS.md)

## Cinematic preview candidate

`?cinema=1` enables the locally bundled approved SPs-style entrance. Its icons open the existing real native lighting study/renderer, original films/help and Studio; useful new fixture readouts/JSON use the actual native project. Production remains unchanged pending real private owner review and release gates. See development/cinematic-preview.md.
