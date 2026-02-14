import './globals.css';
import { AuthProvider } from '@/lib/auth-context';

export const metadata = {
  title: 'BrandSnap — AI Brand Intelligence Platform',
  description: 'Analyze any website\'s brand identity in seconds. Get color palettes, typography, tone, audience insights, SEO scores, and AI-powered improvement suggestions.',
  keywords: 'brand analysis, brand intelligence, website analyzer, color palette extractor, SEO analysis, AI branding',
  openGraph: {
    title: 'BrandSnap — AI Brand Intelligence Platform',
    description: 'Analyze any website\'s brand identity in seconds with AI.',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
