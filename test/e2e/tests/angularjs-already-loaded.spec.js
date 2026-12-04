'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture} = require('./helpers');

test.describe('App where AngularJS is loaded more than once', function() {
  test.beforeEach(async function({page}) {
    await loadFixture(page, 'angularjs-already-loaded');
  });

  test('should have the interpolated text', async function({page}) {
    await expect(page.locator('p')).toHaveText('Hello, world!');
  });
});
