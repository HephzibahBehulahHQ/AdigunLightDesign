const cookieName = "__Host-adigunlightdesign-account";
const logoutCookieName = "__Host-adigunlightdesign-local-logout";
const sessionCookieName = "__Host-adigunlightdesign-session";
const sessionDuration = 12 * 60 * 60_000;
const guestCookieName = "__Host-adigunlightdesign-trial";
const guestDuration = 240_000;
const guestCookieAge = 365 * 24 * 60 * 60;
const challengeTime = 10 * 60_000;
const textEncoder = new TextEncoder();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/account")
      return reply(404, { error: "not-found" });
    const origin = request.headers.get("Origin");
    if (origin !== url.origin) return reply(403, { error: "origin-required" });
    if (request.method !== "POST")
      return reply(405, { error: "method-not-allowed" });
    return handleRequest(request, env, origin);
  },
};

async function handleRequest(request, env, origin) {
  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY ||
    !env.ACCOUNT_SECRET ||
    !env.ACCOUNT_RPC_PROOF ||
    !env.ACCOUNT_LIMITER
  ) {
    return reply(503, { error: "account-unavailable" });
  }
  try {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!request.headers.get("Content-Type")?.startsWith("application/json"))
      return reply(415, { error: "json-required" });
    const body = await request.json().catch(() => null);
    const bucket = body?.step === "guest" ? "guest:" : "ip:";
    if (!(await env.ACCOUNT_LIMITER.limit({ key: bucket + ip })).success)
      return limited("application-ip");
    if (body?.step === "sign-out") return reply(200, { step: "signed-out" }, cookie("", 0, sessionCookieName));
    if (body?.step === "session") {
      if(readCookie(request,logoutCookieName)==="1")return reply(200,{step:"signed-out"},cookie("",0,sessionCookieName));
      return await restoreSession(request, env) ?? reply(200, { step: "signed-out" });
    }
    if (body?.step === "guest") return await guestTrial(body, request, env);
    if (body?.step === "begin") {
      return await begin(body, env, origin);
    }
    if (body?.step === "verify")
      return await verify(body, request, env, origin);
    return reply(400, { error: "invalid-request" });
  } catch {
    return reply(503, { error: "account-unavailable" });
  }
}

