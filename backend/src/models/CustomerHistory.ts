import mongoose, { Schema, Document } from 'mongoose';

export interface ICustomerHistory extends Document {
  customerId: string;
  priorSuccessfulPayments: number;
  priorFailedPayments: number;
  lifetimeValue: number;
  lastContactAt?: Date;
  hasRequestedCancellation: boolean;
}

const CustomerHistorySchema: Schema = new Schema({
  customerId: { type: String, required: true, unique: true },
  priorSuccessfulPayments: { type: Number, required: true, default: 0 },
  priorFailedPayments: { type: Number, required: true, default: 0 },
  lifetimeValue: { type: Number, required: true, default: 0 },
  lastContactAt: { type: Date },
  hasRequestedCancellation: { type: Boolean, required: true, default: false }
});

export const CustomerHistory = mongoose.model<ICustomerHistory>('CustomerHistory', CustomerHistorySchema);
