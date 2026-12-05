'use strict';

var {test, expect} = require('@playwright/test');
var {isStableWithin, loadFixture, setLocation} = require('./helpers');

// The routes resolve after 3 x 250ms redirects plus a 2000ms data promise. These tests check
// that `whenStable()` (what Protractor's waitForAngular used) waits for all of it, so every
// assertion reads the DOM once instead of polling.
test.describe('ngRoute promises', function() {
  test('should wait for route promises', async function({page}) {
    await loadFixture(page, 'ng-route-promise');
    expect(await page.locator('li').count()).toBe(5);
  });

  test('should time out if the promise takes long enough', async function({page}) {
    await page.goto('/e2e/fixtures/ng-route-promise/');
    await page.waitForFunction(function() {
      return window.angular && window.angular.element(document.body).injector();
    });
    expect(await isStableWithin(page, 1000)).toBe(false);
  });

  test('should wait for route promises when navigating to another route', async function({page}) {
    await loadFixture(page, 'ng-route-promise');
    await setLocation(page, '/foo2');
    expect(await page.locator('body').innerText()).toBe('5');
  });
});
