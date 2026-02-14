import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';

// Initialize Razorpay lazily or inside the handler to avoid build-time errors
// when environment variables might be missing (e.g. during Vercel build)
const getRazorpay = () => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be defined');
    }
    return new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
};

export async function POST(request) {
    try {
        const body = await request.json();
        const { amount, credits, packName, userId } = body;

        if (!amount || !credits || !userId) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const razorpay = getRazorpay();
        const order = await razorpay.orders.create({
            amount: amount * 100, // Razorpay expects paise
            currency: 'INR',
            receipt: `brandsnap_${userId}_${Date.now()}`,
            notes: {
                userId,
                credits,
                packName,
            },
        });

        return NextResponse.json({
            success: true,
            order: {
                id: order.id,
                amount: order.amount,
                currency: order.currency,
            },
        });
    } catch (error) {
        console.error('Razorpay order error:', error);
        return NextResponse.json(
            { error: 'Failed to create payment order' },
            { status: 500 }
        );
    }
}
