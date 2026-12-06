import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('review target cannot overwrite the inspected production Worker', () => {
  const source = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  const [review, production] = source.split('[env.production]');
  assert.match(review, /^name = "adigunlightdesign-review"$/m);
  assert.doesNotMatch(review, /^routes\s*=/m);
  assert.match(production, /^name = "adigunlightdesign-account-preview"$/m);
  assert.ok(production.includes('pattern = "adigunlightdesign.hephzibahbehulah.com/*"'));
  assert.match(production, /binding = "ASSETS"/);
  assert.match(production, /name = "ACCOUNT_LIMITER"/);
  assert.match(production, /namespace_id = "60"/);
  assert.match(production, /SUPABASE_URL = "https:\/\/fqcbfnktdvqojyezxeis\.supabase\.co"/);
  assert.match(production, /workers_dev = false/);
  assert.match(production, /preview_urls = false/);
});
