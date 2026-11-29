# Production domain

Canonical site: https://adigunlightdesign.hephzibahbehulah.com/.

The production Worker route is configured in wrangler.toml. Cloudflare serves
both the editor assets and the same-origin account API. GitHub hosts the source
and release workflow. The studio Help link uses an asset on the public site.

The browser and Worker use the shared HephzibahBehulahHQ Supabase project.
LightDesign account and cloud project data are product-scoped. See
[deployment](DEPLOYMENT.md) and [Supabase setup](SUPABASE_SETUP.md).
