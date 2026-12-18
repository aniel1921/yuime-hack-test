// 閲覧中のブラウザ・OS・端末の情報を取得する
function parseBrowser(ua) {
  const rules = [
    [/Edg\/([\d.]+)/, "Microsoft Edge"],
    [/OPR\/([\d.]+)/, "Opera"],
    [/SamsungBrowser\/([\d.]+)/, "Samsung Internet"],
    [/Line\/([\d.]+)/, "LINE"],
    [/Firefox\/([\d.]+)/, "Firefox"],
    [/FxiOS\/([\d.]+)/, "Firefox"],
    [/CriOS\/([\d.]+)/, "Google Chrome"],
    [/Chrome\/([\d.]+)/, "Google Chrome"],
    [/Version\/([\d.]+).*Safari/, "Safari"],
  ];
  for (const [re, name] of rules) {
    const m = ua.match(re);
    if (m) return { name, version: m[1].split(".")[0] };
  }
  return { name: "不明なブラウザ", version: "" };
}

function parseOS(ua) {
  if (/Windows NT 10/.test(ua)) return "Windows 10";
  if (/Windows NT/.test(ua)) return "Windows";
  if (/iPhone|iPad|iPod/.test(ua)) {
    const v = ua.match(/OS (\d+)[_\d]*/);
    return `iOS${v ? " " + v[1] : ""}`;
  }
  if (/Android/.test(ua)) {
    const v = ua.match(/Android ([\d.]+)/);
    return `Android${v ? " " + v[1].split(".")[0] : ""}`;
  }
  if (/Mac OS X/.test(ua)) return "macOS";
  if (/CrOS/.test(ua)) return "ChromeOS";
  if (/Linux/.test(ua)) return "Linux";
  return "不明なOS";
}

function parseDevice(ua) {
  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) return "タブレット";
  if (/Mobi|iPhone|Android/.test(ua)) return "スマートフォン";
  return "パソコン";
}

let cached = null;

export function getBrowserInfo() {
  if (cached) return cached;
  const ua = navigator.userAgent;
  const b = parseBrowser(ua);
  cached = {
    browser: b.name,
    browserVersion: b.version,
    os: parseOS(ua),
    device: parseDevice(ua),
    screen: `${screen.width}×${screen.height}`,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    userAgent: ua,
  };
  return cached;
}

// Windows 11 は UA では判別できないため、対応ブラウザでは詳細情報から補正する
export async function refineBrowserInfo() {
  const info = getBrowserInfo();
  try {
    const data = await navigator.userAgentData?.getHighEntropyValues?.(["platformVersion"]);
    if (data && info.os === "Windows 10" && Number(String(data.platformVersion).split(".")[0]) >= 13) {
      info.os = "Windows 11";
    }
  } catch {
    /* 非対応ブラウザでは何もしない */
  }
  return info;
}
