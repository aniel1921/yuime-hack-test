import { DATA } from "./data";
import { KEYS, load, save } from "./storage";

export const MAX_FAILS = 5;
export const LOCK_SECONDS = 30;
export const REVEAL_SECONDS = 60;
export const RESEND_SECONDS = 60;
const SESSION_KEY = "yuime_admin_session";

const enc = new TextEncoder();
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64e = (u8) => btoa(String.fromCharCode(...u8));

export const cryptoAvailable = () => Boolean(window.crypto?.subtle);

// ---------- ログイン ----------
export async function verifyLogin(id, password) {
  const { salt, iterations, hash } = DATA.auth;
  const base = await crypto.subtle.importKey("raw", enc.encode(`${id}:${password}`), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: b64d(salt), iterations, hash: "SHA-256" }, base, 256));
  return b64e(bits) === hash;
}

export function getSession() {
  for (const store of [sessionStorage, localStorage]) {
    try {
      const s = JSON.parse(store.getItem(SESSION_KEY) || "null");
      if (s && s.exp > Date.now() && s.h === DATA.auth.hash) return s;
      store.removeItem(SESSION_KEY);
    } catch {
      /* 無視 */
    }
  }
  return null;
}

export function saveSession(remember, adminId) {
  const session = { name: DATA.auth.name, adminId, h: DATA.auth.hash, exp: Date.now() + (remember ? 7 * 864e5 : 8 * 36e5) };
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
}

// ---------- 個人情報の復号 ----------
const kdfSalt = b64d(DATA.kdf.salt);

// 使用済みキーの記録：members[i] = i番目のキーで閲覧した会員ID
function loadUsedKeys() {
  const v = load(KEYS.usedKeys);
  return v?.generatedAt === DATA.generatedAt && Array.isArray(v.members) ? v.members : [];
}

async function openWith(secret, wrapped) {
  const base = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveKey"]);
  const wrapKey = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: kdfSalt, iterations: DATA.kdf.iterations, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
  );
  const [iv, ct] = wrapped.split(".").map(b64d);
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, wrapKey, ct);
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
}

async function decryptMember(member, key) {
  const [iv, ct] = member.secure.split(".").map(b64d);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(pt));
}

// シークレットキーは1つにつき会員1名のみ有効。
// 使えるのは「この会員に使用済みのキー」か「次の連番の未使用キー」だけ。
// 戻り値の status: "ok" | "used"（別の会員で使用済み） | "wrong"
export async function unlockMember(member, secret) {
  const digits = secret.match(/\d+$/)?.[0];
  const index = digits ? Number(digits) - DATA.kdf.keyStart : -1;
  const wrapped = DATA.kdf.keys[index];
  if (!wrapped) return { status: "wrong" };
  let key;
  try { key = await openWith(secret, wrapped); } catch { return { status: "wrong" }; }

  const used = loadUsedKeys();
  if (index > used.length) return { status: "wrong" }; // まだ発行していないキー
  if (index < used.length && used[index] !== member.id) return { status: "used" };
  const details = await decryptMember(member, key);
  if (index === used.length) save(KEYS.usedKeys, { generatedAt: DATA.generatedAt, members: [...used, member.id] });
  return { status: "ok", details };
}

// 連続失敗によるロック（モジュール単位で保持）
export function createLimiter() {
  let fails = 0;
  let lockedUntil = 0;
  return {
    remainingLock: () => Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000)),
    fail() {
      fails++;
      if (fails >= MAX_FAILS) { fails = 0; lockedUntil = Date.now() + LOCK_SECONDS * 1000; return { locked: true, left: 0 }; }
      return { locked: false, left: MAX_FAILS - fails };
    },
    reset() { fails = 0; },
  };
}
