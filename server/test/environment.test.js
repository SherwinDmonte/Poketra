const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateEnvironment,
} = require('../config/environment');

const validEnvironment = Object.freeze({
  MONGODB_URI: 'mongodb+srv://trainer:secret@cluster.mongodb.net/poketra',
  JWT_SECRET: 'a-secure-development-secret-with-32-characters',
  JWT_EXPIRES_IN: '7d',
  PORT: '5000',
});

test('valid server configuration is normalized', () => {
  assert.deepEqual(validateEnvironment(validEnvironment), {
    jwtExpiry: '7d',
    port: 5000,
  });
});

test('missing or placeholder credentials fail before startup', () => {
  assert.throws(
    () =>
      validateEnvironment({
        ...validEnvironment,
        MONGODB_URI:
          'mongodb+srv://username:password@cluster.example.mongodb.net/poketra',
        JWT_SECRET: 'replace-with-a-long-random-secret',
      }),
    /Invalid server configuration/,
  );
});

test('invalid token expiry and port values fail before startup', () => {
  assert.throws(
    () =>
      validateEnvironment({
        ...validEnvironment,
        JWT_EXPIRES_IN: 'eventually',
        PORT: '70000',
      }),
    /JWT_EXPIRES_IN/,
  );
});
