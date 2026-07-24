const jwt = require('jsonwebtoken');

const DEFAULT_JWT_EXPIRY = '7d';
const MIN_JWT_SECRET_LENGTH = 32;

function validateEnvironment(env = process.env) {
  const errors = [];
  const mongoUri = String(env.MONGODB_URI || '').trim();
  const jwtSecret = String(env.JWT_SECRET || '');
  const jwtExpiry = String(env.JWT_EXPIRES_IN || DEFAULT_JWT_EXPIRY).trim();

  if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
    errors.push('MONGODB_URI must be a valid mongodb:// or mongodb+srv:// URI');
  }

  if (
    mongoUri.includes('cluster.example.mongodb.net') ||
    mongoUri.includes('username:password@') ||
    /[<>]/.test(mongoUri)
  ) {
    errors.push('MONGODB_URI still contains the example credentials');
  }

  if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    errors.push(
      `JWT_SECRET must contain at least ${MIN_JWT_SECRET_LENGTH} characters`,
    );
  }

  if (/replace-with|change-me|example/i.test(jwtSecret)) {
    errors.push('JWT_SECRET must not use the example placeholder value');
  }

  try {
    jwt.sign({ purpose: 'configuration-check' }, jwtSecret, {
      expiresIn: jwtExpiry,
    });
  } catch {
    errors.push('JWT_EXPIRES_IN must be a valid jsonwebtoken duration');
  }

  if (env.PORT !== undefined && env.PORT !== '') {
    const port = Number(env.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.push('PORT must be an integer between 1 and 65535');
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Invalid server configuration:\n${errors
        .map((message) => `- ${message}`)
        .join('\n')}`,
    );
  }

  return {
    jwtExpiry,
    port: Number(env.PORT || 5000),
  };
}

module.exports = {
  DEFAULT_JWT_EXPIRY,
  MIN_JWT_SECRET_LENGTH,
  validateEnvironment,
};
