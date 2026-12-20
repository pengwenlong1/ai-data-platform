import { test, expect } from "@playwright/test";
test.use({ channel: "msedge" });
test("分析、追问、保存、恢复", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173");
  await page.getByText("近7天销售额趋势").click();
  await page.getByText("按地区拆分").click();
  await page.getByText("SQL", { exact: true }).click();
  await expect(page.locator("pre")).toContainText(
    "SELECT region, SUM(pay_amount)",
  );
  await page.getByText("添加到看板").click();
  await page.reload();
  await page.getByText("我的看板").click();
  await expect(page.getByText("继续分析")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText("继续分析").click();
  await page.getByText("只看华东").click();
  await expect(page.locator("body")).toContainText("华东 · 近7天");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
