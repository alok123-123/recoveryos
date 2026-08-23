import mongoose, { Document } from 'mongoose';
export interface ICustomerHistory extends Document {
    customerId: string;
    priorSuccessfulPayments: number;
    priorFailedPayments: number;
    lifetimeValue: number;
    lastContactAt?: Date;
    hasRequestedCancellation: boolean;
}
export declare const CustomerHistory: mongoose.Model<ICustomerHistory, {}, {}, {}, Document<unknown, {}, ICustomerHistory, {}, mongoose.DefaultSchemaOptions> & ICustomerHistory & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ICustomerHistory>;
//# sourceMappingURL=CustomerHistory.d.ts.map