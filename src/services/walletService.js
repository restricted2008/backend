import User from '../models/User.js';
import Audit from '../models/Audit.js';

export const getWallet = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  return {
    balance: user.wallet.balance || 0,
    ledger: user.wallet.ledger || [],
  };
};

export const requestPayout = async (userId, payoutData) => {
  const { amount, destAccount, proofDocs } = payoutData;

  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  if (amount > user.wallet.balance) {
    throw new Error('Insufficient balance');
  }

  // Create payout request (pending approval)
  // In production, this would create a separate PayoutRequest model
  user.wallet.ledger.push({
    type: 'payout',
    amount: -amount,
    txId: `PAYOUT-REQ-${Date.now()}`,
    description: `Payout request to ${destAccount}`,
    createdAt: new Date(),
  });

  // Don't deduct balance yet - wait for approval
  await user.save();

  // Create audit log
  await Audit.create({
    eventType: 'PAYOUT_REQUESTED',
    actor: userId,
    payload: {
      amount,
      destAccount,
      proofDocs,
    },
  });

  return {
    payoutRequestId: user.wallet.ledger[user.wallet.ledger.length - 1].txId,
    status: 'pending',
    amount,
  };
};

export const completePayout = async (payoutRequestId, approved) => {
  // Find user with this payout request
  const users = await User.find({ 'wallet.ledger.txId': payoutRequestId });
  if (users.length === 0) {
    throw new Error('Payout request not found');
  }

  const user = users[0];
  const ledgerEntry = user.wallet.ledger.find(l => l.txId === payoutRequestId);

  if (!ledgerEntry || ledgerEntry.type !== 'payout') {
    throw new Error('Invalid payout request');
  }

  if (approved) {
    // Deduct balance
    user.wallet.balance = Math.max(0, user.wallet.balance + ledgerEntry.amount); // amount is negative
    ledgerEntry.description += ' - Approved and completed';
  } else {
    ledgerEntry.description += ' - Rejected';
  }

  await user.save();

  return {
    payoutRequestId,
    status: approved ? 'completed' : 'rejected',
  };
};

