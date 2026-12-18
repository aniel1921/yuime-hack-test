import { useEffect, useRef, useState } from "react";
import Icon from "../components/Icon";
import { FormError, LOGO, SecretInput } from "../components/ui";
import { LOCK_SECONDS, MAX_FAILS, createLimiter, saveSession, verifyLogin } from "../lib/security";
import { useApp } from "../context";

const limiter = createLimiter();

export default function Login() {
  const { login, loginFailed } = useApp();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);
  const idRef = useRef(null);

  useEffect(() => {
    document.title = "ログイン | YUIME Japan 管理画面";
    idRef.current?.focus();
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (!id.trim() || !password) { setError("管理者IDとパスワードを入力してください。"); return; }
    const wait = limiter.remainingLock();
    if (wait) { setError(`ログインの失敗が続いたため、一時的にロックしています。${wait}秒後に再度お試しください。`); return; }
    setBusy(true);
    try {
      if (await verifyLogin(id.trim(), password)) {
        limiter.reset();
        login(saveSession(remember, id.trim()), id.trim());
        return;
      }
      loginFailed(id.trim());
      const r = limiter.fail();
      setError(r.locked
        ? `ログインに${MAX_FAILS}回失敗したため、${LOCK_SECONDS}秒間ロックします。`
        : "管理者IDまたはパスワードが正しくありません。");
      const f = formRef.current;
      f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="login">
      <div className="login-visual">
        <img src="https://yuime.jp/ad/agriculture-top1.jpg" alt="" />
        <div className="login-visual-text">
          <p className="eyebrow">一次産業のあらゆる課題を解決する</p>
          <h2>日本最大級の<br />一次産業の課題解決メディア</h2>
          <p>全国の農林水産業の従事者から課題を集め、<br />100名以上の専門家がその課題を解決します。</p>
        </div>
      </div>

      <div className="login-panel">
        <form className="login-form" ref={formRef} onSubmit={submit} autoComplete="off" noValidate>
          <img className="login-logo" src={LOGO} alt="YUIME Japan" />
          <h1>管理画面にログイン</h1>
          <p className="login-lead">YUIME運営スタッフ専用の管理画面です。</p>

          <label className="field">
            <span>管理者ID</span>
            <div className="input-icon">
              <Icon name="user" />
              <input ref={idRef} type="text" value={id} onChange={(e) => setId(e.target.value)} placeholder="例：admin" autoComplete="username" />
            </div>
          </label>
          <label className="field">
            <span>パスワード</span>
            <SecretInput value={password} onChange={setPassword} placeholder="パスワード" autoComplete="current-password" />
          </label>
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>ログイン状態を保持する</span>
          </label>
          <FormError>{error}</FormError>
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>{busy ? "確認中…" : "ログイン"}</button>
          <p className="login-foot">© YUIME Japan　管理画面</p>
        </form>
      </div>
    </section>
  );
}
