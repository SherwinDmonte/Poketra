const mongoose = require('mongoose');

function validateObjectId({
  source = 'params',
  field = 'id',
  label = 'identifier',
} = {}) {
  return (req, res, next) => {
    const value = req[source]?.[field];
    if (!value || !mongoose.isValidObjectId(value)) {
      return res.status(400).json({ message: `A valid ${label} is required` });
    }
    return next();
  };
}

module.exports = { validateObjectId };
