const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const { initializeDatabase } = require('./models/database_init');

// Route imports
const authRouter = require('./routes/auth.routes');
const marketRouter = require('./routes/market.routes');
const ussdRouter = require('./routes/ussd.routes');
const advisoryRouter = require('./routes/advisory.routes');
const adminRouter = require('./routes/admin.routes');
const expertRouter = require('./routes/expert.routes');

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Establish database connection and run schema migrations
initializeDatabase();

// 2. Register Global Security Middlewares
app.use(helmet());
app.use(cors());

// Parse incoming request payloads (supports both mobile JSON and telecom Form URL-encoded formats)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Register Application Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', authRouter);
app.use('/api/v1/market', marketRouter);
app.use('/api/v1/ussd', ussdRouter);
app.use('/api/v1/advisory', advisoryRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/expert', expertRouter);

// 4. Global Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('[Error Handled]:', err.stack);
  res.status(500).json({ error: 'Something went wrong inside the server gateway.' });
});

// 5. Boot Express Server Listening loop (only when not in test mode)
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`[AgriYouthConnectAI Server] Gateway online and listening on port ${PORT}`);
  });
}

module.exports = app;