function readCookie(request, name) {
  return request.headers
    .get("Cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(name + "="))
    ?.slice(name.length + 1);
}

async function guestTrial(body, request, env) {
  const saved = readCookie(request, guestCookieName);
  const trial = saved ? await open(env, saved) : null;
  const now = Date.now();
  if (trial?.kind === "guest" && Number.isSafeInteger(trial.expiresAt)) {
    return reply(200, {
      step: "guest",
      remainingMs: Math.max(0, trial.expiresAt - now),
    });
  }
  if (saved || body.allowStart !== true)
    return reply(200, { step: "guest", remainingMs: 0 });
  const value = await seal(env, {
    kind: "guest",
    expiresAt: now + guestDuration,
  });
  return reply(
    200,
    { step: "guest", remainingMs: guestDuration },
    cookie(value, guestCookieAge, guestCookieName),
  );
}

async function begin(body, env, origin) {
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const { mode, password } = body;
  if (
    !["register", "sign-in", "reset-password"].includes(mode) ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 256
  ) {
    return reply(400, { error: "invalid-email-or-password" });
  }

  if (
    !(
      await env.ACCOUNT_LIMITER.limit({
        key: "email:" + (await mac(env, "limit", email)),
      })
    ).success
  ) {
    return limited("application-email");
  }

  const passwordProof = await mac(
    env,
    "product-password",
    JSON.stringify([email, password]),
  );
  if (mode === "sign-in") {
    const accepted = await rpc(env, "adigunlightdesign_check_product_password", {
      email_address: email,
      password_proof: passwordProof,
    });
    if (!accepted) return reply(401, { error: "invalid-product-credentials" });
  }
  const sent = await provider(env, "/auth/v1/otp", {
    email,
    create_user: mode === "register",
  });
  if (sent.status === 429) return limited("provider-otp",sent);
  if (!sent.ok) {
    const detail = await sent.json().catch(() => null);
    const code = detail?.error_code ?? detail?.code;
    if (
      mode !== "reset-password" ||
      !["otp_disabled", "user_not_found"].includes(code)
    ) {
      return reply(503, { error: "email-code-unavailable" });
    }
  }

  const challenge = await seal(env, {
    mode,
    email,
    passwordProof,
    origin,
    expiresAt: Date.now() + challengeTime,
  });
  return reply(
    200,
    { step: "verify" },
    cookie(challenge, challengeTime / 1000),
  );
}

async function verify(body, request, env, origin) {
  const saved = readCookie(request, cookieName);
  const challenge = await open(env, saved);
  if (
    !challenge ||
    challenge.origin !== origin ||
    challenge.expiresAt <= Date.now()
  )
    return reply(400, { error: "email-code-request-required" });
  if (typeof body.code !== "string" || !/^\d{6,10}$/.test(body.code))
    return reply(400, { error: "invalid-email-code" });
  const checked = await provider(env, "/auth/v1/verify", {
    email: challenge.email,
    token: body.code,
    type: "email",
  });
  if (checked.status === 429) return limited("provider-verification",checked);
  if (checked.status >= 500)
    return reply(503, { error: "account-unavailable" });
  if (!checked.ok)
    return reply(401, { error: "invalid-or-expired-email-code" });
  const session = await checked.json();
  if (
    typeof session?.access_token !== "string" || !session.access_token ||
    typeof session.refresh_token !== "string" || !session.refresh_token ||
    typeof session.user?.id !== "string" || !session.user.id ||
    !session.user?.email_confirmed_at ||
    session.user.is_anonymous ||
    session.user.email?.toLowerCase() !== challenge.email
  ) {
    return reply(503, { error: "account-unavailable" });
  }

  const registration = challenge.mode === "register";
  const recovery = challenge.mode === "reset-password";
  const operation = registration
    ? "adigunlightdesign_activate_product_account"
    : recovery
      ? "adigunlightdesign_reset_product_password"
      : "adigunlightdesign_verify_product_session";
  const accepted = await rpc(
    env,
    operation,
    {
      email_address: challenge.email,
      password_proof: challenge.passwordProof,
    },
    session.access_token,
  );
  const cleared = cookie("", 0);
  if (!accepted)
    return reply(
      registration ? 409 : 401,
      { error: "product-account-not-authorized" },
      cleared,
    );
  if (registration) return reply(200, { step: "registered" }, cleared);
  if (recovery) return reply(200, { step: "password-reset" }, cleared);
  const durable = { kind: "session", origin, subject: session.user.id, accessToken: session.access_token, refreshToken: session.refresh_token, expiresAt: Date.now() + sessionDuration };
  const sealed = await sealSession(env, durable);
  return reply(
    200,
    {
      step: "signed-in", remainingMs: sessionDuration,
      session: {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      },
    },
    [cleared, cookie(sealed, sessionDuration / 1000, sessionCookieName), cookie("",0,logoutCookieName)],
  );
}

async function sessionKey(env) {
  const digest = await crypto.subtle.digest("SHA-256", textEncoder.encode("adigunlightdesign:session:" + env.ACCOUNT_SECRET));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}
function base64url(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""); }
function unbase64url(value) { return Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), char => char.charCodeAt(0)); }
async function sealSession(env, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await sessionKey(env), textEncoder.encode(JSON.stringify(data)));
  const value = base64url(iv) + "." + base64url(encrypted);
  if (value.length > 3800) throw new Error("Account session unavailable");
  return value;
}
async function openSession(env, value) {
  try {
    if (typeof value !== "string" || value.length > 3800 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)) return null;
    const [iv, encrypted] = value.split(".");
    const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unbase64url(iv) }, await sessionKey(env), unbase64url(encrypted));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}
