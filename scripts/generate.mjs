// src/data/members.json を生成します：YUIME 会員のダミーデータ（国内1,500件＋海外300件）
// ・伏せ字の項目のみ平文で保持し、氏名・連絡先などの詳細は
//   ランダムなデータ鍵で AES-256-GCM 暗号化します。
// ・データ鍵は連番のシークレットキー（YUIME-ADMIN-2026、2027、2028…）ごとに
//   PBKDF2-SHA256 で導出した鍵で包んで保存します。有効なキーは最初の10個（2026〜2035）です。
// ・管理画面ログイン用のパスワードもハッシュ化して保存します。
//
// 使い方:
//   npm run generate
//   SECRET_KEY="最初の閲覧キー（末尾は数字）" ADMIN_ID="admin" ADMIN_PASSWORD="パスワード" npm run generate
import { webcrypto as crypto } from "node:crypto";
import { writeFileSync } from "node:fs";

const SECRET_KEY = process.env.SECRET_KEY || "YUIME-ADMIN-2026";
const ADMIN_ID = process.env.ADMIN_ID || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "yuime2026!";
const ADMIN_NAME = process.env.ADMIN_NAME || "運営管理者";
const ADMIN_PHONE = process.env.ADMIN_PHONE || "090-1234-5628"; // シークレットキーの送信先（画面には伏せ字で表示）
const COUNT = Number(process.env.COUNT || 1500);           // 国内会員
const INTL_COUNT = Number(process.env.INTL_COUNT || 300);   // 海外会員
const ITER = 150000;
const KEY_COUNT = Number(process.env.KEY_COUNT || 10);      // 有効なシークレットキーの数（2026〜2035）
const KEY_RESERVED = Number(process.env.KEY_RESERVED || 15); // 未有効の予約キーの数（2036〜2050）

const keyParts = SECRET_KEY.match(/^(.*?)(\d+)$/);
if (!keyParts) throw new Error("SECRET_KEY の末尾は数字にしてください（例：YUIME-ADMIN-2026）");
const KEY_START = Number(keyParts[2]);
const keyAt = (i) => keyParts[1] + String(KEY_START + i).padStart(keyParts[2].length, "0");

// ---------- 乱数（シード固定） ----------
let s = 20261214;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const weighted = (pairs) => {
  const t = pairs.reduce((n, p) => n + p[1], 0);
  let r = rnd() * t;
  for (const [v, w] of pairs) if ((r -= w) < 0) return v;
  return pairs[0][0];
};

