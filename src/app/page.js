'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import Navbar from '@/components/Navbar';

export default function HomePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [url, setUrl] = useState('');

  const handleAnalyze = (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    if (user) {
      router.push(`/dashboard?url=${encodeURIComponent(url)}`);
    } else {
      router.push(`/signup?redirect=/dashboard&url=${encodeURIComponent(url)}`);
    }
  };

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        {/* Hero Section */}
        <section className="hero">
          <div className="container" style={{ position: 'relative', zIndex: 1 }}>
            <div className="hero-badge fade-in">
              <span>✨</span> AI-Powered Brand Intelligence
            </div>

            <h1 className="fade-in" style={{ animationDelay: '0.1s' }}>
              Decode any brand<br />
              <span className="gradient-text">in seconds</span>
            </h1>

            <p className="fade-in" style={{ animationDelay: '0.2s' }}>
              Paste any website URL and get a complete brand analysis — colors, typography,
              tone, audience, SEO score, and AI-powered suggestions.
            </p>

            <form className="hero-url-form fade-in" style={{ animationDelay: '0.3s' }} onSubmit={handleAnalyze}>
              <input
                type="text"
                className="input input-url"
                placeholder="Enter any website URL... e.g. apple.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-lg">
                Analyze ⚡
              </button>
            </form>

            <p className="fade-in" style={{ animationDelay: '0.4s', fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
              3 free credits on signup • No credit card required
            </p>
          </div>

          {/* Floating particles */}
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${15 + i * 15}%`,
                top: `${20 + (i % 3) * 25}%`,
                animationDelay: `${i * 0.8}s`,
                background: i % 2 === 0 ? 'var(--accent-primary)' : 'var(--accent-secondary)',
              }}
            />
          ))}
        </section>

        {/* Features Section */}
        <section className="features-section">
          <div className="container">
            <h2 className="section-title">Everything you need to understand a brand</h2>
            <p className="section-subtitle">Deep AI analysis in one click</p>

            <div className="features-grid">
              <div className="card feature-card">
                <div className="feature-icon">🎨</div>
                <h3>Color Intelligence</h3>
                <p>Extract the complete color palette, identify harmony type, and understand the emotional impact of color choices.</p>
              </div>

              <div className="card feature-card">
                <div className="feature-icon">🔤</div>
                <h3>Typography Analysis</h3>
                <p>Detect heading and body fonts, evaluate font pairing effectiveness, and assess readability scores.</p>
              </div>

              <div className="card feature-card">
                <div className="feature-icon">🎯</div>
                <h3>Audience & Tone</h3>
                <p>AI identifies the target audience, brand voice personality, and unique selling proposition.</p>
              </div>

              <div className="card feature-card">
                <div className="feature-icon">📊</div>
                <h3>SEO Deep Dive</h3>
                <p>Comprehensive SEO scoring with actionable recommendations for meta tags, structure, and social presence.</p>
              </div>

              <div className="card feature-card">
                <div className="feature-icon">⚔️</div>
                <h3>Competitor Compare</h3>
                <p>Compare two brands side-by-side with detailed scoring across colors, fonts, tone, and SEO.</p>
              </div>

              <div className="card feature-card">
                <div className="feature-icon">📄</div>
                <h3>PDF Reports</h3>
                <p>Generate professional, downloadable brand analysis reports — perfect for client presentations.</p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="features-section">
          <div className="container">
            <h2 className="section-title">How it works</h2>
            <p className="section-subtitle">Three simple steps</p>

            <div className="features-grid" style={{ maxWidth: '900px', margin: '0 auto' }}>
              <div className="card feature-card" style={{ textAlign: 'center' }}>
                <div className="feature-icon">1️⃣</div>
                <h3>Paste a URL</h3>
                <p>Enter any website address — we&apos;ll handle the rest.</p>
              </div>

              <div className="card feature-card" style={{ textAlign: 'center' }}>
                <div className="feature-icon">2️⃣</div>
                <h3>AI Analyzes</h3>
                <p>Our AI scrapes, extracts, and analyzes every brand element.</p>
              </div>

              <div className="card feature-card" style={{ textAlign: 'center' }}>
                <div className="feature-icon">3️⃣</div>
                <h3>Get Your Report</h3>
                <p>View a comprehensive report with scores and suggestions.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section className="pricing-section" id="pricing">
          <div className="container">
            <h2 className="section-title">Simple credit-based pricing</h2>
            <p className="section-subtitle">Pay only for what you use — credits never expire</p>

            <div className="pricing-grid">
              <div className="card pricing-card">
                <div className="pricing-credits">10 <span>credits</span></div>
                <div className="pricing-price">₹99</div>
                <div className="pricing-per-credit">₹9.9 per credit</div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)', fontSize: '0.9rem' }}>
                  Perfect for trying out BrandSnap
                </p>
                <Link href="/signup" className="btn btn-secondary" style={{ width: '100%' }}>Get Started</Link>
              </div>

              <div className="card pricing-card popular">
                <div className="pricing-credits">30 <span>credits</span></div>
                <div className="pricing-price">₹249</div>
                <div className="pricing-per-credit">₹8.3 per credit</div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)', fontSize: '0.9rem' }}>
                  Best value for regular users
                </p>
                <Link href="/signup" className="btn btn-primary" style={{ width: '100%' }}>Get Started</Link>
              </div>

              <div className="card pricing-card">
                <div className="pricing-credits">100 <span>credits</span></div>
                <div className="pricing-price">₹699</div>
                <div className="pricing-per-credit">₹6.99 per credit</div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)', fontSize: '0.9rem' }}>
                  For agencies & power users
                </p>
                <Link href="/signup" className="btn btn-secondary" style={{ width: '100%' }}>Get Started</Link>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: 'var(--space-2xl)' }}>
              <h3 style={{ marginBottom: 'var(--space-md)', fontSize: '1.1rem' }}>What does each credit get you?</h3>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-lg)', flexWrap: 'wrap' }}>
                <span className="tag">🆓 Quick Scan — Free</span>
                <span className="tag">1️⃣ Full Analysis — 1 credit</span>
                <span className="tag">⚔️ Compare Brands — 2 credits</span>
                <span className="tag">📄 PDF Report — 3 credits</span>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="footer">
          <div className="container">
            <p>© 2026 BrandSnap. AI-powered brand intelligence.</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
