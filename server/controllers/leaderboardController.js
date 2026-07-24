const User = require('../models/User');
const Pokemon = require('../models/Pokemon');

const PAGE_SIZE = 50;
const SORT_FIELDS = {
  xp: 'trainerXP',
  wins: 'battleWins',
};

function addCompetitionRanks(entries, scoreField) {
  let previousScore;
  let currentRank = 0;

  return entries.map((entry, index) => {
    const score = Number(entry[scoreField] || 0);
    if (index === 0 || score !== previousScore) currentRank = index + 1;
    previousScore = score;
    return { ...entry, rank: currentRank };
  });
}

async function getPokemonStandings(userId) {
  const pokemonCollection = Pokemon.collection.name;
  const basePipeline = [
    {
      $lookup: {
        from: pokemonCollection,
        localField: '_id',
        foreignField: 'owner',
        as: 'ownedPokemon',
      },
    },
    { $addFields: { pokemonCount: { $size: '$ownedPokemon' } } },
  ];

  const [rawEntries, total, currentPokemonCount] = await Promise.all([
    User.aggregate([
      ...basePipeline,
      {
        $project: {
          username: 1,
          avatar: 1,
          trainerLevel: 1,
          trainerXP: 1,
          battleWins: 1,
          battleLosses: 1,
          pokemonCount: 1,
          createdAt: 1,
        },
      },
      { $sort: { pokemonCount: -1, createdAt: 1, _id: 1 } },
      { $limit: PAGE_SIZE },
    ]),
    User.countDocuments({}),
    Pokemon.countDocuments({ owner: userId }),
  ]);

  const rankResult = await User.aggregate([
    ...basePipeline,
    { $match: { pokemonCount: { $gt: currentPokemonCount } } },
    { $count: 'total' },
  ]);

  return {
    entries: addCompetitionRanks(rawEntries, 'pokemonCount'),
    currentUserRank: (rankResult[0]?.total || 0) + 1,
    total,
  };
}

async function getUserStandings(user, sort) {
  const scoreField = SORT_FIELDS[sort] || SORT_FIELDS.xp;
  const currentScore = Number(user[scoreField] || 0);

  const [userDocs, total, higherScoringUsers] = await Promise.all([
    User.find({})
      .select(
        'username avatar trainerLevel trainerXP battleWins battleLosses createdAt',
      )
      .sort({ [scoreField]: -1, createdAt: 1, _id: 1 })
      .limit(PAGE_SIZE)
      .lean(),
    User.countDocuments({}),
    User.countDocuments({ [scoreField]: { $gt: currentScore } }),
  ]);

  return {
    entries: addCompetitionRanks(userDocs, scoreField),
    currentUserRank: higherScoringUsers + 1,
    total,
  };
}

// @desc    Get leaderboard entries and the authenticated trainer's true rank
// @route   GET /api/leaderboard
const getLeaderboard = async (req, res) => {
  try {
    const sort = ['xp', 'wins', 'pokemon'].includes(req.query.sort)
      ? req.query.sort
      : 'xp';
    const standings =
      sort === 'pokemon'
        ? await getPokemonStandings(req.user._id)
        : await getUserStandings(req.user, sort);

    res.json({ ...standings, sort });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ message: 'Failed to fetch leaderboard' });
  }
};

module.exports = {
  addCompetitionRanks,
  getLeaderboard,
};
