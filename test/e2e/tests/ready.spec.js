'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

test.describe('Firing a callback on ready', function() {
  test.beforeEach(async function({page}) {
    await loadFixture(page, 'ready');
  });

  test('should not have the div available immediately', async function({page}) {
    await expect(page.locator('.before-ready')).toHaveText('');
  });

  test('should wait for document ready', async function({page}) {
    await expect(page.locator('.after-ready')).toHaveText('This div is loaded after scripts.');
    await expect(page.locator('.after-ready-method')).toHaveText('This div is loaded after scripts.');
  });

  test('should be asynchronous', async function({page}) {
    await expect(page.locator('.after-ready-sync')).toHaveText('');
    await expect(page.locator('.after-ready-method-sync')).toHaveText('');
  });
});
