const validateRegister = (data) => {
  const errors = [];

  if (!data.username || data.username.trim().length < 3) {
    errors.push('Username must be at least 3 characters');
  }
  if (!data.username || data.username.trim().length > 20) {
    errors.push('Username must be at most 20 characters');
  }
  if (!data.email || !/^\S+@\S+\.\S+$/.test(data.email)) {
    errors.push('Please enter a valid email');
  }
  if (!data.password || data.password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  return errors;
};

const validateLogin = (data) => {
  const errors = [];

  if (!data.email) {
    errors.push('Email is required');
  }
  if (!data.password) {
    errors.push('Password is required');
  }

  return errors;
};

module.exports = { validateRegister, validateLogin };
