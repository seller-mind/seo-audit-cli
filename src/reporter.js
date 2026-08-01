'use strict';

const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgRed: '\x1b[41m',
};

function c(color, text, noColor) {
  return noColor ? text : `${COLORS[color]}${text}${COLORS.reset}`;
}

function statusIcon(status, noColor) {
  if (status === 'pass') return c('green', '✓ PASS', noColor);
  if (status === 'warn') return c('yellow', '⚠ WARN', noColor);
  return c('red', '✗ FAIL', noColor);
}

function progressBar(score, max, width = 20, noColor) {
  const filled = Math.round((score / max) * width);
  const empty = width - filled;
  let color = 'red';
  const pct = score / max;
  if (pct >= 0.8) color = 'green';
  else if (pct >= 0.6) color = 'yellow';
  
  const bar = c(color, '█'.repeat(filled), noColor) + c('dim', '░'.repeat(empty), noColor);
  return `${bar} ${score}/${max}`;
}

function printReport(results, options = {}) {
  const { noColor = false } = options;
  const { scores, meta, openGraph, headings, images, links, robots, sitemap, structuredData, loadTime, statusCode } = results;

  console.log(`  ${c('bold', 'SEO Audit Report', noColor)}`);
  console.log(`  ${c('dim', '─'.repeat(50), noColor)}`);
  console.log(`  Status Code: ${statusCode}  |  Load Time: ${loadTime}ms\n`);

  // Overall Score
  console.log(`  ${c('bold', 'Overall Score:', noColor)} ${progressBar(scores.total, scores.max, 20, noColor)}\n`);

  // Checks
  console.log(`  ${c('bold', 'Checks:', noColor)}`);
  console.log(`  ${c('dim', '─'.repeat(50), noColor)}`);
  scores.checks.forEach(check => {
    const icon = statusIcon(check.status, noColor);
    const name = check.name.padEnd(22);
    const score = check.score.padStart(6);
    console.log(`  ${icon}  ${name} ${c('cyan', score, noColor)}  ${c('dim', check.detail, noColor)}`);
  });

  // Meta Tags
  console.log(`\n  ${c('bold', 'Meta Tags:', noColor)}`);
  console.log(`  ${c('dim', '─'.repeat(50), noColor)}`);
  console.log(`  Title:       ${meta.title ? c('green', `"${meta.title}"`, noColor) : c('red', 'MISSING', noColor)}`);
  console.log(`  Description: ${meta.description ? c('green', `"${meta.description.substring(0, 80)}..."`, noColor) : c('red', 'MISSING', noColor)}`);
  console.log(`  Canonical:   ${meta.canonical || c('red', 'MISSING', noColor)}`);
  console.log(`  Viewport:    ${meta.viewport || c('red', 'MISSING', noColor)}`);
  console.log(`  Language:    ${meta.language || c('red', 'MISSING', noColor)}`);
  console.log(`  Charset:     ${meta.charset || c('red', 'MISSING', noColor)}`);

  // Open Graph
  console.log(`\n  ${c('bold', 'Open Graph:', noColor)}`);
  console.log(`  ${c('dim', '─'.repeat(50), noColor)}`);
  const ogRequired = ['title', 'description', 'image', 'url'];
  ogRequired.forEach(key => {
    const present = openGraph[key];
    console.log(`  og:${key.padEnd(15)} ${present ? c('green', '✓', noColor) : c('red', '✗', noColor)}`);
  });
  if (openGraph.twitter) {
    console.log(`  ${c('dim', 'Twitter Cards:', noColor)}`);
    Object.entries(openGraph.twitter).forEach(([k, v]) => {
      console.log(`    twitter:${k.padEnd(12)} ${c('green', v.substring(0, 40), noColor)}`);
    });
  }

  // Structured Data
  console.log(`\n  ${c('bold', 'Structured Data:', noColor)}`);
  if (structuredData.length > 0) {
    structuredData.forEach((schema, i) => {
      const type = schema['@type'] || 'Unknown';
      console.log(`  Schema ${i + 1}: ${c('green', type, noColor)}`);
    });
  } else {
    console.log(`  ${c('red', 'No structured data found', noColor)}`);
  }

  // Headings
  console.log(`\n  ${c('bold', 'Headings:', noColor)}`);
  console.log(`  H1: ${headings.h1.length}  |  H2: ${headings.h2.length}  |  H3: ${headings.h3.length}`);
  if (headings.h1.length > 0) {
    console.log(`  H1 Content: ${c('dim', headings.h1[0], noColor)}`);
  }

  // Images
  console.log(`\n  ${c('bold', 'Images:', noColor)}`);
  console.log(`  Total: ${images.total}  |  With Alt: ${c('green', images.withAlt, noColor)}  |  Without Alt: ${images.withoutAlt > 0 ? c('red', images.withoutAlt, noColor) : c('green', '0', noColor)}`);

  // Links
  console.log(`\n  ${c('bold', 'Links:', noColor)}`);
  console.log(`  Total: ${links.total}  |  Internal: ${links.internal}  |  External: ${links.external}  |  Nofollow: ${links.nofollow}`);

  // Technical
  console.log(`\n  ${c('bold', 'Technical:', noColor)}`);
  console.log(`  robots.txt:  ${robots.exists ? c('green', 'Found' + (robots.hasSitemap ? ' (references sitemap)' : ''), noColor) : c('red', 'Not found', noColor)}`);
  console.log(`  sitemap.xml: ${sitemap.exists ? c('green', `Found (${sitemap.urlCount} URLs)`, noColor) : c('red', 'Not found', noColor)}`);

  // Footer
  console.log(`\n  ${c('dim', '─'.repeat(50), noColor)}`);
  console.log(`  ${c('dim', '💡 Want a visual dashboard with actionable insights?', noColor)}`);
  console.log(`  ${c('dim', '   Try the web version → https://saaslaunch.dev/free-tools/seo-checker', noColor)}\n`);
}

function printJsonReport(results) {
  console.log(JSON.stringify(results, null, 2));
}

module.exports = { printReport, printJsonReport };
