'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

// Sample E2E test:
test.describe('Sample', function() {
  test.beforeEach(async function({page}) {
    await loadFixture(page, 'sample');
  });

  test('should have the interpolated text', async function({page}) {
    await expect(page.locator('p')).toHaveText('Hello, world!');
  });

  test('should insert the ng-cloak styles', async function({page}) {
    var display = await page.evaluate(function() {
      var span = document.createElement('span');
      span.className = 'ng-cloak foo';
      document.body.appendChild(span);
      return window.getComputedStyle(span).display;
    });
    expect(display).toBe('none');
  });
});
