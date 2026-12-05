'use strict';

var {test, expect} = require('@playwright/test');
var {loadFixture, waitForAngular} = require('./helpers');

test.describe('hidden thingy', function() {
  test('should pass', async function({page}) {
    await loadFixture(page, 'input-hidden');
    expect(await page.locator('input').inputValue()).toBe('');

    await page.locator('button').click();
    expect(await page.locator('input').inputValue()).toBe('{{ 7 * 6 }}');

    await loadFixture(page, 'sample');
    await page.goBack();
    await waitForAngular(page);
    expect(await page.locator('input').inputValue()).toBe('');
  });

  test('should prevent browser autofill on browser.refresh', async function({page}) {
    await loadAndType(page);

    await page.reload();
    await waitForAngular(page);
    expect(await bodyClass(page)).toBe('');
  });

  test('should prevent browser autofill on location.reload', async function({page}) {
    await loadAndType(page);

    await Promise.all([
      page.waitForEvent('load'),
      page.evaluate(function() { window.setTimeout(function() { window.location.reload(); }); })
    ]);
    await waitForAngular(page);
    expect(await bodyClass(page)).toBe('');
  });

  test('should prevent browser autofill on history.back', async function({page}) {
    await loadAndType(page);

    await loadFixture(page, 'sample');
    await page.goBack();
    await waitForAngular(page);
    expect(await bodyClass(page)).toBe('');
  });

  test('should prevent browser autofill on history.forward', async function({page}) {
    await loadFixture(page, 'sample');
    await loadAndType(page);

    await page.goBack();
    await page.goForward();
    await waitForAngular(page);
    expect(await bodyClass(page)).toBe('');
  });


  // Helpers
  async function loadAndType(page) {
    await loadFixture(page, 'back2dom');
    expect(await page.locator('#input1').inputValue()).toBe('');
    expect(await page.locator('#input2').inputValue()).toBe('');

    await page.locator('textarea').pressSequentially('{{ internalFn() }}');

    expect(await page.locator('#input1').inputValue()).toBe('{{ internalFn() }}');
    expect(await page.locator('#input2').inputValue()).toBe('{{ internalFn() }}');
    expect(await bodyClass(page)).toBe('');
  }

  function bodyClass(page) {
    return page.evaluate(function() { return document.body.className; });
  }
});