// [漢字, ローマ字（メール用）, フリガナ]
const lastNames = [
  ["佐藤", "sato", "サトウ"], ["鈴木", "suzuki", "スズキ"], ["高橋", "takahashi", "タカハシ"], ["田中", "tanaka", "タナカ"],
  ["伊藤", "ito", "イトウ"], ["渡辺", "watanabe", "ワタナベ"], ["山本", "yamamoto", "ヤマモト"], ["中村", "nakamura", "ナカムラ"],
  ["小林", "kobayashi", "コバヤシ"], ["加藤", "kato", "カトウ"], ["吉田", "yoshida", "ヨシダ"], ["山田", "yamada", "ヤマダ"],
  ["佐々木", "sasaki", "ササキ"], ["山口", "yamaguchi", "ヤマグチ"], ["松本", "matsumoto", "マツモト"], ["井上", "inoue", "イノウエ"],
  ["木村", "kimura", "キムラ"], ["林", "hayashi", "ハヤシ"], ["斎藤", "saito", "サイトウ"], ["清水", "shimizu", "シミズ"],
  ["山崎", "yamazaki", "ヤマザキ"], ["森", "mori", "モリ"], ["池田", "ikeda", "イケダ"], ["橋本", "hashimoto", "ハシモト"],
  ["阿部", "abe", "アベ"], ["石川", "ishikawa", "イシカワ"], ["前田", "maeda", "マエダ"], ["藤田", "fujita", "フジタ"],
  ["小川", "ogawa", "オガワ"], ["岡田", "okada", "オカダ"], ["後藤", "goto", "ゴトウ"], ["長谷川", "hasegawa", "ハセガワ"],
  ["村上", "murakami", "ムラカミ"], ["近藤", "kondo", "コンドウ"], ["石井", "ishii", "イシイ"], ["上原", "uehara", "ウエハラ"],
  ["比嘉", "higa", "ヒガ"], ["金城", "kinjo", "キンジョウ"], ["大城", "oshiro", "オオシロ"], ["新垣", "arakaki", "アラカキ"],
];
// [漢字, ローマ字, フリガナ, 性別]
const firstNames = [
  ["翔太", "shota", "ショウタ", "男性"], ["大輔", "daisuke", "ダイスケ", "男性"], ["健太", "kenta", "ケンタ", "男性"],
  ["拓也", "takuya", "タクヤ", "男性"], ["直樹", "naoki", "ナオキ", "男性"], ["誠", "makoto", "マコト", "男性"],
  ["浩二", "koji", "コウジ", "男性"], ["隆", "takashi", "タカシ", "男性"], ["修", "osamu", "オサム", "男性"],
  ["勇気", "yuki", "ユウキ", "男性"], ["耕平", "kohei", "コウヘイ", "男性"], ["智也", "tomoya", "トモヤ", "男性"],
  ["和也", "kazuya", "カズヤ", "男性"], ["悠斗", "yuto", "ユウト", "男性"], ["蓮", "ren", "レン", "男性"],
  ["美咲", "misaki", "ミサキ", "女性"], ["陽子", "yoko", "ヨウコ", "女性"], ["恵", "megumi", "メグミ", "女性"],
  ["由美", "yumi", "ユミ", "女性"], ["真由美", "mayumi", "マユミ", "女性"], ["彩", "aya", "アヤ", "女性"],
  ["さくら", "sakura", "サクラ", "女性"], ["花子", "hanako", "ハナコ", "女性"], ["裕子", "yuko", "ユウコ", "女性"],
  ["千尋", "chihiro", "チヒロ", "女性"], ["杏子", "kyoko", "キョウコ", "女性"], ["明美", "akemi", "アケミ", "女性"],
  ["智子", "tomoko", "トモコ", "女性"], ["優子", "yuko", "ユウコ", "女性"], ["奈々", "nana", "ナナ", "女性"],
];
const prefectures = [
  ["北海道", 9], ["青森県", 3], ["岩手県", 3], ["宮城県", 3], ["秋田県", 3], ["山形県", 3], ["福島県", 3],
  ["茨城県", 4], ["栃木県", 3], ["群馬県", 3], ["埼玉県", 3], ["千葉県", 4], ["東京都", 6], ["神奈川県", 3],
  ["新潟県", 4], ["富山県", 2], ["石川県", 2], ["福井県", 2], ["山梨県", 2], ["長野県", 4], ["岐阜県", 2],
  ["静岡県", 4], ["愛知県", 4], ["三重県", 2], ["滋賀県", 2], ["京都府", 2], ["大阪府", 3], ["兵庫県", 3],
  ["奈良県", 1], ["和歌山県", 3], ["鳥取県", 1], ["島根県", 1], ["岡山県", 2], ["広島県", 2], ["山口県", 2],
  ["徳島県", 2], ["香川県", 2], ["愛媛県", 3], ["高知県", 3], ["福岡県", 3], ["佐賀県", 2], ["長崎県", 4],
  ["熊本県", 4], ["大分県", 2], ["宮崎県", 3], ["鹿児島県", 4], ["沖縄県", 6],
];
const industries = [["農業", 60], ["漁業", 22], ["林業", 10], ["その他", 8]];
const occupations = {
  農業: ["稲作", "野菜栽培", "果樹栽培", "畜産", "酪農", "花き栽培", "サトウキビ栽培", "茶栽培"],
  漁業: ["沿岸漁業", "沖合漁業", "養殖業", "定置網漁業", "水産加工"],
  林業: ["造林・育林", "素材生産", "特用林産物", "木材加工"],
  その他: ["農業法人職員", "JA職員", "自治体職員", "流通・小売", "学生", "就農希望者"],
};
const categories = ["お金", "ひと", "もの", "わざ", "売りかた", "地域"];
const domains = ["gmail.com", "yahoo.co.jp", "icloud.com", "outlook.jp", "docomo.ne.jp", "ezweb.ne.jp", "softbank.ne.jp", "nifty.com"];
const nickParts = ["米", "トマト", "みかん", "漁師", "牧場", "山", "海", "畑", "いちご", "茶", "きゅうり", "ぶどう", "マグロ", "牡蠣", "林業", "農家"];
const nickTail = ["太郎", "さん", "ファーム", "の人", "マン", "好き", "日記", "おやじ", "女子", "パパ", "ママ"];
const streets = ["中央", "本町", "栄町", "緑町", "旭町", "港町", "新町", "東町", "西町", "南町"];
const statuses = [["有効", 88], ["仮登録", 6], ["停止中", 3], ["退会", 3]];

