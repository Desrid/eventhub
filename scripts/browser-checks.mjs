// Run with Playwright installed in the web workspace: node scripts/browser-checks.mjs.
// Tests only the isolated preview, without creating bookings or charging the double.
import { chromium } from "../apps/web/node_modules/playwright/index.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const browser = await chromium.launch({ headless: true }),
  page = await browser.newPage();
const base = process.env.WEB_BASE_URL || "http://127.0.0.1:3000",
  checks = [];
try {
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + "/preview");
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw new Error("Overflow at " + width);
    checks.push("No overflow at " + width + "px");
  }
  await page.addScriptTag({
    path: fileURLToPath(
      new URL("../apps/web/node_modules/axe-core/axe.min.js", import.meta.url),
    ),
  });
  const accessibility = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    }),
  );
  if (accessibility.violations.length)
    throw new Error(
      JSON.stringify(
        accessibility.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ),
    );
  checks.push("axe WCAG 2.1 A/AA scan reports no violations");
  await page.getByRole("link", { name: "Дизайн", exact: true }).click();
  await page.waitForURL(/topic=design/);
  await page.waitForFunction(
    () => document.querySelectorAll(".event-card").length === 2,
  );
  checks.push("Topic navigation preserves URL and returns two events");
  await page.reload();
  if ((await page.locator(".event-card").count()) !== 2)
    throw new Error("Filter did not survive reload");
  checks.push("Shared selection survives reload");
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await page.waitForURL(/lang=en/);
  if (!page.url().includes("topic=design"))
    throw new Error("Language reset selection");
  checks.push("Language switch preserves selection");
  await page.goto(base + "/preview/events/interfaces-east?lang=en");
  await page
    .getByRole("button", { name: "Booking disabled in preview" })
    .waitFor();
  if (
    !(await page
      .getByRole("button", { name: "Booking disabled in preview" })
      .isDisabled())
  )
    throw new Error("Preview can book");
  checks.push("Preview cannot register or pay");
  await page.goto(base + "/preview");
  await page.keyboard.press("Tab");
  if ((await page.locator(":focus").getAttribute("href")) !== "#main")
    throw new Error("Skip link is missing");
  checks.push("Keyboard skip link is first");
  mkdirSync("artifacts", { recursive: true });
  writeFileSync(
    "artifacts/browser-checks.json",
    JSON.stringify({ passed: checks.length, checks }, null, 2) + "\n",
  );
  console.log(checks);
} finally {
  await browser.close();
}
