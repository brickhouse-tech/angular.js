'use strict';

// Unit-test suites, resolved from angularFiles.js into the ordered list of <script> files each
// suite loads. The specs are plain global scripts (src, then helpers, then specs) and depend on
// that order, so the lists are resolved here exactly the way Karma resolved its `files` option:
// each pattern is globbed and sorted by path, a file matched by several patterns keeps its first
// position, and `exclude` patterns are dropped.

var path = require('path');
var glob = require('glob');
var mergeFilesFor = require('../../angularFiles').mergeFilesFor;

var ROOT = path.resolve(__dirname, '../..');

var SUITES = {
  jqlite: {files: ['karma'], exclude: ['karmaExclude']},
  jquery: {files: ['karmaJquery'], exclude: ['karmaJqueryExclude']},
  'jquery-2.2': {files: ['karmaJquery2.2'], exclude: ['karmaJqueryExclude']},
  'jquery-2.1': {files: ['karmaJquery2.1'], exclude: ['karmaJqueryExclude']},
  modules: {files: ['karmaModules']},
  'modules-ngAnimate': {files: ['karmaModules-ngAnimate']},
  'modules-ngMock': {files: ['karmaModules-ngMock']},
  docs: {files: ['karmaDocs']}
};

// The suites `npm run test:unit` runs by default; all of them need `npm run build` first.
var DEFAULT_SUITES = Object.keys(SUITES);

function expand(patterns, allowEmpty) {
  return patterns.map(function(pattern) {
    var matches = glob.sync(pattern, {cwd: ROOT, nodir: true});
    if (!matches.length && !allowEmpty) {
      throw new Error('Pattern "' + pattern + '" does not match any file. Run `npm run build` first?');
    }
    return matches.sort(function(a, b) { return a < b ? -1 : a > b ? 1 : 0; });
  });
}

function resolveSuite(name) {
  var suite = SUITES[name];
  if (!suite) throw new Error('Unknown suite "' + name + '". Known: ' + Object.keys(SUITES).join(', '));

  var excluded = new Set([].concat.apply([], expand(mergeFilesFor.apply(null, suite.exclude || []), true)));
  var seen = new Set();
  var files = [];
  expand(mergeFilesFor.apply(null, suite.files)).forEach(function(matches) {
    matches.forEach(function(file) {
      if (excluded.has(file) || seen.has(file)) return;
      seen.add(file);
      files.push(file);
    });
  });
  return files;
}

module.exports = {
  ROOT: ROOT,
  SUITES: SUITES,
  DEFAULT_SUITES: DEFAULT_SUITES,
  resolveSuite: resolveSuite
};
