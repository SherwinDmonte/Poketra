require('dotenv').config();
const { validateEnvironment } = require('./config/environment');

let environment;
try {
  environment = validateEnvironment();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Route imports
const authRoutes = require('./routes/authRoutes');
const pokemonRoutes = require('./routes/pokemonRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const shopRoutes = require('./routes/shopRoutes');
const wildRoutes = require('./routes/wildRoutes');
const battleRoutes = require('./routes/battleRoutes');
const rewardRoutes = require('./routes/rewardRoutes');
const questRoutes = require('./routes/questRoutes');
const marketplaceRoutes = require('./routes/marketplaceRoutes');
const leaderboardRoutes = require('./routes/leaderboardRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/pokemon', pokemonRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/shop', shopRoutes);
app.use('/api/wild', wildRoutes);
app.use('/api/battle', battleRoutes);
app.use('/api/rewards', rewardRoutes);
app.use('/api/quests', questRoutes);
app.use('/api/marketplace', marketplaceRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON body' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }
  if (err.name === 'CastError' || err.name === 'ValidationError') {
    return res.status(400).json({ message: 'Invalid request data' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'This record already exists' });
  }

  console.error(err.stack);
  return res.status(500).json({ message: 'Internal server error' });
});

const PORT = environment.port;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Poketra server running on port ${PORT}`);
  });
});