const pad = (n, l = 2) => String(n).padStart(l, "0");
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// ---------- 伏せ字 ----------
const maskName = (last, first) => last[0] + "＊".repeat(last.length - 1) + "　" + "＊".repeat(first.length);
const maskEmail = (e) => {
  const [u, d] = e.split("@");
  const [host, ...tld] = d.split(".");
  return u.slice(0, 2) + "*".repeat(Math.max(3, u.length - 2)) + "@" + host[0] + "*".repeat(Math.max(3, host.length - 1)) + "." + tld.join(".");
};
const maskPhone = (p) => p.slice(0, 3) + "-****-**" + p.slice(-2);

// ---------- 暗号化 ----------
const enc = new TextEncoder();
const b64 = (u8) => Buffer.from(u8).toString("base64");
const salt = crypto.getRandomValues(new Uint8Array(16));
const dataKey = crypto.getRandomValues(new Uint8Array(32));
const aesKey = await crypto.subtle.importKey("raw", dataKey, "AES-GCM", false, ["encrypt"]);
// 連番の各シークレットキーでデータ鍵を包む
const wrapDataKey = async (secret) => {
  const base = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveKey"]);
  const wrapKey = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, wrapKey, dataKey));
  return b64(iv) + "." + b64(ct);
};
const wrappedKeys = await Promise.all(Array.from({ length: KEY_COUNT }, (_, i) => wrapDataKey(keyAt(i))));
const encrypt = async (obj) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, enc.encode(JSON.stringify(obj))));
  return b64(iv) + "." + b64(ct);
};

// 管理者パスワードのハッシュ（ID + パスワード）
const authSalt = crypto.getRandomValues(new Uint8Array(16));
const authBase = await crypto.subtle.importKey("raw", enc.encode(`${ADMIN_ID}:${ADMIN_PASSWORD}`), "PBKDF2", false, ["deriveBits"]);
const authHash = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: authSalt, iterations: ITER, hash: "SHA-256" }, authBase, 256));

