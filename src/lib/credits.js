import { doc, getDoc, updateDoc, increment, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

const CREDIT_COSTS = {
    quick_scan: 0,
    full_analysis: 1,
    competitor_comparison: 2,
    pdf_report: 3,
};

export { CREDIT_COSTS };

/**
 * Check if user has enough credits for an analysis type
 */
export async function checkCredits(userId, analysisType) {
    const cost = CREDIT_COSTS[analysisType] || 0;
    if (cost === 0) return { hasEnough: true, balance: 0, cost: 0 };

    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        throw new Error('User not found');
    }

    const balance = userSnap.data().credits || 0;
    return {
        hasEnough: balance >= cost,
        balance,
        cost,
    };
}

/**
 * Deduct credits from user account (client-side)
 */
export async function deductCredits(userId, analysisType, analysisId) {
    const cost = CREDIT_COSTS[analysisType] || 0;
    if (cost === 0) return true;

    const userRef = doc(db, 'users', userId);

    // Check balance first
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) throw new Error('User not found');

    const balance = userSnap.data().credits || 0;
    if (balance < cost) throw new Error('Insufficient credits');

    // Deduct credits
    await updateDoc(userRef, {
        credits: increment(-cost),
        totalCreditsUsed: increment(cost),
    });

    // Log the transaction
    await addDoc(collection(db, 'transactions'), {
        userId,
        type: 'deduction',
        amount: -cost,
        analysisType,
        analysisId: analysisId || null,
        createdAt: serverTimestamp(),
    });

    return true;
}

/**
 * Add credits to user account (after payment)
 */
export async function addCredits(userId, amount, paymentDetails = {}) {
    const userRef = doc(db, 'users', userId);

    await updateDoc(userRef, {
        credits: increment(amount),
        totalCreditsPurchased: increment(amount),
    });

    // Log the transaction
    await addDoc(collection(db, 'transactions'), {
        userId,
        type: 'purchase',
        amount,
        paymentId: paymentDetails.paymentId || null,
        orderId: paymentDetails.orderId || null,
        packName: paymentDetails.packName || null,
        amountPaid: paymentDetails.amountPaid || 0,
        createdAt: serverTimestamp(),
    });

    return true;
}

/**
 * Credit pack definitions
 */
export const CREDIT_PACKS = [
    {
        id: 'starter',
        name: 'Starter',
        credits: 10,
        price: 99,
        priceDisplay: '₹99',
        perCredit: '₹9.9',
        popular: false,
        description: 'Perfect for trying out BrandSnap',
    },
    {
        id: 'pro',
        name: 'Pro',
        credits: 30,
        price: 249,
        priceDisplay: '₹249',
        perCredit: '₹8.3',
        popular: true,
        description: 'Best value for regular users',
    },
    {
        id: 'power',
        name: 'Power',
        credits: 100,
        price: 699,
        priceDisplay: '₹699',
        perCredit: '₹6.99',
        popular: false,
        description: 'For agencies & power users',
    },
];
