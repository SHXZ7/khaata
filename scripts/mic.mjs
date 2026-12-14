import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  await page.route("**/api/token", (r) =>
    r.fulfill({
      json: {
        token: "auth_tokens/test",
        model: "gemini-3.1-flash-live-preview",
      },
    }),
  );
  await page.routeWebSocket(/generativelanguage/, (ws) =>
    ws.onMessage((data) => {
      if (JSON.parse(data.toString()).setup)
        ws.send(Buffer.from(JSON.stringify({ setupComplete: {} })));
    }),
  );
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const target = context.createMediaStreamDestination();
      const tone = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0;
      tone.connect(gain).connect(target);
      tone.start();
      window.unmute = () => (gain.gain.value = 0.2);
      return target.stream;
    };
  });
  await page.goto("http://127.0.0.1:3000");
  await page.getByLabel("Start conversation").click();
  await page.getByText(/No sound detected/).waitFor();
  await page.evaluate(() => window.unmute());
  await page.waitForFunction(
    () => document.querySelector("meter")?.value > 0.1,
  );
  await page
    .getByText(/Sound detected, but no reply/)
    .waitFor({ timeout: 14000 });
  await page.getByLabel("End conversation").click();
  console.log("Silent input, level meter and missing reply checks passed");
} finally {
  await browser.close();
}