// ---------- 海外会員のマスタ ----------
const d = (n) => Array.from({ length: n }, () => int(0, 9)).join("");
const L = () => "ABCDEFGHJKLMNPRSTUVWXY"[int(0, 21)];
// last: [表記, カナ, ローマ字(任意)]  first: [表記, カナ, 性別, ローマ字(任意)]
const countries = [
  { name: "アメリカ合衆国", code: "US", w: 16, cc: "+1", lang: "英語", familyFirst: false,
    cities: ["カリフォルニア州ロサンゼルス", "ニューヨーク州ニューヨーク", "ワシントン州シアトル", "ハワイ州ホノルル", "テキサス州ヒューストン"],
    last: [["Smith", "スミス"], ["Johnson", "ジョンソン"], ["Miller", "ミラー"], ["Davis", "デイビス"], ["Garcia", "ガルシア"], ["Wilson", "ウィルソン"]],
    first: [["James", "ジェームズ", "男性"], ["Michael", "マイケル", "男性"], ["David", "デイビッド", "男性"], ["Emily", "エミリー", "女性"], ["Sarah", "サラ", "女性"], ["Jessica", "ジェシカ", "女性"]],
    domains: ["gmail.com", "outlook.com", "yahoo.com"], phone: () => `${int(201, 989)}-${d(3)}-${d(4)}`, postal: () => d(5) },
  { name: "台湾", code: "TW", w: 14, cc: "+886", lang: "中国語（繁体字）", familyFirst: true,
    cities: ["台北市", "台中市", "高雄市", "台南市"],
    last: [["陳", "チェン", "chen"], ["林", "リン", "lin"], ["黃", "ホァン", "huang"], ["張", "チャン", "chang"], ["李", "リー", "lee"], ["王", "ワン", "wang"]],
    first: [["志明", "ジーミン", "男性", "chihming"], ["俊傑", "ジュンジエ", "男性", "chunchieh"], ["家豪", "ジアハオ", "男性", "chiahao"], ["淑芬", "シューフェン", "女性", "shufen"], ["怡君", "イージュン", "女性", "yichun"], ["雅婷", "ヤーティン", "女性", "yating"]],
    domains: ["gmail.com", "yahoo.com.tw", "hotmail.com"], phone: () => `9${d(2)}-${d(3)}-${d(3)}`, postal: () => d(3) },
  { name: "香港", code: "HK", w: 9, cc: "+852", lang: "中国語（繁体字）", familyFirst: true,
    cities: ["香港島", "九龍", "新界"],
    last: [["陳", "チャン", "chan"], ["李", "リー", "lee"], ["張", "チョン", "cheung"], ["黃", "ウォン", "wong"]],
    first: [["家明", "カーミン", "男性", "kaming"], ["志強", "チーキョン", "男性", "chikeung"], ["美玲", "メイリン", "女性", "meiling"], ["嘉欣", "カーヤン", "女性", "kayan"]],
    domains: ["gmail.com", "yahoo.com.hk", "netvigator.com"], phone: () => `${pick(["5", "6", "9"])}${d(3)} ${d(4)}`, postal: null },
  { name: "中国", code: "CN", w: 9, cc: "+86", lang: "中国語（簡体字）", familyFirst: true,
    cities: ["上海市", "北京市", "広州市", "深圳市", "大連市"],
    last: [["王", "ワン", "wang"], ["李", "リー", "li"], ["张", "チャン", "zhang"], ["刘", "リウ", "liu"], ["陈", "チェン", "chen"]],
    first: [["伟", "ウェイ", "男性", "wei"], ["强", "チャン", "男性", "qiang"], ["磊", "レイ", "男性", "lei"], ["芳", "ファン", "女性", "fang"], ["静", "ジン", "女性", "jing"], ["丽", "リー", "女性", "li"]],
    domains: ["qq.com", "163.com", "126.com"], phone: () => `1${int(30, 89)} ${d(4)} ${d(4)}`, postal: () => d(6) },
  { name: "韓国", code: "KR", w: 9, cc: "+82", lang: "韓国語", familyFirst: true,
    cities: ["ソウル特別市", "釜山広域市", "済州特別自治道", "仁川広域市"],
    last: [["김", "キム", "kim"], ["이", "イ", "lee"], ["박", "パク", "park"], ["최", "チェ", "choi"], ["정", "チョン", "jung"]],
    first: [["민준", "ミンジュン", "男性", "minjun"], ["서준", "ソジュン", "男性", "seojun"], ["도윤", "ドユン", "男性", "doyun"], ["서연", "ソヨン", "女性", "seoyeon"], ["지우", "ジウ", "女性", "jiwoo"], ["하은", "ハウン", "女性", "haeun"]],
    domains: ["naver.com", "daum.net", "gmail.com"], phone: () => `10-${d(4)}-${d(4)}`, postal: () => d(5) },
  { name: "シンガポール", code: "SG", w: 8, cc: "+65", lang: "英語", familyFirst: true,
    cities: ["シンガポール"],
    last: [["Tan", "タン"], ["Lim", "リム"], ["Lee", "リー"], ["Ng", "ン"], ["Wong", "ウォン"]],
    first: [["Wei Ming", "ウェイミン", "男性"], ["Jun Jie", "ジュンジエ", "男性"], ["Mei Ling", "メイリン", "女性"], ["Hui Min", "フイミン", "女性"]],
    domains: ["gmail.com", "singnet.com.sg", "hotmail.com"], phone: () => `${pick(["8", "9"])}${d(3)} ${d(4)}`, postal: () => d(6) },
  { name: "タイ", code: "TH", w: 7, cc: "+66", lang: "タイ語", familyFirst: false,
    cities: ["バンコク", "チェンマイ", "プーケット"],
    last: [["Suksawat", "スクサワット"], ["Srisuk", "シースック"], ["Wongsa", "ウォンサー"], ["Chaiyaporn", "チャイヤポーン"]],
    first: [["Somchai", "ソムチャイ", "男性"], ["Anan", "アナン", "男性"], ["Siriporn", "シリポーン", "女性"], ["Nattaya", "ナッタヤー", "女性"]],
    domains: ["gmail.com", "hotmail.com", "yahoo.co.th"], phone: () => `8${d(1)}-${d(3)}-${d(4)}`, postal: () => d(5) },
  { name: "ベトナム", code: "VN", w: 6, cc: "+84", lang: "ベトナム語", familyFirst: true,
    cities: ["ホーチミン市", "ハノイ", "ダナン"],
    last: [["Nguyễn", "グエン"], ["Trần", "チャン"], ["Lê", "レー"], ["Phạm", "ファム"]],
    first: [["Văn An", "ヴァン・アン", "男性"], ["Minh Đức", "ミン・ドゥック", "男性", "minhduc"], ["Thị Lan", "ティ・ラン", "女性"], ["Thu Hà", "トゥー・ハー", "女性"]],
    domains: ["gmail.com", "yahoo.com.vn"], phone: () => `9${d(1)} ${d(3)} ${d(4)}`, postal: () => d(6) },
  { name: "フィリピン", code: "PH", w: 5, cc: "+63", lang: "英語", familyFirst: false,
    cities: ["マニラ", "セブ", "ダバオ"],
    last: [["Santos", "サントス"], ["Reyes", "レイエス"], ["Cruz", "クルーズ"], ["Garcia", "ガルシア"]],
    first: [["Jose", "ホセ", "男性"], ["Mark", "マーク", "男性"], ["Maria", "マリア", "女性"], ["Angel", "エンジェル", "女性"]],
    domains: ["gmail.com", "yahoo.com"], phone: () => `9${d(2)} ${d(3)} ${d(4)}`, postal: () => d(4) },
  { name: "インドネシア", code: "ID", w: 4, cc: "+62", lang: "インドネシア語", familyFirst: false,
    cities: ["ジャカルタ", "バリ", "スラバヤ"],
    last: [["Santoso", "サントソ"], ["Wijaya", "ウィジャヤ"], ["Pratama", "プラタマ"], ["Saputra", "サプトラ"]],
    first: [["Budi", "ブディ", "男性"], ["Agus", "アグス", "男性"], ["Siti", "シティ", "女性"], ["Dewi", "デウィ", "女性"]],
    domains: ["gmail.com", "yahoo.co.id"], phone: () => `8${d(2)}-${d(4)}-${d(4)}`, postal: () => d(5) },
  { name: "オーストラリア", code: "AU", w: 5, cc: "+61", lang: "英語", familyFirst: false,
    cities: ["シドニー", "メルボルン", "ブリスベン"],
    last: [["Brown", "ブラウン"], ["Taylor", "テイラー"], ["Wilson", "ウィルソン"], ["Martin", "マーティン"]],
    first: [["Jack", "ジャック", "男性"], ["Oliver", "オリバー", "男性"], ["Charlotte", "シャーロット", "女性"], ["Olivia", "オリビア", "女性"]],
    domains: ["gmail.com", "bigpond.com", "outlook.com"], phone: () => `4${d(2)} ${d(3)} ${d(3)}`, postal: () => d(4) },
  { name: "イギリス", code: "GB", w: 3, cc: "+44", lang: "英語", familyFirst: false,
    cities: ["ロンドン", "マンチェスター", "エディンバラ"],
    last: [["Jones", "ジョーンズ"], ["Williams", "ウィリアムズ"], ["Evans", "エヴァンズ"], ["Clarke", "クラーク"]],
    first: [["Thomas", "トーマス", "男性"], ["Harry", "ハリー", "男性"], ["Emma", "エマ", "女性"], ["Sophie", "ソフィー", "女性"]],
    domains: ["gmail.com", "hotmail.co.uk", "btinternet.com"], phone: () => `7${d(3)} ${d(6)}`, postal: () => `${L()}${L()}${int(1, 20)} ${int(1, 9)}${L()}${L()}` },
  { name: "フランス", code: "FR", w: 2, cc: "+33", lang: "フランス語", familyFirst: false,
    cities: ["パリ", "リヨン", "ボルドー"],
    last: [["Martin", "マルタン"], ["Bernard", "ベルナール"], ["Dubois", "デュボワ"], ["Moreau", "モロー"]],
    first: [["Louis", "ルイ", "男性"], ["Hugo", "ユゴー", "男性"], ["Camille", "カミーユ", "女性"], ["Léa", "レア", "女性"]],
    domains: ["gmail.com", "orange.fr", "free.fr"], phone: () => `6 ${d(2)} ${d(2)} ${d(2)} ${d(2)}`, postal: () => d(5) },
  { name: "ドイツ", code: "DE", w: 2, cc: "+49", lang: "ドイツ語", familyFirst: false,
    cities: ["ベルリン", "ミュンヘン", "ハンブルク"],
    last: [["Müller", "ミュラー"], ["Schmidt", "シュミット"], ["Fischer", "フィッシャー"], ["Weber", "ヴェーバー"]],
    first: [["Lukas", "ルーカス", "男性"], ["Felix", "フェリックス", "男性"], ["Anna", "アンナ", "女性"], ["Lena", "レーナ", "女性"]],
    domains: ["gmail.com", "gmx.de", "web.de"], phone: () => `15${d(1)} ${d(8)}`, postal: () => d(5) },
  { name: "カナダ", code: "CA", w: 3, cc: "+1", lang: "英語", familyFirst: false,
    cities: ["ブリティッシュコロンビア州バンクーバー", "オンタリオ州トロント", "ケベック州モントリオール"],
    last: [["Tremblay", "トランブレ"], ["Roy", "ロイ"], ["Campbell", "キャンベル"], ["Lee", "リー"]],
    first: [["Liam", "リアム", "男性"], ["Noah", "ノア", "男性"], ["Chloe", "クロエ", "女性"], ["Ava", "エイヴァ", "女性"]],
    domains: ["gmail.com", "outlook.com", "shaw.ca"], phone: () => `${pick(["604", "416", "514"])}-${d(3)}-${d(4)}`, postal: () => `${L()}${int(1, 9)}${L()} ${int(1, 9)}${L()}${int(1, 9)}` },
];
const intlIndustries = [["農業", 40], ["漁業", 25], ["林業", 5], ["その他", 30]];
const intlOccupations = {
  農業: ["日本産青果の輸入", "果樹栽培", "農業経営", "和牛の輸入・販売"],
  漁業: ["水産物の輸入・卸", "養殖業", "水産加工"],
  林業: ["木材の輸入", "造林・育林"],
  その他: ["日本食レストラン経営", "小売バイヤー", "研究・教育", "商社勤務"],
};
const intlNicks = ["WagyuFan", "SakeBuyer", "TokyoFresh", "JapanFarmFan", "MatchaLover", "OceanCatch", "OrchardLife", "SushiChef", "FruitImport", "RiceField"];
const roman = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z]/g, "");
const maskWord = (w) => {
  const chars = [...w];
  const star = /[^\x00-\x7F]/.test(w) && !/[A-Za-z]/.test(w) ? "＊" : "*";
  return chars[0] + chars.slice(1).map((ch) => (ch === " " ? " " : star)).join("");
};
const hideAll = (w) => {
  const star = /[^\x00-\x7F]/.test(w) && !/[A-Za-z]/.test(w) ? "＊" : "*";
  return [...w].map((ch) => (ch === " " ? " " : star)).join("");
};
const maskIntlPhone = (p) => {
  const [cc, ...rest] = p.split(" ");
  const body = rest.join(" ");
  const digits = body.replace(/\D/g, "");
  let seen = 0;
  const masked = body.replace(/\d/g, (ch) => (++seen > digits.length - 2 ? ch : "*"));
  return `${cc} ${masked}`;
};

