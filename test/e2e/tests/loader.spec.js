'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

test.describe('angular-loader', function() {
  test.beforeEach(async function({page}) {
    await loadFixture(page, 'loader');
  });

  test('should not be broken by loading the modules before core', async function({page}) {
    await expect(page.locator('p')).toHaveText('Hello, world!');
  });
});
