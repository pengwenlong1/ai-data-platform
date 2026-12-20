import { useState, useEffect } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { sql as dialect, SQLite } from "@codemirror/lang-sql";
import { Button, Tag, message, Segmented } from "antd";
import {
  Play,
  ShieldCheck,
  Table2,
  Lock,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { initial, parse, sql, fields, metrics } from "./data";
import { quality, execute, inspect } from "./engine";
import "./studio.css";
const extensions = [
  dialect({ dialect: SQLite, schema: { orders: fields.map((f) => f[0]) } }),
];
type Event = { when: string; code: string; state: string };
type Props = {
  go: (i: number) => void;
  governance: boolean;
  cert: boolean;
  update: (v: boolean) => void;
};
export default function Studio({ go, governance, cert, update }: Props) {
  const [events, setEvents] = useState<Event[]>(() =>
    JSON.parse(localStorage.getItem("studio.log") || "[]"),
  );
  const [qualityReport, setReport] =
    useState<Awaited<ReturnType<typeof quality>>>();
  const [code, setCode] = useState(
    () => localStorage.getItem("studio.draft") ?? sql(initial),
  );
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<Awaited<ReturnType<typeof execute>>>();
  const [error, setError] = useState("");
  const [tab, setTab] = useState("查询结果");
  const [busy, setBusy] = useState(false);
  function log(state: string, code = "") {
    const next = [
      { when: new Date().toLocaleString(), code, state },
      ...events,
    ].slice(0, 50);
    setEvents(next);
    localStorage.setItem("studio.log", JSON.stringify(next));
  }
  function edit(value: string) {
    setCode(value);
    localStorage.setItem("studio.draft", value);
    setResult(undefined);
    setError("");
    setTab("查询结果");
  }
  useEffect(() => {
    const incoming = localStorage.getItem("studio.import");
    if (incoming && !governance) {
      if (incoming !== code && localStorage.getItem("studio.draft"))
        log("导入前草稿", code);
      edit(incoming);
      localStorage.removeItem("studio.import");
    }
  }, [governance]);
  async function scan(manual = false) {
    setReport(undefined);
    try {
      const r = await quality();
      setReport(r);
      if (manual)
        log("质量检查 · " + r.issues.reduce((a, b) => a + b, 0) + " 项异常");
    } catch {
      message.error("样例库加载失败，请重试");
    }
  }
  useEffect(() => {
    void scan();
  }, []);
  const ok =
    qualityReport &&
    qualityReport.count > 0 &&
    qualityReport.issues.every((n) => n === 0);
  const check = inspect(code);
  const blocks = [
    ...(!cert ? ["订单表认证已暂停"] : []),
    ...(!ok ? ["质量检查尚未通过"] : []),
    ...check.reasons,
  ];
  async function run() {
    setResult(undefined);
    setTab("查询结果");
    setError("");
    if (blocks.length) {
      setError(blocks.join(" · "));
      log("已拦截 · " + blocks[0], code);
      return;
    }
    setBusy(true);
    try {
      const r = await execute(code);
      setResult(r);
      log(
        (check.warning ? "口径提醒 · " : "") +
          "已返回 " +
          r.rows.length +
          " 行",
        code,
      );
    } catch (e) {
      const reason = String(e);
      setError(reason);
      log("执行失败 · " + reason, code);
    } finally {
      setBusy(false);
    }
  }
  const history = (
    <div className="records">
      {!events.length && <p>暂无操作记录</p>}
      {events.map((e, i) => (
        <div key={i}>
          <small>{e.when} · 陈晓</small>　{e.state}
          {e.code && (
            <>
              <pre>{e.code}</pre>
              <Button
                size="small"
                onClick={() => {
                  edit(e.code);
                  go(6);
                }}
              >
                载入编辑器
              </Button>
            </>
          )}
        </div>
      ))}
    </div>
  );
  const badge = (
    <Tag color={cert ? "green" : "orange"}>{cert ? "已认证" : "暂停认证"}</Tag>
  );
  if (governance)
    return (
      <div className="studio">
        <h2>
          <ShieldCheck />
          订单表治理
          <span />
          <Button onClick={() => go(6)}>SQL 工作区 →</Button>
        </h2>
        <section>
          <h3>
            电商业务库 / orders {badge}
            <span />
            <Button
              disabled={!cert && !ok}
              onClick={() => {
                update(!cert);
                log(cert ? "暂停认证" : "恢复认证");
              }}
            >
              {cert ? "暂停认证" : "恢复认证"}
            </Button>
          </h3>
          责任人 · 陈晓　　业务域 · 交易　　粒度 · 一笔订单一行
          <p>
            暂停认证将阻止新的问数和 SQL
            执行，历史快照仍可查看。此设置仅影响本浏览器的演示。
          </p>
        </section>
        <div className="columns">
          <section>
            <h3>
              数据质量 <span />
              <Button icon={<RefreshCw size={14} />} onClick={() => scan(true)}>
                重新检测
              </Button>
            </h3>
            <p>
              全表扫描 · {qualityReport?.count.toLocaleString() ?? "…"} 条订单
            </p>
            {["订单编号唯一", "支付时间非空", "实付金额非负"].map((name, i) => (
              <div className="rule" key={name}>
                {name}
                <span />
                {qualityReport ? qualityReport.issues[i] + " 条异常" : "检测中"}
              </div>
            ))}
          </section>
          <section>
            <h3>访问策略</h3>
            <p>单表只读 · 最多显示 100 行</p>
            <b>user_id · 敏感标识</b>
            <p>仅允许统计去重人数，禁止明细和通配符。</p>
            <button className="link" onClick={() => go(2)}>
              查看字段字典 →
            </button>
          </section>
        </div>
        <section>
          <h3>指标依赖</h3>
          {metrics.map((name, m) => (
            <div className="rule" key={name}>
              orders · {["pay_amount", "order_id", "pay_amount", "user_id"][m]}{" "}
              → {name}
              <span />
              <Button
                size="small"
                onClick={() => {
                  edit(sql({ ...initial, m }));
                  go(6);
                }}
              >
                查看 SQL
              </Button>
            </div>
          ))}
        </section>
        <section>
          <h3>本地操作记录 · 最近 50 条</h3>
          {history}
        </section>
      </div>
    );
  return (
    <div className="studio">
      <h2>
        SQL 工作区 <Tag>本地 SQLite · 只读</Tag>
        <span />
        <Button onClick={() => go(5)}>治理详情</Button>
      </h2>
      <div className="work">
        <div>
          <section>
            <h3>
              <Table2 size={17} />
              orders {badge}
            </h3>
            {fields.map(([key, name]) => (
              <div className="field" key={key}>
                <b>
                  {key} {key === "user_id" && <Lock size={13} />}
                </b>
                <small>{name}</small>
              </div>
            ))}
            <button className="link" onClick={() => go(2)}>
              字段字典 →
            </button>
          </section>
          <section>
            <h3>
              <ShieldCheck size={17} />
              治理预检
            </h3>
            <Tag
              color={blocks.length ? "red" : check.warning ? "orange" : "green"}
            >
              {blocks.length
                ? "禁止运行"
                : check.warning
                  ? "请核对口径"
                  : "基础规则通过"}
            </Tag>
            {blocks.map((b) => (
              <p key={b}>{b}</p>
            ))}
            <p>
              {check.warning
                ? "未确认仅统计支付成功订单，请核对筛选条件。"
                : "支付口径 · 已支付"}
            </p>
            <small>引用字段</small>
            <div>{check.inputs.join(", ") || "—"}</div>
          </section>
        </div>
        <div>
          <section>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = parse(prompt);
                if (!q) {
                  message.warning("示例：近7天各地区销售额");
                  return;
                }
                if (!cert) {
                  message.warning("订单表认证已暂停");
                  return;
                }
                edit(sql(q));
              }}
            >
              <Sparkles size={18} />
              <input
                aria-label="生成需求"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="例如：近7天各地区销售额"
              />
              <Button htmlType="submit">生成 SQL</Button>
            </form>
            <CodeMirror
              value={code}
              extensions={extensions}
              height="242px"
              onChange={edit}
              editable={!busy}
            />
            <div className="rule">
              <Button
                type="primary"
                loading={busy}
                icon={<Play size={14} />}
                onClick={run}
              >
                运行
              </Button>
              <Button
                disabled={!code.trim()}
                onClick={() => {
                  log("已保存脚本", code);
                  setTab("操作记录");
                }}
              >
                保存脚本
              </Button>
              <span />
              <small>草稿自动保存 · 单条 SELECT</small>
            </div>
          </section>
          <section>
            <Segmented
              options={["查询结果", "操作记录"]}
              value={tab}
              onChange={setTab}
            />
            {tab === "操作记录" ? (
              history
            ) : error ? (
              <p role="alert">{error}</p>
            ) : result ? (
              <div className="records">
                <p>
                  {result.limited
                    ? "仅显示前 100 行"
                    : result.rows.length + " 行"}
                </p>
                <table>
                  <thead>
                    <tr>
                      {result.columns.map((c, i) => (
                        <th key={i}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, i) => (
                      <tr key={i}>
                        {row.map((v, j) => (
                          <td key={j}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>运行后在此查看结果，最多显示 100 行。</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
