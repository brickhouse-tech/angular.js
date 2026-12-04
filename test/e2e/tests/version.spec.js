'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

test.describe('angular.version', function() {
  var version;

  test.beforeEach(async function({page}) {
    await loadFixture(page, 'version');
    version = await page.evaluate(function() { return window.angular.version; });
  });

  test('should expose the current version as object', function() {
    expect(version).toEqual(expect.any(Object));
  });

  test('should contain property `full` (string)', function() {
    expect(version.full).toEqual(expect.any(String));
  });

  test('should contain property `major` (number)', function() {
    expect(version.major).toEqual(expect.any(Number));
  });

  test('should contain property `minor` (number)', function() {
    expect(version.minor).toEqual(expect.any(Number));
  });

  test('should contain property `dot` (number)', function() {
    expect(version.dot).toEqual(expect.any(Number));
  });

  test('should contain property `codeName` (string)', function() {
    expect(version.codeName).toEqual(expect.any(String));
  });

  test('should not contain "NG_VERSION_" in `codeName`', function() {
    expect(version.codeName).not.toMatch(/NG_VERSION_/);
  });

  test('\'s `full` property should start with `"major.minor.dot"`', function() {
    // We test for "starts with", because `full` is not always equal to `"major.minor.dot"`.
    // Possible formats: `1.5.8`, `1.5.0-rc.2`, `1.5.9-build.4949`, `1.5.9-local+sha.859348c`
    expect(version.full.indexOf([version.major, version.minor, version.dot].join('.'))).toBe(0);
  });
});
