import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { publicRouter } from './routes/public';
import { checkoutRouter } from './routes/checkout';
import { webhooksRouter } from './routes/webhooks';
import { cjRouter } from './routes/cj';
import { adminRouter } from './routes/admin';

const app = express();
const PORT = Number(process.env.PORT || 5000);

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// CORS configured for the standalone frontend origin(s)
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for origin: ${origin}`));
      }
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Razorpay-Signature', 'X-Razorpay-Event-Id'],
  })
);

// Raw body MUST be parsed for signed webhooks BEFORE express.json()
app.use(
  '/api/webhooks',
  express.raw({ type: 'application/json', limit: '2mb' }),
  webhooksRouter
);

// Standard JSON parsing for all other routes
app.use(express.json({ limit: '5mb' }));

app.get('/', (_req, res) => {
  res.json({
    service: 'IN DEMAND Backend API',
    status: 'ok',
    health: '/api/health',
  });
});

app.use('/api', publicRouter);
app.use('/api/checkout', checkoutRouter);
app.use('/api/cj', cjRouter);
app.use('/api/admin', adminRouter);

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[API Error]', err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`IN DEMAND Backend API running on http://localhost:${PORT}`);
});