// ---------- 生成 ----------
const start = new Date("2020-04-01").getTime();
const end = new Date("2026-12-13").getTime();
const users = [];
const usedEmails = new Set();

for (let i = 0; i < COUNT; i++) {
  const [ln, lnR, lnK] = pick(lastNames);
  const [fn, fnR, fnK, gender] = pick(firstNames);
  const pref = weighted(prefectures);
  const industry = weighted(industries);
  const occupation = pick(occupations[industry]);
  const t = start + Math.pow(rnd(), 0.6) * (end - start);
  const reg = new Date(t);
  const last = new Date(Math.min(end, t + rnd() * (end - t)));

  let email;
  do {
    const sep = pick([".", "_", "", "-"]);
    const local = pick([`${fnR}${sep}${lnR}`, `${lnR}${sep}${fnR}`, `${fnR[0]}${sep}${lnR}`, `${lnR}${int(1, 99)}`]) + (rnd() < 0.4 ? int(10, 999) : "");
    email = `${local}@${pick(domains)}`;
  } while (usedEmails.has(email));
  usedEmails.add(email);

  const phone = `${pick(["090", "080", "070"])}-${pad(int(0, 9999), 4)}-${pad(int(0, 9999), 4)}`;
  const status = weighted(statuses);
  const interests = categories.filter(() => rnd() < 0.35);
  if (!interests.length) interests.push(pick(categories));

  const details = {
    fullName: `${ln}　${fn}`,
    fullNameKana: `${lnK}　${fnK}`,
    email,
    phone,
    birthDate: fmtDate(new Date(int(1950, 2004), int(0, 11), int(1, 28))),
    gender,
    address: `${pref}${pick(streets)}${int(1, 9)}-${int(1, 30)}-${int(1, 20)}`,
    postalCode: `${pad(int(0, 999), 3)}-${pad(int(0, 9999), 4)}`,
    farmName: rnd() < 0.55 ? `${ln}${pick(["農園", "ファーム", "水産", "牧場", "林業", "果樹園"])}` : null,
  };

  users.push({
    id: `YU${pad(i + 1, 6)}`,
    nickname: pick(nickParts) + pick(nickTail) + (rnd() < 0.5 ? int(1, 99) : ""),
    nameMasked: maskName(ln, fn),
    emailMasked: maskEmail(email),
    phoneMasked: maskPhone(phone),
    region: "国内",
    country: "日本",
    countryCode: "JP",
    prefecture: pref,
    area: pref,
    language: "日本語",
    industry,
    occupation,
    interests,
    status,
    newsletter: rnd() < 0.72,
    favorites: Math.floor(Math.pow(rnd(), 2) * 60),
    consultations: rnd() < 0.3 ? int(1, 8) : 0,
    eventEntries: rnd() < 0.18 ? int(1, 5) : 0,
    registeredAt: fmtDate(reg),
    lastLoginAt: fmtDate(last),
    secure: await encrypt(details),
  });
}

