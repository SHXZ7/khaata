# Khaata · A Hinglish voice ledger for kirana stores

**Option 1 · Voice agent** · [Try Khaata](https://khaata-zeta.vercel.app/) · [Source code and prompts](https://github.com/SHXZ7/khaata)

## Why I built it

A shopkeeper weighing rice may have both hands busy when a customer asks for credit. I wanted them to be able to say, “Rahul ko ₹500 udhaar likh do, usne ₹200 abhi diye hain.” Khaata checks which Rahul they mean, calculates the new balance in code and asks for confirmation before saving.

## What I learned from testing

The person who tried Khaata said he could see himself using it day to day. He liked being able to say a name and an amount to keep each person’s account separate. If he was unsure how much someone owed, he could ask about that person by name and follow up in the same conversation.

I built Khaata around recording transactions. His feedback made me realize how useful it is to be able to double-check one just as easily.

## What broke

Gemini Live initially disconnected because the session defaulted to text. I set the response mode to audio. Later, the app sometimes stayed on “Listening” after I spoke. I added a microphone selector, an input meter and silence warnings. Voice worked on retry, but I couldn’t isolate the cause.

## With another week

I’d test similar-sounding names in a noisy shop and add backups. For this prototype, the ledger stays in one browser, so clearing site data erases it.

## Tools

I used ChatGPT and Codex for planning, implementation and debugging, Gemini Live for speech and tool calls, Next.js, React and Web Audio for the app, Playwright for browser tests and Vercel for hosting.
