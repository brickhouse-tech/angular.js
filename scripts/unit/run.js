#!/usr/bin/env node
'use strict';

// Runs the unit-test suites with jasmine-browser-runner in Playwright-driven browsers.
//
//   node scripts/unit/run.js                       all default suites, headless chromium
//   node scripts/unit/run.js jqlite modules        just these suites
//   TEST_BROWSERS=chromium,firefox,webkit node scripts/unit/run.js
//   node scripts/unit/run.js --serve jqlite        serve one suite at http://localhost:8888
//
// Options: --browsers=<list> (overrides TEST_BROWSERS), --filter=<spec name regexp>,
// --json=<dir> (write one <suite>.<browser>.json per run with every spec's full name and status),
// --headed, --port=<n> (for --serve).
//
// jasmine-browser-runner drives browsers through selenium-webdriver, which cannot run WebKit.
// Its Runner only needs a driver with get(), executeScript() and close(), so a Playwright page
// is adapted to that interface and every browser comes from `npx playwright install`.

var fs = require('fs');
var path = require('path');
var jasmineBrowser = require('jasmine-browser-runner');
var playwright = require('playwright');
var suites = require('./suites');

var BROWSERS = ['chromium', 'firefox', 'webkit'];
var SUITE_TIMEOUT_MS = 15 * 60 * 1000;

function parseArgs(argv) {
  var args = {suites: [], flags: {}};
  argv.forEach(function(arg) {
    var m = arg.match(/^--([^=]+)(?:=(.*))?$/);
    if (m) {
      args.flags[m[1]] = m[2] === undefined ? true : m[2];
    } else {
      args.suites.push(arg);
    }
  });
  return args;
}

function list(value) {
  return String(value).split(',').map(function(s) { return s.trim(); }).filter(Boolean);
}

function serverOptions(suite, port) {
  return {
    projectBaseDir: suites.ROOT,
    srcDir: '.',
    // Literal paths keep the resolved order; jasmine-browser-runner emits one <script> per entry.
    srcFiles: suites.resolveSuite(suite),
    specDir: '.',
    specFiles: [],
    helpers: [],
    port: port,
    env: {
      // Many specs (sharedInjector, ngMock $inject clean-up, $q) depend on declaration order.
      random: false,
      // Some describe blocks declare specs with the same name.
      forbidDuplicateNames: false
    }
  };
}

// The subset of the selenium WebDriver API that jasmine-browser-runner's Runner calls.
function playwrightDriver(page) {
  return {
    get: function(url) {
      return page.goto(url, {timeout: 120000});
    },
    executeScript: function(script) {
      return page.evaluate('(function() {\n' + script + '\n})()');
    },
    close: function() {
      return page.close();
    }
  };
}

function SummaryReporter() {
  this.specs = [];
  this.globalFailures = [];
}
SummaryReporter.prototype.specDone = function(result) {
  this.specs.push({
    fullName: result.fullName,
    status: result.status,
    failedExpectations: (result.failedExpectations || []).map(function(e) { return e.message; })
  });
};
SummaryReporter.prototype.jasmineDone = function(result) {
  this.overallStatus = result.overallStatus;
  this.globalFailures = (result.failedExpectations || []).map(function(e) { return e.message; });
};
SummaryReporter.prototype.count = function(status) {
  return this.specs.filter(function(s) { return s.status === status; }).length;
};

function withTimeout(promise, ms, what) {
  var timer;
  return Promise.race([
    promise,
    new Promise(function(resolve, reject) {
      timer = setTimeout(function() { reject(new Error(what + ' timed out after ' + ms + 'ms')); }, ms);
    })
  ]).finally(function() { clearTimeout(timer); });
}

