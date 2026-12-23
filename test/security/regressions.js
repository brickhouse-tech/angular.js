'use strict';

// Bugs that earlier LTS releases introduced, which upstream angular@1.8.3 does not have.
// run.js checks these against this build only: they are skipped with --upstream (where they don't
// reproduce) and are not listed in the README advisory table.

module.exports = [
  {
    id: 'GHSA-f8wh-vgm3-26r6 F5',
    summary: '`$sanitize` quadratic on repeated unclosed `<style` (regression from the CVE-2022-25869 patch)',
    kind: 'redos',
    measure: function(env, n) {
      var input = '<style'.repeat(n / 4);
      return function() { env.get('$sanitize')(input); };
    }
  }
];
