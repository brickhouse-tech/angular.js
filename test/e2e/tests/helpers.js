'use strict';

// Protractor waited for AngularJS to settle after every navigation and before every
// element lookup. These helpers make that wait explicit, using the same testability API.

/* global angular: false */

async function waitForAngular(page) {
  await page.waitForFunction(function() {
    return window.angular && angular.element(document.body).injector();
  });
  await page.evaluate(function() {
    return new Promise(function(resolve) {
      angular.getTestability(document.body).whenStable(resolve);
    });
  });
}

// Resolves to whether AngularJS reports stable within `ms` milliseconds.
function isStableWithin(page, ms) {
  return page.evaluate(function(timeout) {
    return new Promise(function(resolve) {
      window.setTimeout(resolve, timeout, false);
      angular.getTestability(document.body).whenStable(function() { resolve(true); });
    });
  }, ms);
}

async function loadFixture(page, fixture) {
  await page.goto('/e2e/fixtures/' + fixture + '/');
  await waitForAngular(page);
}

// Port of Protractor's browser.setLocation(): change the route from inside the app.
async function setLocation(page, url) {
  await page.evaluate(function(newUrl) {
    var $injector = angular.element(document.body).injector();
    var $location = $injector.get('$location');
    var $rootScope = $injector.get('$rootScope');
    if (newUrl !== $location.url()) {
      $location.url(newUrl);
      $rootScope.$digest();
    }
  }, url);
  await waitForAngular(page);
}

module.exports = {
  isStableWithin: isStableWithin,
  loadFixture: loadFixture,
  setLocation: setLocation,
  waitForAngular: waitForAngular
};
