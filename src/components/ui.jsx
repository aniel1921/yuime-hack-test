import { useEffect, useId, useState } from "react";
import Icon from "./Icon";
import { initial, tone } from "../lib/data";

export const LOGO = "https://yuime.jp/themes/main/img/logo_red.svg";

export function Avatar({ id, text, size = "", color }) {
  return (
    <span className={`avatar ${size}`} style={color === false ? undefined : { background: color || tone(id) }}>
      {initial(text)}
    </span>
  );
}

export function MemberCell({ member }) {
  return (
    <div className="member">
      <Avatar id={member.id} text={member.nickname} />
      <div>
        <b>{member.nickname}</b>
        <small className="num">{member.id}</small>
      </div>
    </div>
  );
}

export function Select({ value, onChange, options, allLabel, plain = false }) {
  return (
    <label className="select">
      <select className={value && !plain ? "on" : ""} value={value} onChange={(e) => onChange(e.target.value)} aria-label={allLabel}>
        {!plain && <option value="">{allLabel}</option>}
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
      <Icon name="chevD" />
    </label>
  );
}

export function SecretInput({ id, value, onChange, placeholder, autoComplete = "off", inputRef, leading = "lock" }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-icon">
      <Icon name={leading} />
      <input
        id={id}
        ref={inputRef}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
      <button type="button" className="reveal" onClick={() => setShow((s) => !s)} aria-label={show ? "入力内容を隠す" : "入力内容を表示"}>
        <Icon name={show ? "eyeOff" : "eye"} />
      </button>
    </div>
  );
}

export function FormError({ children }) {
  return (
    <p className="form-error" role="alert">
      {children && <><Icon name="alert" />{children}</>}
    </p>
  );
}

export function Sparkline({ values }) {
  const gid = useId().replace(/:/g, "");
  const w = 84, h = 28;
  const max = Math.max(...values), min = Math.min(...values);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 6)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`}>
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e71a28" stopOpacity=".18" />
          <stop offset="1" stopColor="#e71a28" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line}L${w},${h}L0,${h}Z`} fill={`url(#${gid})`} />
      <path className="l" d={line} />
    </svg>
  );
}

export function Empty({ icon, title, children }) {
  return (
    <div className="empty">
      <div className="ico"><Icon name={icon} /></div>
      <b>{title}</b>
      {children}
    </div>
  );
}

export function Modal({ onClose, narrow, children, labelledBy }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal-card ${narrow ? "narrow" : ""}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        <button className="icon-btn modal-x" onClick={onClose} aria-label="閉じる"><Icon name="x" /></button>
        {children}
      </div>
    </div>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  return <div className="toast" key={toast.id}><Icon name={toast.icon} />{toast.message}</div>;
}
