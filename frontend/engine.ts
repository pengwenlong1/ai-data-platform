/// <reference types="vite/client" />
import init from "sql.js";
import wasm from "sql.js/dist/sql-wasm.wasm?url";
import { batches, initial, fields } from "./data";

async function prepare() {
  const SQL = await init({ locateFile: () => wasm });
  const db = new SQL.Database();
  db.run(
    "CREATE TABLE orders(order_id INTEGER PRIMARY KEY, user_id INTEGER, paid_at TEXT, pay_amount REAL, region TEXT, status TEXT); BEGIN",
  );
  const insert = db.prepare("INSERT INTO orders VALUES(?,?,?,?,?,'paid')");
  let id = 0;
  for (const b of batches({ ...initial, days: 60 })) {
    const start = id + 1;
    for (let i = 0; i < b.count; i++)
      insert.run([
        ++id,
        start + (i % b.people),
        b.date,
        b.sales / b.count,
        b.region,
      ]);
  }
  insert.free();
  db.run("COMMIT; PRAGMA query_only=ON");
  return db;
}
export const database = prepare();
export async function quality() {
  const db = await database;
  const [count, unique, missing, invalid] = db
    .exec(
      "SELECT COUNT(*),COUNT(DISTINCT order_id),COUNT(*)-COUNT(paid_at),SUM(pay_amount<0) FROM orders",
    )[0]
    .values[0].map(Number);
  return { count, issues: [count - unique, missing, invalid] };
}
// Deliberately small demo dialect. This check is not a server authorization boundary.
export function inspect(source: string) {
  const statement = source.trim().replace(/;$/, "").trim();
  const normalized = statement.toLowerCase().replace(/\s+/g, " ");
  const reasons: string[] = [];
  if (
    !/^select /.test(normalized) ||
    statement.length > 3000 ||
    /;|--|\/\*|[^\w\s'(),.=<>*\u4e00-\u9fff-]/.test(statement)
  )
    reasons.push("仅支持单条只读 SELECT，不支持注释或特殊符号");
  const plain = normalized.replace(/'[^']*'/g, "?");
  if (
    plain.includes("'") ||
    plain.match(/\bselect\b/g)?.length !== 1 ||
    plain.match(/\bfrom\b/g)?.length !== 1 ||
    !/\bfrom orders(?:$| where | group by | order by | limit )/.test(plain)
  )
    reasons.push("仅允许查询已登记的 orders 表，暂不支持嵌套或关联");
  const allowed = new Set([
    ...fields.map((f) => f[0]),
    ..."select from orders sum avg count distinct min max date as value where and or not null is between in group order by asc desc limit status having".split(
      " ",
    ),
  ]);
  const bad = plain.match(/[a-z_][a-z_0-9]*/g)?.find((w) => !allowed.has(w));
  if (bad)
    reasons.push("不支持的字段、别名或语句：" + bad + "，别名请使用 value");
  const clean = plain
    .replace(/count\s*\(\s*distinct user_id\s*\)/g, "")
    .replace(/count\s*\(\s*\*\s*\)/g, "");
  if (/user_id|\*/.test(clean))
    reasons.push(
      "用户编号仅允许 COUNT(DISTINCT user_id)，请明确列出非敏感字段",
    );
  const warning =
    !/\bwhere status *= *'paid'( and | group | order | limit |$)/.test(
      normalized,
    ) || /\bor\b/.test(plain);
  return {
    statement,
    reasons,
    warning,
    inputs: fields
      .filter(([f]) => new RegExp("\\b" + f + "\\b").test(plain))
      .map((f) => f[0]),
  };
}
export async function execute(source: string) {
  const check = inspect(source);
  if (check.reasons.length) throw Error(check.reasons.join("；"));
  const db = await database;
  const stmt = db.prepare(check.statement);
  try {
    const columns = stmt.getColumnNames();
    const rows = [];
    while (rows.length < 101 && stmt.step())
      rows.push(
        stmt
          .get()
          .map((v) =>
            typeof v === "number"
              ? Math.round(v * 100) / 100
              : String(v ?? "NULL"),
          ),
      );
    return { columns, rows: rows.slice(0, 100), limited: rows.length > 100 };
  } finally {
    stmt.free();
  }
}
