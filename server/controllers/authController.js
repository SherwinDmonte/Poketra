const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { validateRegister, validateLogin } = require('../validations/auth');

// @desc    Register a new user
// @route   POST /api/auth/register
const register = async (req, res) => {
  try {
    const errors = validateRegister(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0] });
    }

    const { username, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      const field = existingUser.email === email ? 'Email' : 'Username';
      return res.status(400).json({ message: `${field} already exists` });
    }

    const user = new User({ username, email, password });
    const token = generateToken(user._id);
    await user.save();

    res.status(201).json({
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        trainerLevel: user.trainerLevel,
        trainerXP: user.trainerXP,
        coins: user.coins,
        starterChosen: user.starterChosen,
        battleWins: user.battleWins,
        battleLosses: user.battleLosses,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const errors = validateLogin(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0] });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        trainerLevel: user.trainerLevel,
        trainerXP: user.trainerXP,
        coins: user.coins,
        starterChosen: user.starterChosen,
        battleWins: user.battleWins,
        battleLosses: user.battleLosses,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = req.user;
    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      trainerLevel: user.trainerLevel,
      trainerXP: user.trainerXP,
      coins: user.coins,
      starterChosen: user.starterChosen,
      battleWins: user.battleWins,
      battleLosses: user.battleLosses,
      createdAt: user.createdAt,
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update user avatar
// @route   PUT /api/auth/avatar
const updateAvatar = async (req, res) => {
  try {
    const { avatar } = req.body;
    const validAvatars = [
      'trainer1', 'trainer2', 'trainer3', 'trainer4',
      'trainer5', 'trainer6',
    ];

    if (!validAvatars.includes(avatar)) {
      return res.status(400).json({ message: 'Invalid avatar' });
    }

    req.user.avatar = avatar;
    await req.user.save();

    res.json({ avatar: req.user.avatar });
  } catch (error) {
    console.error('Update avatar error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { register, login, getMe, updateAvatar };
