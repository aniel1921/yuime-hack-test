import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { FormError, Modal, SecretInput } from "./ui";
import { LOCK_SECONDS, MAX_FAILS, RESEND_SECONDS, createLimiter, decryptMember, deriveKey } from "../lib/security";

const limiter = createLimiter();

export default function KeyModal({ member, onClose, onResult }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);
  const [resent, setResent] = useState(false);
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
      const details = await decryptMember(member, await deriveKey(key));
      limiter.reset();
      onResult(member, details);
    } catch {
      onResult(member, null);
      const r = limiter.fail();
      setError(r.locked
        ? `シークレットキーの入力を${MAX_FAILS}回誤ったため、${LOCK_SECONDS}秒間入力を制限します。`
        : `シークレットキーが正しくありません。（残り${r.left}回）`);
      const box = boxRef.current;
      if (box) { box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); }
      inputRef.current?.select();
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
          <Icon name="smartphone" />
          <div>
            <b>{resent ? "シークレットキーを再送信しました" : "シークレットキーを送信しました"}</b>
            <p>ご登録の携帯電話にSMSでお送りしました。届いたキーを入力してください。</p>
          </div>
        </div>
        <form onSubmit={submit} autoComplete="off">
          <SecretInput value={key} onChange={setKey} placeholder="シークレットキーを入力" inputRef={inputRef} />
          <FormError>{error}</FormError>
          <p className="resend">
            SMSが届かない場合は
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
