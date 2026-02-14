'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { checkCredits, deductCredits, CREDIT_COSTS } from '@/lib/credits';
import { collection, query, where, orderBy, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Navbar from '@/components/Navbar';

export default function DashboardPageWrapper() {
    return (
        <Suspense fallback={
            <div className="page-wrapper">
                <Navbar />
                <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="loading-spinner" />
                </main>
            </div>
        }>
            <DashboardPage />
        </Suspense>
    );
}

function DashboardPage() {
    const { user, userProfile, loading: authLoading, refreshProfile } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [url, setUrl] = useState('');
    const [analysisType, setAnalysisType] = useState('full_analysis');
    const [analyzing, setAnalyzing] = useState(false);
    const [error, setError] = useState('');
    const [analyses, setAnalyses] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [analysisStep, setAnalysisStep] = useState('');

    // Redirect if not logged in
    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
        }
    }, [user, authLoading, router]);

    // Pre-fill URL from query params
    useEffect(() => {
        const urlParam = searchParams.get('url');
        if (urlParam) setUrl(urlParam);
    }, [searchParams]);

    // Fetch analysis history
    useEffect(() => {
        if (!user) return;
        const fetchHistory = async () => {
            try {
                const q = query(
                    collection(db, 'analyses'),
                    where('userId', '==', user.uid),
                    orderBy('createdAt', 'desc')
                );
                const snapshot = await getDocs(q);
                setAnalyses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            } catch (err) {
                console.error('Error fetching history:', err);
            } finally {
                setLoadingHistory(false);
            }
        };
        fetchHistory();
    }, [user]);

    const handleAnalyze = async (e) => {
        e.preventDefault();
        if (!url.trim() || analyzing) return;

        setError('');
        setAnalyzing(true);

        try {
            // Check credits
            const creditCost = CREDIT_COSTS[analysisType] || 0;
            if (creditCost > 0) {
                const { hasEnough, balance } = await checkCredits(user.uid, analysisType);
                if (!hasEnough) {
                    setError(`Not enough credits. You need ${creditCost} credits but have ${balance}. Buy more credits to continue.`);
                    setAnalyzing(false);
                    return;
                }
            }

            // Step 1: Scrape and analyze
            setAnalysisStep('🔍 Scanning website...');
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url, type: analysisType, userId: user.uid }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Analysis failed');
            }

            setAnalysisStep('🧠 AI analyzing brand...');
            const data = await response.json();

            // Step 2: Deduct credits
            if (creditCost > 0) {
                setAnalysisStep('💎 Processing credits...');
                await deductCredits(user.uid, analysisType, null);
            }

            // Step 3: Save to Firestore
            setAnalysisStep('💾 Saving results...');
            const docRef = await addDoc(collection(db, 'analyses'), {
                userId: user.uid,
                url: data.result.url,
                type: analysisType,
                creditsUsed: creditCost,
                status: 'completed',
                result: data.result,
                createdAt: serverTimestamp(),
            });

            // Refresh profile to update credit balance
            await refreshProfile();

            // Navigate to results
            router.push(`/analysis/${docRef.id}`);
        } catch (err) {
            setError(err.message);
        } finally {
            setAnalyzing(false);
            setAnalysisStep('');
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
                    <div className="dashboard-header">
                        <div>
                            <h1>Welcome back{userProfile?.displayName ? `, ${userProfile.displayName.split(' ')[0]}` : ''} 👋</h1>
                            <p style={{ color: 'var(--text-secondary)' }}>Analyze any brand in seconds</p>
                        </div>
                        <Link href="/credits" className="btn btn-secondary">
                            💎 {userProfile?.credits ?? 0} Credits — Buy More
                        </Link>
                    </div>

                    {/* Stats */}
                    <div className="stats-grid">
                        <div className="card stat-card">
                            <div className="stat-value">{userProfile?.credits ?? 0}</div>
                            <div className="stat-label">Credits Available</div>
                        </div>
                        <div className="card stat-card">
                            <div className="stat-value">{analyses.length}</div>
                            <div className="stat-label">Total Analyses</div>
                        </div>
                        <div className="card stat-card">
                            <div className="stat-value">{userProfile?.totalCreditsUsed ?? 0}</div>
                            <div className="stat-label">Credits Used</div>
                        </div>
                    </div>

                    {/* Analysis Form */}
                    <div className="card" style={{ marginBottom: 'var(--space-2xl)', padding: 'var(--space-2xl)' }}>
                        <h2 style={{ marginBottom: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                            ⚡ New Analysis
                        </h2>

                        {error && <div className="error-message" style={{ marginBottom: 'var(--space-md)' }}>{error}</div>}

                        <form onSubmit={handleAnalyze}>
                            <div style={{ display: 'flex', gap: 'var(--space-sm)', marginBottom: 'var(--space-md)' }}>
                                <input
                                    type="text"
                                    className="input input-url"
                                    placeholder="Enter website URL... e.g. apple.com"
                                    value={url}
                                    onChange={(e) => setUrl(e.target.value)}
                                    disabled={analyzing}
                                />
                                <button type="submit" className="btn btn-primary btn-lg" disabled={analyzing}>
                                    {analyzing ? 'Analyzing...' : 'Analyze ⚡'}
                                </button>
                            </div>

                            <div style={{ display: 'flex', gap: 'var(--space-md)', flexWrap: 'wrap', alignItems: 'center' }}>
                                <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Analysis Type:</label>
                                {[
                                    { value: 'quick_scan', label: '🆓 Quick Scan (Free)', cost: 0 },
                                    { value: 'full_analysis', label: '🔍 Full Analysis', cost: 1 },
                                ].map(opt => (
                                    <label
                                        key={opt.value}
                                        style={{
                                            display: 'flex', alignItems: 'center', gap: 'var(--space-xs)',
                                            cursor: 'pointer', fontSize: '0.9rem',
                                            color: analysisType === opt.value ? 'var(--text-primary)' : 'var(--text-tertiary)'
                                        }}
                                    >
                                        <input
                                            type="radio"
                                            name="type"
                                            value={opt.value}
                                            checked={analysisType === opt.value}
                                            onChange={(e) => setAnalysisType(e.target.value)}
                                            style={{ accentColor: 'var(--accent-primary)' }}
                                        />
                                        {opt.label} {opt.cost > 0 && <span className="tag" style={{ marginLeft: '4px' }}>{opt.cost} credit</span>}
                                    </label>
                                ))}
                            </div>
                        </form>
                    </div>

                    {/* Loading Overlay */}
                    {analyzing && (
                        <div className="loading-overlay">
                            <div className="loading-spinner" style={{ width: 60, height: 60 }} />
                            <div className="loading-text">{analysisStep}</div>
                            <p style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>This usually takes 10-20 seconds</p>
                        </div>
                    )}

                    {/* Analysis History */}
                    <div>
                        <h2 style={{ marginBottom: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                            📋 Recent Analyses
                        </h2>

                        {loadingHistory ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                                {[1, 2, 3].map(i => (
                                    <div key={i} className="skeleton" style={{ height: 90, borderRadius: 'var(--radius-lg)' }} />
                                ))}
                            </div>
                        ) : analyses.length === 0 ? (
                            <div className="card" style={{ textAlign: 'center', padding: 'var(--space-3xl)', color: 'var(--text-tertiary)' }}>
                                <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>🔍</div>
                                <h3 style={{ marginBottom: 'var(--space-sm)' }}>No analyses yet</h3>
                                <p>Enter a URL above to analyze your first brand!</p>
                            </div>
                        ) : (
                            <div className="analysis-list">
                                {analyses.map(analysis => (
                                    <Link key={analysis.id} href={`/analysis/${analysis.id}`} className="card analysis-list-item">
                                        <img
                                            className="analysis-list-thumb"
                                            src={analysis.result?.screenshot || ''}
                                            alt={analysis.result?.metadata?.title || analysis.url}
                                            onError={(e) => { e.target.style.display = 'none'; }}
                                        />
                                        <div className="analysis-list-info">
                                            <h3>{analysis.result?.aiAnalysis?.brandName || analysis.result?.metadata?.title || analysis.url}</h3>
                                            <div className="url">{analysis.url}</div>
                                            <div className="date">
                                                {analysis.type === 'quick_scan' ? '🆓 Quick Scan' : '🔍 Full Analysis'}
                                                {' • '}
                                                {analysis.createdAt?.toDate ? analysis.createdAt.toDate().toLocaleDateString() : 'Just now'}
                                            </div>
                                        </div>
                                        {analysis.result?.aiAnalysis?.overallScore && (
                                            <div className={`score-badge ${analysis.result.aiAnalysis.overallScore >= 80 ? 'excellent' : analysis.result.aiAnalysis.overallScore >= 60 ? 'good' : 'average'}`}>
                                                {analysis.result.aiAnalysis.overallScore}/100
                                            </div>
                                        )}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
