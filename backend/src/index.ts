import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import { SimulationRun } from './models/SimulationRun';
import { RecoveryCase } from './models/RecoveryCase';
import { RecoveryLog } from './models/RecoveryLog';
import { Transaction } from './models/Transaction';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/recoveryos';

app.use(cors());
app.use(express.json());

// API: Get the latest simulation run
app.get('/api/simulation/latest', async (req, res) => {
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

// API: Get recent recovery cases (with transaction data)
app.get('/api/cases', async (req, res) => {
  try {
    const cases = await RecoveryCase.find().sort({ createdAt: -1 }).limit(100).lean();
    
    // In a real app we'd use populate or aggregation, doing simple lookup for MVP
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

// API: Get audit logs for a specific case
app.get('/api/cases/:caseId/logs', async (req, res) => {
  try {
    const logs = await RecoveryLog.find({ caseId: req.params.caseId }).sort({ timestamp: 1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

mongoose.connect(MONGO_URI).then(() => {
  console.log(`Connected to MongoDB at ${MONGO_URI}`);
  app.listen(PORT, () => {
    console.log(`RecoveryOS API running on http://localhost:${PORT}`);
  });
}).catch((error) => {
  console.error('Failed to connect to MongoDB', error);
});
