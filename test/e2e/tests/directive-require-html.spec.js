'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

test.describe('require parent controller on html element', function() {
  test('should not use the html element as the parent element', async function({page}) {
    await loadFixture(page, 'directive-require-html');

    await expect(page.locator('#container')).toContainText(
      'Controller \'requireTargetDirective\', required by directive \'requireDirective\', can\'t be found!');
  });
});
