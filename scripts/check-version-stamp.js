#!/usr/bin/env node
'use strict';

// Fails a publish whose built bundle doesn't report the version being published.
// Every 1.10.x release up to 1.10.18 shipped `angular.version.full` as the *next* patch with a
// `-local+sha...` suffix, which breaks scanners that identify AngularJS by its banner.

var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var expected = require(path.join(root, 'package.json')).version;
var failures = [];

['angular.js', 'angular.min.js'].forEach(function(file) {
  var src = fs.readFileSync(path.join(root, file), 'utf8');
  var banner = (src.match(/@license AngularJS v(\S+)/) || [])[1];
  if (banner !== expected) failures.push(file + ': banner v' + banner + ', expected v' + expected);
});
var full = (fs.readFileSync(path.join(root, 'angular.js'), 'utf8').match(/full: '([^']*)'/) || [])[1];
if (full !== expected) failures.push('angular.js: version.full ' + full + ', expected ' + expected);

if (failures.length) {
  console.error('Version stamp mismatch (is the release tag checked out and matched by branchPattern?):\n  ' +
    failures.join('\n  '));
  process.exit(1);
}
console.log('version stamp ok: ' + expected);
