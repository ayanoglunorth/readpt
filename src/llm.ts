// One question to the model (Gemini, text only: the learner's voice never leaves the phone). Models are tried in order; a bad key stops at once.
import { CFG } from './config';

export const hasLlm = () => !!CFG.gemini;

export async function ask(system: string, user: string, signal?: AbortSignal): Promise<string> {
  if (!CFG.gemini) throw new Error('Gemini anahtarı yok');
  let why = 'cevap boş';
  for (const model of CFG.geminiModels) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': CFG.gemini },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { maxOutputTokens: 400, temperature: 0.7 } }),
    });
    if (r.ok) {
      const j = await r.json();
      const text = ((j?.candidates?.[0]?.content?.parts ?? []) as { text?: string }[]).map(p => p.text ?? '').join('').trim();
      if (text) return text;
      continue;
    }
    why = `${model}: ${r.status}`;
    if (r.status === 401 || r.status === 403) break; // the key, not the model
  }
  throw new Error(why);
}
