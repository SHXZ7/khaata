import { prompt, tools } from "./assistant.js";
export function voice(agent, update, deviceId = "", onDevices = () => {}) {
  let ready = false,
    lastFrame = 0,
    lastSound = 0,
    waiting = 0,
    level = 0,
    monitor,
    sourceNode;
  let state = { status: "Connecting…" };
  function render(patch) {
    if (closed) return;
    state = { ...state, ...patch };
    update(state);
  }
  function received() {
    waiting = 0;
    render({ hint: "" });
  }
  function watch() {
    const now = performance.now();
    if (now - lastFrame > 4000)
      return stop(
        "Microphone stalled. Choose a different input or try Chrome.",
      );
    const hint =
      waiting && now - waiting > 9000
        ? "Sound detected, but no reply yet. Pause briefly or restart the mic."
        : !lastSound && now - ready > 4500
          ? "No sound detected. Check mute or choose another microphone."
          : "";
    render({ level, hint });
  }
  function capture({ data }) {
    if (closed || !ready) return;
    lastFrame = performance.now();
    let sum = 0;
    for (const v of data) sum += v * v;
    const rms = Math.sqrt(sum / data.length) / 32768;
    level = Math.min(1, rms * 14);
    if (rms > 0.004 && !playing.size) {
      lastSound = lastFrame;
      waiting ||= lastFrame;
    }
    if (state.status === "Checking mic…") render({ status: "Listening" });
    try {
      session.sendRealtimeInput({
        audio: {
          mimeType: "audio/pcm;rate=16000",
          data: btoa(String.fromCharCode(...new Uint8Array(data.buffer))),
        },
      });
    } catch {
      stop("Could not send microphone audio. Reconnect to try again.");
    }
  }
  async function connectMic() {
    render({ status: "Checking mic…" });
    const track = stream.getAudioTracks()[0];
    track.onended = () =>
      stop("Microphone disconnected. Choose another input.");
    recorder.onprocessorerror = () =>
      stop("Recording failed. Restart the microphone.");
    recorder.port.onmessage = capture;
    sourceNode = ctx.createMediaStreamSource(stream);
    sourceNode.connect(recorder);
    recorder.connect(ctx.destination);
    ready = lastFrame = performance.now();
    monitor = setInterval(watch, 150);
    if (ctx.state !== "running") await ctx.resume();
  }

  let closed = false,
    stream,
    ctx,
    session,
    recorder,
    at = 0,
    caption = "",
    speaker = "",
    timer;
  const playing = new Set();
  function interrupt() {
    for (const source of playing) source.stop();
    playing.clear();
    at = 0;
  }
  function stop(error = "") {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    clearInterval(monitor);
    sourceNode?.disconnect();
    interrupt();
    stream?.getTracks().forEach((t) => t.stop());
    recorder?.disconnect();
    ctx?.close();
    session?.close();
    agent.clear();
    update({ error });
  }
  function message(m) {
    if (closed) return;
    if (m.setupComplete) {
      clearTimeout(timer);
      connectMic().catch(() => stop("Cannot start audio capture. Try Chrome."));
    }
    const c = m.serverContent;
    if (c?.modelTurn || c?.outputTranscription || m.toolCall) received();
    if (c?.interrupted) interrupt();
    if (c?.inputTranscription?.text || c?.outputTranscription?.text) {
      const who = c.inputTranscription?.text ? "You" : "Khaata";
      if (speaker !== who) {
        speaker = who;
        caption = "";
        if (who === "You") agent.nextTurn();
      }
      caption += c.inputTranscription?.text || c.outputTranscription.text;
      render({
        status: who === "You" ? "Listening" : "Speaking",
        caption: who + " · " + caption.slice(-180),
      });
    }
    for (const p of c?.modelTurn?.parts || []) {
      if (!p.inlineData?.data) continue;
      const bytes = Uint8Array.from(atob(p.inlineData.data), (x) =>
        x.charCodeAt(0),
      );
      const samples = new Int16Array(bytes.buffer);
      const audio = ctx.createBuffer(1, samples.length, 24000);
      audio.copyToChannel(
        Float32Array.from(samples, (v) => v / 32768),
        0,
      );
      const source = ctx.createBufferSource();
      source.buffer = audio;
      source.connect(ctx.destination);
      at = Math.max(at, ctx.currentTime);
      playing.add(source);
      source.onended = () => {
        playing.delete(source);
        if (!closed && !playing.size) render({ status: "Listening", caption });
      };
      source.start(at);
      at += audio.duration;
    }
    if (c?.turnComplete) speaker = "";
    if (m.toolCall)
      session.sendToolResponse({
        functionResponses: m.toolCall.functionCalls.map((call) => ({
          id: call.id,
          name: call.name,
          response: agent.call(call),
        })),
      });
  }
  async function begin() {
    try {
      ctx = new AudioContext();
      await ctx.resume();
      const response = await fetch("/api/token", { method: "POST" });
      const { token, model, error } = await response.json();
      if (error) return stop(error);
      if (closed) return;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
          echoCancellation: true,
          autoGainControl: true,
          noiseSuppression: true,
          channelCount: 1,
        },
      });
      if (closed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      navigator.mediaDevices
        .enumerateDevices()
        .then((list) => onDevices(list.filter((d) => d.kind === "audioinput")))
        .catch(() => {});
      await ctx.audioWorklet.addModule("/recorder.js?v=2");
      recorder = new AudioWorkletNode(ctx, "recorder");
      const { GoogleGenAI, Modality } = await import("@google/genai");
      if (closed) return;
      const ai = new GoogleGenAI({
        apiKey: token,
        httpOptions: { apiVersion: "v1alpha" },
      });
      timer = setTimeout(
        () => stop("Voice connection timed out. Try again."),
        20000,
      );
      session = await ai.live.connect({
        model,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: prompt,
          tools,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onmessage: message,
          onerror: () =>
            stop("Voice connection failed. Check Gemini Live access."),
          onclose: (e) =>
            stop("Voice disconnected (" + e.code + "). Try again."),
        },
      });
      if (closed) session.close();
    } catch (e) {
      stop(
        e.name === "NotAllowedError"
          ? "Allow microphone access in your browser to talk."
          : e.name === "NotFoundError"
            ? "No microphone detected."
            : "Could not start voice. Check the connection and microphone.",
      );
    }
  }
  begin();
  return () => stop();
}
