'use strict';

var EVIL = 'https://evil.com/x.png';

function restrictImages($compileProvider, $sanitizeProvider) {
  $compileProvider.imgSrcSanitizationTrustedUrlList(/^\s*https:\/\/good\.com\//);
  $sanitizeProvider.enableSvg(true);
}
restrictImages.$inject = ['$compileProvider', '$sanitizeProvider'];

function leaksEvil(value) {
  return value != null && String(value).replace(/unsafe:https:\/\/evil\.com/g, '').indexOf('https://evil.com') !== -1;
}

function compiledAttr(env, html, scopeValues, selector, attr) {
  var scope = env.get('$rootScope').$new();
  Object.assign(scope, scopeValues);
  var element = env.get('$compile')(html)(scope);
  scope.$digest();
  var node = selector ? element[0].querySelector(selector) : element[0];
  return node.getAttribute(attr);
}

module.exports = [
  {
    id: 'CVE-2026-11998',
    ghsa: 'GHSA-7x27-g8rg-x87w',
    severity: 'High',
    summary: '`$sceDelegate` RegExp matcher with a top-level alternation escapes its `^...$` anchors (XSS)',
    kind: 'exploit',
    config: ['$sceDelegateProvider', function($sceDelegateProvider) {
      $sceDelegateProvider.trustedResourceUrlList([/https:\/\/a\.com\/.*|https:\/\/b\.com\/.*/]);
    }],
    exploit: function(env) {
      try {
        env.get('$sce').getTrustedResourceUrl('https://evil.net/?https://b.com/x');
        return 'untrusted URL accepted as RESOURCE_URL';
      } catch (e) {
        return null;
      }
    }
  },
  {
    id: 'CVE-2025-0716',
    ghsa: 'GHSA-j58c-ww9w-pwp5',
    severity: 'Low',
    summary: 'SVG `<image href>` bypasses `imgSrcSanitizationTrustedUrlList` in `$compile`',
    kind: 'exploit',
    config: restrictImages,
    exploit: function(env) {
      var values = [
        compiledAttr(env, '<div><svg><image href="{{u}}"></image></svg></div>', {u: EVIL}, 'image', 'href'),
        compiledAttr(env, '<div><svg><image ng-attr-href="{{u}}"></image></svg></div>', {u: EVIL}, 'image', 'href')
      ];
      return values.some(leaksEvil) ? 'image href kept ' + values.join(' ') : null;
    }
  },
  {
    id: 'CVE-2025-2336',
    ghsa: 'GHSA-4p4w-6hg8-63wx',
    severity: 'Medium',
    summary: 'SVG `<image href>` and `xlink:href` bypass `imgSrcSanitizationTrustedUrlList` in `$sanitize`',
    kind: 'exploit',
    config: restrictImages,
    exploit: function(env) {
      var $sanitize = env.get('$sanitize');
      var outputs = [
        $sanitize('<svg><image href="' + EVIL + '"></image></svg>'),
        $sanitize('<svg><image xlink:href="' + EVIL + '"></image></svg>')
      ];
      return outputs.some(function(o) { return o.indexOf('evil.com') !== -1; }) ? 'sanitized output kept ' + outputs.join(' ') : null;
    }
  },
  {
    id: 'CVE-2024-8372',
    ghsa: 'GHSA-m9gf-397r-hwpg',
    severity: 'Low',
    summary: '`img[srcset]` candidate smuggled after an invalid descriptor bypasses image URL sanitization',
    kind: 'exploit',
    config: restrictImages,
    exploit: function(env) {
      var smuggled = 'https://good.com/a.png x,' + EVIL;
      var values = ['<img srcset="{{u}}">', '<img ng-srcset="{{u}}">'].map(function(html) {
        return compiledAttr(env, html, {u: smuggled}, null, 'srcset');
      });
      return values.some(leaksEvil) ? 'srcset kept ' + values.join(' | ') : null;
    }
  },
  {
    id: 'CVE-2024-8373',
    ghsa: 'GHSA-mqm9-c95h-x2p6',
    severity: 'Low',
    summary: '`<source srcset>` is not sanitized',
    kind: 'exploit',
    config: restrictImages,
    exploit: function(env) {
      var values = ['<picture><source srcset="{{u}}"></picture>', '<picture><source ng-srcset="{{u}}"></picture>', '<picture><source ng-attr-srcset="{{u}}"></picture>'].map(function(html) {
        return compiledAttr(env, html, {u: EVIL}, 'source', 'srcset');
      });
      return values.some(leaksEvil) ? 'source srcset kept ' + values.join(' | ') : null;
    }
  },
  {
    id: 'CVE-2024-21490',
    ghsa: 'GHSA-4w4v-5hc9-xrr2',
    severity: 'High',
    summary: 'ReDoS in `ng-srcset` parsing',
    kind: 'redos',
    measure: function(env, n) {
      var value = 'a' + ' '.repeat(n) + 'b';
      return function() {
        var scope = env.get('$rootScope').$new();
        scope.u = value;
        env.get('$compile')('<img ng-srcset="{{u}}">')(scope);
        scope.$digest();
      };
    }
  },
  {
    id: 'CVE-2023-26116',
    ghsa: 'GHSA-2vrf-hf26-jrp5',
    severity: 'Medium',
    summary: 'ReDoS in `angular.copy()` of a RegExp',
    kind: 'redos',
    measure: function(env, n) {
      var re = /x/;
      re.toString = function() { return '/' + 'a'.repeat(n) + '/b/'; };
      return function() { env.angular.copy(re); };
    }
  },
  {
    id: 'CVE-2023-26117',
    ghsa: 'GHSA-2qqx-w9hr-q5gx',
    severity: 'Medium',
    summary: 'ReDoS in `$resource` trailing-slash stripping',
    kind: 'redos',
    measure: function(env, n) {
      var Resource = env.get('$resource')('http://x/a' + '/'.repeat(n) + 'a\\');
      return function() { Resource.get(); };
    }
  },
  {
    id: 'CVE-2023-26118',
    ghsa: 'GHSA-qwqh-hm9m-p5hr',
    severity: 'Medium',
    summary: 'ReDoS in `<input type="url">` validation',
    kind: 'redos',
    measure: function(env, n) {
      var scope = env.get('$rootScope').$new();
      env.get('$compile')('<form name="f"><input type="url" name="u" ng-model="u"></form>')(scope);
      scope.$digest();
      var payloads = ['a://' + 'b'.repeat(n) + '@', 'a://' + ':'.repeat(n) + '\n', 'a:' + '/'.repeat(n) + '\n', 'a://' + 'b:'.repeat(n / 2) + '@\n'];
      return function() { payloads.forEach(function(p) { scope.f.u.$setViewValue(p); }); };
    }
  },
  {
    id: 'CVE-2022-25844',
    ghsa: 'GHSA-m2h2-264f-f486',
    severity: 'Medium',
    summary: 'ReDoS in the `currency` filter through a locale `posPre`',
    kind: 'redos',
    measure: function(env, n) {
      env.get('$locale').NUMBER_FORMATS.PATTERNS[1].posPre = ' '.repeat(n) + 'x';
      var currency = env.get('$filter')('currency');
      return function() { currency(1, ''); };
    }
  },
  {
    id: 'CVE-2025-4690',
    ghsa: 'GHSA-hfff-63hg-f47j',
    severity: 'Medium',
    summary: 'ReDoS in the ngSanitize `linky` filter',
    kind: 'redos',
    measure: function(env, n) {
      var linky = env.get('$filter')('linky');
      var payloads = ['a'.repeat(n) + '@', 'http://' + ';'.repeat(n), 'www.' + '.'.repeat(n) + ' '];
      return function() { payloads.forEach(function(p) { linky(p); }); };
    }
  },
  {
    id: 'CVE-2022-25869',
    ghsa: 'GHSA-prc3-vjfx-vhm9',
    severity: 'Medium',
    summary: '`<textarea>` interpolation re-evaluated after an IE bfcache restore',
    kind: 'mitigation',
    note: 'Reproduces only in Internet Explorer. Mitigated by not interpolating text inside <textarea>, which this suite checks.',
    exploit: function(env) {
      var scope = env.get('$rootScope').$new();
      var element = env.get('$compile')('<div><textarea>{{1+1}}</textarea></div>')(scope);
      scope.$digest();
      return element.find('textarea').val() === '2' ? 'textarea content interpolated' : null;
    }
  }
];
