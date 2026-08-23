import mongoose, { Schema, Document } from 'mongoose';

export interface ISimulationRun extends Document {
  runId: string;
  totalTransactionsProcessed: number;
  totalAtRiskValue: number;
  totalRecoveredValue: number;
  recoveryRate: number; // percentage
  actionsBreakdown: Record<string, number>;
  stoppedCases: number;
  createdAt: Date;
}

const SimulationRunSchema: Schema = new Schema({
  runId: { type: String, required: true, unique: true },
  totalTransactionsProcessed: { type: Number, required: true },
  totalAtRiskValue: { type: Number, required: true },
  totalRecoveredValue: { type: Number, required: true },
  recoveryRate: { type: Number, required: true },
  actionsBreakdown: { type: Schema.Types.Mixed, required: true },
  stoppedCases: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

export const SimulationRun = mongoose.model<ISimulationRun>('SimulationRun', SimulationRunSchema);
