export const metrics = ["销售额", "订单量", "客单价", "购买人数"];
export const expressions = [
  "SUM(pay_amount)",
  "COUNT(*)",
  "AVG(pay_amount)",
  "COUNT(DISTINCT user_id)",
];
export const units = ["元", "单", "元", "人"];
export const regions = ["华东", "华南", "华北", "西南", "华中"];
export const questions = [
  "近7天销售额趋势",
  "本月各地区订单量",
  "近30天客单价变化",
];
export type Query = {
  title: string;
  m: number;
  days: number;
  group: boolean;
  region: string;
};
export const initial: Query = {
  title: questions[0],
  m: 0,
  days: 7,
  group: false,
  region: "",
};
export function parse(title: string, prev?: Query): Query | null {
  const base = prev || initial;
  const m = [
    /销售额|营收|实付|成交额/,
    /订单量|订单数/,
    /客单价/,
    /购买人数|用户数/,
  ].findIndex((r) => r.test(title));
  const days = /30天|三十天/.test(title)
    ? 30
    : /本月/.test(title)
      ? 19
      : /7天|一周|七天/.test(title)
        ? 7
        : 0;
  const region = regions.find((r) => title.includes(r));
  const group = /地区|区域|地域/.test(title);
  if (
    /为什么|预测|退款|去年|上月|同比|利润|商品|渠道|今天|昨天|环比/.test(
      title,
    ) ||
    (/\d+天/.test(title) && !days) ||
    (m < 0 &&
      (!prev || !(days || group || region || /趋势|每天|按天/.test(title))))
  )
    return null;
  return {
    title,
    m: m < 0 ? base.m : m,
    days: days || base.days,
    region: region || (group || title.includes("全部") ? "" : base.region),
    group: !region && (group || (!/趋势|每天|按天/.test(title) && base.group)),
  };
}
const date = (offset: number) =>
  new Date(Date.UTC(2026, 11, 19 - offset)).toISOString().slice(0, 10);
export function batches(q: Query, prior = false) {
  return Array.from({ length: q.days }, (_, i) => {
    const n = q.days - 1 - i + (prior ? q.days : 0);
    return regions
      .map((region, j) => {
        const count = Math.round(
          (125 - j * 16) *
            (1 +
              0.24 * Math.sin(n * 1.7 + j * 0.3) +
              0.12 * Math.cos(n * 0.55) -
              n * 0.005),
        );
        return {
          region,
          date: date(n),
          count,
          sales: count * Math.round(118 + j * 7 + 15 * Math.cos(n * 2 + j)),
          people: Math.round(count * 0.84),
        };
      })
      .filter((x) => !q.region || q.region === x.region);
  }).flat();
}
export function series(q: Query, prior = false) {
  const rows = batches(q, prior);
  function calc(items: typeof rows) {
    const total = items.reduce((a, x) => a + x.sales, 0),
      count = items.reduce((a, x) => a + x.count, 0);
    return [
      total,
      count,
      +(total / count).toFixed(2),
      items.reduce((a, x) => a + x.people, 0),
    ][q.m];
  }
  const keys = q.group ? regions : [...new Set(rows.map((x) => x.date))];
  return {
    total: calc(rows),
    labels: keys.map((k) => k.replace("2026-", "").replace("-", "/")),
    values: keys.map((k) =>
      calc(rows.filter((x) => (q.group ? x.region : x.date) === k)),
    ),
  };
}
export function sql(q: Query) {
  const key = q.group ? "region" : "DATE(paid_at)";
  return `SELECT ${key}, ${expressions[q.m]} AS value
FROM orders
WHERE status = 'paid'
  AND paid_at >= '${date(q.days - 1)}'
  AND paid_at < '2026-12-20'${q.region ? "\n  AND region = '" + q.region + "'" : ""}
GROUP BY 1 ORDER BY 1;`;
}
export const fields = [
  ["order_id", "订单编号", "BIGINT"],
  ["user_id", "用户编号", "BIGINT"],
  ["paid_at", "支付时间", "DATETIME"],
  ["pay_amount", "实付金额（元）", "DECIMAL"],
  ["region", "所属地区", "VARCHAR"],
  ["status", "订单状态", "VARCHAR"],
];
