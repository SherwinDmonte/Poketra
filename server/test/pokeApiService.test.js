const test = require('node:test');
const assert = require('node:assert/strict');
const {
  fetchDamageMoveOptions,
  getCachedValue,
} = require('../services/pokeApiService');

test('move metadata is fetched concurrently and limited to four damage moves', async () => {
  let activeRequests = 0;
  let peakRequests = 0;
  const movePool = Array.from({ length: 8 }, (_, index) => ({
    move: {
      name: `move-${index}`,
      url: `https://example.test/move/${index}`,
    },
  }));

  const moves = await fetchDamageMoveOptions(movePool, async (url) => {
    activeRequests += 1;
    peakRequests = Math.max(peakRequests, activeRequests);
    await new Promise((resolve) => setTimeout(resolve, 5));
    activeRequests -= 1;
    const index = Number(url.split('/').at(-1));
    return {
      power: index === 0 ? null : 40 + index,
      type: 'normal',
      pp: 20,
    };
  });

  assert.ok(peakRequests > 1);
  assert.equal(moves.length, 4);
  assert.deepEqual(
    moves.map(({ name }) => name),
    ['move 1', 'move 2', 'move 3', 'move 4'],
  );
});

test('failed or non-damaging move requests are ignored', async () => {
  const moves = await fetchDamageMoveOptions(
    [
      { move: { name: 'status', url: 'status' } },
      { move: { name: 'failed', url: 'failed' } },
      { move: { name: 'ember', url: 'ember' } },
    ],
    async (url) => {
      if (url === 'failed') throw new Error('offline');
      if (url === 'status') return { power: null, type: 'normal', pp: 20 };
      return { power: 40, type: 'fire', pp: 25 };
    },
  );

  assert.deepEqual(moves, [
    { name: 'ember', power: 40, type: 'fire', pp: 25 },
  ]);
});

test('concurrent cache misses share one in-flight request', async () => {
  const cacheKey = `test_${Date.now()}_${Math.random()}`;
  let loaderCalls = 0;
  const loader = async () => {
    loaderCalls += 1;
    await new Promise((resolve) => setTimeout(resolve, 5));
    return { value: 42 };
  };

  const values = await Promise.all([
    getCachedValue(cacheKey, loader),
    getCachedValue(cacheKey, loader),
    getCachedValue(cacheKey, loader),
  ]);

  assert.equal(loaderCalls, 1);
  assert.deepEqual(values, [{ value: 42 }, { value: 42 }, { value: 42 }]);
  assert.deepEqual(await getCachedValue(cacheKey, loader), { value: 42 });
  assert.equal(loaderCalls, 1);
});
