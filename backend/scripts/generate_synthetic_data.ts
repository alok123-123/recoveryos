import mongoose from 'mongoose';
import { faker } from '@faker-js/faker';
import { Transaction } from '../src/models/Transaction';
import { CustomerHistory } from '../src/models/CustomerHistory';
import { RecoveryCase } from '../src/models/RecoveryCase';
import { RecoveryLog } from '../src/models/RecoveryLog';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/recoveryos';
const NUM_CUSTOMERS = 100;
const NUM_TRANSACTIONS = 200;

async function generateData() {
  console.log(`Connecting to MongoDB at ${MONGO_URI}...`);
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB.');
  } catch (error) {
    console.error('Failed to connect to MongoDB. Make sure it is running.');
    console.error(error);
    process.exit(1);
  }

  console.log('Clearing existing data...');
  await Transaction.deleteMany({});
  await CustomerHistory.deleteMany({});
  await RecoveryCase.deleteMany({});
  await RecoveryLog.deleteMany({});

  // Deterministic seed for reproducible results
  faker.seed(123);

  console.log('Generating Customer Histories...');
  const customers = [];
  for (let i = 0; i < NUM_CUSTOMERS; i++) {
    // 5% chance of requesting cancellation
    const hasRequestedCancellation = faker.number.int({ min: 1, max: 100 }) <= 5;
    // 20% chance of high LTV (>10k)
    const isHighValue = faker.number.int({ min: 1, max: 100 }) <= 20;
    const lifetimeValue = isHighValue 
      ? faker.number.int({ min: 10000, max: 50000 })
      : faker.number.int({ min: 500, max: 9999 });

    // 10% chance of recent contact (within 24h)
    const recentContact = faker.number.int({ min: 1, max: 100 }) <= 10;
    const lastContactAt = recentContact 
      ? faker.date.recent({ days: 1 })
      : faker.date.past({ years: 1 });

    const customer = new CustomerHistory({
      customerId: `cust_${faker.string.alphanumeric(8)}`,
      priorSuccessfulPayments: faker.number.int({ min: 0, max: 20 }),
      priorFailedPayments: faker.number.int({ min: 0, max: 5 }),
      lifetimeValue,
      lastContactAt,
      hasRequestedCancellation
    });
    customers.push(customer);
  }
  await CustomerHistory.insertMany(customers);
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
    const random = faker.number.int({ min: 1, max: 100 });
    let sum = 0;
    for (const { reason, weight } of failureReasons) {
      sum += weight;
      if (random <= sum) return reason;
    }
    return 'unknown_error';
  }

  for (let i = 0; i < NUM_TRANSACTIONS; i++) {
    const customer = faker.helpers.arrayElement(customers);
    
    // 10% chance of amount < ₹500 to test minimum policy
    const isSmallAmount = faker.number.int({ min: 1, max: 100 }) <= 10;
    const amount = isSmallAmount 
      ? faker.number.int({ min: 100, max: 499 })
      : faker.number.int({ min: 500, max: 5000 });

    const transaction = new Transaction({
      transactionId: `txn_${faker.string.alphanumeric(10)}`,
      customerId: customer.customerId,
      amount,
      currency: 'INR',
      status: 'failed',
      failureReason: getRandomReason(),
      attemptNumber: faker.number.int({ min: 1, max: 4 }), // Max 3 retries policy test
      createdAt: faker.date.recent({ days: 7 })
    });
    transactions.push(transaction);
  }
  await Transaction.insertMany(transactions);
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

  mongoose.connection.close();
}

generateData().catch(console.error);
