const mongoose = require('mongoose');

/**
 * Run related writes as one MongoDB transaction.
 *
 * Economy and progression mutations span several collections, so silently
 * falling back to sequential writes would reintroduce partial purchases and
 * duplicate rewards. MongoDB must therefore be configured as a replica set
 * (MongoDB Atlas already is).
 */
async function runTransaction(work) {
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(
      async () => {
        result = await work(session);
      },
      {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
      }
    );
    return result;
  } finally {
    await session.endSession();
  }
}

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

module.exports = { runTransaction, createHttpError };
