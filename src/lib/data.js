import BUNDLED from "../data/members.json";
import { KEYS, load, save } from "./storage";

// 会員データは localStorage に保存し、以降はそこから読み込む。
// 同梱データが再生成された（generatedAt が変わった）場合のみ上書きする。
function loadData() {
  const stored = load(KEYS.data);
  if (stored?.generatedAt === BUNDLED.generatedAt && Array.isArray(stored.users)) return stored;
  save(KEYS.data, BUNDLED);
  return BUNDLED;
}

export const DATA = loadData();
export const USERS = DATA.users;
export const CATS = ["お金", "ひと", "もの", "わざ", "売りかた", "地域"];
export const INDUSTRIES = ["農業", "漁業", "林業", "その他"];
export const IND_META = {
  農業: { color: "#4d7c3a", icon: "sprout" },
  漁業: { color: "#2f6f9f", icon: "fish" },
  林業: { color: "#a8875a", icon: "tree" },
  その他: { color: "#c9c3bb", icon: "briefcase" },
};
export const STATUSES = ["有効", "仮登録", "停止中", "退会"];
export const PREF_ORDER = ["北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県","茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県","福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県"];

export const REGIONS = ["国内", "海外"];
// 海外の国・地域（会員数の多い順）
export const COUNTRY_ORDER = [...USERS.reduce((m, u) => (u.region === "海外" ? m.set(u.country, (m.get(u.country) || 0) + 1) : m), new Map())]
  .sort((a, b) => b[1] - a[1]).map(([c]) => c);
export const COUNTRY_CODE = Object.fromEntries(USERS.filter((u) => u.region === "海外").map((u) => [u.country, u.countryCode]));

const AVATAR_TONES = ["#57534e", "#7c5e3c", "#4d7c3a", "#2f6f9f", "#8a4b5a", "#5b5a8a", "#a16207", "#3f6e6a"];

// 集計の基準日（データ内の最新登録日）
export const REF = USERS.reduce((m, u) => (u.registeredAt > m ? u.registeredAt : m), "");
export const REF_Y = Number(REF.slice(0, 4));
export const REF_M = Number(REF.slice(5, 7));
export const REF_D = Number(REF.slice(8, 10));

export const fmt = (n) => n.toLocaleString("ja-JP");
export const jDate = (s) => `${s.slice(0, 4)}/${s.slice(5, 7)}/${s.slice(8, 10)}`;
export const jDateLong = (s) => `${Number(s.slice(0, 4))}年${Number(s.slice(5, 7))}月${Number(s.slice(8, 10))}日`;
export const ym = (y, m) => `${y}-${String(m).padStart(2, "0")}`;
export const tone = (id) => AVATAR_TONES[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_TONES.length];
export const initial = (s) => [...s][0];

export function countBy(list, fn) {
  const m = new Map();
  for (const u of list) for (const k of [].concat(fn(u))) m.set(k, (m.get(k) || 0) + 1);
  return m;
}
