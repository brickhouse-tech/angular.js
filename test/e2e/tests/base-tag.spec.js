'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

test.describe('SCE URL policy when base tags are present', function() {
  test.beforeEach(async function({page}) {
    await loadFixture(page, 'base-tag');
  });

  test('allows the page URL (location.href)', async function({page}) {
    await expectToBeTrusted(page, page.url(), true);
  });

  test('blocks off-origin URLs', async function({page}) {
    await expectToBeTrusted(page, 'http://evil.com', false);
  });

  test('allows relative URLs ("/relative")', async function({page}) {
    await expectToBeTrusted(page, '/relative', true);
  });

  test('allows absolute URLs from the base origin', async function({page}) {
    await expectToBeTrusted(page, 'http://www.example.com/path/to/file.html', true);
  });

  test('tracks changes to the base URL', async function({page}) {
    await page.evaluate(function() {
      document.getElementsByTagName('base')[0].href = 'http://xxx.example.com/';
    });
    await expectToBeTrusted(page, 'http://xxx.example.com/path/to/file.html', true);
    await expectToBeTrusted(page, 'http://www.example.com/path/to/file.html', false);
  });


  // Helpers
  async function expectToBeTrusted(page, url, isTrusted) {
    var urlIsTrusted = await page.evaluate(function(u) { return window.isTrustedUrl(u); }, url);
    expect(urlIsTrusted, url).toBe(isTrusted);
  }
});
