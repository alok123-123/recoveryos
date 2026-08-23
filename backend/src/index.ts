import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { SimulationRun } from './models/SimulationRun';
import { RecoveryCase } from './models/RecoveryCase';
import { RecoveryLog } from './models/RecoveryLog';
import { Transaction } from './models/Transaction';
import { User } from './models/User';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/recoveryos';
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_recoveryos_key_123';

app.use(cors());
app.use(express.json());

// Initialize Admin User if not exists
async function seedAdmin() {
  const adminExists = await User.findOne({ username: 'admin' });
  if (!adminExists) {
    const passwordHash = await bcrypt.hash('password123', 10);
    await new User({ username: 'admin', passwordHash }).save();
    console.log('Seeded default admin user (admin / password123)');
  }
}

// -------------------------
// AUTH ROUTES
// -------------------------
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// -------------------------
// AUTH MIDDLEWARE
// -------------------------
const requireAuth = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

// -------------------------
// PROTECTED API ROUTES
// -------------------------
app.get('/api/simulation/latest', requireAuth, async (req, res) => {
  try {
    const latestRun = await SimulationRun.findOne().sort({ createdAt: -1 });
    if (!latestRun) {
      return res.status(404).json({ error: 'No simulation run found' });
    }
    res.json(latestRun);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/cases', requireAuth, async (req, res) => {
  try {
    const cases = await RecoveryCase.find().sort({ createdAt: -1 }).limit(100).lean();
    const caseIds = cases.map(c => c.transactionId);
    const transactions = await Transaction.find({ transactionId: { $in: caseIds } }).lean();
    
    const txnMap = new Map(transactions.map(t => [t.transactionId, t]));
    
    const enrichedCases = cases.map(c => ({
      ...c,
      transactionAmount: txnMap.get(c.transactionId)?.amount || 0,
    }));
    
    res.json(enrichedCases);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/cases/:caseId/logs', requireAuth, async (req, res) => {
  try {
    const logs = await RecoveryLog.find({ caseId: req.params.caseId }).sort({ timestamp: 1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

mongoose.connect(MONGO_URI).then(() => {
  console.log(`Connected to MongoDB at ${MONGO_URI}`);
  seedAdmin(); // Ensure admin exists on startup
  app.listen(PORT, () => {
    console.log(`RecoveryOS API running on http://localhost:${PORT}`);
  });
}).catch((error) => {
  console.error('Failed to connect to MongoDB', error);
});
