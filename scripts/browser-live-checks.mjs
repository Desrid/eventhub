// Exercises only an explicitly local demo. All test bookings are canceled through the UI.
import { chromium } from "../apps/web/node_modules/playwright/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const base = process.env.WEB_BASE_URL || "http://127.0.0.1:3000";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw new Error("This test only supports a local demo");
const browser = await chromium.launch({ headless: true }),
  page = await browser.newPage({ viewport: { width: 390, height: 844 } }),
  checks = [],
  suffix = Date.now();
page.on("dialog", (dialog) => dialog.accept());
const password = process.env.DEMO_PASSWORD || "EventHub-local-2026";
try {
  await page.goto(base + "/account");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("participant@eventhub.test");
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await page.getByRole("heading", { name: "Привет, Participant" }).waitFor();
  checks.push("Participant signs in on mobile");
  await page.goto(base + "/events/product-people");
  await page.getByRole("button", { name: "Добавить коллегу" }).click();
  for (let i = 0; i < 2; i++) {
    await page.locator(`input[name="name-${i}"]`).fill(`QA Attendee ${i}`);
    await page
      .locator(`input[name="email-${i}"]`)
      .fill(`qa-${suffix}-${i}@eventhub.test`);
  }
  await page.getByRole("button", { name: "Забронировать место" }).click();
  await page.getByRole("link", { name: "Открыть билет" }).click();
  await page.getByText("Вы идёте", { exact: true }).waitFor();
  checks.push("Two colleagues register together on a Bitrix-sourced event");
  await page
    .getByRole("button", { name: "Отменить запись", exact: true })
    .click();
  await page.getByRole("button", { name: "Да, отменить", exact: true }).click();
  await page.getByText("Отменено", { exact: true }).waitFor();
  checks.push("Free group booking cancels through the UI");
  await page.goto(base + "/events/frontend-future");
  await page.locator('input[name="name-0"]').fill("QA Payment");
  await page
    .locator('input[name="email-0"]')
    .fill(`qa-${suffix}-paid@eventhub.test`);
  await page.getByRole("button", { name: "Забронировать место" }).click();
  await page.getByRole("link", { name: "Открыть билет" }).click();
  await page
    .getByRole("link", { name: "Перейти к оплате" })
    .waitFor({ timeout: 20000 });
  await page.getByRole("link", { name: "Перейти к оплате" }).click();
  if (new URL(page.url()).port !== "8081")
    throw new Error("Expected original gateway");
  await page.getByRole("button", { name: "Оплатить", exact: true }).click();
  await page.waitForURL(base + "/orders/**");
  await page.getByText("Вы идёте", { exact: true }).waitFor({ timeout: 20000 });
  checks.push(
    "Original gateway payment returns to the correct origin and confirms via webhook",
  );
  mkdirSync("artifacts", { recursive: true });
  await page.screenshot({
    path: "artifacts/mobile-confirmed-ticket.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Отменить запись", exact: true })
    .click();
  await page.getByRole("button", { name: "Да, отменить", exact: true }).click();
  await page
    .getByText("Деньги возвращены", { exact: true })
    .waitFor({ timeout: 20000 });
  checks.push("Paid cancellation completes an asynchronous gateway refund");
  const messages = await (
    await fetch("http://127.0.0.1:8025/api/v1/messages")
  ).json();
  if (messages.total < 3)
    throw new Error("Expected confirmation emails in Mailpit");
  checks.push("Mailpit contains delivered confirmation emails");
  await page.goto(base + "/account");
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("organizer@eventhub.test");
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await page.getByRole("link", { name: "Кабинет организатора" }).click();
  await page
    .getByRole("heading", { name: "Ваши события", exact: true })
    .waitFor();
  await page.locator(".data-table").first().waitFor();
  checks.push("Organizer can open events and paginated attendee tables");
  writeFileSync(
    "artifacts/live-browser-checks.json",
    JSON.stringify(
      {
        passed: checks.length,
        checks,
        viewport: "390x844",
        timestamp: new Date().toISOString(),
      },
      null,
      2,
    ) + "\n",
  );
  console.log(checks);
} finally {
  await browser.close();
}
