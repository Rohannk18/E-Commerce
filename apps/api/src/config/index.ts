import { randomBytes } from 'node:crypto';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

if (process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 ||
     process.env.JWT_SECRET === 'commerceflow_jwt_secret_key_2026_dev' ||
     !process.env.FRONTEND_URL?.startsWith('https://'))) {
  throw new Error('Set a unique JWT_SECRET (32+ characters) and HTTPS FRONTEND_URL');
}

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  jwtSecret: process.env.JWT_SECRET || randomBytes(32).toString('hex'),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  jwtExpiresIn: '7d',
  lowStockThreshold: 5,
};
