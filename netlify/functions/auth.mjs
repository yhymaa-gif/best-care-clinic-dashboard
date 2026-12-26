import { getStore } from '@netlify/blobs';
import { createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';

// Idle sign-out only after 3 days without any activity (still paused 14:00–23:00 Riyadh).
const IDLE_MS = 72 * 60 * 60 * 1000;
// Absolute session lifetime: 14 days, then a fresh sign-in is required.
const SESSION_MAX_MS = 14 * 24 * 60 * 60 * 1000;
const OTP_MS = 5 * 60 * 1000;
const COOKIE = 'bc_session';
const origin = process.env.APP_ORIGIN || 'https://bestcaredentalclinicsdash.netlify.app';
const headers = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'access-control-allow-origin': origin,
  'access-control-allow-credentials': 'true',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type',
  vary: 'Origin',
};
const reply = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...headers, ...extra } });
const json = async request => { try { return await request.json(); } catch { return {}; } };
const authEnabled = () => process.env.AUTH_ENABLED === 'true';
const store = name => getStore({ name, consistency: 'strong' });
const sameOriginRequest = request => {
  const requestOrigin = request.headers.get('origin');
  if (!requestOrigin) return false;
  try { return requestOrigin === new URL(request.url).origin || requestOrigin === origin; } catch { return false; }
};
const hash = value => createHash('sha256').update(String(value)).digest('hex');
const sessionSecret = () => {
  const value = String(process.env.AUTH_SESSION_SECRET || '');
  return value.length >= 32 ? value : '';
};
const sign = value => {
  const secret = sessionSecret();
  return secret ? createHmac('sha256', secret).update(value).digest('hex') : '';
};
const legacyPasswordHash = value => createHash('sha256').update(String(value)).digest();
const passwordCredentialStore = () => store('clinic-dashboard-auth-settings');
const passwordCredentialKey = 'credentials/bootstrap';
const derivePasswordHash = (value, salt) => scryptSync(String(value), salt, 64);
const createPasswordCredential = value => {
  const salt = randomBytes(16);
  return {
    version: 1,
    algorithm: 'scrypt',
    salt: salt.toString('base64url'),
    hash: derivePasswordHash(value, salt).toString('base64url'),
    updatedAt: Date.now(),
  };
};
const storedPasswordMatches = (value, credential) => {
  if (credential?.algorithm !== 'scrypt' || !credential.salt || !credential.hash) return false;
  try {
    const actual = derivePasswordHash(value, Buffer.from(credential.salt, 'base64url'));
    const expected = Buffer.from(credential.hash, 'base64url');
    return expected.length === actual.length && timingSafeEqual(actual, expected);
  } catch { return false; }
};
const passwordMatches = async value => {
  const credential = await passwordCredentialStore().get(passwordCredentialKey, { type: 'json', consistency: 'strong' });
  if (credential) return storedPasswordMatches(value, credential);
  const expected = String(process.env.AUTH_BOOTSTRAP_PASSWORD || '');
  return expected.length >= 12 && timingSafeEqual(legacyPasswordHash(value), legacyPasswordHash(expected));
};
const token = () => randomBytes(32).toString('base64url');
const riyadhHour = (value = Date.now()) => Number(new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Riyadh',
  hour: '2-digit',
  hourCycle: 'h23',
}).format(new Date(value)));
const idleProtectionPaused = (value = Date.now()) => {
  const hour = riyadhHour(value);
  return hour >= 14 && hour < 23;
};
const requestIp = request => String(request.headers.get('x-nf-client-connection-ip') || request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim().slice(0, 80);
async function consumeRateLimit(request, scope, subject, limit, windowMs) {
  const rateStore = store('clinic-dashboard-auth-rate-limit');
  const key = `limits/${scope}/${hash(`${requestIp(request)}|${subject}`)}`;
  const now = Date.now();
  const current = await rateStore.get(key, { type: 'json', consistency: 'strong' });
  const active = current && now < Number(current.resetAt || 0)
    ? current
    : { count: 0, resetAt: now + windowMs };
  active.count = Number(active.count || 0) + 1;
  await rateStore.setJSON(key, active);
  return {
    allowed: active.count <= limit,
    retryAfter: Math.max(1, Math.ceil((Number(active.resetAt || now) - now) / 1000)),
    key,
    store: rateStore,
  };
}
const cleanUsername = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 48);
const cleanPhone = value => {
  let phone = String(value || '').replace(/[\s()-]/g, '');
  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  if (phone.startsWith('05')) phone = `+966${phone.slice(1)}`;
  if (/^5\d{8}$/.test(phone)) phone = `+966${phone}`;
  return phone.slice(0, 20);
};
const cleanEmail = value => String(value || '').trim().toLowerCase().slice(0, 160);
const emailMatches = (a, b) => cleanEmail(a) === cleanEmail(b);
const phoneMatches = (a, b) => cleanPhone(a) === cleanPhone(b);
const safeUser = user => ({ username: user.username, displayName: user.displayName, role: user.role, clinicId: user.clinicId || '', jobTitle: ['admin', 'doctor', 'nurse', 'reception'].includes(user.jobTitle) ? user.jobTitle : '' });
const contactHint = user => {
  const phone = String(user?.phone || ''), email = String(user?.email || '');
  if (phone) return `•••${phone.slice(-3)}`;
  const [name, domain] = email.split('@');
  return name && domain ? `${name.slice(0, 2)}•••@${domain}` : '';
};
const listedUser = user => ({ username: user.username, displayName: String(user.displayName || user.username), role: user.role === 'admin' ? 'admin' : 'clinic', clinicId: user.clinicId || '', jobTitle: ['admin', 'doctor', 'nurse', 'reception'].includes(user.jobTitle) ? user.jobTitle : (user.role === 'admin' ? 'admin' : 'doctor'), disabled: Boolean(user.disabled), disabledAt: Number(user.disabledAt || 0), createdAt: Number(user.createdAt || 0), contact: contactHint(user) });
const bootstrapUser = () => {
  const username = cleanUsername(process.env.AUTH_BOOTSTRAP_USERNAME);
  const phone = cleanPhone(process.env.AUTH_BOOTSTRAP_PHONE);
  const email = cleanEmail(process.env.AUTH_BOOTSTRAP_EMAIL);
  return username && (phone || email) ? { username, phone, email, displayName: 'Administrator', role: 'admin', clinicId: '', createdAt: 0 } : null;
};
async function findUser(username, contact, method = 'phone') {
  const normalized = cleanUsername(username);
  const boot = bootstrapUser();
  const matches = method === 'email' ? emailMatches(boot?.email, contact) : phoneMatches(boot?.phone, contact);
  if (boot && boot.username === normalized && matches) return boot;
  if (!normalized) return null;
  const user = await store('clinic-dashboard-auth-users').get(`users/${normalized}`, { type: 'json', consistency: 'strong' });
  if (user?.disabled) return null;
  return user && (method === 'email' ? emailMatches(user.email, contact) : phoneMatches(user.phone, contact)) ? user : null;
}
async function sendOtp(phone, code) {
  const message = `Best Care verification code: ${code}`;
  if (process.env.UNIFONIC_APP_SID && process.env.UNIFONIC_SENDER_ID) {
    const body = new URLSearchParams({ AppSid: process.env.UNIFONIC_APP_SID, SenderID: process.env.UNIFONIC_SENDER_ID, Recipient: phone, Body: message });
    const response = await fetch(process.env.UNIFONIC_URL || 'https://api.unifonic.com/rest/SMS/messages', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', Authorization: process.env.UNIFONIC_API_KEY || '' }, body });
    if (!response.ok) throw new Error('SMS provider rejected request');
    return true;
  }
  throw new Error('SMS provider is not configured');
}
async function sendEmailOtp(email, code) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_EMAIL_FROM || 'Best Care Dashboard <onboarding@resend.dev>';
  if (!apiKey) throw new Error('Email provider is not configured');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: [email], subject: 'Best Care - رمز تسجيل الدخول', text: `رمز تسجيل الدخول الخاص بك هو: ${code}\n\nالرمز صالح لمدة خمس دقائق ولا تشاركه مع أي شخص.` })
  });
  if (!response.ok) throw new Error('Email provider rejected request');
  return true;
}
async function sessionFrom(request) {
  if (!sessionSecret()) return null;
  const cookie = request.headers.get('cookie') || '';
  const raw = cookie.split(';').map(v => v.trim()).find(v => v.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!raw) return null;
  const sessions = store('clinic-dashboard-auth-sessions');
  const key = `sessions/${hash(raw)}`;
  const session = await sessions.get(key, { type: 'json', consistency: 'strong' });
  const now = Date.now();
  const idleExpired = !idleProtectionPaused(now) && now - Number(session?.lastSeenAt || 0) > IDLE_MS;
  if (!session || session.tokenSignature !== sign(raw) || idleExpired || now > Number(session.expiresAt || 0)) {
    if (session) await sessions.delete(key);
    return null;
  }
  if (now - Number(session.lastSeenAt || 0) >= 5 * 60 * 1000) {
    session.lastSeenAt = now;
    await sessions.setJSON(key, session);
  }
  return { token: raw, ...session };
}
async function endUserSessions(sessions, username) {
  let ended = 0;
  for await (const page of sessions.list({ prefix: 'sessions/', paginate: true })) {
    for (const blob of page.blobs || []) {
      const record = await sessions.get(blob.key, { type: 'json', consistency: 'strong' });
      if (record?.user?.username === username) { await sessions.delete(blob.key); ended += 1; }
    }
  }
  return ended;
}
const sessionCookie = value => `${COOKIE}=${value}; Path=/; Max-Age=${Math.floor(SESSION_MAX_MS / 1000)}; HttpOnly; Secure; SameSite=Lax`;
const clearCookie = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

