/**
 * Get a screenshot URL for a website using thum.io (free, no API key needed)
 */
export function getScreenshotUrl(url, options = {}) {
    const { width = 1280, height = 800 } = options;

    // Normalize URL
    if (!url.startsWith('http')) {
        url = 'https://' + url;
    }

    // thum.io provides free website screenshots
    // Format: https://image.thum.io/get/width/URL
    const screenshotUrl = `https://image.thum.io/get/width/${width}/crop/${height}/noanimate/${encodeURIComponent(url)}`;

    return screenshotUrl;
}

/**
 * Alternative: use a self-hosted approach or other free service
 */
export function getMobileScreenshotUrl(url) {
    if (!url.startsWith('http')) {
        url = 'https://' + url;
    }

    return `https://image.thum.io/get/width/375/crop/812/noanimate/${encodeURIComponent(url)}`;
}
