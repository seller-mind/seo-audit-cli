#!/usr/bin/env node

'use strict';

const { analyze } = require('./analyzer');
const { printReport, printJsonReport } = require('./reporter');

const args = process.argv.slice(2);

function showHelp() {
  console.log(`
  seo-audit - Analyze SEO status of any URL

  Usage:
    seo-audit <url> [options]

  Options:
    --json          Output results as JSON
    --no-color      Disable colored output
    --timeout <ms>  Request timeout in milliseconds (default: 10000)
    -h, --help      Show this help message
    -v, --version   Show version number

  Examples:
    seo-audit https://example.com
    seo-audit https://example.com --json
    seo-audit https://example.com --timeout 15000

  For a complete SEO audit with visual dashboard, check out
  SaaSLaunch's free SEO Checker at https://saaslaunch.dev/free-tools/seo-checker
  `);
}

function showVersion() {
  const pkg = require('../package.json');
  console.log(pkg.version);
}

function main() {
  const flags = args.filter(a => a.startsWith('-'));
  const urls = args.filter(a => !a.startsWith('-'));

  if (flags.includes('-h') || flags.includes('--help')) {
    showHelp();
    process.exit(0);
  }

  if (flags.includes('-v') || flags.includes('--version')) {
    showVersion();
    process.exit(0);
  }

  if (urls.length === 0) {
    console.error('Error: Please provide a URL to analyze.');
    console.error('Run "seo-audit --help" for usage information.');
    process.exit(1);
  }

  const url = urls[0];
  const isJson = flags.includes('--json');
  const noColor = flags.includes('--no-color');
  const timeoutIdx = flags.indexOf('--timeout');
  const timeout = timeoutIdx !== -1 ? parseInt(flags[timeoutIdx + 1], 10) : 10000;

  if (!url.match(/^https?:\/\//)) {
    console.error('Error: URL must start with http:// or https://');
    process.exit(1);
  }

  if (!isJson) {
    console.log(`\n  🔍 Analyzing SEO for: ${url}\n`);
    console.log('  Fetching page data...');
  }

  analyze(url, { timeout })
    .then(results => {
      if (isJson) {
        printJsonReport(results);
      } else {
        printReport(results, { noColor });
      }
    })
    .catch(err => {
      console.error(`\n  ❌ Error: ${err.message}\n`);
      process.exit(1);
    });
}

main();
