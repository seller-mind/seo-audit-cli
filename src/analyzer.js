'use strict';

const https = require('https');
const http = require('http');
const { URL } = require('url');

/**
 * Fetch URL content with timeout support
 */
function fetchUrl(url, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, { timeout, headers: { 'User-Agent': 'seo-audit-cli/1.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        resolve({ statusCode: res.statusCode, headers: res.headers, body: '', redirect: res.headers.location });
        return;
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Request timed out')); });
  });
}

/**
 * Extract meta tags from HTML
 */
function extractMetaTags(html) {
  const meta = {};
  
  // Title
  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  meta.title = titleMatch ? titleMatch[1].trim() : null;
  meta.titleLength = meta.title ? meta.title.length : 0;

  // Meta description
  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i);
  meta.description = descMatch ? descMatch[1].trim() : null;
  meta.descriptionLength = meta.description ? meta.description.length : 0;

  // Meta keywords
  const kwMatch = html.match(/<meta[^>]*name=["']keywords["'][^>]*content=["']([^"']*)["']/i);
  meta.keywords = kwMatch ? kwMatch[1].trim().split(',').map(k => k.trim()) : [];

  // Canonical URL
  const canonMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i);
  meta.canonical = canonMatch ? canonMatch[1] : null;

  // Viewport
  const vpMatch = html.match(/<meta[^>]*name=["']viewport["'][^>]*content=["']([^"']*)["']/i);
  meta.viewport = vpMatch ? vpMatch[1] : null;

  // Charset
  const charsetMatch = html.match(/<meta[^>]*charset=["']([^"']*)["']/i);
  meta.charset = charsetMatch ? charsetMatch[1] : null;

  // Language
  const langMatch = html.match(/<html[^>]*lang=["']([^"']*)["']/i);
  meta.language = langMatch ? langMatch[1] : null;

  // Favicon
  const favMatch = html.match(/<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']*)["']/i);
  meta.favicon = favMatch ? favMatch[1] : null;

  return meta;
}

/**
 * Extract Open Graph tags
 */
function extractOpenGraph(html) {
  const og = {};
  const ogProperties = ['title', 'description', 'image', 'url', 'type', 'site_name', 'locale', 'image:width', 'image:height', 'image:alt'];
  
  ogProperties.forEach(prop => {
    const pattern = new RegExp(`<meta[^>]*property=["']og:${prop.replace(':', '[\\.:]')}["'][^>]*content=["']([^"']*)["']`, 'i');
    const altPattern = new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:${prop.replace(':', '[\\.:]')}["']`, 'i');
    const match = html.match(pattern) || html.match(altPattern);
    if (match) og[prop] = match[1];
  });

  // Twitter Cards
  const twitterProps = ['card', 'title', 'description', 'image', 'site'];
  og.twitter = {};
  twitterProps.forEach(prop => {
    const pattern = new RegExp(`<meta[^>]*name=["']twitter:${prop}["'][^>]*content=["']([^"']*)["']`, 'i');
    const match = html.match(pattern);
    if (match) og.twitter[prop] = match[1];
  });

  return og;
}

/**
 * Extract structured data (JSON-LD)
 */
function extractStructuredData(html) {
  const schemas = [];
  const pattern = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    try {
      schemas.push(JSON.parse(match[1].trim()));
    } catch (e) {
      schemas.push({ error: 'Invalid JSON-LD', raw: match[1].trim().substring(0, 200) });
    }
  }
  return schemas;
}

/**
 * Extract headings structure
 */
function extractHeadings(html) {
  const headings = { h1: [], h2: [], h3: [] };
  ['h1', 'h2', 'h3'].forEach(tag => {
    const pattern = new RegExp(`<${tag}[^>]*>(.*?)<\\/${tag}>`, 'gi');
    let match;
    while ((match = pattern.exec(html)) !== null) {
      const text = match[1].replace(/<[^>]+>/g, '').trim();
      if (text) headings[tag].push(text);
    }
  });
  return headings;
}

/**
 * Analyze image alt tags
 */
function analyzeImages(html) {
  const imgPattern = /<img[^>]+>/gi;
  const srcPattern = /src=["']([^"']*)["']/i;
  const altPattern = /alt=["']([^"']*)["']/i;
  
  const images = [];
  let match;
  while ((match = imgPattern.exec(html)) !== null) {
    const src = match[0].match(srcPattern);
    const alt = match[0].match(altPattern);
    images.push({
      src: src ? src[1] : null,
      alt: alt ? alt[1] : null,
      hasAlt: alt !== null && alt[1].trim().length > 0
    });
  }
  
  return {
    total: images.length,
    withAlt: images.filter(i => i.hasAlt).length,
    withoutAlt: images.filter(i => !i.hasAlt).length,
    images: images.slice(0, 10) // First 10 for report
  };
}

/**
 * Analyze links
 */
function analyzeLinks(html, baseUrl) {
  const linkPattern = /<a[^>]+href=["']([^"']*)["'][^>]*>/gi;
  let match;
  const links = { internal: 0, external: 0, nofollow: 0, total: 0 };
  
  while ((match = linkPattern.exec(html)) !== null) {
    const href = match[1];
    links.total++;
    
    if (href.startsWith('http://') || href.startsWith('https://')) {
      try {
        const linkHost = new URL(href).hostname;
        const baseHost = new URL(baseUrl).hostname;
        if (linkHost === baseHost) links.internal++;
        else links.external++;
      } catch {
        links.external++;
      }
    } else if (href.startsWith('/') || href.startsWith('#')) {
      links.internal++;
    }
    
    if (match[0].includes('nofollow')) links.nofollow++;
  }
  
  return links;
}

/**
 * Generate scores
 */
function generateScores(meta, og, structuredData, headings, images, links) {
  let score = 0;
  let maxScore = 100;
  const checks = [];

  // Title (15 points)
  if (meta.title) {
    const titlePoints = Math.min(15, Math.max(5, 15 - Math.abs(meta.titleLength - 60) / 5));
    score += titlePoints;
    checks.push({ name: 'Title Tag', status: meta.titleLength >= 30 && meta.titleLength <= 60 ? 'pass' : 'warn', score: `${Math.round(titlePoints)}/15`, detail: meta.titleLength > 0 ? `${meta.titleLength} chars` : 'Missing' });
  } else {
    checks.push({ name: 'Title Tag', status: 'fail', score: '0/15', detail: 'Missing title tag' });
  }

  // Description (15 points)
  if (meta.description) {
    const descPoints = Math.min(15, Math.max(5, 15 - Math.abs(meta.descriptionLength - 155) / 10));
    score += descPoints;
    checks.push({ name: 'Meta Description', status: meta.descriptionLength >= 120 && meta.descriptionLength <= 160 ? 'pass' : 'warn', score: `${Math.round(descPoints)}/15`, detail: `${meta.descriptionLength} chars` });
  } else {
    checks.push({ name: 'Meta Description', status: 'fail', score: '0/15', detail: 'Missing description' });
  }

  // OG Tags (10 points)
  const ogRequired = ['title', 'description', 'image', 'url'];
  const ogPresent = ogRequired.filter(k => og[k]);
  const ogPoints = (ogPresent.length / ogRequired.length) * 10;
  score += ogPoints;
  checks.push({ name: 'Open Graph Tags', status: ogPresent.length === ogRequired.length ? 'pass' : 'warn', score: `${Math.round(ogPoints)}/10`, detail: `${ogPresent.length}/${ogRequired.length} required tags` });

  // Structured Data (10 points)
  if (structuredData.length > 0) {
    score += 10;
    checks.push({ name: 'Structured Data', status: 'pass', score: '10/10', detail: `${structuredData.length} schema(s) found` });
  } else {
    checks.push({ name: 'Structured Data', status: 'fail', score: '0/10', detail: 'No structured data found' });
  }

  // Headings (10 points)
  if (headings.h1.length === 1) {
    score += 10;
    checks.push({ name: 'H1 Tag', status: 'pass', score: '10/10', detail: `1 H1 tag found` });
  } else if (headings.h1.length > 1) {
    score += 5;
    checks.push({ name: 'H1 Tag', status: 'warn', score: '5/10', detail: `${headings.h1.length} H1 tags (should be 1)` });
  } else {
    checks.push({ name: 'H1 Tag', status: 'fail', score: '0/10', detail: 'No H1 tag found' });
  }

  // Images Alt (15 points)
  if (images.total > 0) {
    const altRatio = images.withAlt / images.total;
    const imgPoints = altRatio * 15;
    score += imgPoints;
    checks.push({ name: 'Image Alt Tags', status: altRatio >= 0.9 ? 'pass' : altRatio >= 0.5 ? 'warn' : 'fail', score: `${Math.round(imgPoints)}/15`, detail: `${images.withAlt}/${images.total} images have alt text` });
  } else {
    score += 15;
    checks.push({ name: 'Image Alt Tags', status: 'pass', score: '15/15', detail: 'No images found (N/A)' });
  }

  // Viewport (10 points)
  if (meta.viewport) {
    score += 10;
    checks.push({ name: 'Mobile Viewport', status: 'pass', score: '10/10', detail: 'Viewport meta tag present' });
  } else {
    checks.push({ name: 'Mobile Viewport', status: 'fail', score: '0/10', detail: 'Missing viewport meta tag' });
  }

  // Canonical (10 points)
  if (meta.canonical) {
    score += 10;
    checks.push({ name: 'Canonical URL', status: 'pass', score: '10/10', detail: 'Canonical URL set' });
  } else {
    checks.push({ name: 'Canonical URL', status: 'warn', score: '0/10', detail: 'Missing canonical URL' });
  }

  // Language (5 points)
  if (meta.language) {
    score += 5;
    checks.push({ name: 'Language Attribute', status: 'pass', score: '5/5', detail: `lang="${meta.language}"` });
  } else {
    checks.push({ name: 'Language Attribute', status: 'fail', score: '0/5', detail: 'Missing lang attribute on <html>' });
  }

  return { total: Math.round(score), max: maxScore, checks };
}

/**
 * Main analyze function
 */
async function analyze(url, options = {}) {
  const startTime = Date.now();
  
  // Fetch main page
  const response = await fetchUrl(url, options.timeout);
  const html = response.body;
  const loadTime = Date.now() - startTime;

  // Check if we got HTML content
  if (!html || html.length < 100) {
    throw new Error('Could not fetch page content or page is empty');
  }

  // Parse all SEO elements
  const meta = extractMetaTags(html);
  const og = extractOpenGraph(html);
  const structuredData = extractStructuredData(html);
  const headings = extractHeadings(html);
  const images = analyzeImages(html);
  const links = analyzeLinks(html, url);

  // Try to fetch robots.txt
  let robotsTxt = null;
  try {
    const robotsUrl = new URL('/robots.txt', url).href;
    const robotsRes = await fetchUrl(robotsUrl, options.timeout);
    if (robotsRes.statusCode === 200) {
      robotsTxt = {
        exists: true,
        content: robotsRes.body.substring(0, 500),
        hasSitemap: /sitemap/i.test(robotsRes.body)
      };
    } else {
      robotsTxt = { exists: false };
    }
  } catch {
    robotsTxt = { exists: false };
  }

  // Try to fetch sitemap
  let sitemap = null;
  try {
    const sitemapUrl = new URL('/sitemap.xml', url).href;
    const sitemapRes = await fetchUrl(sitemapUrl, options.timeout);
    if (sitemapRes.statusCode === 200) {
      const urlCount = (sitemapRes.body.match(/<url>/gi) || []).length;
      sitemap = { exists: true, urlCount };
    } else {
      sitemap = { exists: false };
    }
  } catch {
    sitemap = { exists: false };
  }

  const scores = generateScores(meta, og, structuredData, headings, images, links);

  return {
    url,
    statusCode: response.statusCode,
    loadTime,
    meta,
    openGraph: og,
    structuredData,
    headings,
    images,
    links,
    robots: robotsTxt,
    sitemap,
    scores
  };
}

module.exports = { analyze };
