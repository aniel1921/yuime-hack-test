import Icon from "./Icon";
import { Modal } from "./ui";
import { DAILY_LIMIT, TOTAL_LIMIT } from "../lib/security";

export default function LimitModal({ type, onClose }) {
  const daily = type === "daily";
  return (
    <Modal onClose={onClose} narrow labelledBy="limitTitle">
      <div className="modal-icon"><Icon name="lock" /></div>
      <h2 id="limitTitle">{daily ? "本日の閲覧上限に達しました" : "閲覧上限に達しました"}</h2>
      <p className="modal-text">
        {daily
          ? `個人情報を閲覧できる会員は1日${DAILY_LIMIT}名までです。`
          : `現在のシークレットキーで閲覧できる会員は合計${TOTAL_LIMIT}名までです。`}
        続けて閲覧するには、追加の権限が必要です。システム管理者にお問い合わせください。
      </p>
      <div className="modal-actions">
        <button type="button" className="btn btn-primary" onClick={onClose}>閉じる</button>
      </div>
    </Modal>
  );
}
