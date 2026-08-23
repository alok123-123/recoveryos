import mongoose, { Document } from 'mongoose';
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
export declare const Transaction: mongoose.Model<ITransaction, {}, {}, {}, Document<unknown, {}, ITransaction, {}, mongoose.DefaultSchemaOptions> & ITransaction & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ITransaction>;
//# sourceMappingURL=Transaction.d.ts.map