const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000" : "https://neurovoice-f5sc.onrender.com");

/** Sends a WAV file for analysis. Throws an Error whose message can be shown to the user. */
export async function predictVoice(wavFile) {
  const body = new FormData();
  body.append("file", wavFile, wavFile.name);

  let response;
  try {
    response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(120_000), // The free server can need over a minute to wake up.
    });
  } catch {
    throw new Error("The NeuroVoice server could not be reached. Try again in a moment.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.detail?.error ?? "The recording could not be analysed. Try again.");
  }
  return data;
}
