import { prompt, tools } from "../../../assistant.js";
import { GoogleGenAI } from "@google/genai";
export async function POST(request) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host"))
    return new Response(null, { status: 403 });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey)
    return Response.json(
      {
        error:
          "Add GEMINI_API_KEY to .env.local and restart Next.js to enable voice.",
      },
      { status: 503 },
    );
  const model = process.env.GEMINI_MODEL || "gemini-3.1-flash-live-preview";
  try {
    const client = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1alpha" },
    });
    const token = await client.authTokens.create({
      config: {
        uses: 1,
        newSessionExpireTime: new Date(Date.now() + 60000).toISOString(),
        expireTime: new Date(Date.now() + 900000).toISOString(),
        liveConnectConstraints: {
          model,
          config: {
            responseModalities: ["AUDIO"],
            systemInstruction: prompt,
            tools,
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        },
      },
    });
    return Response.json(
      { token: token.name, model },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error.status === 429
            ? "Gemini quota reached. Try again later."
            : "Voice token unavailable. Check the server key and Gemini access.",
      },
      { status: 502 },
    );
  }
}
