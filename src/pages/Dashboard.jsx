import { useMemo } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import MemberTable from "../components/MemberTable";
import { Sparkline } from "../components/ui";
import { CATS, COUNTRY_CODE, INDUSTRIES, IND_META, REF, REF_D, REF_M, REF_Y, USERS, countBy, fmt, jDateLong, ym } from "../lib/data";

function useStats() {
  return useMemo(() => {
    const total = USERS.length;
    const active = USERS.filter((u) => u.status === "有効").length;

    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(REF_Y, REF_M - 1 - i, 1);
      months.push(ym(d.getFullYear(), d.getMonth() + 1));
    }
    const byMonth = countBy(USERS, (u) => u.registeredAt.slice(0, 7));
    const monthly = months.map((m) => byMonth.get(m) || 0);

    const prev = new Date(REF_Y, REF_M - 2, 1);
    const prevKey = ym(prev.getFullYear(), prev.getMonth() + 1);
    const thisMonth = byMonth.get(ym(REF_Y, REF_M)) || 0;
    const prevSamePeriod = USERS.filter((u) => u.registeredAt.startsWith(prevKey) && Number(u.registeredAt.slice(8)) <= REF_D).length;

    let running = USERS.filter((u) => u.registeredAt.slice(0, 7) < months[0]).length;
    const cumulative = monthly.map((v) => (running += v));

    const subscribed = USERS.filter((u) => u.newsletter && u.status === "有効").length;
    const consult = USERS.reduce((n, u) => n + u.consultations, 0);
    const consulters = USERS.filter((u) => u.consultations > 0).length;

    const domestic = USERS.filter((u) => u.region === "国内");
    const overseas = USERS.filter((u) => u.region === "海外");
    const byPref = [...countBy(domestic, (u) => u.prefecture)].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const byCountry = [...countBy(overseas, (u) => u.country)].sort((a, b) => b[1] - a[1]);

    return {
      total, active, months, monthly, thisMonth, diff: thisMonth - prevSamePeriod, cumulative,
      subscribed, consult, consulters, byPref, byCountry, domesticN: domestic.length, overseasN: overseas.length,
      byInd: countBy(USERS, (u) => u.industry),
      byCat: countBy(USERS, (u) => u.interests),
      yMax: Math.max(4, Math.ceil((Math.max(...monthly) * 1.05) / 4 / 5) * 5 * 4),
    };
  }, []);
}

function Panel({ title, sub, more, className, children, flush }) {
  return (
    <div className={`panel ${className}`}>
      <div className="panel-head">
        <div><h3>{title}</h3><p>{sub}</p></div>
        {more && <Link className="link-more" to={more.to}>{more.label}<Icon name="chevR" /></Link>}
      </div>
      {flush ? children : <div className="panel-body">{children}</div>}
    </div>
  );
}

