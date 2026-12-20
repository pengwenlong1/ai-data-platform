import { test, expect } from "@playwright/test";
test.use({ channel: "msedge" });
test("工作区执行、预检和认证", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173");
  const click = (label: string) =>
    page.getByRole("button", { name: label, exact: true }).first().click();
  await click("智能问数");
  await page.getByText("近7天销售额趋势").click();
  await page.getByText("SQL", { exact: true }).click();
  await click("在 SQL 工作区编辑");
  await expect(page.getByText("基础规则通过")).toBeVisible();
  await click("运行");
  await expect(page.locator("tbody tr")).toHaveCount(7);
  await page.getByLabel("生成需求").fill("近7天各地区销售额");
  await click("生成 SQL");
  await click("运行");
  await expect(page.locator("tbody tr")).toHaveCount(5);
  async function query(text: string) {
    await page.locator(".cm-content").click();
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText(text);
    await click("运行");
  }
  await query("SELECT 42 AS value FROM orders LIMIT 1");
  await expect(page.locator("td")).toHaveText("42");
  await query("SELECT user_id FROM orders");
  await expect(page.getByRole("alert")).toContainText("用户编号");
  await query("DELETE FROM orders");
  await expect(page.getByRole("alert")).toContainText("只读");
  await click("治理详情");
  await expect(page.getByText("0 条异常", { exact: false })).toHaveCount(3);
  await click("暂停认证");
  await click("SQL 工作区");
  await query("SELECT count(*) FROM orders");
  await expect(page.getByRole("alert")).toContainText("认证已暂停");
  await click("智能问数");
  await page.getByText("新会话").click();
  await page.getByText("近7天销售额趋势").first().click();
  await expect(
    page.getByText("订单表已暂停认证，请前往数据治理复核"),
  ).toBeVisible();
});
