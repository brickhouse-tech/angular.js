'use strict';

module.exports = function(config) {
  config.set({
    frameworks: ['jasmine'],
    autoWatch: true,
    logLevel: config.LOG_INFO,
    logColors: true,
    browsers: ['Chrome'],
    browserDisconnectTimeout: 10000,
    browserDisconnectTolerance: 2,
    browserNoActivityTimeout: 30000,
    reporters: ['dots'],
    client: {
      jasmine: {
        // Jasmine 3+ shuffles specs by default. Many specs here (sharedInjector, ngMock $inject
        // clean-up, $q) depend on declaration order, which Jasmine 2 always used.
        random: false
      }
    },
    specReporter: {
      maxLogLines: 5,             // limit number of lines logged per test
      suppressErrorSummary: true, // do not print error summary
      suppressFailed: false,      // do not print information about failed tests
      suppressPassed: true,      // do not print information about passed tests
      suppressSkipped: false,      // do not print information about skipped tests
      showSpecTiming: false,      // print the time elapsed for each spec
      failFast: false              // test would finish with error when a first fail occurs.
    },

    customLaunchers: {
      // GitHub's Ubuntu runners block the user namespaces Chrome's sandbox needs.
      'ChromeHeadlessNoSandbox': {
        base: 'ChromeHeadless',
        flags: ['--no-sandbox']
      }
    }
  });
};
