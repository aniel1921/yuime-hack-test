// localStorage への保存・読み込み（キーは "yuime_admin:" で始まる）
const PREFIX = "yuime_admin:";

export const KEYS = {
  data: "data",           // 会員データ（伏せ字＋暗号化済みの詳細のみ）
  logs: "activity_logs",  // ブラウザログ（ログイン・閲覧などの操作記録）
  filters: "member_filters",
  usedKeys: "used_keys",  // 使用済みシークレットキーと会員IDの対応（キー自体は保存しない）
};

export function load(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn(`localStorage への保存に失敗しました（${key}）`, e);
    return false;
  }
}

export function remove(key) {
  localStorage.removeItem(PREFIX + key);
}

// 保存容量の目安（UTF-16 換算のバイト数）
export function usage() {
  let bytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(PREFIX) || k === "yuime_admin_session") bytes += (k.length + (localStorage.getItem(k) || "").length) * 2;
  }
  return bytes;
}
