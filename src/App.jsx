import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppContext } from "./context";
import Layout from "./components/Layout";
import KeyModal from "./components/KeyModal";
import LimitModal from "./components/LimitModal";
import DetailModal from "./components/DetailModal";
import { Toast } from "./components/ui";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import Logs from "./pages/Logs";
import { clearSession, cryptoAvailable, getSession, viewLimit } from "./lib/security";
import { appendLog, clearLogs, createLog, loadLogs } from "./lib/activity";
import { refineBrowserInfo } from "./lib/browser";

const memberRef = (m) => ({ id: m.id, nickname: m.nickname });

export default function App() {
  const [session, setSession] = useState(getSession);
  const [logs, setLogs] = useState(loadLogs);
  const [keyMember, setKeyMember] = useState(null);
  const [limit, setLimit] = useState(null);
  const [detail, setDetail] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();

  useEffect(() => { refineBrowserInfo(); }, []);

  // 別タブでの変更（ログ追加・ログアウト）を反映
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key?.endsWith("activity_logs")) setLogs(loadLogs());
      if (e.key === "yuime_admin_session") setSession(getSession());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addLog = useCallback((type, extra) => {
    setLogs((l) => appendLog(l, createLog(type, extra)));
  }, []);

  const showToast = useCallback((message, icon = "check") => {
    clearTimeout(toastTimer.current);
    setToast({ message, icon, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const openMember = useCallback((m) => {
    if (!cryptoAvailable()) { showToast("この機能はhttps接続の環境でのみご利用いただけます", "alert"); return; }
    const reached = viewLimit(m);
    if (reached) { addLog("view_limited", { member: memberRef(m) }); setLimit(reached); return; }
    setKeyMember(m);
  }, [addLog, showToast]);

  const onKeyResult = useCallback((member, details, type, reached) => {
    addLog(type, { member: memberRef(member) });
    if (reached) { setKeyMember(null); setLimit(reached); }
    if (details) { setKeyMember(null); setDetail({ member, details }); }
  }, [addLog]);

  const closeKey = useCallback(() => setKeyMember(null), []);
  const closeLimit = useCallback(() => setLimit(null), []);
  const copyBlocked = useCallback(() => showToast("個人情報のコピーは禁止されています", "lock"), [showToast]);
  const closeDetail = useCallback(() => setDetail(null), []);

  const login = useCallback((s, adminId) => {
    addLog("login", { adminId });
    setSession(s);
    showToast("ログインしました");
  }, [addLog, showToast]);

  const loginFailed = useCallback((adminId) => addLog("login_failed", { adminId }), [addLog]);

  const logout = useCallback(() => {
    addLog("logout", { adminId: session?.adminId });
    clearSession();
    setSession(null);
    setKeyMember(null);
    setLimit(null);
    setDetail(null);
    showToast("ログアウトしました", "logout");
  }, [addLog, session, showToast]);

  const resetLogs = useCallback(() => {
    clearLogs();
    setLogs([]);
    showToast("ログを削除しました", "trash");
  }, [showToast]);

  const ctx = useMemo(
    () => ({ session, login, loginFailed, logout, openMember, logs, resetLogs }),
    [session, login, loginFailed, logout, openMember, logs, resetLogs]
  );

  return (
    <AppContext.Provider value={ctx}>
      <HashRouter>
        <Routes>
          <Route path="/login" element={session ? <Navigate to="/" replace /> : <Login />} />
          <Route element={session ? <Layout /> : <Navigate to="/login" replace />}>
            <Route index element={<Dashboard />} />
            <Route path="members" element={<Members />} />
            <Route path="logs" element={<Logs />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>

      {keyMember && <KeyModal member={keyMember} onClose={closeKey} onResult={onKeyResult} />}
      {limit && <LimitModal type={limit} onClose={closeLimit} />}
      {detail && <DetailModal member={detail.member} details={detail.details} onClose={closeDetail} onCopyBlocked={copyBlocked} />}
      <Toast toast={toast} />
    </AppContext.Provider>
  );
}