async function sessionMembership(env, accessToken) {
  const response = await provider(env, "/rest/v1/rpc/adigunlightdesign_has_verified_product_session", {}, accessToken, "public");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Account session unavailable");
  const result = await response.json();
  if (typeof result !== "boolean") throw new Error("Account session unavailable");
  return result;
}
async function restoreSession(request, env) {
  const saved = readCookie(request, sessionCookieName);
  if (!saved) return null;
  const expired = () => reply(200, { step: "signed-out" }, cookie("", 0, sessionCookieName));
  const value = await openSession(env, saved);
  if (!value || value.kind !== "session" || value.origin !== new URL(request.url).origin || !Number.isSafeInteger(value.expiresAt) || value.expiresAt <= Date.now() || value.expiresAt > Date.now() + sessionDuration || typeof value.subject !== "string" || !value.subject || typeof value.accessToken !== "string" || !value.accessToken || typeof value.refreshToken !== "string" || !value.refreshToken) return expired();
  let allowed = await sessionMembership(env, value.accessToken);
  // Refresh before the pinned native SDK's ninety-second expiry margin.
  if (allowed === true && tokenNeedsRefresh(value.accessToken)) allowed = null;
  let renewed = false;
  if (allowed === null) {
    const response = await provider(env, "/auth/v1/token?grant_type=refresh_token", { refresh_token: value.refreshToken });
    if (response.status >= 500 || response.status === 429) throw new Error("Account session unavailable");
    if (!response.ok) return expired();
    const refreshed = await response.json();
    if (typeof refreshed.access_token !== "string" || !refreshed.access_token || typeof refreshed.refresh_token !== "string" || !refreshed.refresh_token || refreshed.user?.id !== value.subject || refreshed.user?.is_anonymous || !refreshed.user?.email_confirmed_at) return expired();
    value.accessToken = refreshed.access_token; value.refreshToken = refreshed.refresh_token;
    allowed = await sessionMembership(env, value.accessToken); renewed = true;
  }
  if (allowed !== true) return expired();
  const remainingMs = Math.max(0, value.expiresAt - Date.now());
  if (!remainingMs) return expired();
  return reply(200, { step: "signed-in", remainingMs, session: { access_token: value.accessToken, refresh_token: value.refreshToken } }, renewed ? cookie(await sealSession(env, value), Math.ceil(remainingMs / 1000), sessionCookieName) : undefined);
}

function tokenNeedsRefresh(token) {
  try { const payload = JSON.parse(new TextDecoder().decode(unbase64url(token.split(".")[1]))); return Number.isFinite(payload.exp) && payload.exp * 1000 - Date.now() <= 120_000; }
  catch { return false; } // Invalid provider tokens still fail the authenticated registry RPC.
}

function provider(env, path, data, token, schema) {
  const headers = {
    apikey: env.SUPABASE_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = "Bearer " + token;
  if (schema) headers["Content-Profile"] = schema;
  return fetch(new URL(path, env.SUPABASE_URL), {
    method: "POST",
    headers,
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10_000),
  });
}

async function rpc(env, name, data, token) {
  const response = await provider(
    env,
    "/rest/v1/rpc/" + name,
    { ...data, worker_proof: env.ACCOUNT_RPC_PROOF },
    token,
    "public",
  );
  if (!response.ok) throw new Error("Account authorization unavailable");
  const allowed = await response.json();
  if (typeof allowed !== "boolean")
    throw new Error("Invalid account authorization result");
  return allowed;
}

function limited(reason,response){
  // Diagnostics deliberately exclude addresses, IPs, credentials and provider bodies.
  console.warn(JSON.stringify({event:"account-rate-limit",reason}));
  const raw=response?.headers.get("Retry-After");
  const seconds=raw && /^\d+$/.test(raw)?Number(raw):raw?Math.ceil((Date.parse(raw)-Date.now())/1000):NaN;
  const retryAfterSeconds=Number.isSafeInteger(seconds) && seconds>0 && seconds<=86400?seconds:null;
  return reply(429,{error:"wait-and-retry",...(retryAfterSeconds?{retryAfterSeconds}:{})});
}
function reply(status, payload, setCookie) {
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  const responseHeaders = new Headers(headers);
  for (const value of setCookie ? Array.isArray(setCookie) ? setCookie : [setCookie] : []) responseHeaders.append("Set-Cookie", value);
  return Response.json(payload, { status, headers: responseHeaders });
}

function cookie(value, expires, name = cookieName) {
  return `${name}=${value}; Path=/; Max-Age=${expires}; Secure; HttpOnly; SameSite=Lax`;
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function unhex(string) {
  return Uint8Array.from(string.match(/../g), (byte) => parseInt(byte, 16));
}

async function mac(env, purpose, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode("adigunlightdesign:" + purpose + ":" + env.ACCOUNT_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, textEncoder.encode(value)));
}

async function sealKey(env) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    textEncoder.encode("adigunlightdesign:challenge:" + env.ACCOUNT_SECRET),
  );
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

async function seal(env, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await sealKey(env),
    textEncoder.encode(JSON.stringify(data)),
  );
  return hex(iv) + "." + hex(ciphertext);
}

async function open(env, value) {
  if (!value || !/^[0-9a-f]{24}\.(?:[0-9a-f]{2}){17,1024}$/.test(value))
    return null;
  try {
    const [iv, ciphertext] = value.split(".");
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: unhex(iv) },
      await sealKey(env),
      unhex(ciphertext),
    );
    return JSON.parse(new TextDecoder().decode(plaintext));
  } catch {
    return null;
  }
}
