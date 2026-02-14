'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Navbar from '@/components/Navbar';

export default function AnalysisPage({ params }) {
    const { id } = use(params);
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
            return;
        }
        if (!user || !id) return;

        const fetchAnalysis = async () => {
            try {
                const docRef = doc(db, 'analyses', id);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    if (data.userId !== user.uid) {
                        setError('Unauthorized');
                        return;
                    }
                    setAnalysis(data);
                } else {
                    setError('Analysis not found');
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchAnalysis();
    }, [user, authLoading, id, router]);

    if (authLoading || loading) {
        return (
            <div className="page-wrapper">
                <Navbar />
                <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="loading-spinner" />
                </main>
            </div>
        );
    }

    if (error) {
        return (
            <div className="page-wrapper">
                <Navbar />
                <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
                        <h2>❌ {error}</h2>
                        <Link href="/dashboard" className="btn btn-primary" style={{ marginTop: 'var(--space-lg)' }}>
                            Back to Dashboard
                        </Link>
                    </div>
                </main>
            </div>
        );
    }

    const result = analysis?.result;
    const ai = result?.aiAnalysis;
    const isQuickScan = analysis?.type === 'quick_scan';

    const getScoreClass = (score) => {
        if (score >= 80) return 'excellent';
        if (score >= 60) return 'good';
        if (score >= 40) return 'average';
        return 'poor';
    };

    return (
        <div className="page-wrapper">
            <Navbar />
            <main className="main-content">
                <div className="container" style={{ paddingTop: 'var(--space-2xl)', paddingBottom: 'var(--space-2xl)' }}>
                    {/* Back Link */}
                    <Link href="/dashboard" style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)', marginBottom: 'var(--space-xl)' }}>
                        ← Back to Dashboard
                    </Link>

                    {/* Header */}
                    <div className="analysis-header fade-in">
                        <div className="analysis-screenshot">
                            <img src={result?.screenshot} alt={ai?.brandName || result?.url} />
                        </div>
                        <div className="analysis-info">
                            <h1>{ai?.brandName || result?.metadata?.title || 'Brand Analysis'}</h1>
                            <p className="url">{result?.url}</p>
                            {ai?.industry && (
                                <span className="tag" style={{ marginBottom: 'var(--space-md)', display: 'inline-block' }}>
                                    {ai.industry}
                                </span>
                            )}
                            {ai?.tagline && (
                                <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: 'var(--space-md)' }}>
                                    &ldquo;{ai.tagline}&rdquo;
                                </p>
                            )}
                            <div className={`score-badge ${getScoreClass(ai?.overallScore)}`}>
                                🏆 {ai?.overallScore || '—'}/100 Overall Score
                            </div>
                            {ai?.brandMaturity && (
                                <span className="tag" style={{ marginLeft: 'var(--space-sm)' }}>
                                    {ai.brandMaturity}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Quick Scan Summary */}
                    {isQuickScan && ai?.quickSummary && (
                        <div className="card" style={{ marginBottom: 'var(--space-xl)', padding: 'var(--space-xl)' }}>
                            <h2 style={{ marginBottom: 'var(--space-md)' }}>📝 Quick Summary</h2>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: 1.7 }}>
                                {ai.quickSummary}
                            </p>
                        </div>
                    )}

                    {/* Full Analysis Grid */}
                    <div className="analysis-grid">
                        {/* Colors */}
                        <div className="card analysis-section slide-up" style={{ animationDelay: '0.1s' }}>
                            <h2>🎨 Colors</h2>
                            {ai?.colors ? (
                                <>
                                    <div className="color-palette" style={{ marginBottom: 'var(--space-lg)' }}>
                                        {(ai.colors.palette || [ai.colors.primary, ai.colors.secondary, ai.colors.accent]).filter(Boolean).map((color, i) => (
                                            <div key={i}>
                                                <div
                                                    className="color-swatch"
                                                    style={{ backgroundColor: color }}
                                                    title={color}
                                                    onClick={() => { navigator.clipboard.writeText(color); }}
                                                />
                                                <div className="color-swatch-label">{color}</div>
                                            </div>
                                        ))}
                                    </div>
                                    {ai.colors.colorHarmony && (
                                        <p style={{ fontSize: '0.9rem', marginBottom: 'var(--space-sm)' }}>
                                            <strong>Harmony:</strong> <span className="tag">{ai.colors.colorHarmony}</span>
                                        </p>
                                    )}
                                    {ai.colors.colorMood && (
                                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                            <strong>Mood:</strong> {ai.colors.colorMood}
                                        </p>
                                    )}
                                </>
                            ) : (
                                <div className="color-palette">
                                    {(ai?.colorPalette || result?.scrapedColors || []).slice(0, 6).map((color, i) => (
                                        <div key={i}>
                                            <div className="color-swatch" style={{ backgroundColor: color }} title={color} />
                                            <div className="color-swatch-label">{color}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Typography */}
                        {!isQuickScan && ai?.typography && (
                            <div className="card analysis-section slide-up" style={{ animationDelay: '0.2s' }}>
                                <h2>🔤 Typography</h2>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                                    {ai.typography.headingFont && (
                                        <div>
                                            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Heading Font</div>
                                            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{ai.typography.headingFont}</div>
                                        </div>
                                    )}
                                    {ai.typography.bodyFont && (
                                        <div>
                                            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Body Font</div>
                                            <div style={{ fontSize: '1.1rem' }}>{ai.typography.bodyFont}</div>
                                        </div>
                                    )}
                                    {ai.typography.fontPairing && (
                                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                            {ai.typography.fontPairing}
                                        </p>
                                    )}
                                    {ai.typography.readability && (
                                        <p style={{ fontSize: '0.9rem' }}>
                                            <strong>Readability:</strong> {ai.typography.readability}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Brand Voice */}
                        {!isQuickScan && ai?.brandVoice && (
                            <div className="card analysis-section slide-up" style={{ animationDelay: '0.3s' }}>
                                <h2>🎯 Brand Voice</h2>
                                {ai.brandVoice.tone && (
                                    <p style={{ marginBottom: 'var(--space-md)' }}>
                                        <strong>Tone:</strong> <span className="tag">{ai.brandVoice.tone}</span>
                                    </p>
                                )}
                                {ai.brandVoice.personality && (
                                    <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap', marginBottom: 'var(--space-md)' }}>
                                        {ai.brandVoice.personality.map((trait, i) => (
                                            <span key={i} className="tag tag-success">{trait}</span>
                                        ))}
                                    </div>
                                )}
                                {ai.brandVoice.targetAudience && (
                                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)' }}>
                                        <strong>Target Audience:</strong> {ai.brandVoice.targetAudience}
                                    </p>
                                )}
                                {ai.brandVoice.uniqueSellingProposition && (
                                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                        <strong>USP:</strong> {ai.brandVoice.uniqueSellingProposition}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* SEO Analysis */}
                        {!isQuickScan && ai?.seoAnalysis && (
                            <div className="card analysis-section slide-up" style={{ animationDelay: '0.4s' }}>
                                <h2>📊 SEO Analysis</h2>
                                <div style={{ marginBottom: 'var(--space-lg)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
                                        <span style={{ fontWeight: 600 }}>SEO Score</span>
                                        <span className={`score-badge ${getScoreClass(ai.seoAnalysis.score)}`} style={{ padding: '2px 12px', fontSize: '0.9rem' }}>
                                            {ai.seoAnalysis.score}/100
                                        </span>
                                    </div>
                                    <div className="progress-bar">
                                        <div className="progress-fill" style={{ width: `${ai.seoAnalysis.score}%` }} />
                                    </div>
                                </div>
                                {ai.seoAnalysis.strengths && (
                                    <div style={{ marginBottom: 'var(--space-md)' }}>
                                        <h4 style={{ fontSize: '0.9rem', color: '#22c55e', marginBottom: 'var(--space-sm)' }}>✅ Strengths</h4>
                                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
                                            {ai.seoAnalysis.strengths.map((s, i) => (
                                                <li key={i} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>• {s}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                {ai.seoAnalysis.weaknesses && (
                                    <div style={{ marginBottom: 'var(--space-md)' }}>
                                        <h4 style={{ fontSize: '0.9rem', color: '#f43f5e', marginBottom: 'var(--space-sm)' }}>⚠️ Weaknesses</h4>
                                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
                                            {ai.seoAnalysis.weaknesses.map((w, i) => (
                                                <li key={i} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>• {w}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                {ai.seoAnalysis.recommendations && (
                                    <div>
                                        <h4 style={{ fontSize: '0.9rem', color: '#06b6d4', marginBottom: 'var(--space-sm)' }}>💡 Recommendations</h4>
                                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
                                            {ai.seoAnalysis.recommendations.map((r, i) => (
                                                <li key={i} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>• {r}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Strengths & Weaknesses */}
                        {!isQuickScan && (ai?.strengths || ai?.weaknesses) && (
                            <div className="card analysis-section slide-up" style={{ animationDelay: '0.5s' }}>
                                <h2>💪 Strengths & Weaknesses</h2>
                                {ai.strengths && (
                                    <div style={{ marginBottom: 'var(--space-lg)' }}>
                                        <h4 style={{ fontSize: '0.9rem', color: '#22c55e', marginBottom: 'var(--space-sm)' }}>Strengths</h4>
                                        {ai.strengths.map((s, i) => (
                                            <div key={i} style={{ display: 'flex', gap: 'var(--space-sm)', marginBottom: 'var(--space-xs)', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                                <span>✅</span> <span>{s}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {ai.weaknesses && (
                                    <div>
                                        <h4 style={{ fontSize: '0.9rem', color: '#fb923c', marginBottom: 'var(--space-sm)' }}>Areas to Improve</h4>
                                        {ai.weaknesses.map((w, i) => (
                                            <div key={i} style={{ display: 'flex', gap: 'var(--space-sm)', marginBottom: 'var(--space-xs)', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                                <span>⚠️</span> <span>{w}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* AI Suggestions */}
                        {!isQuickScan && ai?.suggestions && (
                            <div className="card analysis-section slide-up" style={{ animationDelay: '0.6s' }}>
                                <h2>💡 AI Suggestions</h2>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                                    {ai.suggestions.map((s, i) => (
                                        <div key={i} style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'flex-start' }}>
                                            <div style={{
                                                width: 32, height: 32, borderRadius: '50%',
                                                background: 'var(--accent-gradient)',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: '0.85rem', fontWeight: 700, flexShrink: 0,
                                            }}>
                                                {i + 1}
                                            </div>
                                            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{s}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Social & Competitor */}
                        {!isQuickScan && (
                            <div className="card analysis-section slide-up" style={{ animationDelay: '0.7s' }}>
                                <h2>🌐 Social & Competition</h2>
                                {result?.socialLinks && Object.keys(result.socialLinks).length > 0 && (
                                    <div style={{ marginBottom: 'var(--space-lg)' }}>
                                        <h4 style={{ fontSize: '0.9rem', marginBottom: 'var(--space-sm)' }}>Social Presence</h4>
                                        <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
                                            {Object.keys(result.socialLinks).map(platform => (
                                                <span key={platform} className="tag tag-success" style={{ textTransform: 'capitalize' }}>
                                                    {platform}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {ai?.competitorInsights && (
                                    <div>
                                        <h4 style={{ fontSize: '0.9rem', marginBottom: 'var(--space-sm)' }}>Competitor Insights</h4>
                                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                                            {ai.competitorInsights}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Upgrade CTA for Quick Scan */}
                    {isQuickScan && (
                        <div className="card" style={{ textAlign: 'center', padding: 'var(--space-2xl)', marginTop: 'var(--space-xl)', borderColor: 'var(--accent-primary)' }}>
                            <h3 style={{ marginBottom: 'var(--space-sm)' }}>Want the full picture?</h3>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)' }}>
                                Upgrade to a Full Analysis for typography, brand voice, SEO, and AI suggestions — costs just 1 credit.
                            </p>
                            <Link href="/dashboard" className="btn btn-primary btn-lg">
                                Run Full Analysis →
                            </Link>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
