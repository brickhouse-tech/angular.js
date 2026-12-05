'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

test.describe('$http', function() {
  test.beforeEach(async function({page}) {
    await loadFixture(page, 'http');
  });

  // `loadFixture` waits for `whenStable()`. If the outstanding request count were wrong, it
  // would resolve before the delayed interceptors finished and the text would still be empty,
  // so read the text once instead of polling for it.
  test('should correctly update the outstanding request count', async function({page}) {
    expect(await page.locator('p').innerText()).toBe('Hello, world!');
  });
});
