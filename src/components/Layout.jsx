import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import Icon from "./Icon";
import { LOGO } from "./ui";
import { USERS, fmt } from "../lib/data";
import { useApp } from "../context";

const TITLES = { "/": "ダッシュボード", "/members": "会員管理", "/logs": "ブラウザログ" };

function today() {
  const d = new Date();
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${"日月火水木金土"[d.getDay()]}）`;
}

export default function Layout() {
  const { session, logout } = useApp();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const title = TITLES[pathname] || "ダッシュボード";

  useEffect(() => {
    document.title = `${title} | YUIME Japan 管理画面`;
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname, title]);

  return (
    <div className="app">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <NavLink to="/" className="side-logo"><img src={LOGO} alt="YUIME Japan" /></NavLink>
        <nav className="side-nav">
          <p className="side-label">メニュー</p>
          <NavLink to="/" end><Icon name="grid" />ダッシュボード</NavLink>
          <NavLink to="/members"><Icon name="users" />会員管理<em>{fmt(USERS.length)}</em></NavLink>
          <p className="side-label">管理</p>
          <NavLink to="/logs"><Icon name="shield" />ブラウザログ</NavLink>
        </nav>
        <div className="side-user">
          <span className="avatar sm">管</span>
          <div className="side-user-text"><b>{session.name}</b><small>ログイン中</small></div>
          <button className="icon-btn" onClick={logout} title="ログアウト" aria-label="ログアウト"><Icon name="logout" /></button>
        </div>
      </aside>
      <div className={`scrim ${open ? "show" : ""}`} onClick={() => setOpen(false)} />

      <div className="content">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="メニューを開く"><Icon name="menu" /></button>
          <div className="crumbs"><span>管理画面</span><Icon name="chevR" /><b>{title}</b></div>
          <div className="topbar-right"><span className="today"><Icon name="calendar" />{today()}</span></div>
        </header>
        <main className="main"><Outlet /></main>
      </div>
    </div>
  );
}
