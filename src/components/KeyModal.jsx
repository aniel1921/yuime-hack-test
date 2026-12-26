import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { FormError, Modal, SecretInput } from "./ui";
import { LOCK_SECONDS, MAX_FAILS, MEMBERS_PER_KEY, RESEND_SECONDS, createLimiter, unlockMember } from "../lib/security";

const limiter = createLimiter();

export default function KeyModal({ member, onClose, onResult }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);
  const [resent, setResent] = useState(false);
  const [reissued, setReissued] = useState(false); // 使用済みキーの入力後、新しいキーをメールで案内
  const inputRef = useRef(null);
  const boxRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  // 再送信までのカウントダウン
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const resend = () => {
    setResent(true);
    setResendIn(RESEND_SECONDS);
    setError("");
    inputRef.current?.focus();
  };

  async function submit(e) {
    e.preventDefault();
    const wait = limiter.remainingLock();
    if (wait) { setError(`入力の誤りが続いたため、一時的に入力を制限しています。${wait}秒後に再度お試しください。`); return; }
    if (!key) { setError("シークレットキーを入力してください。"); return; }
    setBusy(true);
    try {
      const res = await unlockMember(member, key.trim());
      if (res.status === "ok") {
        limiter.reset();
        onResult(member, res.details, "view");
        return;
      }
      if (res.status === "daily" || res.status === "total") {
        onResult(member, null, "view_limited", res.status);
        return;
      }
      if (res.status === "used") {
        onResult(member, null, "view_reused");
        setReissued(true);
        setResent(false);
        setResendIn(RESEND_SECONDS);
        setKey("");
        setError(`このシークレットキーは閲覧できる会員数（${MEMBERS_PER_KEY}名）の上限に達したため、ご利用いただけません。`);
        inputRef.current?.focus();
        return;
      }
      onResult(member, null, "view_failed");
      if (res.status === "inactive") { setError("このシークレットキーはまだ有効になっていません。ご利用には追加の権限が必要です。"); return; }
      if (res.status === "other") { setError("この会員には、前回の閲覧時に使用したシークレットキーを入力してください。"); return; }
      const r = limiter.fail();
      setError(r.locked
        ? `シークレットキーの入力を${MAX_FAILS}回誤ったため、${LOCK_SECONDS}秒間入力を制限します。`
        : `シークレットキーが正しくありません。（残り${r.left}回）`);
      const box = boxRef.current;
      if (box) { box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); }
      inputRef.current?.select();
    } catch (err) {
      console.error(err);
      setError("個人情報を表示できませんでした。時間をおいて再度お試しください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} narrow labelledBy="keyTitle">
      <div ref={boxRef}>
        <div className="modal-icon"><Icon name="key" /></div>
        <h2 id="keyTitle">シークレットキーの入力</h2>
        <p className="modal-text">
          「<b>{member.nickname}</b>」さん（{member.id}）の個人情報を表示するには、シークレットキーを入力してください。
        </p>
        <div className="sent-box" role="status">
          <Icon name={reissued ? "mail" : "smartphone"} />
          <div>
            <b>{reissued ? "新しいシークレットキー" : "シークレットキー"}を{resent ? "再送信" : "送信"}しました</b>
            <p>{reissued ? "ご登録のメールアドレスに" : "ご登録の携帯電話にSMSで"}お送りしました。届いたキーを入力してください。</p>
            <p>1つのキーで閲覧できる会員は{MEMBERS_PER_KEY}名までです。</p>
          </div>
        </div>
        <form onSubmit={submit} autoComplete="off">
          <SecretInput value={key} onChange={setKey} placeholder="シークレットキーを入力" inputRef={inputRef} />
          <FormError>{error}</FormError>
          <p className="resend">
            {reissued ? "メール" : "SMS"}が届かない場合は
            {resendIn > 0
              ? <span className="num">{resendIn}秒後に再送信できます</span>
              : <button type="button" onClick={resend}>再送信する</button>}
          </p>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>キャンセル</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "確認中…" : "表示する"}</button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
