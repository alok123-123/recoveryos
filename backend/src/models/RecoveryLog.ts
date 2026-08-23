import mongoose, { Schema, Document } from 'mongoose';

export interface IRecoveryLog extends Document {
  caseId: string;
  step: string;
  input: Record<string, any>;
  output: Record<string, any>;
  reasoning: string;
  timestamp: Date;
}

const RecoveryLogSchema: Schema = new Schema({
  caseId: { type: String, required: true },
  step: { type: String, required: true },
  input: { type: Schema.Types.Mixed, required: true },
  output: { type: Schema.Types.Mixed, required: true },
  reasoning: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

export const RecoveryLog = mongoose.model<IRecoveryLog>('RecoveryLog', RecoveryLogSchema);
