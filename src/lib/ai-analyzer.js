import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Analyze scraped website data using Gemini AI
 */
export async function analyzeWithAI(scrapedData, analysisType = 'full_analysis') {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = buildPrompt(scrapedData, analysisType);

    try {
        const result = await model.generateContent(prompt);
        const response = result.response;
        const text = response.text();

        // Parse the JSON response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Failed to parse AI response');
        }

        const analysis = JSON.parse(jsonMatch[0]);
        return analysis;
    } catch (error) {
        console.error('AI Analysis error:', error);
        throw new Error(`AI analysis failed: ${error.message}`);
    }
}

function buildPrompt(data, analysisType) {
    const baseContext = `
You are a brand analyst AI. Analyze the following website data and provide a comprehensive brand analysis.

Website URL: ${data.url}
Title: ${data.metadata.title}
Description: ${data.metadata.description}
OG Title: ${data.metadata.ogTitle}

Colors found: ${data.colors.join(', ')}
CSS Variables: ${JSON.stringify(data.cssVars)}
Fonts detected: ${data.fonts.join(', ')}

Headings:
${data.headings.map(h => `${h.tag}: ${h.text}`).join('\n')}

Navigation Links:
${data.navLinks.map(l => l.text).join(', ')}

Social Presence: ${Object.keys(data.socialLinks).join(', ') || 'None found'}

SEO Signals:
- Has H1: ${data.seo.hasH1} (count: ${data.seo.h1Count})
- Has Meta Description: ${data.seo.hasMetaDescription}
- Has OG Tags: ${data.seo.hasOgTags}
- Has Twitter Cards: ${data.seo.hasTwitterCards}
- Has Canonical URL: ${data.seo.hasCanonical}
- Images without alt text: ${data.seo.imgWithoutAlt}/${data.seo.totalImages}

Body Text Sample (first 1500 chars):
${data.bodyText.substring(0, 1500)}
`;

    if (analysisType === 'quick_scan') {
        return `${baseContext}

Provide a QUICK brand scan. Return ONLY valid JSON (no markdown, no code fences):
{
  "brandName": "detected brand name",
  "industry": "detected industry",
  "primaryColor": "#hex color that best represents the brand",
  "colorPalette": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5"],
  "primaryFont": "main font name",
  "tagline": "detected tagline or slogan if any",
  "overallScore": 75,
  "quickSummary": "2-3 sentence brand summary"
}`;
    }

    return `${baseContext}

Provide a COMPREHENSIVE brand analysis. Return ONLY valid JSON (no markdown, no code fences):
{
  "brandName": "detected brand name",
  "industry": "detected industry",
  "tagline": "detected tagline or slogan",
  
  "colors": {
    "primary": "#hex",
    "secondary": "#hex",
    "accent": "#hex",
    "background": "#hex",
    "text": "#hex",
    "palette": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5", "#hex6"],
    "colorHarmony": "complementary/analogous/triadic/monochromatic",
    "colorMood": "description of what the colors convey"
  },
  
  "typography": {
    "headingFont": "font name",
    "bodyFont": "font name",
    "fontPairing": "description of how fonts work together",
    "readability": "score out of 10 with brief explanation"
  },
  
  "brandVoice": {
    "tone": "professional/casual/playful/authoritative/friendly/etc",
    "personality": ["trait1", "trait2", "trait3"],
    "targetAudience": "description of target audience",
    "uniqueSellingProposition": "what makes this brand unique"
  },
  
  "seoAnalysis": {
    "score": 78,
    "strengths": ["strength1", "strength2"],
    "weaknesses": ["weakness1", "weakness2"],
    "recommendations": ["rec1", "rec2", "rec3"]
  },
  
  "overallScore": 82,
  "strengths": ["strength1", "strength2", "strength3"],
  "weaknesses": ["weakness1", "weakness2", "weakness3"],
  "suggestions": ["suggestion1", "suggestion2", "suggestion3", "suggestion4"],
  
  "competitorInsights": "Brief analysis of likely competitors based on industry and positioning",
  "brandMaturity": "startup/growing/established/enterprise"
}`;
}

/**
 * Compare two brands side by side
 */
export async function compareWithAI(brand1Data, brand2Data) {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `
You are a brand comparison analyst. Compare these two brands:

BRAND 1:
URL: ${brand1Data.url}
Title: ${brand1Data.metadata.title}
Colors: ${brand1Data.colors.join(', ')}
Fonts: ${brand1Data.fonts.join(', ')}
Description: ${brand1Data.metadata.description}

BRAND 2:
URL: ${brand2Data.url}
Title: ${brand2Data.metadata.title}
Colors: ${brand2Data.colors.join(', ')}
Fonts: ${brand2Data.fonts.join(', ')}
Description: ${brand2Data.metadata.description}

Return ONLY valid JSON (no markdown, no code fences):
{
  "brand1": {
    "name": "brand name",
    "score": 80,
    "strengths": ["s1", "s2"],
    "weaknesses": ["w1", "w2"]
  },
  "brand2": {
    "name": "brand name",
    "score": 75,
    "strengths": ["s1", "s2"],
    "weaknesses": ["w1", "w2"]
  },
  "comparison": {
    "winner": "brand name",
    "colorComparison": "which brand has better color strategy and why",
    "typographyComparison": "font comparison",
    "toneComparison": "voice and tone comparison",
    "seoComparison": "SEO comparison",
    "overallVerdict": "2-3 sentence verdict"
  }
}`;

    try {
        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('Failed to parse comparison response');
        return JSON.parse(jsonMatch[0]);
    } catch (error) {
        console.error('Comparison error:', error);
        throw new Error(`Brand comparison failed: ${error.message}`);
    }
}
