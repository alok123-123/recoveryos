import mongoose, { Schema, Document } from 'mongoose';

export interface ITransaction extends Document {
  transactionId: string;
  customerId: string;
  amount: number;
  currency: string;
  status: 'failed' | 'captured' | 'authorized';
  failureReason?: string;
  attemptNumber: number;
  createdAt: Date;
}

const TransactionSchema: Schema = new Schema({
  transactionId: { type: String, required: true, unique: true },
  customerId: { type: String, required: true },
  amount: { type: Number, required: true },
  currency: { type: String, required: true, default: 'INR' },
  status: { type: String, required: true, enum: ['failed', 'captured', 'authorized'] },
  failureReason: { type: String },
  attemptNumber: { type: Number, required: true, default: 1 },
  createdAt: { type: Date, default: Date.now }
});

export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema);
