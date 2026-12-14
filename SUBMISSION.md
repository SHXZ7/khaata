# Khaata · Option 1

A shopkeeper weighing rice may have both hands busy when a customer asks for credit. Khaata lets them record a sale and correct a partial payment by voice before saving.

The first Gemini Live connection failed because the token defaulted to text. Setting audio explicitly fixed it. During my own trial the screen sometimes stayed on “Listening” without a reply. I added a microphone selector, a level meter and silence warnings. Voice worked on retry, though I couldn't isolate the original cause.

Corrections also needed care. Each new preview replaces the previous reference. Tests check that an old confirmation cannot save the wrong amount or save the same entry twice.

An independent user trial is still pending. With another week I would test refusals and name recognition in a noisy shop, add customer nicknames and build a backup and restore flow.

Built with Codex, Next.js, React, the Gemini Live SDK, Web Audio, browser storage and Playwright.
