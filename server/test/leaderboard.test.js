const test = require('node:test');
const assert = require('node:assert/strict');
const {
  addCompetitionRanks,
} = require('../controllers/leaderboardController');

test('leaderboard competition ranks preserve ties', () => {
  const ranked = addCompetitionRanks(
    [
      { username: 'A', trainerXP: 500 },
      { username: 'B', trainerXP: 500 },
      { username: 'C', trainerXP: 300 },
    ],
    'trainerXP',
  );

  assert.deepEqual(
    ranked.map(({ rank }) => rank),
    [1, 1, 3],
  );
});
