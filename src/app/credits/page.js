'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { CREDIT_PACKS, addCredits } from '@/lib/credits';
import { collection, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Navbar from '@/components/Navbar';

export default function CreditsPage() {
    const { user, userProfile, loading: authLoading, refreshProfile } = useAuth();
    const router = useRouter();
    const [purchasing, setPurchasing] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [transactions, setTransactions] = useState([]);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!user) return;
        const fetchTransactions = async () => {
            try {
                const q = query(
                    collection(db, 'transactions'),
                    where('userId', '==', user.uid),
                    orderBy('createdAt', 'desc'),
                    limit(20)
                );
                const snapshot = await getDocs(q);
                setTransactions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            } catch (err) {
                console.error('Error fetching transactions:', err);
            }
        };
        fetchTransactions();
    }, [user]);

    const handlePurchase = async (pack) => {
        setError('');
        setSuccess('');
        setPurchasing(pack.id);

        try {
            // Load Razorpay script
            if (!window.Razorpay) {
                await loadRazorpayScript();
            }

            // Create order
            const orderRes = await fetch('/api/payment/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: pack.price,
                    credits: pack.credits,
                    packName: pack.name,
                    userId: user.uid,
                }),
            });

            if (!orderRes.ok) {
                throw new Error('Failed to create order');
            }

            const { order } = await orderRes.json();

            // Open Razorpay checkout
            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: 'BrandSnap',
                description: `${pack.credits} Credits — ${pack.name} Pack`,
                order_id: order.id,
                handler: async (response) => {
                    try {
                        // Verify payment
                        const verifyRes = await fetch('/api/payment/verify', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                userId: user.uid,
                                credits: pack.credits,
                            }),
                        });

                        const verifyData = await verifyRes.json();

                        if (verifyData.success) {
                            // Add credits to user
                            await addCredits(user.uid, pack.credits, {
                                paymentId: response.razorpay_payment_id,
                                orderId: response.razorpay_order_id,
                                packName: pack.name,
                                amountPaid: pack.price,
                            });

                            await refreshProfile();
                            setSuccess(`🎉 ${pack.credits} credits added to your account!`);
                        } else {
                            setError('Payment verification failed. Please contact support.');
                        }
                    } catch (err) {
                        setError('Error processing payment. Credits will be added shortly.');
                    }
                    setPurchasing(null);
                },
                modal: {
                    ondismiss: () => setPurchasing(null),
                },
                prefill: {
                    email: user.email,
                    name: userProfile?.displayName || '',
                },
                theme: {
                    color: '#7c3aed',
                },
            };

            const rzp = new window.Razorpay(options);
            rzp.open();
        } catch (err) {
            setError(err.message);
            setPurchasing(null);
        }
    };

    if (authLoading) {
        return (
            <div className="page-wrapper">
                <Navbar />
                <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="loading-spinner" />
                </main>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="page-wrapper">
            <Navbar />
            <main className="main-content">
                <div className="container" style={{ paddingTop: 'var(--space-2xl)', paddingBottom: 'var(--space-2xl)' }}>
                    {/* Header */}
                    <div style={{ textAlign: 'center', marginBottom: 'var(--space-2xl)' }}>
                        <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '2rem', marginBottom: 'var(--space-sm)' }}>
                            💎 Buy Credits
                        </h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
                            You have <strong style={{ color: 'var(--accent-secondary)' }}>{userProfile?.credits ?? 0}</strong> credits remaining
                        </p>
                    </div>

                    {error && <div className="error-message" style={{ marginBottom: 'var(--space-lg)', maxWidth: 600, margin: '0 auto var(--space-lg)' }}>{error}</div>}
                    {success && <div className="success-message" style={{ marginBottom: 'var(--space-lg)', maxWidth: 600, margin: '0 auto var(--space-lg)' }}>{success}</div>}

                    {/* Credit Packs */}
                    <div className="pricing-grid" style={{ marginBottom: 'var(--space-2xl)' }}>
                        {CREDIT_PACKS.map(pack => (
                            <div key={pack.id} className={`card pricing-card ${pack.popular ? 'popular' : ''}`}>
                                <div className="pricing-credits">{pack.credits} <span>credits</span></div>
                                <div className="pricing-price">{pack.priceDisplay}</div>
                                <div className="pricing-per-credit">{pack.perCredit} per credit</div>
                                <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)', fontSize: '0.9rem' }}>
                                    {pack.description}
                                </p>
                                <button
                                    className={`btn ${pack.popular ? 'btn-primary' : 'btn-secondary'}`}
                                    style={{ width: '100%' }}
                                    onClick={() => handlePurchase(pack)}
                                    disabled={purchasing !== null}
                                >
                                    {purchasing === pack.id ? 'Processing...' : `Buy ${pack.credits} Credits`}
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Credit Cost Reference */}
                    <div className="card" style={{ marginBottom: 'var(--space-2xl)', maxWidth: 600, margin: '0 auto var(--space-2xl)' }}>
                        <h3 style={{ marginBottom: 'var(--space-lg)', textAlign: 'center' }}>Credit Cost Reference</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                            {[
                                { icon: '🆓', name: 'Quick Scan', cost: 'Free', desc: 'Basic colors, screenshot' },
                                { icon: '🔍', name: 'Full Analysis', cost: '1 credit', desc: 'Colors, fonts, tone, SEO, suggestions' },
                                { icon: '⚔️', name: 'Competitor Compare', cost: '2 credits', desc: 'Side-by-side brand comparison' },
                                { icon: '📄', name: 'PDF Report', cost: '3 credits', desc: 'Downloadable professional report' },
                            ].map((item, i) => (
                                <div key={i} style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    padding: 'var(--space-sm) 0',
                                    borderBottom: i < 3 ? '1px solid var(--border-color)' : 'none',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                                        <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{item.name}</div>
                                            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>{item.desc}</div>
                                        </div>
                                    </div>
                                    <span className="tag">{item.cost}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Transaction History */}
                    {transactions.length > 0 && (
                        <div style={{ maxWidth: 600, margin: '0 auto' }}>
                            <h3 style={{ marginBottom: 'var(--space-lg)' }}>Transaction History</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                                {transactions.map(tx => (
                                    <div key={tx.id} className="card" style={{
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                        padding: 'var(--space-md) var(--space-lg)',
                                    }}>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                                                {tx.type === 'purchase' ? `💎 +${tx.amount} credits` : `🔍 -${Math.abs(tx.amount)} credit${Math.abs(tx.amount) > 1 ? 's' : ''}`}
                                            </div>
                                            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
                                                {tx.type === 'purchase' ? `${tx.packName} pack • ₹${tx.amountPaid}` : tx.analysisType?.replace('_', ' ')}
                                            </div>
                                        </div>
                                        <div style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
                                            {tx.createdAt?.toDate ? tx.createdAt.toDate().toLocaleDateString() : 'Just now'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

function loadRazorpayScript() {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = resolve;
        script.onerror = reject;
        document.body.appendChild(script);
    });
}