// ---------- 海外会員 ----------
const intlStart = new Date("2022-04-01").getTime();
for (let i = 0; i < INTL_COUNT; i++) {
  const c = weighted(countries.map((x) => [x, x.w]));
  const [ln, lnK, lnR] = pick(c.last);
  const [fn, fnK, gender, fnR] = pick(c.first);
  const lr = roman(lnR || ln), fr = roman(fnR || fn);
  const industry = weighted(intlIndustries);
  const occupation = pick(intlOccupations[industry]);
  const t = intlStart + Math.pow(rnd(), 0.7) * (end - intlStart);
  const reg = new Date(t);
  const last = new Date(Math.min(end, t + rnd() * (end - t)));

  let email;
  do {
    const sep = pick([".", "_", ""]);
    const local = pick([`${fr}${sep}${lr}`, `${lr}${sep}${fr}`, `${fr}${int(1, 99)}`, `${fr[0]}${sep}${lr}`]) + (rnd() < 0.3 ? int(10, 999) : "");
    email = `${local}@${pick(c.domains)}`;
  } while (usedEmails.has(email));
  usedEmails.add(email);

  const phone = `${c.cc} ${c.phone()}`;
  const city = pick(c.cities);
  const interests = categories.filter(() => rnd() < 0.3);
  if (!interests.length) interests.push(pick(["売りかた", "もの", "わざ"]));

  const details = {
    fullName: c.familyFirst ? `${ln} ${fn}` : `${fn} ${ln}`,
    fullNameKana: c.familyFirst ? `${lnK}・${fnK}` : `${fnK}・${lnK}`,
    email,
    phone,
    birthDate: fmtDate(new Date(int(1955, 2003), int(0, 11), int(1, 28))),
    gender,
    address: `${c.name} ${city}`,
    postalCode: c.postal ? c.postal() : null,
    farmName: rnd() < 0.45 ? `${pick(c.last)[0]} ${pick(["Farm", "Trading", "Foods", "Seafood", "Orchard", "Co., Ltd."])}` : null,
  };

  users.push({
    id: `YU${pad(COUNT + i + 1, 6)}`,
    nickname: pick(intlNicks) + (rnd() < 0.6 ? int(1, 99) : ""),
    // 名（下の名前）は全て伏せる。姓は先頭1文字のみ表示
    nameMasked: c.familyFirst ? `${maskWord(ln)} ${hideAll(fn)}` : `${hideAll(fn)} ${maskWord(ln)}`,
    emailMasked: maskEmail(email),
    phoneMasked: maskIntlPhone(phone),
    region: "海外",
    country: c.name,
    countryCode: c.code,
    prefecture: null,
    area: c.name,
    language: c.lang,
    industry,
    occupation,
    interests,
    status: weighted(statuses),
    newsletter: rnd() < 0.6,
    favorites: Math.floor(Math.pow(rnd(), 2) * 40),
    consultations: rnd() < 0.22 ? int(1, 5) : 0,
    eventEntries: rnd() < 0.1 ? int(1, 3) : 0,
    registeredAt: fmtDate(reg),
    lastLoginAt: fmtDate(last),
    secure: await encrypt(details),
  });
}

users.sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));

const out = {
  generatedAt: new Date().toISOString(),
  kdf: { salt: b64(salt), iterations: ITER, keyPrefix: keyParts[1], keyStart: KEY_START, keyEnd: KEY_START + KEY_COUNT + KEY_RESERVED - 1, keys: wrappedKeys },
  auth: { salt: b64(authSalt), hash: b64(authHash), iterations: ITER, name: ADMIN_NAME, phoneMasked: ADMIN_PHONE.replace(/^(\d{3})-\d{4}-\d{2}(\d{2})$/, "$1-****-**$2") },
  users,
};
writeFileSync(new URL("../src/data/members.json", import.meta.url), JSON.stringify(out));
console.log(`${users.length}件の会員データを src/data/members.json に書き出しました`);
