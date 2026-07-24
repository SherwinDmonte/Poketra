const Quest = require('../models/Quest');
const { DAILY_QUESTS, WEEKLY_QUESTS } = require('../config/quests');
const {
  buildQuestProgressPipeline,
  deterministicQuestSelection,
  getQuestCycle,
  normalizeQuestProgressAmount,
} = require('../utils/questProgress');

const QUEST_CYCLE_CONFIG = [
  {
    type: 'daily',
    count: 2,
    definitions: DAILY_QUESTS,
  },
  {
    type: 'weekly',
    count: 1,
    definitions: WEEKLY_QUESTS,
  },
];

function sessionOptions(session, options = {}) {
  return session ? { ...options, session } : options;
}

async function hasCurrentQuest(userId, questId, cycleKey, session) {
  const query = Quest.exists({
    owner: userId,
    questId,
    cycleKey,
  });
  if (session) query.session(session);
  return Boolean(await query);
}

async function backfillCompatibleLegacyQuest(
  userId,
  definition,
  type,
  cycle,
  now,
  session,
) {
  if (
    await hasCurrentQuest(
      userId,
      definition.questId,
      cycle.cycleKey,
      session,
    )
  ) {
    return;
  }

  await Quest.findOneAndUpdate(
    {
      owner: userId,
      questId: definition.questId,
      type,
      cycleKey: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        cycleKey: cycle.cycleKey,
        expiresAt: cycle.expiresAt,
      },
    },
    sessionOptions(session, {
      sort: { createdAt: 1, _id: 1 },
      new: true,
    }),
  );
}

async function ensureQuestCycle(userId, config, cycle, now, session) {
  const selectedDefinitions = deterministicQuestSelection(
    config.definitions,
    config.count,
    userId,
    cycle.cycleKey,
  );

  for (const definition of selectedDefinitions) {
    await backfillCompatibleLegacyQuest(
      userId,
      definition,
      config.type,
      cycle,
      now,
      session,
    );

    await Quest.updateOne(
      {
        owner: userId,
        cycleKey: cycle.cycleKey,
        questId: definition.questId,
      },
      {
        $set: {
          expiresAt: cycle.expiresAt,
        },
        $setOnInsert: {
          owner: userId,
          questId: definition.questId,
          cycleKey: cycle.cycleKey,
          type: config.type,
          title: definition.title,
          description: definition.description,
          target: definition.target,
          progress: 0,
          completed: false,
          claimed: false,
          rewards: definition.rewards,
        },
      },
      sessionOptions(session, {
        upsert: true,
        setDefaultsOnInsert: true,
      }),
    );
  }

  return selectedDefinitions;
}

/**
 * Ensure the deterministic daily and weekly quest set exists for this user.
 * The same user and UTC cycle always resolve to the same quest IDs, allowing
 * concurrent first requests to safely converge through the unique cycle index.
 */
async function generateQuests(
  userId,
  { session, now = new Date() } = {},
) {
  const cycles = {};

  for (const config of QUEST_CYCLE_CONFIG) {
    const cycle = getQuestCycle(config.type, now);
    cycles[config.type] = cycle;
    await ensureQuestCycle(userId, config, cycle, now, session);
  }

  return {
    ...cycles,
    cycleKeys: QUEST_CYCLE_CONFIG.map(
      ({ type }) => cycles[type].cycleKey,
    ),
  };
}

/**
 * Atomically increment all active quests that use the supplied tracker.
 * The update pipeline caps progress at each quest's target and derives the
 * completion flag from the newly incremented value in the same write.
 */
async function incrementQuestProgress(
  userId,
  tracker,
  amount = 1,
  { session, generate = true } = {},
) {
  const increment = normalizeQuestProgressAmount(amount);
  if (increment === 0) return null;

  const now = new Date();
  const cycles = generate
    ? await generateQuests(userId, { session, now })
    : {
        cycleKeys: QUEST_CYCLE_CONFIG.map(({ type }) =>
          getQuestCycle(type, now).cycleKey,
        ),
      };

  const matchingIds = QUEST_CYCLE_CONFIG.flatMap(({ definitions }) =>
    definitions
      .filter((definition) => definition.tracker === tracker)
      .map((definition) => definition.questId),
  );

  if (matchingIds.length === 0) return null;

  return Quest.updateMany(
    {
      owner: userId,
      cycleKey: { $in: cycles.cycleKeys },
      questId: { $in: matchingIds },
      completed: false,
      expiresAt: { $gt: now },
    },
    buildQuestProgressPipeline(increment),
    sessionOptions(session),
  );
}

module.exports = {
  generateQuests,
  incrementQuestProgress,
};
