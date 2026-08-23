import mongoose, { Document } from 'mongoose';
export interface IRecoveryCase extends Document {
    caseId: string;
    transactionId: string;
    status: 'open' | 'recovered' | 'stopped';
    currentStep: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const RecoveryCase: mongoose.Model<IRecoveryCase, {}, {}, {}, Document<unknown, {}, IRecoveryCase, {}, mongoose.DefaultSchemaOptions> & IRecoveryCase & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IRecoveryCase>;
//# sourceMappingURL=RecoveryCase.d.ts.map