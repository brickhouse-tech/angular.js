'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture, setLocation, waitForAngular} = require('./helpers');

test.describe('$anchorScroll', function() {
  test.describe('basic functionality', function() {
    test.beforeEach(async function({page}) {
      await loadFixture(page, 'anchor-scroll');
    });

    test('should scroll to #bottom when clicking #top and vice versa', async function({page}) {
      await expectInViewport(page, 'top', true);
      await expectInViewport(page, 'bottom', false);

      await click(page, page.locator('#top'));
      await expectInViewport(page, 'top', false);
      await expectInViewport(page, 'bottom', true);

      await click(page, page.locator('#bottom'));
      await expectInViewport(page, 'top', true);
      await expectInViewport(page, 'bottom', false);
    });
  });

  test.describe('with `yOffset`', function() {
    var yOffset = 50;
    var lastAnchorId = 'anchor-5';

    test.beforeEach(async function({page}) {
      await loadFixture(page, 'anchor-scroll-y-offset');
    });

    test('should scroll to the correct anchor when clicking each button', async function({page}) {
      // Make sure there is enough room to scroll the last anchor to the top
      await setViewportHeight(page, (await anchorHeight(page)) - 10);

      var buttons = page.locator('[ng-repeat="x in [1, 2, 3, 4, 5]"]');
      for (var idx = 0; idx < 5; idx++) {
        var anchorId = 'anchor-' + (idx + 1);
        await click(page, buttons.nth(idx));
        await expectInViewport(page, anchorId, true);
        await expectTop(page, anchorId, yOffset);
      }
    });

    test('should automatically scroll when navigating to a URL with a hash', async function({page}) {
      // Make sure there is enough room to scroll the last anchor to the top
      await setViewportHeight(page, (await anchorHeight(page)) - 10);

      // Test updating `$location.url()` from within the app
      await expectInViewport(page, lastAnchorId, false);

      await setLocation(page, '#' + lastAnchorId);
      await expectInViewport(page, lastAnchorId, true);
      await expectTop(page, lastAnchorId, yOffset);

      // Test navigating to the URL directly
      await page.evaluate(function() { window.scrollTo(0, 0); });
      await expectInViewport(page, lastAnchorId, false);

      await page.reload();
      await waitForAngular(page);
      await expectInViewport(page, lastAnchorId, true);
      await expectTop(page, lastAnchorId, yOffset);
    });

    test('should not scroll "overzealously"', async function({page}) {
      // Make sure there is not enough room to scroll the last anchor to the top
      await setViewportHeight(page, (await anchorHeight(page)) + (yOffset / 2));

      await page.evaluate(function(id) { document.getElementById(id).scrollIntoView(); }, lastAnchorId);
      await expectTop(page, lastAnchorId, yOffset / 2);

      await click(page, page.locator('[ng-repeat="x in [1, 2, 3, 4, 5]"]').last());
      await expectInViewport(page, lastAnchorId, true);
      await expectTop(page, lastAnchorId, yOffset);
    });
  });


  // Helpers
  async function click(page, locator) {
    await locator.click();
    await waitForAngular(page);
  }

  function anchorHeight(page) {
    return page.locator('[ng-repeat="y in [1, 2, 3, 4, 5]"]').last()
      .evaluate(function(elem) { return elem.getBoundingClientRect().height; });
  }

  // $anchorScroll scrolls in an untracked `setTimeout(0)` after the digest, which
  // `whenStable()` does not wait for, so poll the scroll-dependent values.
  async function expectInViewport(page, id, expected) {
    await expect.poll(function() {
      return page.evaluate(function(elemId) {
        var rect = document.getElementById(elemId).getBoundingClientRect();
        var docElem = document.documentElement;

        return (rect.top < docElem.clientHeight) &&
               (rect.bottom > 0) &&
               (rect.left < docElem.clientWidth) &&
               (rect.right > 0);
      }, id);
    }, {message: '#' + id + ' in viewport'}).toBe(expected);
  }

  async function expectTop(page, id, expectedTop) {
    // Some browsers may report a +/-1 pixel deviation
    await expect.poll(function() {
      return page.evaluate(function(elemId) {
        return document.getElementById(elemId).getBoundingClientRect().top;
      }, id).then(function(top) { return Math.abs(top - expectedTop); });
    }, {message: 'distance of #' + id + '\'s top from ' + expectedTop}).toBeLessThanOrEqual(1);
  }

  // Resize the viewport so that `document.documentElement.clientHeight` is `newHeight`.
  async function setViewportHeight(page, newHeight) {
    var clientHeight = await page.evaluate(function() { return document.documentElement.clientHeight; });
    var size = page.viewportSize();
    await page.setViewportSize({width: size.width, height: Math.round(size.height + newHeight - clientHeight)});
  }
});
