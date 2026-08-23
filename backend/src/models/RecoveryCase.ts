import mongoose, { Schema, Document } from 'mongoose';

export interface IRecoveryCase extends Document {
  caseId: string;
  transactionId: string;
  status: 'open' | 'recovered' | 'stopped';
  currentStep: string;
  createdAt: Date;
  updatedAt: Date;
}

const RecoveryCaseSchema: Schema = new Schema({
  caseId: { type: String, required: true, unique: true },
  transactionId: { type: String, required: true }, // Ideally a reference to Transaction, but string is fine for MVP
  status: { type: String, required: true, enum: ['open', 'recovered', 'stopped'], default: 'open' },
  currentStep: { type: String, required: true, default: 'analyze_failure' },
}, { timestamps: true });

export const RecoveryCase = mongoose.model<IRecoveryCase>('RecoveryCase', RecoveryCaseSchema);
