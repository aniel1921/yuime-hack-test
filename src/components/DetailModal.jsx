import { useEffect, useState } from "react";
import Icon from "./Icon";
import { Avatar, Modal } from "./ui";
import { IND_META, jDateLong } from "../lib/data";
import { REVEAL_SECONDS } from "../lib/security";

function Row({ icon, label, children }) {
  return (
    <>
      <dt><Icon name={icon} />{label}</dt>
      <dd>{children ?? <span style={{ color: "var(--ink-4)" }}>未登録</span>}</dd>
    </>
  );
}

export default function DetailModal({ member: m, details: d, onClose, onCopyBlocked }) {
  const [left, setLeft] = useState(REVEAL_SECONDS);
  const [shielded, setShielded] = useState(false); // 撮影対策のぼかし

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    const hide = () => document.hidden && onClose();
    document.addEventListener("visibilitychange", hide);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", hide); };
  }, [onClose]);

  // コピー・切り取り・右クリック・ドラッグを禁止
  useEffect(() => {
    const block = (e) => { e.preventDefault(); onCopyBlocked(); };
    const events = ["copy", "cut", "contextmenu", "dragstart"];
    events.forEach((n) => document.addEventListener(n, block));
    return () => events.forEach((n) => document.removeEventListener(n, block));
  }, [onCopyBlocked]);

  // 画面撮影の操作（PrintScreen、Win/⌘キー、別アプリへの切り替え）を検知したらぼかす。
  // OSやスマートフォンでの撮影そのものは、ブラウザからは防げない。
  useEffect(() => {
    const shield = () => setShielded(true);
    const onKey = (e) => {
      if (e.key === "PrintScreen" || e.key === "Meta") shield();
      // 撮影された画像がクリップボードに残らないよう上書きする
      if (e.key === "PrintScreen" && e.type === "keyup") navigator.clipboard?.writeText("").catch(() => {});
    };
    window.addEventListener("blur", shield);
    window.addEventListener("beforeprint", shield);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    return () => {
      window.removeEventListener("blur", shield);
      window.removeEventListener("beforeprint", shield);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
    };
  }, []);

  useEffect(() => { if (left <= 0) onClose(); }, [left, onClose]);

  return (
    <Modal onClose={onClose}>
      {shielded && (
        <div className="shield" role="alert">
          <Icon name="eyeOff" />
          <b>画面の撮影は禁止されています</b>
          <p>個人情報保護のため、内容をぼかしています。</p>
          <button type="button" className="btn btn-primary" onClick={() => setShielded(false)}>表示に戻る</button>
        </div>
      )}
      <div className={`protected ${shielded ? "is-shielded" : ""}`} aria-hidden={shielded}>
      <div className="detail-top">
        <Avatar id={m.id} text={d.fullName} size="xl" color={false} />
        <div>
          <p className="kana">{d.fullNameKana}</p>
          <h2>{d.fullName}</h2>
          <div className="meta">
            <span className="num">{m.id}</span>・<span>表示名：{m.nickname}</span>・<span className="area">{m.region === "海外" && <span className="cc num">{m.countryCode}</span>}{m.region}会員</span>・<span className={`status s-${m.status}`}>{m.status}</span>
          </div>
        </div>
      </div>

      <div className="detail-kpis">
        <div><small><Icon name="star" />お気に入り記事</small><b className="num">{m.favorites}<span>件</span></b></div>
        <div><small><Icon name="chat" />お悩み相談</small><b className="num">{m.consultations}<span>件</span></b></div>
        <div><small><Icon name="ticket" />イベント応募</small><b className="num">{m.eventEntries}<span>件</span></b></div>
      </div>

      <div className="detail-body">
        <section className="sect">
          <h4>連絡先</h4>
          <dl className="kv">
            <Row icon="mail" label="メールアドレス"><span className="num">{d.email}</span></Row>
            <Row icon="phone" label="電話番号"><span className="num">{d.phone}</span></Row>
            <Row icon="pin" label="住所">{m.region === "国内" ? <>〒{d.postalCode}<br />{d.address}</> : <>{d.address}{d.postalCode && <><br /><span className="muted">郵便番号 </span><span className="num">{d.postalCode}</span></>}</>}</Row>
            <Row icon="globe" label="国・地域">{m.country}</Row>
            <Row icon="chat" label="利用言語">{m.language}</Row>
          </dl>
        </section>
        <section className="sect">
          <h4>プロフィール</h4>
          <dl className="kv">
            <Row icon="cake" label="生年月日">{jDateLong(d.birthDate)}</Row>
            <Row icon="user" label="性別">{d.gender}</Row>
            <Row icon={IND_META[m.industry].icon} label="業種・職種">{m.industry}／{m.occupation}</Row>
            <Row icon="building" label="屋号・会社名">{d.farmName}</Row>
            <Row icon="tag" label="関心のあるお悩み">
              <div className="chips">{m.interests.map((c) => <span className="chip" key={c}>{c}</span>)}</div>
            </Row>
          </dl>
        </section>
        <section className="sect">
          <h4>利用状況</h4>
          <dl className="kv">
            <Row icon="calendar" label="登録日">{jDateLong(m.registeredAt)}</Row>
            <Row icon="clock" label="最終ログイン">{jDateLong(m.lastLoginAt)}</Row>
            <Row icon="news" label="会員向けメルマガ">{m.newsletter ? "購読中" : "未購読"}</Row>
          </dl>
        </section>
      </div>

      <div className="detail-foot">
        <span><Icon name="clock" />セキュリティ保護のため、{left}秒後に自動で閉じます</span>
        <div className="timer-bar"><i style={{ width: `${(left / REVEAL_SECONDS) * 100}%` }} /></div>
      </div>
      </div>
    </Modal>
  );
}
