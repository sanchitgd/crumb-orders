// End-to-end check of the whole stack (Next.js + Spring Boot) in a real browser.
// Uses the Microsoft Edge or Chrome already on the machine, so no browser download is needed.
//
//   node e2e/smoke.mjs [screenshotDir]
//   BASE_URL=http://localhost:3000 BROWSER=chrome node e2e/smoke.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.argv[2];
const channel = process.env.BROWSER === "chrome" ? "chrome" : "msedge";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let passed = 0;
async function step(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    console.error(`  ✗ ${name}\n    ${e.message.split("\n")[0]}`);
    throw e;
  }
}
function assert(ok, message) {
  if (!ok) throw new Error(message);
}
// Next.js 16 keeps recently visited pages mounted but hidden, so only look at what is on screen.
const onScreen = (locator) => locator.filter({ visible: true });
const visible = (locator, timeout = 8000) => onScreen(locator).first().waitFor({ state: "visible", timeout });

const browser = await chromium.launch({ channel, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await context.newPage();
const label = (text) => onScreen(page.getByLabel(text, { exact: true }));
const consoleErrors = [];
page.on("console", (m) => {
  // The wrong-password and validation checks below cause 400/401 responses on purpose.
  if (m.type() === "error" && !/status of 40[01]/.test(m.text())) consoleErrors.push(m.text());
});
page.on("pageerror", (e) => consoleErrors.push(e.message));
const shot = async (name) => {
  if (!SHOTS) return;
  await page.waitForTimeout(1600); // let charts finish animating
  await page.screenshot({ path: join(SHOTS, `${name}.png`) });
};
const signIn = async (who) => {
  await page.goto(`${BASE}/login`);
  await page.getByRole("button", { name: new RegExp(who) }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(`${BASE}/`);
};

console.log(`Smoke test against ${BASE} (${channel})`);
try {
  await step("signed-out users are sent to sign-in", async () => {
    await page.goto(`${BASE}/orders`);
    await page.waitForURL(`${BASE}/login`);
    await shot("01-login");
  });

  await step("a wrong password shows the server's message", async () => {
    await label("Email").fill("owner@crumbandco.test");
    await label("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await visible(page.getByText("Wrong email or password."));
  });

  await step("the owner signs in and sees the dashboard", async () => {
    await signIn("Owner");
    await visible(page.getByRole("heading", { name: "Hello, Maya" }));
    await visible(page.getByText("Revenue per day"));
    await visible(page.locator(".recharts-area-curve"));
    const kpis = await page.locator(".tabular.text-2xl").allInnerTexts();
    assert(kpis.length === 4 && kpis[0].startsWith("$"), `expected 4 KPI cards, got ${JSON.stringify(kpis)}`);
    await visible(page.getByText("Best sellers"));
    await shot("02-dashboard");
  });

  await step("the date range switch reloads the numbers", async () => {
    await page.getByRole("button", { name: "30 days" }).click();
    await visible(page.getByText(/last 30 days/));
    await page.getByRole("button", { name: "14 days" }).click();
    await visible(page.getByText(/last 14 days/));
  });

  await step("orders can be searched and filtered", async () => {
    await page.getByRole("link", { name: "Orders", exact: true }).click();
    await page.waitForURL(`${BASE}/orders`);
    await visible(page.getByText(/Showing 1–10 of/));
    await shot("03-orders");

    await label("Search orders").fill("patel");
    await page.waitForFunction(() => {
      const rows = [...document.querySelectorAll("tbody tr")];
      return rows.length > 0 && rows.every((r) => r.textContent.toLowerCase().includes("patel"));
    }, null, { timeout: 8000 });
    await label("Search orders").fill("");

    await page.getByRole("tab", { name: "Ready" }).click();
    await page.waitForFunction(() => {
      const rows = [...document.querySelectorAll("tbody tr")];
      return rows.length > 0 && rows.every((r) => r.textContent.includes("Ready") && !r.textContent.includes("Baking"));
    }, null, { timeout: 8000 });
    await page.getByRole("tab", { name: "All" }).click();
  });

  let orderUrl;
  await step("a new order is validated, saved and priced by the server", async () => {
    await page.getByRole("link", { name: "New order" }).click();
    await page.waitForURL(`${BASE}/orders/new`);
    await visible(label("Product 1"));
    await page.getByRole("button", { name: "Create order" }).click();
    await visible(page.getByText("Enter the customer's name"));
    await visible(page.getByText("Pick a product"));

    await label("Name").fill("Lena Fischer");
    await label("Email").fill("lena.fischer@example.com");
    // A message goes away once its field is edited.
    await page.getByText("Enter the customer's name").first().waitFor({ state: "hidden" });
    await page.getByRole("radio", { name: "Phone" }).click();
    await label("Notes (optional)").fill("Cake message: Happy 8th birthday, Leo!");
    await label("Product 1").selectOption({ label: "Celebration cake (8 inch) · $38.00" });
    await page.getByRole("button", { name: "+ Add item" }).click();
    await label("Product 2").selectOption({ label: "Butter croissant · $3.20" });
    await label("Quantity 2").fill("6");
    await visible(page.getByText("$57.20"));
    await shot("04-new-order");

    await page.getByRole("button", { name: "Create order" }).click();
    await page.waitForURL(/\/orders\/\d+$/);
    orderUrl = page.url();
    await visible(page.getByRole("heading", { name: /^CR-\d+$/ }));
    await visible(page.getByText("$57.20"));
  });

  await step("the order moves through the bakery steps", async () => {
    await page.getByRole("button", { name: "Start baking" }).click();
    await visible(page.getByRole("button", { name: "Mark ready" }));
    await shot("05-order-detail");
    await page.getByRole("button", { name: "Mark ready" }).click();
    await page.getByRole("button", { name: "Complete" }).click();
    await page.getByRole("button", { name: "Cancel order" }).waitFor({ state: "detached" });
  });

  await step("the owner can add a product", async () => {
    await page.getByRole("link", { name: "Products", exact: true }).click();
    await visible(page.getByRole("cell", { name: "Sourdough loaf" }));
    await shot("06-products");
    const name = `Test scone ${Date.now().toString(36)}`; // unique, so the test can run again on the same data
    await page.getByRole("button", { name: "Add product" }).click();
    await label("Name").fill(name);
    await label("Category").fill("Pastry");
    await label("Price").fill("0");
    await page.getByRole("button", { name: "Save" }).click();
    await visible(page.getByText("Price must be at least 0.01"));
    await label("Price").fill("2.80");
    await page.getByRole("button", { name: "Save" }).click();
    await visible(page.getByRole("cell", { name }));
  });

  await step("staff can work on orders but can't edit products", async () => {
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL(`${BASE}/login`);
    await signIn("Staff");
    await visible(page.getByRole("heading", { name: "Hello, Sam" }));
    await page.goto(`${BASE}/products`);
    await visible(page.getByText("Only the owner account can change products."));
    assert((await page.getByRole("button", { name: "Add product" }).count()) === 0, "staff should not see Add product");
    await page.goto(orderUrl);
    await visible(page.getByText("Lena Fischer"));
  });

  await step("no errors in the browser console", async () => {
    assert(consoleErrors.length === 0, `console errors: ${consoleErrors.join(" | ")}`);
  });

  await step("an unknown order shows a clear message", async () => {
    await page.goto(`${BASE}/orders/999999`); // runs after the console check: the 404 here is expected
    await visible(page.getByText("Order 999999 doesn't exist."));
  });

  console.log(`\n${passed} checks passed`);
} catch {
  console.error(`\nFailed after ${passed} passing checks`);
  if (SHOTS) await page.screenshot({ path: join(SHOTS, "failure.png") });
  process.exitCode = 1;
} finally {
  await browser.close();
}