async function runSuite(browser, browserName, suite, flags) {
  var server = new jasmineBrowser.Server(serverOptions(suite, 0));
  await server.start();
  var page = await browser.newPage();
  var pageErrors = [];
  page.on('pageerror', function(err) { pageErrors.push(String(err && err.stack || err)); });
  var summary = new SummaryReporter();
  var consoleReporter = new jasmineBrowser.ConsoleReporter();
  consoleReporter.configure({showColors: process.stdout.isTTY});
  var runner = new jasmineBrowser.Runner({
    webdriver: playwrightDriver(page),
    reporters: [consoleReporter, summary],
    host: server.scheme() + '://' + server.hostname() + ':' + server.port()
  });

  console.log('\n=== ' + suite + ' on ' + browserName + ' ===');
  try {
    await withTimeout(runner.run({random: false, filter: flags.filter}), SUITE_TIMEOUT_MS, suite);
  } finally {
    await page.close().catch(function() {});
    await server.stop();
  }

  var result = {
    suite: suite,
    browser: browserName,
    total: summary.specs.length,
    passed: summary.count('passed'),
    failed: summary.count('failed'),
    pending: summary.count('pending'),
    excluded: summary.count('excluded'),
    overallStatus: summary.overallStatus,
    globalFailures: summary.globalFailures,
    pageErrors: pageErrors
  };
  if (flags.json) {
    fs.mkdirSync(flags.json, {recursive: true});
    fs.writeFileSync(path.join(flags.json, suite + '.' + browserName + '.json'),
      JSON.stringify(Object.assign({specs: summary.specs}, result), null, 1));
  }
  return result;
}

async function serve(suite, flags) {
  var port = flags.port ? Number(flags.port) : 8888;
  await jasmineBrowser.startServer(serverOptions(suite, port));
}

async function main() {
  var args = parseArgs(process.argv.slice(2));
  var flags = args.flags;

  if (flags.serve) {
    var suite = flags.serve === true ? args.suites[0] || 'jqlite' : flags.serve;
    return serve(suite, flags);
  }

  var suiteNames = args.suites.length ? args.suites :
    process.env.TEST_SUITES ? list(process.env.TEST_SUITES) : suites.DEFAULT_SUITES;
  suiteNames.forEach(suites.resolveSuite); // fail fast on unknown suites or missing files

  var browserNames = list(flags.browsers || process.env.TEST_BROWSERS || 'chromium');
  browserNames.forEach(function(name) {
    if (BROWSERS.indexOf(name) === -1) {
      throw new Error('Unknown browser "' + name + '". Known: ' + BROWSERS.join(', '));
    }
  });

  var results = [];
  for (var b = 0; b < browserNames.length; b++) {
    var browser = await playwright[browserNames[b]].launch({
      headless: !flags.headed,
      // Full Chromium rather than the headless shell, which does not know `chrome-extension:` URLs.
      channel: browserNames[b] === 'chromium' ? 'chromium' : undefined
    });
    try {
      for (var s = 0; s < suiteNames.length; s++) {
        try {
          results.push(await runSuite(browser, browserNames[b], suiteNames[s], flags));
        } catch (e) {
          results.push({suite: suiteNames[s], browser: browserNames[b], error: String(e && e.stack || e)});
        }
      }
    } finally {
      await browser.close();
    }
  }

  console.log('\n=== Summary ===');
  var ok = true;
  results.forEach(function(r) {
    var line = r.suite + ' / ' + r.browser + ': ';
    if (r.error) {
      ok = false;
      console.log(line + 'ERROR ' + r.error);
      return;
    }
    var passed = r.overallStatus === 'passed';
    ok = ok && passed;
    console.log(line + (r.passed + r.failed) + ' executed, ' + r.passed + ' passed, ' + r.failed + ' failed, ' +
      r.pending + ' pending, ' + r.excluded + ' excluded (' + r.overallStatus + ')');
    r.globalFailures.forEach(function(m) { console.log('  global failure: ' + m); });
    if (!passed) r.pageErrors.slice(0, 10).forEach(function(m) { console.log('  page error: ' + m); });
  });
  process.exitCode = ok ? 0 : 1;
}

main().catch(function(e) {
  console.error(e && e.stack || e);
  process.exitCode = 1;
});
