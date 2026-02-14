import { NextResponse } from 'next/server';
import { scrapeWebsite } from '@/lib/scraper';
import { analyzeWithAI } from '@/lib/ai-analyzer';
import { getScreenshotUrl } from '@/lib/screenshot';

export async function POST(request) {
    try {
        const body = await request.json();
        const { url, type = 'full_analysis', userId } = body;

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        if (!userId) {
            return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
        }

        // Step 1: Scrape the website
        const scrapedData = await scrapeWebsite(url);

        // Step 2: Get screenshot URL
        const screenshotUrl = getScreenshotUrl(url);

        // Step 3: AI Analysis
        const aiAnalysis = await analyzeWithAI(scrapedData, type);

        // Step 4: Combine results
        const result = {
            url: scrapedData.url,
            type,
            screenshot: screenshotUrl,
            metadata: scrapedData.metadata,
            scrapedColors: scrapedData.colors,
            scrapedFonts: scrapedData.fonts,
            socialLinks: scrapedData.socialLinks,
            seoSignals: scrapedData.seo,
            aiAnalysis,
            analyzedAt: new Date().toISOString(),
        };

        return NextResponse.json({ success: true, result });
    } catch (error) {
        console.error('Analysis error:', error);
        return NextResponse.json(
            { error: error.message || 'Analysis failed' },
            { status: 500 }
        );
    }
}
