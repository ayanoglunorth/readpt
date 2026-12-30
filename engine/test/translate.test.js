import test from 'node:test';
import assert from 'node:assert';
import DS from '../index.js';

const fail = async () => { throw new Error('down'); };
const none = async () => null;
const steps = o => ({ ai: none, device: none, ms: none, ...o });

test('translateChain: Cloudflare first, then the phone, then Azure', async () => {
  const order = [];
  const step = name => async () => { order.push(name); return null; };
  assert.strictEqual(await DS.translateChain({ ai: step('ai'), device: step('device'), ms: step('ms') }), null);
  assert.deepStrictEqual(order, ['ai', 'device', 'ms']);
});

test('translateChain: stops at the first answer and says where it came from', async () => {
  assert.deepStrictEqual(await DS.translateChain(steps({ ai: async () => 'kasvetli', device: fail })), { text: 'kasvetli', from: 'ai' });
  assert.deepStrictEqual(await DS.translateChain(steps({ ai: fail, device: async () => 'loş' })), { text: 'loş', from: 'device' });
  assert.deepStrictEqual(await DS.translateChain(steps({ ai: fail, device: fail, ms: async () => 'sönük' })), { text: 'sönük', from: 'ms' });
});
