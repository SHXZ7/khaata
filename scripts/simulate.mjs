import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => console.log(e.message));
  await p.route("**/api/token", (route) =>
    route.fulfill({
      json: {
        token: "auth_tokens/test",
        model: "gemini-3.1-flash-live-preview",
      },
    }),
  );
  let heard = false;
  await p.routeWebSocket(/generativelanguage/, (ws) => {
    const send = (obj) => ws.send(Buffer.from(JSON.stringify(obj)));
    const call = (name, args) =>
      send({ toolCall: { functionCalls: [{ name, args, id: name }] } });
    const say = (text) =>
      send({ serverContent: { inputTranscription: { text } } });
    ws.onMessage((raw) => {
      const m = JSON.parse(raw.toString());
      if (m.setup) send({ setupComplete: {} });
      if (m.realtimeInput && !heard) {
        heard = true;
        say("Rahul Sharma 175 credit");
        call("preview", { name: "Rahul Sharma", credit: 175 });
      }
      const result = m.toolResponse?.functionResponses[0];
      if (result?.name === "preview") {
        send({
          serverContent: {
            outputTranscription: { text: "Confirm?" },
            modelTurn: {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/pcm;rate=24000",
                    data: Buffer.alloc(4800).toString("base64"),
                  },
                },
              ],
            },
          },
        });
        send({ serverContent: { turnComplete: true } });
        say("yes");
        call("confirm", { reference: result.response.reference });
      }
    });
  });
  await p.goto("http://127.0.0.1:3000");
  await p.getByLabel("Start conversation").click();
  await p.getByText(/Saved · ₹495 due/).waitFor();
  await p.getByLabel("End conversation").click();
  console.log("Simulated voice round trip passed");
} finally {
  await browser.close();
}
