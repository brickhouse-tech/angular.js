'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

test.describe('Customizing the jqLite / jQuery version', function() {
  test('should be able to force jqLite', async function({page}) {
    await loadFixture(page, 'ng-jq');
    await expect(page.locator('span')).toHaveText('jqLite');
  });

  test('should be able to use a specific version jQuery', async function({page}) {
    await loadFixture(page, 'ng-jq-jquery');
    await expect(page.locator('span')).toHaveText('2.1.4');
  });
});
