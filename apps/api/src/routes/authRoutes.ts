import { rateLimit } from 'express-rate-limit';
import { Router } from 'express';
import { register, login, logout, getMe } from '../controllers/authController';
import { authenticateUser } from '../middleware/auth';

const router = Router();
const attempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many attempts. Try again in 15 minutes.' },
});
const registrations = rateLimit({ windowMs: 3600000, limit: 10 });

router.post('/register', registrations, register);
router.post('/login', attempts, login);
router.post('/logout', logout);
router.get('/me', authenticateUser, getMe);

export default router;
