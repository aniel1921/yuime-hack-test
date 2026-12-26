// ブラウザログ（操作記録）を localStorage に保存する
import { getBrowserInfo } from "./browser";
import { KEYS, load, remove, save } from "./storage";

export const MAX_LOGS = 1000;

export const LOG_TYPES = {
  login: { label: "ログイン", icon: "login", ok: true },
  login_failed: { label: "ログイン失敗", icon: "alert", ok: false },
  logout: { label: "ログアウト", icon: "logout", ok: true },
  view: { label: "個人情報の閲覧", icon: "eye", ok: true },
  view_reused: { label: "閲覧失敗（使用済みキー）", icon: "key", ok: false },
  view_limited: { label: "閲覧制限（上限到達）", icon: "lock", ok: false },
  view_failed: { label: "閲覧失敗（キー誤り）", icon: "key", ok: false },
};

export function loadLogs() {
  const logs = load(KEYS.logs, []);
  return Array.isArray(logs) ? logs : [];
}

export function createLog(type, extra = {}) {
  const b = getBrowserInfo();
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    type,
    ...extra,
    browser: { ...b },
  };
}

export function appendLog(logs, entry) {
  const next = [entry, ...logs].slice(0, MAX_LOGS);
  save(KEYS.logs, next);
  return next;
}

export function clearLogs() {
  remove(KEYS.logs);
}
