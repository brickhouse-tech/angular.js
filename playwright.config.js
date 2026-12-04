'use strict';

var devices = require('@playwright/test').devices;

// The base-tag fixture hard-codes http://localhost:8000, so the port is fixed.
var baseURL = 'http://localhost:8000/';

module.exports = {
  testDir: 'test/e2e/tests',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: baseURL,
    trace: 'retain-on-failure'
  },
  projects: [
    {name: 'chromium', use: devices['Desktop Chrome']},
    {name: 'firefox', use: devices['Desktop Firefox']},
    {name: 'webkit', use: devices['Desktop Safari']}
  ],
  webServer: {
    command: 'node test/e2e/tools/server.js',
    url: baseURL + 'build/angular.js',
    reuseExistingServer: !process.env.CI
  }
};
