const { createHash } = require('node:crypto');

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new TypeError('A valid quest cycle date is required');
  }

  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
    ),
  );
}

function getQuestCycle(type, now = new Date()) {
  const dayStart = startOfUtcDay(now);
  let startsAt;
  let duration;

  if (type === 'daily') {
    startsAt = dayStart;
    duration = DAY_MS;
  } else if (type === 'weekly') {
    const daysSinceMonday = (dayStart.getUTCDay() + 6) % 7;
    startsAt = new Date(dayStart.getTime() - daysSinceMonday * DAY_MS);
    duration = 7 * DAY_MS;
  } else {
    throw new TypeError(`Unsupported quest cycle type: ${type}`);
  }

  return {
    cycleKey: `${type}:${startsAt.toISOString().slice(0, 10)}`,
    startsAt,
    expiresAt: new Date(startsAt.getTime() + duration),
  };
}

function deterministicQuestSelection(
  definitions,
  count,
  userId,
  cycleKey,
) {
  const limit = Math.max(0, Math.min(definitions.length, Math.floor(count)));
  const seed = `${String(userId)}\0${cycleKey}`;

  return definitions
    .map((definition, originalIndex) => ({
      definition,
      originalIndex,
      score: createHash('sha256')
        .update(`${seed}\0${definition.questId}`)
        .digest('hex'),
    }))
    .sort(
      (left, right) =>
        left.score.localeCompare(right.score) ||
        left.definition.questId.localeCompare(right.definition.questId) ||
        left.originalIndex - right.originalIndex,
    )
    .slice(0, limit)
    .map(({ definition }) => definition);
}

function normalizeQuestProgressAmount(amount) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) return 0;
  return Math.floor(numericAmount);
}

function calculateQuestProgress(progress, target, amount = 1) {
  const safeTarget = Math.max(0, Number(target) || 0);
  const safeProgress = Math.max(0, Number(progress) || 0);
  const increment = normalizeQuestProgressAmount(amount);
  const nextProgress = Math.min(safeTarget, safeProgress + increment);

  return {
    progress: nextProgress,
    completed: nextProgress >= safeTarget,
  };
}

function buildQuestProgressPipeline(amount = 1) {
  const increment = normalizeQuestProgressAmount(amount);
  if (increment === 0) return [];

  return [
    {
      $set: {
        progress: {
          $min: [
            '$target',
            {
              $add: [{ $ifNull: ['$progress', 0] }, increment],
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
  ];
}

module.exports = {
  buildQuestProgressPipeline,
  calculateQuestProgress,
  deterministicQuestSelection,
  getQuestCycle,
  normalizeQuestProgressAmount,
};
