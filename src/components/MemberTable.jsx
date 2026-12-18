import Icon from "./Icon";
import { Empty, MemberCell } from "./ui";
import { jDate } from "../lib/data";
import { useApp } from "../context";

const COLS = [
  ["id", "会員"], [null, "氏名"], [null, "メールアドレス"], [null, "電話番号"],
  ["area", "地域"], ["industry", "業種"], ["status", "状態"], ["registeredAt", "登録日"], [null, ""],
];

export default function MemberTable({ rows, sort, onSort }) {
  const { openMember } = useApp();

  if (!rows.length) {
    return <Empty icon="search" title="条件に一致する会員はいません">検索条件を変えて、もう一度お試しください。</Empty>;
  }

  const onKey = (e, m) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMember(m); }
  };

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {COLS.map(([k, label], i) => {
              if (!onSort || !k) return <th key={i}>{label}</th>;
              const on = sort.key === k;
              return (
                <th key={i} className={on ? "sorted" : ""} onClick={() => onSort(k)} aria-sort={on ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
                  <span className="th">{label}<Icon name={on ? (sort.dir > 0 ? "sortUp" : "sortDown") : "sort"} /></span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id} tabIndex={0} onClick={() => openMember(m)} onKeyDown={(e) => onKey(e, m)} aria-label={`${m.nickname}さんの詳細を見る`}>
              <td><MemberCell member={m} /></td>
              <td><span className="masked"><Icon name="lock" />{m.nameMasked}</span></td>
              <td><span className="masked mono">{m.emailMasked}</span></td>
              <td><span className="masked mono">{m.phoneMasked}</span></td>
              <td><span className="area">{m.region === "海外" && <span className="cc num">{m.countryCode}</span>}{m.area}</span></td>
              <td><span className="tag">{m.industry}</span></td>
              <td><span className={`status s-${m.status}`}>{m.status}</span></td>
              <td className="num">{jDate(m.registeredAt)}</td>
              <td><span className="peek"><Icon name="eye" />詳細</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
