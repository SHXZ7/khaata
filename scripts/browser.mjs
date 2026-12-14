import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir(".preview", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1366, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto("http://127.0.0.1:3000");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.getByText("Top outstanding").waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: ".preview/" + width + ".png" });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("New entry");
    await p.locator("select").selectOption("Rahul Sharma");
    await p.locator("[name=credit]").fill("175");
    await p.locator("[name=paid]").fill("100");
    await p
      .locator("dialog")
      .screenshot({ path: ".preview/entry" + width + ".png" });
    await p.getByText("₹395", { exact: true }).first().waitFor();
    await p.locator("[name=paid]").fill("500");
    await p.locator("dialog").getByRole("alert").waitFor();
    assert.ok(
      await p.getByRole("button", { name: "Review entry" }).isDisabled(),
    );
    await p.locator("[name=paid]").fill("100");
    await click("Review entry");
    await click("Edit amounts");
    await click("Review entry");
    await click("Confirm entry");
    await p.reload();
    await p
      .getByRole("button", { name: /Rahul Sharma/ })
      .first()
      .click();
    await click("Undo entry");
    await click("Confirm undo");
    await p.getByText("Undone", { exact: true }).waitFor();
    console.log(width, "passed");
    await p.close();
  }
} finally {
  await browser.close();
}

