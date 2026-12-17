import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  const origin = req.get('origin');
  if (origin && origin !== config.frontendUrl && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    res.status(403).json({ success: false, message: 'Origin denied' });
    return;
  }
  next();
});
app.use(
  cors({
    origin: config.frontendUrl,
    credentials: true,
  })
);

app.use(express.json({ limit: '64kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});

// Request logger for development
if (config.nodeEnv === 'development') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
  });
}

// API Routes
app.use('/api', routes);

// Welcome Root Endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    service: 'CommerceFlow Backend API',
    status: 'online',
    version: '1.0.0',
    documentation: '/api/health',
  });
});

// Centralized error handler
app.use(errorHandler);

const PORT = config.port;

if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL && !process.env.COMMERCE_FUNCTION) {
  app.listen(PORT, () => {
    console.log(`🚀 CommerceFlow API server running on http://localhost:${PORT}`);
    console.log(`📡 Connected to database with environment: ${config.nodeEnv}`);
  });
}

export default app;