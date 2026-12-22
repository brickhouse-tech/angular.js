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

function isSrcsetSpace(c) { return c === ' ' || c === '\t' || c === '\n' || c === '\f' || c === '\r'; }

// The candidate URLs a browser reads from a srcset value (HTML spec "parse a srcset attribute").
function browserSrcsetUrls(input) {
  var urls = [], pos = 0, n = input.length;
  for (;;) {
    while (pos < n && (isSrcsetSpace(input[pos]) || input[pos] === ',')) pos++;
    if (pos >= n) return urls;
    var start = pos;
    while (pos < n && !isSrcsetSpace(input[pos])) pos++;
    var url = input.slice(start, pos);
    if (url[url.length - 1] === ',') {
      url = url.replace(/,+$/, '');
    } else {
      var inParens = false;
      for (; pos < n; pos++) {
        if (input[pos] === '(') inParens = true;
        else if (input[pos] === ')') inParens = false;
        else if (input[pos] === ',' && !inParens) { pos++; break; }
      }
    }
    urls.push(url);
  }
}

// Every srcset URL the browser would load must be blocked (unsafe:) or resolve inside the allowlist.
function srcsetLeak(env, output) {
  return browserSrcsetUrls(output || '').filter(function(url) {
    if (url.indexOf('unsafe:') === 0) return false;
    var resolved;
    try { resolved = new env.window.URL(url, 'http://localhost/').href; } catch (e) { return false; }
    return !/^https:\/\/good\.com\//.test(resolved);
  })[0];
}

var SRCSET_TOKENS = [' ', ',', 'x', '(', ')', '\t', '\u000b', ' ', '\u0001', '1x', '[', '#', '?',
  'https://evil.com/e', 'https://good.com/g', 'unsafe:'];

function srcsetFuzzLeak(env) {
  // Park-Miller generator: the products stay below 2^53, so every step is exact.
  var seed = 1;
  function random(k) { seed = (seed * 48271) % 2147483647; return seed % k; }
  var scope = env.get('$rootScope').$new();
  var element = env.get('$compile')('<img ng-srcset="{{u}}">')(scope);
  var fixed = ['x,  ' + EVIL, 'x,\u000b ' + EVIL, 'x,\u0001 ' + EVIL, 'http://[,  ' + EVIL,
    'https://good.com/a.png x,' + EVIL];
  for (var i = 0; i < fixed.length + 4000; i++) {
    var input = fixed[i];
    if (input === undefined) {
      input = '';
      for (var j = 1 + random(10); j > 0; j--) input += SRCSET_TOKENS[random(SRCSET_TOKENS.length)];
    }
    scope.u = input;
    scope.$digest();
    var output = element[0].getAttribute('srcset');
    var leaked = srcsetLeak(env, output);
    if (leaked !== undefined) return JSON.stringify(input) + ' -> ' + JSON.stringify(output) + ' loads ' + JSON.stringify(leaked);
  }
  return null;
}

module.exports = [
  {
    id: 'CVE-2026-133441',
    ghsa: null,
    severity: 'Medium',
    summary: 'ReDoS in a `$sceDelegate` resource URL string matcher with multiple `*` wildcards',
    kind: 'redos',
    config: ['$sceDelegateProvider', function($sceDelegateProvider) {
      $sceDelegateProvider.trustedResourceUrlList(['https://example.com/scripts/*-v*-v*.js']);
    }],
    measure: function(env, n) {
      // Three '*' make the vulnerable RegExp cubic, so a slow CI runner still shows the blow-up
      // clearly; n / 16 keeps the vulnerable run to about a second.
      var url = 'https://example.com/scripts/' + '-v'.repeat(n / 16) + 'x';
      return function() { try { env.get('$sce').getTrustedResourceUrl(url); } catch (e) { /* rejected, as expected */ } };
    }
  },
  {
    id: 'CVE-2026-155758',
    ghsa: null,
    severity: 'High',
    summary: '`<area href>` is not sanitized when bound with interpolation, `ng-href` or `ng-attr-href` (XSS)',
    kind: 'exploit',
    exploit: function(env) {
      var js = 'javascript:alert(1)'; // eslint-disable-line no-script-url -- the payload under test
      var values = [
        compiledAttr(env, '<map><area href="{{u}}"></map>', {u: js}, 'area', 'href'),
        compiledAttr(env, '<map><area ng-href="{{u}}"></map>', {u: js}, 'area', 'href'),
        compiledAttr(env, '<map><area ng-attr-href="{{u}}"></map>', {u: js}, 'area', 'href')
      ];
      var live = values.filter(function(v) { return v != null && /^\s*javascript:/i.test(v); });
      return live.length ? 'area href kept ' + live.join(' | ') : null;
    }
  },
  {
    id: 'CVE-2026-155759',
    ghsa: null,
    severity: 'Medium',
    summary: '`$sceDelegate` resource URL `*` wildcard matches across the URL userinfo into an untrusted host',
    kind: 'exploit',
    config: ['$sceDelegateProvider', function($sceDelegateProvider) {
      $sceDelegateProvider.trustedResourceUrlList(['https://myapp-*.example.com/**', 'https://example.com:*/**']);
    }],
    exploit: function(env) {
      var accepted = ['https://myapp-x@evil.example.com/t.html', 'https://example.com:x@evil/t.html'].filter(function(url) {
        try { env.get('$sce').getTrustedResourceUrl(url); return true; } catch (e) { return false; }
      });
      return accepted.length ? 'untrusted host accepted as RESOURCE_URL: ' + accepted.join(' ') : null;
    }
  },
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
        compiledAttr(env, '<div><svg><image ng-attr-href="{{u}}"></image></svg></div>', {u: EVIL}, 'image', 'href'),
        // ng-href was still unchecked through 1.10.18 (GHSA-f8wh-vgm3-26r6, F4).
        compiledAttr(env, '<div><svg><image ng-href="{{u}}"></image></svg></div>', {u: EVIL}, 'image', 'href')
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
    summary: '`img[srcset]` candidate smuggled past image URL sanitization (checked by fuzzing against the HTML srcset parser)',
    kind: 'exploit',
    config: restrictImages,
    exploit: function(env) {
      var smuggled = 'https://good.com/a.png x,' + EVIL;
      var values = ['<img srcset="{{u}}">', '<img ng-srcset="{{u}}">'].map(function(html) {
        return compiledAttr(env, html, {u: smuggled}, null, 'srcset');
      });
      if (values.some(leaksEvil)) return 'srcset kept ' + values.join(' | ');
      return srcsetFuzzLeak(env);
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