export default async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const url = new URL(request.url);
  if (!authEnabled()) return reply({ enabled: false, authenticated: false, user: null }, 503);
  if (!sessionSecret()) return reply({ enabled: true, authenticated: false, error: 'Authentication secret is not configured' }, 503);
  const action = url.searchParams.get('action') || 'session';
  if (request.method === 'GET' && action === 'session') {
    const session = await sessionFrom(request);
    return reply({ enabled: true, authenticated: Boolean(session), user: session ? safeUser(session.user) : null }, session ? 200 : 401);
  }
  if (request.method !== 'GET' && !sameOriginRequest(request)) return reply({ error: 'Invalid request origin' }, 403);
  if (request.method === 'POST' && action === 'password-login') {
    const body = await json(request);
    const username = cleanUsername(body.username);
    // Version the limiter key when credentials change so devices are not kept
    // inside a stale lockout created by attempts with the previous password.
    const rate = await consumeRateLimit(request, 'password-v2', username || 'unknown', 8, 5 * 60 * 1000);
    if (!rate.allowed) return reply({ error: 'محاولات كثيرة. حاول لاحقًا.' }, 429, { 'retry-after': String(rate.retryAfter) });
    const user = bootstrapUser();
    if (!user || username !== user.username || !await passwordMatches(body.password)) return reply({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }, 401);
    await rate.store.delete(rate.key);
    const raw = token(); const now = Date.now();
    await store('clinic-dashboard-auth-sessions').setJSON(`sessions/${hash(raw)}`, { tokenSignature: sign(raw), user, createdAt: now, lastSeenAt: now, expiresAt: now + SESSION_MAX_MS });
    return reply({ ok: true, user: safeUser(user) }, 200, { 'set-cookie': sessionCookie(raw) });
  }
  if (request.method === 'POST' && action === 'request-otp') {
    const body = await json(request);
    const username = cleanUsername(body.username); const method = body.method === 'email' ? 'email' : 'phone';
    const contact = method === 'email' ? cleanEmail(body.email) : cleanPhone(body.phone);
    const shortRate = await consumeRateLimit(request, 'otp-request', `${username}|${method}|${contact}`, 5, 15 * 60 * 1000);
    const dailyRate = await consumeRateLimit(request, 'otp-daily', `${username}|${method}|${contact}`, 20, 24 * 60 * 60 * 1000);
    if (!shortRate.allowed || !dailyRate.allowed) {
      const retryAfter = Math.max(shortRate.retryAfter, dailyRate.retryAfter);
      return reply({ error: 'طلبات كثيرة لرمز التحقق. حاول لاحقًا.' }, 429, { 'retry-after': String(retryAfter) });
    }
    const user = await findUser(username, contact, method);
    // Do not reveal whether a username/phone pair exists.
    if (!user) return reply({ ok: true, message: 'If the details match an account, a code will be sent.' });
    /* مراجعة أمنية 2026-12-26: رمز التحقق 6 أرقام بدل 4 (مليون احتمال بدل عشرة آلاف) */
    const code = String(randomInt(100000, 1000000));
    const challengeId = token();
    await store('clinic-dashboard-auth-otp').setJSON(`challenges/${hash(challengeId)}`, { username, method, contact, phone: method === 'phone' ? contact : '', email: method === 'email' ? contact : '', codeHash: hash(code), createdAt: Date.now(), expiresAt: Date.now() + OTP_MS, attempts: 0 });
    try { method === 'email' ? await sendEmailOtp(contact, code) : await sendOtp(contact, code); } catch (error) { await store('clinic-dashboard-auth-otp').delete(`challenges/${hash(challengeId)}`); return reply({ error: method === 'email' ? 'Email provider is not configured' : 'SMS provider is not configured' }, 503); }
    return reply({ ok: true, challengeId, expiresIn: OTP_MS });
  }
  if (request.method === 'POST' && action === 'verify-otp') {
    const body = await json(request); const challengeId = String(body.challengeId || ''); const code = String(body.code || '').trim();
    const key = `challenges/${hash(challengeId)}`; const otpStore = store('clinic-dashboard-auth-otp'); const challenge = await otpStore.get(key, { type: 'json', consistency: 'strong' });
    if (!challenge || Date.now() > challenge.expiresAt || challenge.attempts >= 5 || !/^\d{6}$/.test(code)) {
      if (challenge && (Date.now() > challenge.expiresAt || challenge.attempts >= 5)) await otpStore.delete(key);
      return reply({ error: 'Invalid or expired code' }, 401);
    }
    challenge.attempts += 1; await otpStore.setJSON(key, challenge);
    if (!timingSafeEqual(Buffer.from(hash(code)), Buffer.from(challenge.codeHash))) return reply({ error: 'Invalid or expired code' }, 401);
    await otpStore.delete(key);
    const user = await findUser(challenge.username, challenge.method === 'email' ? challenge.email : challenge.phone, challenge.method || 'phone'); if (!user) return reply({ error: 'Account unavailable' }, 401);
    const raw = token(); const now = Date.now(); await store('clinic-dashboard-auth-sessions').setJSON(`sessions/${hash(raw)}`, { tokenSignature: sign(raw), user, createdAt: now, lastSeenAt: now, expiresAt: now + SESSION_MAX_MS });
    return reply({ ok: true, user: safeUser(user) }, 200, { 'set-cookie': sessionCookie(raw) });
  }
  if (request.method === 'POST' && action === 'logout') {
    const cookie = request.headers.get('cookie') || '';
    const raw = cookie.split(';').map(value => value.trim()).find(value => value.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
    if (raw) await store('clinic-dashboard-auth-sessions').delete(`sessions/${hash(raw)}`);
    return reply({ ok: true }, 200, { 'set-cookie': clearCookie });
  }
  const session = await sessionFrom(request);
  if (!session) return reply({ error: 'Authentication required' }, 401, { 'set-cookie': clearCookie });
  if (request.method === 'POST' && action === 'logout-all') {
    // Ends every session of one account. A user may end their own sessions;
    // only an admin may end another account's sessions.
    const body = await json(request);
    const target = cleanUsername(body.username) || session.user.username;
    if (target !== session.user.username && session.user.role !== 'admin') return reply({ error: 'Admin role required' }, 403);
    const ended = await endUserSessions(store('clinic-dashboard-auth-sessions'), target);
    const self = target === session.user.username;
    return reply({ ok: true, username: target, ended }, 200, self ? { 'set-cookie': clearCookie } : {});
  }
  if (request.method === 'POST' && action === 'change-password') {
    if (session.user.role !== 'admin') return reply({ error: 'Admin role required' }, 403);
    const body = await json(request);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    const rate = await consumeRateLimit(request, 'password-change', session.user.username, 5, 15 * 60 * 1000);
    if (!rate.allowed) return reply({ error: 'محاولات كثيرة. حاول لاحقًا.' }, 429, { 'retry-after': String(rate.retryAfter) });
    if (!await passwordMatches(currentPassword)) return reply({ error: 'كلمة المرور الحالية غير صحيحة.' }, 401);
    if (newPassword.length < 12 || newPassword.length > 128) return reply({ error: 'يجب أن تكون كلمة المرور الجديدة 12 خانة على الأقل.' }, 400);
    if (await passwordMatches(newPassword)) return reply({ error: 'اختر كلمة مرور جديدة مختلفة.' }, 400);
    await passwordCredentialStore().setJSON(passwordCredentialKey, createPasswordCredential(newPassword));
    await rate.store.delete(rate.key);
    return reply({ ok: true, changedAt: Date.now() });
  }
  if (request.method === 'GET' && action === 'users-list') {
    if (session.user.role !== 'admin') return reply({ error: 'Admin role required' }, 403);
    const users = [];
    const userStore = store('clinic-dashboard-auth-users');
    for await (const page of userStore.list({ prefix: 'users/', paginate: true })) {
      for (const blob of page.blobs || []) {
        const user = await userStore.get(blob.key, { type: 'json', consistency: 'strong' });
        if (user?.username) users.push(listedUser(user));
      }
    }
    const boot = bootstrapUser();
    if (boot && !users.some(user => user.username === boot.username)) users.push({ ...listedUser(boot), bootstrap: true });
    users.sort((a, b) => Number(a.disabled) - Number(b.disabled) || a.username.localeCompare(b.username));
    return reply({ users });
  }
  if (request.method === 'POST' && action === 'user-status') {
    if (session.user.role !== 'admin') return reply({ error: 'Admin role required' }, 403);
    const body = await json(request); const username = cleanUsername(body.username); const disabled = body.disabled === true;
    if (!username) return reply({ error: 'Invalid username' }, 400);
    if (username === session.user.username || username === bootstrapUser()?.username) return reply({ error: 'لا يمكن إيقاف حسابك أو حساب الإدارة الرئيسي.' }, 400);
    const userStore = store('clinic-dashboard-auth-users');
    const user = await userStore.get(`users/${username}`, { type: 'json', consistency: 'strong' });
    if (!user) return reply({ error: 'User not found' }, 404);
    await userStore.setJSON(`users/${username}`, { ...user, disabled, disabledAt: disabled ? Date.now() : 0, disabledBy: disabled ? session.user.username : '' });
    const ended = disabled ? await endUserSessions(store('clinic-dashboard-auth-sessions'), username) : 0;
    return reply({ ok: true, username, disabled, ended });
  }
  if (request.method === 'POST' && action === 'users') {
    if (session.user.role !== 'admin') return reply({ error: 'Admin role required' }, 403);
    const body = await json(request); const username = cleanUsername(body.username); const phone = cleanPhone(body.phone); const email = cleanEmail(body.email);
    if (!username || (!/^\+\d{8,15}$/.test(phone) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return reply({ error: 'Invalid username, phone, or email' }, 400);
    const role = body.role === 'admin' ? 'admin' : 'clinic';
    const clinicId = role === 'clinic' ? String(body.clinicId || '') : '';
    const jobTitle = role === 'clinic' && ['doctor', 'nurse', 'reception'].includes(body.jobTitle) ? body.jobTitle : role === 'admin' ? 'admin' : 'doctor';
    if (role === 'clinic' && !/^clinic-([1-9]|1[0-5])$/.test(clinicId)) return reply({ error: 'اختر عيادة صحيحة لهذا المستخدم.' }, 400);
    // لا كتابة فوق حساب قائم: كانت الإضافة باسم موجود تستبدل بياناته وتعيد الحساب الموقوف نشطًا بصمت
    if (await store('clinic-dashboard-auth-users').get(`users/${username}`, { type: 'json', consistency: 'strong' })) return reply({ error: 'اسم المستخدم مستخدم لحساب قائم. اختر اسمًا آخر.' }, 409);
    await store('clinic-dashboard-auth-users').setJSON(`users/${username}`, { username, phone, email, displayName: String(body.displayName || username).slice(0, 80), role, clinicId, jobTitle, createdAt: Date.now() });
    return reply({ ok: true });
  }
  return reply({ error: 'Unsupported action' }, 400);
};

export const __test = { listedUser, contactHint, endUserSessions, idleProtectionPaused, riyadhHour, IDLE_MS, SESSION_MAX_MS, createPasswordCredential, storedPasswordMatches };
