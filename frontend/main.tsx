import "@ant-design/v5-patch-for-react-19";
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Button, Segmented, ConfigProvider, message, Drawer } from "antd";
import {
  Layers,
  LayoutDashboard,
  Sparkles,
  Database,
  ChartNoAxesCombined,
  PanelsTopLeft,
  ArrowUp,
  Menu,
  ChevronRight,
  History,
  Plus,
  Trash2,
  Lightbulb,
  Box,
  ArrowUpRight,
} from "lucide-react";
import * as charts from "echarts/core";
import { LineChart, BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import {
  series,
  metrics,
  questions,
  parse,
  initial,
  units,
  expressions,
  sql,
  fields,
  type Query,
} from "./data";
import "./style.css";
import { lazy, Suspense } from "react";
import { ShieldCheck, TerminalSquare } from "lucide-react";
const Studio = lazy(() => import("./Studio"));
charts.use([
  GridComponent,
  TooltipComponent,
  CanvasRenderer,
  LineChart,
  BarChart,
]);
const pages = [
  "智能工作台",
  "智能问数",
  "数据资产",
  "指标中心",
  "我的看板",
  "数据治理",
  "SQL 工作区",
];
const icons = [
  LayoutDashboard,
  Sparkles,
  Database,
  ChartNoAxesCombined,
  PanelsTopLeft,
  ShieldCheck,
  TerminalSquare,
];
const colors = ["#525bfa", "#16b59a", "#9061ef", "#f49c38"];
const fmt = (n: number) => n.toLocaleString("zh-CN");
function Chart({ q, small = false }: { q: Query; small?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = charts.init(el.current!),
      data = series(q),
      color = colors[q.m];
    chart.setOption({
      grid: small
        ? { left: 0, right: 0, bottom: 0, top: 3 }
        : { left: 4, right: 22, top: 18, bottom: 5, containLabel: true },
      tooltip: { trigger: "axis", show: !small },
      xAxis: {
        type: "category",
        data: data.labels,
        show: !small,
        boundaryGap: q.group,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { color: "#8590a7", margin: 15 },
      },
      yAxis: {
        type: "value",
        show: !small,
        scale: small,
        axisLabel: { color: "#8590a7" },
        splitLine: { lineStyle: { type: "dashed", color: "#e8ecf3" } },
      },
      series: (small || q.group ? [data] : [data, series(q, true)]).map(
        (d, i) => ({
          name: i ? "上期" : "本期",
          data: d.values,
          type: q.group ? "bar" : "line",
          barMaxWidth: 52,
          smooth: 0.32,
          showSymbol: false,
          color: i ? "#adb9d6" : color,
          lineStyle: {
            type: i ? "dashed" : "solid",
            width: small || i ? 2 : 3,
          },
          areaStyle: i
            ? undefined
            : {
                color: new charts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: color + "44" },
                  { offset: 1, color: color + "02" },
                ]),
              },
        }),
      ),
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(el.current!);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [q.days, q.group, q.region, q.m, small]);
  return <div ref={el} className={small ? "spark" : "chart"} />;
}
function saved(key: string): Query[] {
  return JSON.parse(localStorage.getItem(key) || "[]");
}
function App() {
  const [cert, setCert] = useState(
    localStorage.getItem("orders.cert") !== "off",
  );
  function sendSQL(query: Query) {
    localStorage.setItem("studio.import", sql(query));
    go(6);
  }
  const [page, setPage] = useState(0),
    [mobile, setMobile] = useState(false),
    [text, setText] = useState(""),
    [q, setQ] = useState<Query>(),
    [tab, setTab] = useState("图表"),
    [days, setDays] = useState(7),
    [m, setM] = useState(0),
    [history, setHistory] = useState(() => saved("queries")),
    [boards, setBoards] = useState(() => saved("boards")),
    [drawer, setDrawer] = useState(false),
    [search, setSearch] = useState("");
  function go(i: number) {
    setPage(i);
    setMobile(false);
    setDrawer(false);
    setText("");
    window.scrollTo(0, 0);
  }
  function open(item: Query) {
    setQ(item);
    setTab("图表");
    go(1);
  }
  function ask(title: string, prev?: Query) {
    if (!cert) {
      message.warning("订单表已暂停认证，请前往数据治理复核");
      return;
    }
    const item = parse(title.trim(), prev);
    if (!item) {
      message.warning(
        "演示支持近7天、近30天或本月的销售额、订单量、购买人数与客单价，可按地区查看",
      );
      return;
    }
    const next = [item, ...history].slice(0, 50);
    setHistory(next);
    localStorage.setItem("queries", JSON.stringify(next));
    open(item);
  }
  function save(next: Query[]) {
    setBoards(next);
    localStorage.setItem("boards", JSON.stringify(next));
  }
  const demo = { ...initial, m, days },
    trend = series(demo),
    rank = series({ ...demo, group: true });
  const nav = (
    <>
      <div className="logo">
        <Layers size={31} strokeWidth={2.7} />
        知数 <small>AI</small>
      </div>
      <label>工作空间</label>
      {[0, 5, 2, 3, 6, 1, 4].map((i) => {
        const p = pages[i];
        const Icon = icons[i];
        return (
          <button
            className={page === i ? "active" : ""}
            key={p}
            onClick={() => go(i)}
          >
            <Icon size={19} />
            {p}
          </button>
        );
      })}
      <div className="profile">
        <b>陈</b>
        <div>
          陈晓<small>数据分析师</small>
        </div>
      </div>
    </>
  );
  const prompt = (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(text, page === 1 ? q : undefined);
        }}
      >
        <Sparkles color="#565afa" />
        <input
          aria-label="问题"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            page === 1 && q
              ? "继续追问，例如按地区拆分"
              : "输入问题，探索你的业务数据…"
          }
        />
        <button aria-label="提交问题" disabled={!text.trim()}>
          <ArrowUp />
        </button>
      </form>
      <div className="tips">
        {(page === 1 && q
          ? ["按地区拆分", "查看近30天趋势", "只看华东"]
          : questions
        ).map((t) => (
          <button key={t} onClick={() => ask(t, page === 1 ? q : undefined)}>
            {t}
            <ArrowUpRight size={14} />
          </button>
        ))}
      </div>
    </>
  );
  const records = history.map((h, i) => (
    <button key={i} className="row" onClick={() => open(h)}>
      {h.title}
      <small>
        {h.region}
        {metrics[h.m]} · {h.days}天
      </small>
      <ChevronRight size={15} />
    </button>
  ));
  const result = q && series(q);
  return (
    <>
      <aside>{nav}</aside>
      <Drawer
        placement="left"
        open={mobile}
        onClose={() => setMobile(false)}
        width={240}
      >
        <div className="nav">{nav}</div>
      </Drawer>
      <main>
        <header>
          <button className="menu" onClick={() => setMobile(true)}>
            <Menu />
          </button>
          {pages[page]}
          <span />
          <small>演示环境</small>
          <Database size={16} />
          电商业务库
        </header>
        <article>
          {page >= 5 && (
            <Suspense fallback="加载工作区…">
              <Studio
                governance={page === 5}
                cert={cert}
                update={(v) => {
                  localStorage.setItem("orders.cert", v ? "on" : "off");
                  setCert(v);
                }}
                go={go}
              />
            </Suspense>
          )}
          {page < 5 && !cert && (
            <p role="alert">
              订单表已暂停认证，以下为历史演示快照。
              <button className="link" onClick={() => go(5)}>
                查看治理状态
              </button>
            </p>
          )}
          {page === 0 && (
            <>
              <section className="hero">
                <h1>你好，陈晓</h1>
                <p>今天想了解哪些数据？</p>
                {prompt}
              </section>
              <h2>
                业务概览
                <span />
                <Segmented
                  value={days}
                  options={[7, 30].map((value) => ({
                    value,
                    label: "近" + value + "天",
                  }))}
                  onChange={setDays}
                />
              </h2>
              <div className="cards">
                {metrics.map((name, i) => {
                  const item = { ...demo, m: i },
                    v = series(item).total,
                    diff = (v / series(item, true).total - 1) * 100;
                  return (
                    <button
                      key={name}
                      className={"card " + (m === i ? "chosen" : "")}
                      onClick={() => setM(i)}
                    >
                      {name}（{units[i]}）<strong>{fmt(v)}</strong>
                      <small>
                        较上期{" "}
                        <em
                          style={{ color: diff >= 0 ? "#079977" : "#e35261" }}
                        >
                          {diff >= 0 ? "↑" : "↓"} {Math.abs(diff).toFixed(1)}%
                        </em>
                      </small>
                      <Chart q={item} small />
                    </button>
                  );
                })}
              </div>
              <div className="columns">
                <section>
                  <h3>
                    {metrics[m]}趋势
                    <span />
                    <small>
                      ● 本期　 <i>┄ 上期</i>
                    </small>
                  </h3>
                  <Chart q={demo} />
                </section>
                <section>
                  <h3>
                    <Lightbulb size={20} color="#6357f4" />
                    数据洞察
                  </h3>
                  <p>单日峰值</p>
                  <b>
                    {
                      trend.labels[
                        trend.values.indexOf(Math.max(...trend.values))
                      ]
                    }{" "}
                    的{metrics[m]}最高，达到 {fmt(Math.max(...trend.values))}{" "}
                    {units[m]}。
                  </b>
                  <p>区域表现</p>
                  <b>
                    {rank.labels[rank.values.indexOf(Math.max(...rank.values))]}
                    地区领先，{metrics[m]}为 {fmt(Math.max(...rank.values))}{" "}
                    {units[m]}。
                  </b>
                  <button
                    className="link"
                    onClick={() => ask("近" + days + "天各地区" + metrics[m])}
                  >
                    查看地区分析 <ArrowUpRight size={16} />
                  </button>
                </section>
              </div>
              <section>
                <h3>近期问数</h3>
                {records.slice(0, 4)}
                {!history.length && <p>提交问题后，可在这里继续分析。</p>}
              </section>
            </>
          )}
          {page === 1 && (
            <>
              <h2>
                智能问数
                <span />
                <Button
                  icon={<History size={16} />}
                  onClick={() => setDrawer(true)}
                >
                  历史记录
                </Button>
                <Button
                  onClick={() => {
                    setQ(undefined);
                    setText("");
                  }}
                >
                  新会话
                </Button>
              </h2>
              <Drawer
                title="历史记录"
                open={drawer}
                onClose={() => setDrawer(false)}
              >
                {records.length ? records : "暂无记录"}
              </Drawer>
              {q && result && (
                <section>
                  <h3>
                    {q.title}
                    <span />
                    <Button
                      type="primary"
                      icon={<Plus size={16} />}
                      onClick={() => {
                        if (
                          boards.some(
                            (b) => JSON.stringify(b) === JSON.stringify(q),
                          )
                        )
                          return message.info("已在看板中");
                        save([q, ...boards]);
                        message.success("已添加到我的看板");
                      }}
                    >
                      添加到看板
                    </Button>
                  </h3>
                  <p>
                    {q.region || "全部地区"} · 近{q.days}天 · {metrics[q.m]}（
                    {units[q.m]}）
                  </p>
                  <strong>{fmt(result.total)}</strong>
                  <Segmented
                    options={["图表", "数据", "SQL"]}
                    value={tab}
                    onChange={setTab}
                  />
                  {tab === "图表" ? (
                    <>
                      <Chart q={q} />
                      {!q.group && <small>实线为本期，虚线为上期对应日</small>}
                    </>
                  ) : tab === "SQL" ? (
                    <>
                      <pre>{sql(q)}</pre>
                      <Button type="primary" onClick={() => sendSQL(q)}>
                        在 SQL 工作区编辑
                      </Button>
                    </>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>{q.group ? "地区" : "日期"}</th>
                          <th>{metrics[q.m]}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.labels.map((l, i) => (
                          <tr key={l}>
                            <td>{l}</td>
                            <td>{fmt(result.values[i])}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <button className="link" onClick={() => go(3)}>
                    统计口径 · orders / {expressions[q.m]}{" "}
                    <ChevronRight size={16} />
                  </button>
                </section>
              )}
              <section className="hero">
                {!q && <h2>从一个业务问题开始</h2>}
                {prompt}
              </section>
            </>
          )}
          {page === 2 && (
            <section>
              <h3>
                <Box />
                订单表 orders
                <Button onClick={() => go(5)}>
                  {cert ? "已认证" : "暂停认证"} · 治理详情
                </Button>
                <Button onClick={() => sendSQL(initial)}>
                  打开 SQL 工作区
                </Button>
              </h3>
              <p>电商业务库 / 订单明细 · 每行对应一笔订单</p>
              <input
                className="search"
                placeholder="搜索字段或中文说明"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <table>
                <thead>
                  <tr>
                    <th>字段</th>
                    <th>说明</th>
                    <th>类型</th>
                  </tr>
                </thead>
                <tbody>
                  {fields
                    .filter((f) => f.join(" ").includes(search))
                    .map((f) => (
                      <tr key={f[0]}>
                        {f.map((s) => (
                          <td key={s}>{s}</td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
              <Button onClick={() => ask(questions[0])}>基于此表问数</Button>
            </section>
          )}
          {page === 3 && (
            <>
              <h2>指标中心</h2>
              <p>
                统一按支付时间统计支付成功的订单。演示数据假设购买用户跨日、跨地区不重复。
              </p>
              {metrics.map((n, i) => (
                <section key={n}>
                  <h3>
                    {n}（{units[i]}）<span />
                    <Button onClick={() => ask("近7天" + n + "趋势")}>
                      查看趋势
                    </Button>
                  </h3>
                  orders · {expressions[i]}
                </section>
              ))}
            </>
          )}
          {page === 4 && (
            <>
              <h2>
                我的看板
                <span />
                <Button type="primary" onClick={() => go(1)}>
                  前往问数
                </Button>
              </h2>
              {!boards.length && (
                <section>
                  在问数结果中点击「添加到看板」，即可在这里查看图表。
                </section>
              )}
              {boards.map((b, i) => (
                <section key={i}>
                  <h3>
                    {b.region}近{b.days}天{metrics[b.m]} ·{" "}
                    {b.group ? "地区" : "趋势"}
                    <span />
                    <Button onClick={() => open(b)}>继续分析</Button>
                    <Button
                      aria-label="移除"
                      onClick={() => save(boards.filter((_, j) => i !== j))}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </h3>
                  <Chart q={b} />
                </section>
              ))}
            </>
          )}
          <footer>
            模拟数据截至 2026/12/19 · 本地规则演示 · 未连接数据库及大模型
          </footer>
        </article>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <ConfigProvider
    theme={{ token: { colorPrimary: "#5458ef", borderRadius: 9 } }}
  >
    <App />
  </ConfigProvider>,
);
