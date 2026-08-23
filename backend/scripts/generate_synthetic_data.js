"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const faker_1 = require("@faker-js/faker");
const Transaction_1 = require("../src/models/Transaction");
const CustomerHistory_1 = require("../src/models/CustomerHistory");
const RecoveryCase_1 = require("../src/models/RecoveryCase");
const RecoveryLog_1 = require("../src/models/RecoveryLog");
const dotenv = __importStar(require("dotenv"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
dotenv.config();
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/recoveryos';
const NUM_CUSTOMERS = 100;
const NUM_TRANSACTIONS = 200;
async function generateData() {
    console.log(`Connecting to MongoDB at ${MONGO_URI}...`);
    try {
        await mongoose_1.default.connect(MONGO_URI);
        console.log('Connected to MongoDB.');
    }
    catch (error) {
        console.error('Failed to connect to MongoDB. Make sure it is running.');
        console.error(error);
        process.exit(1);
    }
    console.log('Clearing existing data...');
    await Transaction_1.Transaction.deleteMany({});
    await CustomerHistory_1.CustomerHistory.deleteMany({});
    await RecoveryCase_1.RecoveryCase.deleteMany({});
    await RecoveryLog_1.RecoveryLog.deleteMany({});
    // Deterministic seed for reproducible results
    faker_1.faker.seed(123);
    console.log('Generating Customer Histories...');
    const customers = [];
    for (let i = 0; i < NUM_CUSTOMERS; i++) {
        // 5% chance of requesting cancellation
        const hasRequestedCancellation = faker_1.faker.number.int({ min: 1, max: 100 }) <= 5;
        // 20% chance of high LTV (>10k)
        const isHighValue = faker_1.faker.number.int({ min: 1, max: 100 }) <= 20;
        const lifetimeValue = isHighValue
            ? faker_1.faker.number.int({ min: 10000, max: 50000 })
            : faker_1.faker.number.int({ min: 500, max: 9999 });
        // 10% chance of recent contact (within 24h)
        const recentContact = faker_1.faker.number.int({ min: 1, max: 100 }) <= 10;
        const lastContactAt = recentContact
            ? faker_1.faker.date.recent({ days: 1 })
            : faker_1.faker.date.past({ years: 1 });
        const customer = new CustomerHistory_1.CustomerHistory({
            customerId: `cust_${faker_1.faker.string.alphanumeric(8)}`,
            priorSuccessfulPayments: faker_1.faker.number.int({ min: 0, max: 20 }),
            priorFailedPayments: faker_1.faker.number.int({ min: 0, max: 5 }),
            lifetimeValue,
            lastContactAt,
            hasRequestedCancellation
        });
        customers.push(customer);
    }
    await CustomerHistory_1.CustomerHistory.insertMany(customers);
    console.log(`Inserted ${NUM_CUSTOMERS} Customer Histories.`);
    console.log('Generating Failed Transactions...');
    const transactions = [];
    const failureReasons = [
        { reason: 'insufficient_funds', weight: 30 },
        { reason: 'network_error', weight: 20 },
        { reason: 'do_not_honor', weight: 20 },
        { reason: 'invalid_card', weight: 10 },
        { reason: 'expired_card', weight: 10 },
        { reason: 'fraud_suspected', weight: 10 }
    ];
    function getRandomReason() {
        const random = faker_1.faker.number.int({ min: 1, max: 100 });
        let sum = 0;
        for (const { reason, weight } of failureReasons) {
            sum += weight;
            if (random <= sum)
                return reason;
        }
        return 'unknown_error';
    }
    for (let i = 0; i < NUM_TRANSACTIONS; i++) {
        const customer = faker_1.faker.helpers.arrayElement(customers);
        // 10% chance of amount < ₹500 to test minimum policy
        const isSmallAmount = faker_1.faker.number.int({ min: 1, max: 100 }) <= 10;
        const amount = isSmallAmount
            ? faker_1.faker.number.int({ min: 100, max: 499 })
            : faker_1.faker.number.int({ min: 500, max: 5000 });
        const transaction = new Transaction_1.Transaction({
            transactionId: `txn_${faker_1.faker.string.alphanumeric(10)}`,
            customerId: customer.customerId,
            amount,
            currency: 'INR',
            status: 'failed',
            failureReason: getRandomReason(),
            attemptNumber: faker_1.faker.number.int({ min: 1, max: 4 }), // Max 3 retries policy test
            createdAt: faker_1.faker.date.recent({ days: 7 })
        });
        transactions.push(transaction);
    }
    await Transaction_1.Transaction.insertMany(transactions);
    console.log(`Inserted ${NUM_TRANSACTIONS} Failed Transactions.`);
    console.log('Finished generating synthetic data successfully!');
    // Create a quick summary file
    const summary = {
        totalCustomers: NUM_CUSTOMERS,
        totalTransactions: NUM_TRANSACTIONS,
        highValueCustomers: customers.filter(c => c.lifetimeValue > 10000).length,
        cancelledCustomers: customers.filter(c => c.hasRequestedCancellation).length,
        transactionsBelowThreshold: transactions.filter(t => t.amount < 500).length
    };
    const summaryPath = path.join(__dirname, 'synthetic_data_summary.json');
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    console.log(`Summary written to ${summaryPath}`);
    mongoose_1.default.connection.close();
}
generateData().catch(console.error);
//# sourceMappingURL=generate_synthetic_data.js.map