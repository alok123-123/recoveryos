import mongoose, { Document } from 'mongoose';
export interface IRecoveryLog extends Document {
    caseId: string;
    step: string;
    input: Record<string, any>;
    output: Record<string, any>;
    reasoning: string;
    timestamp: Date;
}
export declare const RecoveryLog: mongoose.Model<IRecoveryLog, {}, {}, {}, Document<unknown, {}, IRecoveryLog, {}, mongoose.DefaultSchemaOptions> & IRecoveryLog & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IRecoveryLog>;
//# sourceMappingURL=RecoveryLog.d.ts.map