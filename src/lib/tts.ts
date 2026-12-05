/**
 * Text-to-speech via Gemini's native audio generation (generateContent with
 * responseModalities: ["AUDIO"]), separate from the Strands agent above since TTS is a
 * plain model call, not part of the agent/tool loop. Mirrors the "Voice" layer pharma AI
 * copilots actually lead with — this demo is text-first, but reading the grounded answer aloud is the
 * obvious next step toward that.
 *
 * Calls the REST endpoint directly instead of going through @google/genai's
 * `models.generateContent`: the installed SDK version (3.6.1) serializes this particular
 * request as a mix of snake_case and camelCase keys (`generation_config.speechConfig`), which
 * the API rejects outright. The identical payload in full camelCase (`generationConfig.
 * speechConfig`) is accepted, so this bypasses the SDK's broken serialization for just this call.
 */

const DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";
const DEFAULT_VOICE = "Kore"; // "Firm" style — reads as clinical/precise, fits a drug-info agent.
const SAMPLE_RATE = 24000;

function pcmToWav(pcm: Buffer, sampleRate = SAMPLE_RATE): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * 2; // mono, 16-bit
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

interface GenerateContentAudioResponse {
  candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[];
  error?: { message?: string };
}

export async function synthesizeSpeech(text: string): Promise<Buffer> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set. Copy .env.example to .env.local and add your key.");
  }

  const modelId = process.env.GEMINI_TTS_MODEL_ID || DEFAULT_TTS_MODEL;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: DEFAULT_VOICE } } },
        },
      }),
    }
  );

  const json = (await res.json()) as GenerateContentAudioResponse;
  if (!res.ok) {
    throw new Error(json.error?.message || `Gemini TTS request failed with status ${res.status}.`);
  }

  const base64 = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData
    ?.data;
  if (!base64) {
    throw new Error("Gemini TTS returned no audio data.");
  }

  return pcmToWav(Buffer.from(base64, "base64"));
}
