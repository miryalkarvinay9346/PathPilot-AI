import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AiResponseCache,
  createAiRequestKey,
  InFlightRequestDeduper,
} from './aiCache';

test('createAiRequestKey produces identical keys regardless of object key order', () => {
  const k1 = createAiRequestKey('/api/ai/next-move', {
    a: 1,
    profile: { name: 'Alex', branch: 'CSE' },
  });
  const k2 = createAiRequestKey('/api/ai/next-move', {
    profile: { branch: 'CSE', name: 'Alex' },
    a: 1,
  });
  const k3 = createAiRequestKey('/api/ai/next-move', {
    profile: { branch: 'ECE', name: 'Alex' },
    a: 1,
  });

  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test('AiResponseCache respects TTL expiration and LRU eviction', () => {
  const cache = new AiResponseCache(2, 1000);
  cache.set('k1', { v: 1 }, 100);
  cache.set('k2', { v: 2 }, 100);
  assert.deepEqual(cache.get('k1', 200), { v: 1 }); // Refreshes k1 as most recent

  cache.set('k3', { v: 3 }, 200); // Should evict k2
  assert.equal(cache.get('k2', 200), undefined);
  assert.deepEqual(cache.get('k1', 500), { v: 1 });
  assert.deepEqual(cache.get('k3', 500), { v: 3 });

  // Expired after TTL
  assert.equal(cache.get('k1', 1101), undefined);
  cache.clear();
  assert.equal(cache.size(), 0);
});

test('InFlightRequestDeduper coalesces simultaneous calls and clears after settle', async () => {
  const deduper = new InFlightRequestDeduper();
  let calls = 0;

  const factory = () =>
    new Promise<{ ok: number }>((resolve) => {
      calls += 1;
      setTimeout(() => resolve({ ok: calls }), 15);
    });

  const [r1, r2] = await Promise.all([
    deduper.run('same-key', factory),
    deduper.run('same-key', factory),
  ]);

  assert.equal(calls, 1);
  assert.deepEqual(r1, { ok: 1 });
  assert.deepEqual(r2, { ok: 1 });
  assert.equal(deduper.activeCount(), 0);

  const r3 = await deduper.run('same-key', factory);
  assert.equal(calls, 2);
  assert.deepEqual(r3, { ok: 2 });
});
