# Khaata

A Next.js voice ledger for a shopkeeper who is weighing goods while customers buy on credit. The demo starts with fictional transactions for Sharma Stores. Use a fresh Chrome profile or incognito window for a clean demo.

## Run locally

Use Node 22 and npm. Run `npm ci`, copy `.env.example` to `.env.local` if missing, and set GEMINI_API_KEY from [Google AI Studio](https://aistudio.google.com/apikey). Keep this file private. The optional GEMINI_MODEL variable defaults to gemini-3.1-flash-live-preview. Check that your project supports Live audio and ephemeral tokens. Restart after editing environment variables.

Run `npm run dev -- -H 127.0.0.1` and open http://127.0.0.1:3000 in Chrome. For production mode run `npm run build` then `npm start -- -H 127.0.0.1`. Manual entry works without a key. Voice requires a microphone, internet and localhost or HTTPS. Press the mic, wait for Listening, speak, then use the square to disconnect. Opening a form or navigating ends the call and discards any preview.

## Real-person trial

With permission, ask someone else to try this scenario in their own words. Record their screen and audio only with their consent. Give them the task without coaching them through the UI.

1. Rahul took 2 kg of rice at ₹60/kg and milk for ₹55 on credit. Let the agent ask which Rahul. Choose Sharma.
2. Before confirming, remember he paid ₹100. Correct the draft. Expect ₹320 + ₹175 − ₹100 = ₹395.
3. Confirm only if correct. Ask for his balance. Check Transactions after refreshing. Try cancelling a second entry and verify nothing changed.
4. Ask what felt confusing. Write down a real quote or observed action, including any failure. For a video keep it under five minutes.

## Walkthrough

- app/api/token/route.js keeps the long-lived key server-side. The browser gets a single-use token. This endpoint has no user authentication or quota controls. Keep the server local until protected.
- public/recorder.js resamples device audio and batches 50 ms of mono PCM at 16 kHz. voice.js uses the Gemini SDK, streams audio and schedules 24 kHz replies. Interruption clears queued playback.
- assistant.js contains the prompt and tool definitions. lookup reads the current ledger. preview creates a reference. A correction invalidates it. confirm requires that reference and a later input transcript. Gemini judges whether the words express consent. A later transcript alone does not prove consent. Test refusals, noise and interruptions before trusting it.
- ledger.js validates whole rupees, rejects overpayment, computes balances from entries and keeps undone records. Only the latest active entry per customer can be reversed. Credit given excludes cash sales. The charts show seven days.
- app/page.jsx owns localStorage and the UI. Voice shares audio and tool results with Google. WhatsApp opens a draft for manual sharing. Use sample data only. Clearing site data loses the ledger. There is no backup or multi-device sync.

## Verification

Run `npm test`. With Chrome installed and the app running on port 3000, run `node scripts/browser.mjs` for desktop and mobile widths, then `node scripts/simulate.mjs` for a fake microphone and simulated Gemini responses. These tests do not establish live model quality or substitute for a human trial.

For 1,000 users, add shop authentication, rate limits and per-shop authorization before issuing tokens. Move entries to transactional storage with unique operation IDs and backups. Measure connection failures, correction frequency and time to save without retaining raw audio.
If Listening stays silent, watch the meter below the voice panel. Choose another input and restart the mic if it stays flat. Run node scripts/mic.mjs to test silence and missing replies locally.
