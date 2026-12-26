import { useMemo, useState } from "react";
import Icon from "../components/Icon";
import { Empty, MemberCell, Modal } from "../components/ui";
import { useApp } from "../context";
import { LOG_TYPES, MAX_LOGS } from "../lib/activity";
import { getBrowserInfo } from "../lib/browser";
import { fmt } from "../lib/data";

const FILTERS = [
  ["all", "すべて", () => true],
  ["auth", "ログイン・ログアウト", (l) => l.type.startsWith("login") || l.type === "logout"],
  ["view", "個人情報の閲覧", (l) => l.type.startsWith("view")],
  ["failed", "失敗のみ", (l) => !LOG_TYPES[l.type]?.ok],
];
const PER = 20;
const DEVICE_ICON = { パソコン: "monitor", スマートフォン: "smartphone", タブレット: "tablet" };

const fmtTime = (iso) => {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

function Target({ log }) {
  if (log.member) return <MemberCell member={log.member} />;
  return (
    <div className="member">
      <span className="avatar sm" style={{ background: "var(--ink-2)" }}>管</span>
      <div><b>管理者ID：{log.adminId || "—"}</b><small>管理画面</small></div>
    </div>
  );
}

export default function Logs() {
  const { logs, resetLogs } = useApp();
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [confirming, setConfirming] = useState(false);
  const env = getBrowserInfo();

  const counts = useMemo(() => Object.fromEntries(FILTERS.map(([k, , fn]) => [k, logs.filter(fn).length])), [logs]);
  const list = useMemo(() => logs.filter(FILTERS.find(([k]) => k === filter)[2]), [logs, filter]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const current = Math.min(page, pages);
  const rows = list.slice((current - 1) * PER, current * PER);
  const views = logs.filter((l) => l.type === "view").length;
  const logins = logs.filter((l) => l.type === "login").length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>ブラウザログ</h1>
          <p>ログインや個人情報の閲覧などの操作履歴を、利用ブラウザ・端末の情報とともに記録しています。</p>
        </div>
        <button className="btn btn-ghost" onClick={() => setConfirming(true)} disabled={!logs.length}>
          <Icon name="trash" />ログを削除
        </button>
      </div>

      <section className="stats">
        <div className="stat">
          <div className="stat-label"><Icon name="shield" />記録件数</div>
          <div className="stat-value num">{fmt(logs.length)}<small>件</small></div>
          <div className="stat-foot"><span>最新{fmt(MAX_LOGS)}件まで表示</span></div>
        </div>
        <div className="stat">
          <div className="stat-label"><Icon name="login" />ログイン</div>
          <div className="stat-value num">{fmt(logins)}<small>回</small></div>
          <div className="stat-foot"><span>失敗 <b className="num">{fmt(logs.filter((l) => l.type === "login_failed").length)}</b>回</span></div>
        </div>
        <div className="stat">
          <div className="stat-label"><Icon name="eye" />個人情報の閲覧</div>
          <div className="stat-value num">{fmt(views)}<small>回</small></div>
          <div className="stat-foot"><span>キー誤り <b className="num">{fmt(logs.filter((l) => l.type === "view_failed" || l.type === "view_reused").length)}</b>回</span></div>
        </div>
        <div className="stat">
          <div className="stat-label"><Icon name="clock" />最終操作</div>
          <div className="stat-value num" style={{ fontSize: 22 }}>{logs[0] ? fmtTime(logs[0].at).slice(5, 16) : "—"}</div>
          <div className="stat-foot"><span>{logs[0] ? (LOG_TYPES[logs[0].type]?.label || logs[0].type) : "まだ操作の記録はありません"}</span></div>
        </div>
      </section>

      <div className="panel env">
        <div className="panel-head"><div><h3>ご利用中の端末</h3><p>操作時には、この情報がログに記録されます</p></div></div>
        <div className="env-grid">
          <div><small><Icon name="globe" />ブラウザ</small><b>{env.browser} {env.browserVersion}</b></div>
          <div><small><Icon name={DEVICE_ICON[env.device] || "monitor"} />OS・端末</small><b>{env.os}／{env.device}</b></div>
          <div><small><Icon name="monitor" />画面サイズ</small><b className="num">{env.screen}</b></div>
          <div><small><Icon name="clock" />言語・タイムゾーン</small><b>{env.language}／{env.timezone}</b></div>
        </div>
      </div>

      <nav className="tabs">
        {FILTERS.map(([k, label]) => (
          <a key={k} href="#/logs" className={filter === k ? "active" : ""} onClick={(e) => { e.preventDefault(); setFilter(k); setPage(1); }}>
            {label}<em className="num">{fmt(counts[k])}</em>
          </a>
        ))}
      </nav>

      <div className="panel">
        {rows.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>日時</th><th>操作</th><th>対象</th><th>ブラウザ</th><th>OS</th><th>端末</th><th>画面サイズ</th><th>結果</th></tr>
                </thead>
                <tbody>
                  {rows.map((l) => {
                    const t = LOG_TYPES[l.type] || { label: l.type, icon: "info", ok: true };
                    const b = l.browser || {};
                    return (
                      <tr key={l.id} style={{ cursor: "default" }} title={b.userAgent}>
                        <td className="num">{fmtTime(l.at)}</td>
                        <td><span className="op"><Icon name={t.icon} />{t.label}</span></td>
                        <td><Target log={l} /></td>
                        <td>{b.browser} <span className="muted num">{b.browserVersion}</span></td>
                        <td>{b.os}</td>
                        <td><span className="op"><Icon name={DEVICE_ICON[b.device] || "monitor"} />{b.device}</span></td>
                        <td className="num muted">{b.screen}</td>
                        <td>
                          <span className={`result ${t.ok ? "ok" : "ng"}`}>
                            <Icon name={t.ok ? "check" : "xCircle"} />{t.ok ? "成功" : "失敗"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="pager">
              <div className="pager-left"><span className="num">{fmt(list.length)}件中 {fmt((current - 1) * PER + 1)}〜{fmt((current - 1) * PER + rows.length)}件を表示</span></div>
              <div className="pages">
                <button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="前へ"><Icon name="chevL" /></button>
                <button className="num on">{current}</button>
                <button disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="次へ"><Icon name="chevR" /></button>
              </div>
            </div>
          </>
        ) : (
          <Empty icon="shield" title="ログはありません">ログインや個人情報の閲覧を行うと、ここに表示されます。</Empty>
        )}
      </div>

      {confirming && (
        <Modal onClose={() => setConfirming(false)} narrow labelledBy="clearTitle">
          <div className="modal-icon"><Icon name="trash" /></div>
          <h2 id="clearTitle">ログを削除しますか？</h2>
          <p className="modal-text">{fmt(logs.length)}件のログをすべて削除します。削除したログは元に戻せません。</p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirming(false)}>キャンセル</button>
            <button className="btn btn-primary" onClick={() => { resetLogs(); setConfirming(false); }}>削除する</button>
          </div>
        </Modal>
      )}
    </>
  );
}
