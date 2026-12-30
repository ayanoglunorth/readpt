// Keys and voices of the cloud services, from .env (see .env.example). EXPO_PUBLIC_* values are compiled into the app, so this is for a
// personal build only; a published app keeps the keys on a server and src/llm.ts and src/voice.ts call that instead.
// (Each variable is written out in full: Expo replaces only `process.env.EXPO_PUBLIC_NAME` spelled exactly like that.)
export const CFG = {
  gemini: process.env.EXPO_PUBLIC_GEMINI_KEY ?? '',
  geminiModels: (process.env.EXPO_PUBLIC_GEMINI_MODELS || 'gemini-2.5-flash-lite,gemini-3.5-flash-lite').split(',').map((s: string) => s.trim()).filter(Boolean),
  azureKey: process.env.EXPO_PUBLIC_AZURE_KEY ?? '',
  azureRegion: process.env.EXPO_PUBLIC_AZURE_REGION || 'westeurope',
  azureVoice: { tr: process.env.EXPO_PUBLIC_AZURE_VOICE_TR || 'tr-TR-EmelNeural', en: process.env.EXPO_PUBLIC_AZURE_VOICE_EN || 'en-US-AvaMultilingualNeural' },
  googleKey: process.env.EXPO_PUBLIC_GOOGLE_TTS_KEY ?? '',
  googleVoice: { tr: process.env.EXPO_PUBLIC_GOOGLE_VOICE_TR || 'tr-TR-Chirp3-HD-Aoede', en: process.env.EXPO_PUBLIC_GOOGLE_VOICE_EN || 'en-US-Chirp3-HD-Aoede' },
};
