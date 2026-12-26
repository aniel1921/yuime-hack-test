import { DATA } from "./data";
import { KEYS, load, save } from "./storage";

export const MAX_FAILS = 5;
export const LOCK_SECONDS = 30;
export const REVEAL_SECONDS = 60;
export const RESEND_SECONDS = 60;
export const DAILY_LIMIT = 5;      // 1日に閲覧できる会員数
export const MEMBERS_PER_KEY = 3;  // 1つのキーで閲覧できる会員数
export const TOTAL_LIMIT = DATA.kdf.keys.length * MEMBERS_PER_KEY;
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

// 閲覧の記録
// members：閲覧した会員IDを順番に保存（3名ごとに次のキーへ進む）
// today：本日閲覧した会員ID（日付が変わるとリセット）
const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function loadUsage() {
  const v = load(KEYS.usedKeys);
  const valid = v?.generatedAt === DATA.generatedAt && Array.isArray(v.members);
  const date = localDate();
  return {
    generatedAt: DATA.generatedAt,
    members: valid ? v.members : [],
    today: valid && v.today?.date === date ? v.today : { date, ids: [] },
  };
}

function limitOf(usage, id) {
  if (!usage.today.ids.includes(id) && usage.today.ids.length >= DAILY_LIMIT) return "daily";
  if (!usage.members.includes(id) && usage.members.length >= TOTAL_LIMIT) return "total";
  return null;
}

// 閲覧上限の確認："daily"（1日の上限） | "total"（全キーの上限） | null（閲覧可）
export const viewLimit = (member) => limitOf(loadUsage(), member.id);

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

// 1つのシークレットキーで閲覧できる会員は MEMBERS_PER_KEY 名まで。
// 戻り値の status:
//   "ok" | "used"（キーの上限に到達） | "other"（この会員には別のキーを使用済み）
//   "inactive"（未有効のキー） | "daily" / "total"（閲覧上限） | "wrong"
export async function unlockMember(member, secret) {
  const { keyPrefix, keyStart, keyEnd, keys } = DATA.kdf;
  const digits = secret.startsWith(keyPrefix) ? secret.slice(keyPrefix.length) : "";
  const index = /^\d+$/.test(digits) ? Number(digits) - keyStart : -1;
  if (index >= keys.length && index <= keyEnd - keyStart) return { status: "inactive" };
  if (!keys[index]) return { status: "wrong" };
  let key;
  try { key = await openWith(secret, keys[index]); } catch { return { status: "wrong" }; }

  const usage = loadUsage();
  const limit = limitOf(usage, member.id);
  if (limit) return { status: limit };

  const seen = usage.members.indexOf(member.id);
  if (seen >= 0) {
    if (index !== Math.floor(seen / MEMBERS_PER_KEY)) return { status: "other" };
  } else {
    const current = Math.floor(usage.members.length / MEMBERS_PER_KEY);
    if (index < current) return { status: "used" };
    if (index > current) return { status: "wrong" }; // まだ発行していないキー
  }

  const details = await decryptMember(member, key);
  if (seen < 0) usage.members.push(member.id);
  if (!usage.today.ids.includes(member.id)) usage.today.ids.push(member.id);
  save(KEYS.usedKeys, usage);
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
