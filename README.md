<div align="center">

# 🔍 seo-audit-cli

### Analyze the SEO health of any website from your terminal

[![npm version](https://img.shields.io/npm/v/seo-audit-cli)](https://www.npmjs.com/package/seo-audit-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D14-brightgreen)](https://nodejs.org)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](http://makeapullrequest.com)

[Install](#install) • [Usage](#usage) • [What It Checks](#what-it-checks) • [Web Version](#want-a-visual-dashboard)

</div>

## Why?

SEO audits shouldn't require expensive tools or browser extensions. **seo-audit-cli** gives you instant, actionable SEO insights right in your terminal — no sign-up, no cost, no bloat.

Zero dependencies. Pure Node.js. Works anywhere.

## Install

```bash
# Global install (recommended)
npm install -g seo-audit-cli

# Or run directly with npx
npx seo-audit-cli https://example.com
```

## Usage

### Basic Audit

```bash
seo-audit https://example.com
```

Output:

```
  🔍 Analyzing SEO for: https://example.com

  Fetching page data...

  SEO Audit Report
  ──────────────────────────────────────────────────
  Status Code: 200  |  Load Time: 342ms

  Overall Score: ████████████████░░░░ 82/100

  Checks:
  ──────────────────────────────────────────────────
  ✓ PASS   Title Tag               14/15  45 chars
  ✓ PASS   Meta Description        14/15  148 chars
  ⚠ WARN   Open Graph Tags          8/10  3/4 required tags
  ✓ PASS   Structured Data         10/10  2 schema(s) found
  ✓ PASS   H1 Tag                  10/10  1 H1 tag found
  ⚠ WARN   Image Alt Tags           8/15  6/10 images have alt text
  ✓ PASS   Mobile Viewport         10/10  Viewport meta tag present
  ✓ PASS   Canonical URL           10/10  Canonical URL set
  ✗ FAIL   Language Attribute       0/5   Missing lang attribute

  Meta Tags:
  ──────────────────────────────────────────────────
  Title:       "Example Domain - Your Source for Examples"
  Description: "Discover the best examples at Example Domain..."
  Canonical:   https://example.com/
  Viewport:    width=device-width, initial-scale=1
  Language:    en
  Charset:     UTF-8

  Technical:
  ──────────────────────────────────────────────────
  robots.txt:  Found (references sitemap)
  sitemap.xml: Found (42 URLs)
```

### JSON Output

Perfect for CI/CD pipelines and automation:

```bash
seo-audit https://example.com --json
```

### Options

```
Options:
  --json          Output results as JSON
  --no-color      Disable colored output
  --timeout <ms>  Request timeout in milliseconds (default: 10000)
  -h, --help      Show help
  -v, --version   Show version
```

## What It Checks

| Category | Checks |
|----------|--------|
| **Meta Tags** | Title (length optimization), meta description, keywords, charset, language |
| **Open Graph** | og:title, og:description, og:image, og:url + Twitter Card tags |
| **Structured Data** | JSON-LD schemas detection and validation |
| **Headings** | H1/H2/H3 structure, single H1 validation |
| **Images** | Alt text coverage ratio, missing alt detection |
| **Links** | Internal/external link count, nofollow detection |
| **Technical** | robots.txt presence, sitemap.xml detection, canonical URL |
| **Mobile** | Viewport meta tag, responsive readiness |

Each check is scored and weighted to give you an **overall SEO score from 0-100**.

## Use in CI/CD

```yaml
# GitHub Actions example
- name: SEO Audit
  run: |
    npx seo-audit-cli ${{ secrets.DEPLOY_URL }} --json > seo-report.json
    SCORE=$(node -e "console.log(JSON.parse(require('fs').readFileSync('seo-report.json')).scores.total)")
    if [ "$SCORE" -lt 70 ]; then echo "SEO score too low: $SCORE"; exit 1; fi
```

## Want a Visual Dashboard?

This CLI gives you powerful terminal-based SEO analysis, but if you need:

- 📊 **Interactive visual dashboard** with charts and trends
- 📈 **Historical tracking** across multiple pages
- 🔔 **Automated monitoring** with email alerts
- 📋 **Exportable reports** for clients and stakeholders

Check out [**SaaSLaunch's free SEO Checker**](https://saaslaunch.dev/free-tools/seo-checker) — it runs the same engine with a beautiful web interface. No sign-up required.

## Contributing

Contributions welcome! Feel free to open issues or submit PRs.

```bash
git clone https://github.com/seller-mind/seo-audit-cli.git
cd seo-audit-cli
npm install
node src/index.js https://example.com
```

## License

[MIT](LICENSE) © [SellerMind](https://github.com/seller-mind)

---

<div align="center">

**If this tool helped you, consider giving it a ⭐**

Built with ❤️ by the team behind [SaaSLaunch](https://saaslaunch.dev)

</div>
