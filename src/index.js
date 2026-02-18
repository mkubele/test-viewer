require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const auth = require('./middleware/auth');
const { initialize } = require('./db/database');
const projectsRouter = require('./routes/projects');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
initialize();

// Middleware
app.use(cors());
app.use(express.json());

// Health check - no auth required
app.get('/api/health', (req, res) => {
  const { db } = require('./db/database');
  try {
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok', db: 'ok' });
  } catch {
    res.status(503).json({ status: 'error', db: 'unavailable' });
  }
});

// Swagger docs - no auth required
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Basic auth for all /api routes except /api/docs and /api/health
app.use('/api', (req, res, next) => {
  if (req.path.startsWith('/docs') || req.path === '/health') {
    return next();
  }
  auth(req, res, next);
});

// API routes
app.use('/api/projects', projectsRouter);

// Serve static frontend files in production
const frontendPath = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendPath));

// SPA fallback - serve index.html for non-API routes
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) {
      res.status(404).json({ error: 'Not found' });
    }
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API docs available at http://localhost:${PORT}/api/docs`);
});

module.exports = app;
