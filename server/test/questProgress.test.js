const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildQuestProgressPipeline,
  calculateQuestProgress,
  deterministicQuestSelection,
  getQuestCycle,
} = require('../utils/questProgress');

const DEFINITIONS = Array.from({ length: 8 }, (_, index) => ({
  questId: `quest_${index + 1}`,
}));

test('quest cycles use stable UTC daily and Monday-based weekly boundaries', () => {
  const now = new Date('2026-07-26T23:59:59.999Z');
  const daily = getQuestCycle('daily', now);
  const weekly = getQuestCycle('weekly', now);

  assert.equal(daily.cycleKey, 'daily:2026-07-26');
  assert.equal(daily.startsAt.toISOString(), '2026-07-26T00:00:00.000Z');
  assert.equal(daily.expiresAt.toISOString(), '2026-07-27T00:00:00.000Z');

  assert.equal(weekly.cycleKey, 'weekly:2026-07-20');
  assert.equal(weekly.startsAt.toISOString(), '2026-07-20T00:00:00.000Z');
  assert.equal(weekly.expiresAt.toISOString(), '2026-07-27T00:00:00.000Z');
});

test('quest selection is deterministic without mutating definitions', () => {
  const originalOrder = DEFINITIONS.map(({ questId }) => questId);
  const first = deterministicQuestSelection(
    DEFINITIONS,
    3,
    'trainer-42',
    'daily:2026-07-24',
  );
  const simultaneous = deterministicQuestSelection(
    DEFINITIONS,
    3,
    'trainer-42',
    'daily:2026-07-24',
  );
  const nextCycle = deterministicQuestSelection(
    DEFINITIONS,
    3,
    'trainer-42',
    'daily:2026-07-25',
  );

  assert.deepEqual(simultaneous, first);
  assert.notDeepEqual(nextCycle, first);
  assert.deepEqual(
    DEFINITIONS.map(({ questId }) => questId),
    originalOrder,
  );
});

test('quest progress helper caps progress and completes at the target', () => {
  assert.deepEqual(calculateQuestProgress(1, 3, 1), {
    progress: 2,
    completed: false,
  });
  assert.deepEqual(calculateQuestProgress(2, 3, 5), {
    progress: 3,
    completed: true,
  });
  assert.deepEqual(calculateQuestProgress(2, 3, -1), {
    progress: 2,
    completed: false,
  });
});

test('quest progress pipeline derives completion from the atomic increment', () => {
  assert.deepEqual(buildQuestProgressPipeline(2), [
    {
      $set: {
        progress: {
          $min: [
            '$target',
            {
              $add: [{ $ifNull: ['$progress', 0] }, 2],
            },
          ],
        },
      },
    },
    {
      $set: {
        completed: { $gte: ['$progress', '$target'] },
      },
    },
  ]);
  assert.deepEqual(buildQuestProgressPipeline(0), []);
});
