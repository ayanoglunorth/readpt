// The order a word's meaning is asked for: the Cloudflare model, then the phone's own translator, then Azure. Pure.
import { DS } from './ds.js';

// steps: { ai, device, ms }, each an async () => meaning or null. A step that throws counts as no answer.
// Returns { text, from: 'ai' | 'device' | 'ms' } from the first one that answers, else null.
DS.translateChain = async steps => {
  for (const from of ['ai', 'device', 'ms']) {
    try {
      const text = await steps[from]();
      if (text) return { text, from };
    } catch { /* the next one */ }
  }
  return null;
};

export default DS;
