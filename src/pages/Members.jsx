import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";
import MemberTable from "../components/MemberTable";
import { Select } from "../components/ui";
import { CATS, COUNTRY_ORDER, INDUSTRIES, PREF_ORDER, REGIONS, STATUSES, USERS, countBy, fmt } from "../lib/data";
import { KEYS, load, save } from "../lib/storage";

// 絞り込み条件は再読み込み後も引き継ぐ
const DEFAULTS = { q: "", region: "", area: "", industry: "", status: "", sort: { key: "registeredAt", dir: -1 }, per: 20 };
const saved = { ...DEFAULTS, ...load(KEYS.filters, {}) };

function pageList(page, pages) {
  const out = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - page) <= 1) out.push(p);
    else if (out[out.length - 1] !== "…") out.push("…");
  }
  return out;
}

// 地域の選択肢（国内＝都道府県、海外＝国・地域）
function AreaSelect({ region, value, onChange }) {
  const groups = [
    ["国内（都道府県）", region !== "海外" ? PREF_ORDER : []],
    ["海外（国・地域）", region !== "国内" ? COUNTRY_ORDER : []],
  ].filter(([, list]) => list.length);
  return (
    <label className="select">
      <select className={value ? "on" : ""} value={value} onChange={(e) => onChange(e.target.value)} aria-label="地域">
        <option value="">地域：すべて</option>
        {groups.map(([label, list]) => (
          <optgroup key={label} label={label}>
            {list.map((v) => <option key={v} value={v}>{v}</option>)}
          </optgroup>
        ))}
      </select>
      <Icon name="chevD" />
    </label>
  );
}

export default function Members() {
  const [params] = useSearchParams();
  const cat = params.get("cat") || "";
  const [q, setQ] = useState(saved.q);
  const [region, setRegion] = useState(params.get("region") || saved.region);
  const [area, setArea] = useState(saved.area);
  const [industry, setIndustry] = useState(saved.industry);
  const [status, setStatus] = useState(saved.status);
  const [sort, setSort] = useState(saved.sort);
  const [per, setPer] = useState(saved.per);
  const [page, setPage] = useState(1);
  const query = useDeferredValue(q);

  useEffect(() => {
    Object.assign(saved, { q, region, area, industry, status, sort, per });
    save(KEYS.filters, saved);
  }, [q, region, area, industry, status, sort, per]);
  useEffect(() => { setPage(1); }, [query, region, area, industry, status, cat, per]);

  const changeRegion = (r) => {
    setRegion(r);
    if (r === "国内" && COUNTRY_ORDER.includes(area)) setArea("");
    if (r === "海外" && PREF_ORDER.includes(area)) setArea("");
  };

  // カテゴリー以外の条件で絞り込み（タブの件数に使用）
  const base = useMemo(() => {
    const k = query.trim().toLowerCase();
    return USERS.filter((u) =>
      (!region || u.region === region) &&
      (!area || u.area === area) &&
      (!industry || u.industry === industry) &&
      (!status || u.status === status) &&
      (!k || u.id.toLowerCase().includes(k) || u.nickname.toLowerCase().includes(k) || u.area.includes(k) || u.occupation.includes(k)));
  }, [query, region, area, industry, status]);

  const catCount = useMemo(() => countBy(base, (u) => u.interests), [base]);

  const list = useMemo(() => {
    const l = cat ? base.filter((u) => u.interests.includes(cat)) : base.slice();
    const { key, dir } = sort;
    return l.sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * dir);
  }, [base, cat, sort]);

  const pages = Math.max(1, Math.ceil(list.length / per));
  const current = Math.min(page, pages);
  const from = (current - 1) * per;
  const rows = list.slice(from, from + per);
  const filtered = q || region || area || industry || status || cat;

  const onSort = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : key === "registeredAt" ? -1 : 1 }));
  const go = (p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const reset = () => { setQ(""); setRegion(""); setArea(""); setIndustry(""); setStatus(""); };

  return (
    <>
      <div className="page-head">
        <div><h1>会員管理</h1><p>国内・海外の登録会員を確認できます。会員を選ぶと詳細が表示されます。</p></div>
      </div>

      <div className="notice">
        <Icon name="lock" />
        <div>氏名・メールアドレス・電話番号は一部を伏せて表示しています。詳細の閲覧にはシークレットキーが必要です。閲覧した内容はブラウザログに記録されます。</div>
      </div>

      <nav className="tabs">
        {[["", "すべて", base.length], ...CATS.map((c) => [c, c, catCount.get(c) || 0])].map(([v, label, n]) => (
          <Link key={label} to={v ? `/members?cat=${encodeURIComponent(v)}` : "/members"} className={cat === v ? "active" : ""}>
            {label}<em className="num">{fmt(n)}</em>
          </Link>
        ))}
      </nav>

      <div className="toolbar">
        <label className="input-icon">
          <Icon name="search" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="会員ID・表示名・地域・職種で検索" />
        </label>
        <Select value={region} onChange={changeRegion} options={REGIONS} allLabel="国内・海外：すべて" />
        <AreaSelect region={region} value={area} onChange={setArea} />
        <Select value={industry} onChange={setIndustry} options={INDUSTRIES} allLabel="業種：すべて" />
        <Select value={status} onChange={setStatus} options={STATUSES} allLabel="状態：すべて" />
        {filtered && (
          cat
            ? <Link className="reset" to="/members" onClick={reset}><Icon name="rotate" />条件をリセット</Link>
            : <button className="reset" onClick={reset}><Icon name="rotate" />条件をリセット</button>
        )}
      </div>

      <div className="panel">
        <MemberTable rows={rows} sort={sort} onSort={onSort} />
        {list.length > 0 && (
          <div className="pager">
            <div className="pager-left">
              <span className="num">{fmt(list.length)}件中 {fmt(from + 1)}〜{fmt(from + rows.length)}件を表示</span>
              <Select value={String(per)} onChange={(v) => setPer(Number(v))} options={[["20", "20件"], ["50", "50件"], ["100", "100件"]]} allLabel="表示件数" plain />
            </div>
            <div className="pages">
              <button disabled={current === 1} onClick={() => go(current - 1)} aria-label="前へ"><Icon name="chevL" /></button>
              {pageList(current, pages).map((p, i) =>
                p === "…"
                  ? <button key={`e${i}`} disabled>…</button>
                  : <button key={p} className={`num ${p === current ? "on" : ""}`} onClick={() => go(p)}>{p}</button>
              )}
              <button disabled={current === pages} onClick={() => go(current + 1)} aria-label="次へ"><Icon name="chevR" /></button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
