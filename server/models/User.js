const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [20, 'Username must be at most 20 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    avatar: {
      type: String,
      default: 'trainer1',
    },
    trainerLevel: {
      type: Number,
      default: 1,
    },
    trainerXP: {
      type: Number,
      default: 0,
    },
    coins: {
      type: Number,
      default: 500,
    },
    starterChosen: {
      type: Boolean,
      default: false,
    },
    battleWins: {
      type: Number,
      default: 0,
    },
    battleLosses: {
      type: Number,
      default: 0,
    },
    lastDailyReward: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Calculate level from XP
userSchema.methods.calculateLevel = function () {
  // Every 100 XP = 1 level
  return Math.floor(this.trainerXP / 100) + 1;
};

module.exports = mongoose.model('User', userSchema);
