import * as cheerio from 'cheerio';

/**
 * Scrape a website and extract brand-related information
 */
export async function scrapeWebsite(url) {
    try {
        // Normalize URL
        if (!url.startsWith('http')) {
            url = 'https://' + url;
        }

        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            },
            signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch: ${response.status} ${response.statusText}`);
        }

        const html = await response.text();
        const $ = cheerio.load(html);

        // Extract metadata
        const metadata = {
            title: $('title').text().trim() || '',
            description: $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '',
            ogTitle: $('meta[property="og:title"]').attr('content') || '',
            ogImage: $('meta[property="og:image"]').attr('content') || '',
            ogType: $('meta[property="og:type"]').attr('content') || '',
            twitterCard: $('meta[name="twitter:card"]').attr('content') || '',
            twitterTitle: $('meta[name="twitter:title"]').attr('content') || '',
            twitterDescription: $('meta[name="twitter:description"]').attr('content') || '',
            canonical: $('link[rel="canonical"]').attr('href') || '',
            favicon: $('link[rel="icon"]').attr('href') || $('link[rel="shortcut icon"]').attr('href') || '/favicon.ico',
            language: $('html').attr('lang') || '',
        };

        // Extract colors from inline styles and style tags
        const colors = new Set();
        const colorRegex = /#(?:[0-9a-fA-F]{3,8})\b/g;
        const rgbRegex = /rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/g;

        // From style tags
        $('style').each((_, el) => {
            const styleText = $(el).text();
            const hexMatches = styleText.match(colorRegex) || [];
            hexMatches.forEach(c => colors.add(c.toLowerCase()));
            const rgbMatches = styleText.match(rgbRegex) || [];
            rgbMatches.forEach(c => colors.add(c));
        });

        // From inline styles
        $('[style]').each((_, el) => {
            const styleText = $(el).attr('style') || '';
            const hexMatches = styleText.match(colorRegex) || [];
            hexMatches.forEach(c => colors.add(c.toLowerCase()));
        });

        // Extract CSS variables (common in modern sites)
        const cssVars = {};
        $('style').each((_, el) => {
            const styleText = $(el).text();
            const varRegex = /--[\w-]+\s*:\s*([^;]+)/g;
            let match;
            while ((match = varRegex.exec(styleText)) !== null) {
                const value = match[1].trim();
                if (value.match(colorRegex) || value.match(rgbRegex)) {
                    const varName = match[0].split(':')[0].trim();
                    cssVars[varName] = value;
                }
            }
        });

        // Extract fonts
        const fonts = new Set();
        const fontRegex = /font-family\s*:\s*([^;}"]+)/gi;

        $('style').each((_, el) => {
            const styleText = $(el).text();
            let match;
            while ((match = fontRegex.exec(styleText)) !== null) {
                const fontList = match[1].split(',').map(f => f.trim().replace(/['"]/g, ''));
                fontList.forEach(f => {
                    if (f && !['inherit', 'initial', 'unset', 'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui'].includes(f.toLowerCase())) {
                        fonts.add(f);
                    }
                });
            }
        });

        // From Google Fonts links
        $('link[href*="fonts.googleapis.com"]').each((_, el) => {
            const href = $(el).attr('href') || '';
            const familyMatch = href.match(/family=([^&:]+)/);
            if (familyMatch) {
                familyMatch[1].split('|').forEach(f => {
                    fonts.add(decodeURIComponent(f.replace(/\+/g, ' ')).split(':')[0]);
                });
            }
        });

        // Extract headings for content analysis
        const headings = [];
        $('h1, h2, h3').each((_, el) => {
            const text = $(el).text().trim();
            if (text && text.length < 200) {
                headings.push({ tag: el.tagName, text });
            }
        });

        // Extract links for navigation structure
        const navLinks = [];
        $('nav a, header a').each((_, el) => {
            const text = $(el).text().trim();
            const href = $(el).attr('href') || '';
            if (text && text.length < 100) {
                navLinks.push({ text, href });
            }
        });

        // Extract body text sample for tone analysis
        const bodyText = $('body').text().replace(/\s+/g, ' ').trim().substring(0, 3000);

        // Check for social links
        const socialLinks = {};
        const socialPlatforms = ['facebook', 'twitter', 'x.com', 'instagram', 'linkedin', 'youtube', 'tiktok', 'pinterest', 'github'];
        $('a[href]').each((_, el) => {
            const href = $(el).attr('href') || '';
            socialPlatforms.forEach(platform => {
                if (href.includes(platform)) {
                    socialLinks[platform] = href;
                }
            });
        });

        // SEO signals
        const seo = {
            hasH1: $('h1').length > 0,
            h1Count: $('h1').length,
            hasMetaDescription: !!metadata.description,
            hasOgTags: !!metadata.ogTitle || !!metadata.ogImage,
            hasTwitterCards: !!metadata.twitterCard,
            hasCanonical: !!metadata.canonical,
            hasFavicon: !!metadata.favicon,
            imgWithoutAlt: $('img:not([alt])').length,
            totalImages: $('img').length,
            hasLanguage: !!metadata.language,
            hasSocialLinks: Object.keys(socialLinks).length > 0,
        };

        return {
            url,
            metadata,
            colors: [...colors].slice(0, 20),
            cssVars,
            fonts: [...fonts].slice(0, 10),
            headings: headings.slice(0, 10),
            navLinks: navLinks.slice(0, 15),
            bodyText,
            socialLinks,
            seo,
        };
    } catch (error) {
        console.error('Scraping error:', error);
        throw new Error(`Failed to analyze website: ${error.message}`);
    }
}