function MonthlyChart({ months, values, yMax }) {
  return (
    <div className="chart">
      <div className="chart-y num">{[4, 3, 2, 1, 0].map((i) => <span key={i}>{(yMax / 4) * i}</span>)}</div>
      <div className="chart-plot">
        <div className="chart-grid">{[0, 1, 2, 3, 4].map((i) => <i key={i} />)}</div>
        <div className="chart-cols">
          {values.map((v, i) => {
            const h = `calc((100% - 24px) * ${v / yMax})`;
            const [yy, mm] = months[i].split("-");
            return (
              <div className="col" key={months[i]} style={{ "--h": h }}>
                <div className="col-tip">
                  {Number(yy)}年{Number(mm)}月：<b className="num">{v}</b>人{i === values.length - 1 && `（${REF_D}日時点）`}
                </div>
                <div className="col-bar" style={{ height: h }} />
                <span className="col-x">{Number(mm)}月</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RankList({ items, code }) {
  return (
    <div className="rank one">
      {items.map(([name, n], i) => (
        <div className="row-item" key={name}>
          <span className="rank-n num">{i + 1}</span>
          <span className="area">{code && <span className="cc num">{code[name]}</span>}{name}</span>
          <span className="v num">{fmt(n)}<span style={{ fontWeight: 400, color: "var(--ink-3)", fontSize: 12 }}>人</span></span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const s = useStats();
  const catMax = Math.max(...CATS.map((c) => s.byCat.get(c) || 0));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>ダッシュボード</h1>
          <p>{jDateLong(REF)}時点の集計です。</p>
        </div>
      </div>

      <section className="stats">
        <div className="stat">
          <div className="stat-label"><Icon name="users" />総会員数</div>
          <div className="stat-value num">{fmt(s.total)}<small>人</small></div>
          <div className="stat-foot">
            <span>国内 <b className="num">{fmt(s.domesticN)}</b>人・海外 <b className="num">{fmt(s.overseasN)}</b>人</span>
            <Sparkline values={s.cumulative} />
          </div>
        </div>
        <div className="stat">
          <div className="stat-label"><Icon name="userPlus" />今月の新規登録</div>
          <div className="stat-value num">{fmt(s.thisMonth)}<small>人</small></div>
          <div className="stat-foot">
            <span>前月同期比 <span className={`delta ${s.diff < 0 ? "down" : ""}`}>{s.diff > 0 && <Icon name="trendUp" />}{s.diff > 0 ? `+${s.diff}` : s.diff === 0 ? "±0" : s.diff}</span>人</span>
            <Sparkline values={s.monthly} />
          </div>
        </div>
        <div className="stat">
          <div className="stat-label"><Icon name="news" />メルマガ購読率</div>
          <div className="stat-value num">{((s.subscribed / s.active) * 100).toFixed(1)}<small>%</small></div>
          <div className="stat-foot"><span>有効会員 {fmt(s.active)}人のうち <b className="num">{fmt(s.subscribed)}</b>人</span></div>
        </div>
        <div className="stat">
          <div className="stat-label"><Icon name="chat" />お悩み相談件数</div>
          <div className="stat-value num">{fmt(s.consult)}<small>件</small></div>
          <div className="stat-foot"><span>相談経験のある会員 <b className="num">{fmt(s.consulters)}</b>人</span></div>
        </div>
      </section>

      <section className="grid">
        <Panel className="c-8" title="新規会員登録数の推移" sub="直近12か月">
          <MonthlyChart months={s.months} values={s.monthly} yMax={s.yMax} />
        </Panel>

        <Panel className="c-4" title="業種別 会員構成" sub="会員登録時の申告による">
          <div className="stack">
            {INDUSTRIES.map((k) => (
              <i key={k} title={k} style={{ width: `${((s.byInd.get(k) || 0) / s.total) * 100}%`, background: IND_META[k].color }} />
            ))}
          </div>
          <div className="rows">
            {INDUSTRIES.map((k) => (
              <div className="row-item" key={k}>
                <span className="ico" style={{ color: IND_META[k].color }}><Icon name={IND_META[k].icon} /></span>
                <span>{k}</span>
                <span className="v num">{fmt(s.byInd.get(k) || 0)}</span>
                <span className="p num">{(((s.byInd.get(k) || 0) / s.total) * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="c-4" title="関心のあるお悩み" sub="複数回答" more={{ to: "/members", label: "会員一覧" }}>
          <div className="meters">
            {CATS.map((c) => (
              <Link className="meter" key={c} to={`/members?cat=${encodeURIComponent(c)}`}>
                <div className="meter-top"><b>{c}の悩み</b><span className="num">{fmt(s.byCat.get(c) || 0)}人</span></div>
                <div className="meter-track"><i style={{ width: `${((s.byCat.get(c) || 0) / catMax) * 100}%` }} /></div>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel className="c-4" title="都道府県別 会員数" sub={`国内会員 ${fmt(s.domesticN)}人・上位8件`}>
          <RankList items={s.byPref} />
        </Panel>

        <Panel className="c-4" title="海外会員の国・地域" sub={`${s.byCountry.length}の国・地域から ${fmt(s.overseasN)}人`} more={{ to: "/members?region=海外", label: "海外会員" }}>
          <RankList items={s.byCountry.slice(0, 8)} code={COUNTRY_CODE} />
        </Panel>

        <Panel className="c-12" title="新着会員" sub="個人情報は一部を伏せて表示しています" more={{ to: "/members", label: "すべて見る" }} flush>
          <MemberTable rows={USERS.slice(0, 6)} />
        </Panel>
      </section>
    </>
  );
}
