'use strict';

// ESLint flat config. Ported from the per-directory .eslintrc*.json files
// (ESLint 3 + grunt-eslint) to a single file. Each "region" below says which
// legacy file it came from. A legacy `"root": true` stopped the cascade; here
// the same thing is done by giving every region its own `files`/`ignores` so a
// file only picks up the language options of the region it belongs to.
//
// Globals are copied verbatim from the legacy files: `false` = readonly,
// `true` = writable.

var js = require('@eslint/js');
var stylistic = require('@stylistic/eslint-plugin');
var globals = require('globals');

// .eslintrc-base.json, with formatting rules moved to @stylistic and the
// rules ESLint has since renamed mapped to their replacements.
var baseRules = {
  // Possible errors
  '@stylistic/comma-dangle': ['error', 'never'],
  'no-cond-assign': ['error', 'except-parens'],
  'no-constant-condition': ['error', {checkLoops: false}],
  'no-control-regex': 'error',
  'no-debugger': 'error',
  'no-dupe-args': 'error',
  'no-dupe-keys': 'error',
  'no-duplicate-case': 'error',
  'no-empty-character-class': 'error',
  'no-empty': 'error',
  'no-ex-assign': 'error',
  'no-extra-boolean-cast': 'error',
  '@stylistic/no-extra-semi': 'error',
  'no-func-assign': 'error',
  'no-inner-declarations': 'error',
  'no-invalid-regexp': 'error',
  'no-irregular-whitespace': 'error',
  'no-unsafe-negation': 'error', // was no-negated-in-lhs
  'no-obj-calls': 'error',
  'no-regex-spaces': 'error',
  'no-sparse-arrays': 'error',
  'no-unreachable': 'error',
  'use-isnan': 'error',
  'no-unsafe-finally': 'error',
  'valid-typeof': 'error',
  'no-unexpected-multiline': 'error',

  // Best practices
  'accessor-pairs': 'error',
  'array-callback-return': 'error',
  'eqeqeq': ['error', 'allow-null'],
  'no-alert': 'error',
  'no-caller': 'error',
  'no-case-declarations': 'error',
  'no-eval': 'error',
  'no-extend-native': 'error',
  'no-extra-bind': 'error',
  'no-extra-label': 'error',
  'no-fallthrough': 'error',
  '@stylistic/no-floating-decimal': 'error',
  'no-implied-eval': 'error',
  'no-invalid-this': 'error',
  'no-iterator': 'error',
  'no-multi-str': 'error',
  'no-new-func': 'error',
  'no-new-wrappers': 'error',
  'no-new': 'error',
  'no-octal-escape': 'error',
  'no-octal': 'error',
  'no-proto': 'error',
  // ESLint 9 turned builtinGlobals on by default; ESLint 3 had it off.
  'no-redeclare': ['error', {builtinGlobals: false}],
  'no-return-assign': 'error',
  'no-script-url': 'error',
  // ESLint 4 started checking member expressions (`a.b = a.b`); ESLint 3 did not.
  'no-self-assign': ['error', {props: false}],
  'no-self-compare': 'error',
  'no-sequences': 'error',
  'no-throw-literal': 'error',
  'no-unmodified-loop-condition': 'error',
  'no-unused-expressions': 'error',
  'no-unused-labels': 'error',
  'no-useless-call': 'error',
  'no-useless-concat': 'error',
  'no-useless-escape': 'error',
  'no-void': 'error',
  'no-with': 'error',
  'radix': 'error',
  '@stylistic/wrap-iife': ['error', 'inside'],

  // Strict mode
  'strict': ['error', 'global'],

  // Variables
  'no-delete-var': 'error',
  'no-label-var': 'error',
  'no-restricted-globals': ['error', 'event'],
  'no-shadow-restricted-names': 'error',
  'no-undef-init': 'error',
  'no-undef': 'error',
  // ESLint 9 changed the caughtErrors default from "none" to "all".
  'no-unused-vars': ['error', {vars: 'local', args: 'none', caughtErrors: 'none'}],

  // Node.js. Deprecated in core (moved to eslint-plugin-n) but still shipped.
  'handle-callback-err': 'error',

  // Stylistic issues
  // Deprecated in @stylistic 6 in favour of list-style, which also enforces
  // line breaks; keep the narrower rule until someone opts into list-style.
  '@stylistic/array-bracket-spacing': ['error', 'never'],
  '@stylistic/brace-style': ['error', '1tbs', {allowSingleLine: true}],
  '@stylistic/comma-style': ['error', 'last'],
  '@stylistic/eol-last': 'error',
  '@stylistic/keyword-spacing': 'error',
  '@stylistic/linebreak-style': ['error', 'unix'],
  // Core max-len, not @stylistic/max-len: src/ carries `eslint-disable max-len`
  // comments that end up in the published bundles, so renaming the rule would
  // change build output. Core max-len is deprecated but still in ESLint 10.
  'max-len': ['error', {code: 200, ignoreComments: true, ignoreUrls: true}],
  // ESLint 3 looked exceptions up on a plain object, so `new x.constructor()`
  // matched Object.prototype.constructor and was never reported. Keep that.
  'new-cap': ['error', {newIsCapExceptions: ['constructor']}],
  '@stylistic/new-parens': 'error',
  'no-array-constructor': 'error',
  'no-bitwise': 'error',
  '@stylistic/no-mixed-spaces-and-tabs': 'error',
  '@stylistic/no-multiple-empty-lines': ['error', {max: 3, maxEOF: 1}],
  '@stylistic/no-whitespace-before-property': 'error',
  '@stylistic/function-call-spacing': ['error', 'never'], // was no-spaced-func
  '@stylistic/no-trailing-spaces': 'error',
  'no-unneeded-ternary': 'error',
  '@stylistic/quotes': ['error', 'single'],
  '@stylistic/semi-spacing': 'error',
  '@stylistic/semi': 'error',
  '@stylistic/space-before-blocks': ['error', 'always'],
  // ESLint 3's "never" ignored async arrows and catch clauses; @stylistic
  // checks both unless told not to.
  '@stylistic/space-before-function-paren': ['error', {
    anonymous: 'never',
    named: 'never',
    asyncArrow: 'ignore',
    catch: 'ignore'
  }],
  '@stylistic/space-in-parens': ['error', 'never'],
  '@stylistic/space-infix-ops': 'error',
  '@stylistic/space-unary-ops': ['error', {words: true, nonwords: false}],
  'unicode-bom': ['error', 'never']
};

// Rules in eslint:recommended that the legacy config never enabled and that
// flag existing code. Each is off here rather than fixed, to keep this change
// free of source edits. Counts are from the first ESLint 10 run; to burn one
// down, delete its line and fix what `npm run lint` reports.
var newRecommendedOff = {
  // `msie = ...`, `jqLite = ...` etc.: names the legacy config declared
  // readonly but that their own file assigns (src 20, test 2). Config
  // artefact, not a bug.
  'no-global-assign': 'off',
  // `obj.hasOwnProperty(k)` (src 45, test 16).
  'no-prototype-builtins': 'off',
  // Dead stores (src 4, test 5), e.g. src/ng/filter/filters.js `formattedText`.
  'no-useless-assignment': 'off',
  // Over-precise numeric literals in input/filter specs (test 16).
  'no-loss-of-precision': 'off',
  // A test setter that returns a value (test 1).
  'no-setter-return': 'off',
  // A spec var that is never assigned (test 1).
  'no-unassigned-vars': 'off',
  // A rethrow without `cause` in angular-mocksSpec (test 1).
  'preserve-caught-error': 'off'
};

// .eslintrc-node.json: ecmaVersion 2017, `env: node` (CommonJS scope).
var nodeLanguage = {
  ecmaVersion: 2017,
  sourceType: 'commonjs',
  globals: globals.node
};

// .eslintrc-browser.json: ES5 script, no browser env. Code in src/ must also
// run under Node with a custom window (e.g. jsdom), so every browser global is
// read from `window`.
var browserLanguage = {
  ecmaVersion: 5,
  sourceType: 'script',
  globals: {
    window: false,
    angular: false
  }
};

// Directories whose legacy config extended .eslintrc-browser.json.
var BROWSER_FILES = [
  'src/**/*.js',
  'test/**/*.js',
  'benchmarks/**/*.js',
  'docs/app/src/**/*.js',
  'docs/app/test/**/*.js'
];

// Under test/ but with their own root node config.
var TEST_NODE_FILES = ['test/e2e/tests/**/*.js', 'test/e2e/tools/**/*.js'];

// Under test/ but with their own root browser config.
var TEST_FIXTURE_FILES = ['test/e2e/fixtures/**/*.js'];

var testRulesOff = {
  // Some rules are not that important in tests and conflict with
  // Jasmine or would make it easier to write some tests; we disable
  // those ones here.
  'no-invalid-this': 'off',
  'no-throw-literal': 'off',
  'no-unused-vars': 'off'
};

module.exports = [
  {
    // .eslintignore plus the grunt eslint task's excludes, plus build output.
    ignores: [
      // Build artifacts. angular*.js / *.min.js are written to the repo root
      // by `npm run build` (and angular.js / angular.min.js are committed).
      'build/**',
      'angular*.js',
      '*.min.js',
      '*.map',
      'tmp/**',
      'benchpress-build/**',

      'docs/app/assets/js/angular-bootstrap/**',
      'docs/config/templates/**',
      'lib/htmlparser/**',
      'src/angular.bind.js',
      'src/ngParseExt/ucd.js',
      'i18n/closure/**',
      'vendor/**',
      'scripts/*/*/node_modules/**'
    ]
  },

  {
    linterOptions: {
      // ESLint 3 never reported these; the tree has a few. Keep it quiet so
      // the upgrade does not force comment churn in src/.
      reportUnusedDisableDirectives: 'off'
    }
  },

  {
    files: ['**/*.js'],
    plugins: {'@stylistic': stylistic},
    rules: Object.assign({}, js.configs.recommended.rules, newRecommendedOff, baseRules)
  },

  // .eslintrc.json (root) -> .eslintrc-node.json. Everything not claimed by a
  // browser region below: root *.js, lib/, scripts/, docs/ tooling, i18n/.
  // eslint-plugin-promise was loaded here with no rules enabled; dropped.
  {
    files: ['**/*.js'],
    ignores: BROWSER_FILES,
    languageOptions: nodeLanguage
  },
  {
    files: TEST_NODE_FILES,
    languageOptions: nodeLanguage
  },

  // scripts/code.angularjs.org-firebase/.eslintrc.json
  {
    files: ['scripts/code.angularjs.org-firebase/**/*.js'],
    languageOptions: {globals: globals.es2015}
  },

  // i18n/{e2e,spec,src,ucd}/.eslintrc.json (node) and i18n/ucd/spec
  {
    files: ['i18n/spec/**/*.js', 'i18n/ucd/spec/**/*.js'],
    languageOptions: {globals: globals.jasmine}
  },
  {
    files: ['i18n/ucd/spec/**/*.js'],
    rules: {'no-multi-str': 'off'}
  },
  {
    files: ['i18n/e2e/**/*.js'],
    languageOptions: {
      globals: Object.assign({}, globals.jasmine, globals.protractor, {
        'binding': false,
        'input': false
      })
    }
  },

  // docs/app/e2e/.eslintrc.json (node + jasmine + protractor)
  {
    files: ['docs/app/e2e/**/*.js'],
    languageOptions: {
      globals: Object.assign({}, globals.jasmine, globals.protractor, {
        'angular': false,
        /* testabilityPatch / matchers */
        'inject': false,
        'module': false,
        'dealoc': false,
        '_jQuery': false,
        '_jqLiteMode': false,
        'sortedHtml': false,
        'childrenTagsOf': false,
        'assertHidden': false,
        'assertVisible': false,
        'provideLog': false,
        'spyOnlyCallsWithArgs': false,
        'createMockStyleSheet': false,
        'browserTrigger': false,
        'jqLiteCacheSize': false
      })
    }
  },

  // test/e2e/tests/.eslintrc.json (node + jasmine + protractor)
  {
    files: ['test/e2e/tests/**/*.js'],
    languageOptions: {
      globals: Object.assign({}, globals.jasmine, globals.protractor, {
        'loadFixture': false
      })
    }
  },

  // .eslintrc-browser.json regions
  {
    files: BROWSER_FILES,
    ignores: TEST_NODE_FILES,
    languageOptions: browserLanguage
  },

  // benchmarks/.eslintrc.json
  {
    files: ['benchmarks/**/*.js'],
    languageOptions: {
      globals: {
        'benchmarkSteps': false,

        // Benchmarks are not run in IE 9 so we're fine.
        'console': false
      }
    }
  },

  // docs/app/src/.eslintrc.json
  {
    files: ['docs/app/src/**/*.js'],
    languageOptions: {
      globals: {
        'lunr': false
      }
    }
  },

  // docs/app/test/.eslintrc.json
  {
    files: ['docs/app/test/**/*.js'],
    languageOptions: {
      globals: Object.assign({}, globals.jasmine, {
        // ngMocks
        'module': false,
        'inject': true
      })
    },
    rules: testRulesOff
  },

  // src/.eslintrc.json
  {
    files: ['src/**/*.js'],
    languageOptions: {
      globals: {
        /* auto/injector.js */
        'createInjector': false,

        /* angular.js */
        'angular': false,
        'msie': false,
        'jqLite': false,
        'jQuery': false,
        'slice': false,
        'splice': false,
        'push': false,
        'toString': false,
        'minErrConfig': false,
        'errorHandlingConfig': false,
        'isValidObjectMaxDepth': false,
        'ngMinErr': false,
        '_angular': false,
        'angularModule': false,
        'nodeName_': false,
        'uid': false,
        'toDebugString': false,

        'REGEX_STRING_REGEXP' : false,
        'lowercase': false,
        'uppercase': false,
        'isArrayLike': false,
        'forEach': false,
        'forEachSorted': false,
        'reverseParams': false,
        'nextUid': false,
        'setHashKey': false,
        'extend': false,
        'toInt': false,
        'inherit': false,
        'merge': false,
        'noop': false,
        'identity': false,
        'valueFn': false,
        'isUndefined': false,
        'isDefined': false,
        'isObject': false,
        'isString': false,
        'isNumber': false,
        'isNumberNaN': false,
        'isDate': false,
        'isError': false,
        'isArray': false,
        'isFunction': false,
        'isRegExp': false,
        'isWindow': false,
        'isScope': false,
        'isFile': false,
        'isFormData': false,
        'isBlob': false,
        'isBoolean': false,
        'isPromiseLike': false,
        'hasCustomToString': false,
        'trim': false,
        'escapeForRegexp': false,
        'isElement': false,
        'makeMap': false,
        'includes': false,
        'arrayRemove': false,
        'copy': false,
        'shallowCopy': false,
        'simpleCompare': false,
        'equals': false,
        'csp': false,
        'concat': false,
        'sliceArgs': false,
        'bind': false,
        'toJsonReplacer': false,
        'toJson': false,
        'fromJson': false,
        'addDateMinutes': false,
        'convertTimezoneToLocal': false,
        'timezoneToOffset': false,
        'startingTag': false,
        'tryDecodeURIComponent': false,
        'parseKeyValue': false,
        'toKeyValue': false,
        'encodeUriSegment': false,
        'encodeUriQuery': false,
        'angularInit': false,
        'bootstrap': false,
        'getTestability': false,
        'snake_case': false,
        'bindJQuery': false,
        'assertArg': false,
        'assertArgFn': false,
        'assertNotHasOwnProperty': false,
        'getter': false,
        'getBlockNodes': false,
        'createMap': false,
        'VALIDITY_STATE_PROPERTY': false,
        'reloadWithDebugInfo': false,
        'stringify': false,
        'UNSAFE_restoreLegacyJqLiteXHTMLReplacement': false,

        'NODE_TYPE_ELEMENT': false,
        'NODE_TYPE_ATTRIBUTE': false,
        'NODE_TYPE_TEXT': false,
        'NODE_TYPE_COMMENT': false,
        'NODE_TYPE_DOCUMENT': false,
        'NODE_TYPE_DOCUMENT_FRAGMENT': false,

        'defaultHttpResponseTransform': false,

        /* filters.js */
        'getFirstThursdayOfYear': false,

        /* AngularPublic.js */
        'version': false,
        'publishExternalAPI': false,

        /* minErr.js */
        'minErr': false,

        /* loader.js */
        'setupModuleLoader': false,

        /* jqLite.js */
        'BOOLEAN_ATTR': false,
        'ALIASED_ATTR': false,
        'jqNextId': false,
        'fnCamelCaseReplace': false,
        'jqLitePatchJQueryRemove': false,
        'JQLite': false,
        'jqLiteClone': false,
        'jqLiteDealoc': false,
        'jqLiteOff': false,
        'jqLiteRemoveData': false,
        'jqLiteExpandoStore': false,
        'jqLiteData': false,
        'jqLiteHasClass': false,
        'jqLiteRemoveClass': false,
        'jqLiteAddClass': false,
        'jqLiteAddNodes': false,
        'jqLiteController': false,
        'jqLiteInheritedData': false,
        'jqLiteBuildFragment': false,
        'jqLiteParseHTML': false,
        'jqLiteWrapNode': false,
        'getBooleanAttrName': false,
        'getAliasedAttrName': false,
        'createEventHandler': false,
        'JQLitePrototype': false,
        'jqLiteIsTextNode': false,
        'jqLiteDocumentLoaded': false,

        /* apis.js */
        'hashKey': false,
        'NgMap': false,

        /* urlUtils.js */
        'urlResolve': false,
        'urlIsSameOrigin': false,
        'urlIsSameOriginAsBaseUrl': false,
        'urlIsAllowedOriginFactory': false,

        /* ng/controller.js */
        'identifierForController': false,

        /* ng/compile.js */
        'directiveNormalize': false,

        /* ng/q.js */
        'markQExceptionHandled': false,

        /* sce.js */
        'SCE_CONTEXTS': false,

        /* ng/directive/directives.js */
        'ngDirective': false,

        /* ng/directive/ngEventDirs.js */
        'createEventDirective': false,

        /* ng/directive/input.js */
        'VALID_CLASS': false,
        'INVALID_CLASS': false,
        'PRISTINE_CLASS': false,
        'DIRTY_CLASS': false,

        /* ng/directive/form.js */
        'nullFormCtrl': false
      }
    }
  },

  // src/ngAnimate/.eslintrc.json. The legacy file also had `"maxlen": "off"`,
  // a typo that ESLint 3 ignored, so max-len stayed on there; it still is.
  {
    files: ['src/ngAnimate/**/*.js'],
    rules: {
      'new-cap': 'off'
    },
    languageOptions: {
      globals: {
        /* ng helpers */
        'copy': true,
        'extend': true,
        'forEach': true,
        'isArray': true,
        'isDefined': true,
        'isElement': true,
        'isFunction': true,
        'isObject': true,
        'isString': true,
        'isUndefined': true,
        'jqLite': true,
        'noop': true,

        /* ngAnimate constants */
        'COMMENT_NODE': true,
        'ELEMENT_NODE': true,
        'NG_ANIMATE_CLASSNAME': true,
        'NG_ANIMATE_CHILDREN_DATA': true,

        /* ngAnimate className constants */
        'ADD_CLASS_SUFFIX': true,
        'REMOVE_CLASS_SUFFIX': true,
        'EVENT_CLASS_PREFIX': true,
        'ACTIVE_CLASS_SUFFIX': true,
        'PREPARE_CLASS_SUFFIX': true,

        /* ngAnimate CSS constants */
        'ANIMATION_DELAY_PROP': true,
        'ANIMATION_DURATION_PROP': true,
        'ANIMATION_ITERATION_COUNT_KEY': true,
        'ANIMATION_PROP': true,
        'ANIMATIONEND_EVENT': true,
        'DELAY_KEY': true,
        'DURATION_KEY': true,
        'PROPERTY_KEY': true,
        'SAFE_FAST_FORWARD_DURATION_VALUE': true,
        'TIMING_KEY': true,
        'TRANSITION_DELAY_PROP': true,
        'TRANSITION_DURATION_PROP': true,
        'TRANSITION_PROP': true,
        'TRANSITIONEND_EVENT': true,

        /* ngAnimate helpers */
        'applyAnimationClassesFactory': false,
        'applyAnimationFromStyles': false,
        'applyAnimationStyles': false,
        'applyAnimationToStyles': false,
        'applyGeneratedPreparationClasses': false,
        'applyInlineStyle': false,
        'assertArg': false,
        'blockKeyframeAnimations': false,
        'clearGeneratedClasses': false,
        'concatWithSpace': false,
        'extractElementNode': false,
        'getDomNode': false,
        'helpers': false,
        'mergeAnimationDetails': false,
        'mergeClasses': false,
        'packageStyles': false,
        'pendClasses': false,
        'prepareAnimationOptions': false,
        'removeFromArray': false,
        'stripCommentsFromElement': false,

        /* ngAnimate directives/services */
        'ngAnimateSwapDirective': true,
        '$$rAFSchedulerFactory': true,
        '$$AnimateCacheProvider': true,
        '$$AnimateChildrenDirective': true,
        '$$AnimateQueueProvider': true,
        '$$AnimationProvider': true,
        '$AnimateCssProvider': true,
        '$$AnimateCssDriverProvider': true,
        '$$AnimateJsProvider': true,
        '$$AnimateJsDriverProvider': true
      }
    }
  },

  // src/ngLocale/.eslintrc.json
  {
    files: ['src/ngLocale/**/*.js'],
    rules: {
      /* locale files are generated from a 3rd party library so they don't adhere to all the rules */
      '@stylistic/block-spacing': 'off',
      'eqeqeq': 'off',
      'max-len': 'off',
      'no-bitwise': 'off',
      '@stylistic/no-multi-spaces': 'off',
      '@stylistic/quotes': 'off'
    }
  },

  // src/ngMessageFormat, ngMock, ngRoute, ngSanitize, ngTouch
  {
    files: ['src/ngMessageFormat/**/*.js'],
    languageOptions: {globals: {
      'goog': false // see src/module_closure.prefix
    }}
  },
  {
    files: ['src/ngMock/**/*.js'],
    languageOptions: {globals: {
      'expect': false,
      'jQuery': false
    }}
  },
  {
    files: ['src/ngRoute/**/*.js'],
    languageOptions: {globals: {
      'ngRouteModule': false
    }}
  },
  {
    files: ['src/ngSanitize/**/*.js'],
    languageOptions: {globals: {
      'sanitizeText': false
    }}
  },
  {
    files: ['src/ngTouch/**/*.js'],
    languageOptions: {globals: {
      'ngTouch': false
    }}
  },

  // test/.eslintrc.json (jasmine). test/e2e/fixtures has its own root config.
  {
    files: ['test/**/*.js'],
    ignores: TEST_NODE_FILES.concat(TEST_FIXTURE_FILES),
    languageOptions: {
      globals: Object.assign({}, globals.jasmine, {
        /* browser */
        'ArrayBuffer': false,
        'Uint8Array': false,

        /* auto/injector.js */
        'createInjector': false,

        /* angular.js */
        'angular': false,
        'minErrConfig': false,
        'errorHandlingConfig': false,
        'msie': false,
        'jqLite': false,
        'jQuery': false,
        'slice': false,
        'push': false,
        'toString': false,
        'ngMinErr': false,
        '_angular': false,
        'angularModule': false,
        'nodeName_': false,
        'uid': false,
        'toDebugString': false,
        'serializeObject': false,

        'lowercase': false,
        'uppercase': false,
        'isArrayLike': false,
        'forEach': false,
        'reverseParams': false,
        'nextUid': false,
        'setHashKey': false,
        'extend': false,
        'merge': false,
        'toInt': false,
        'inherit': false,
        'noop': false,
        'identity': false,
        'valueFn': false,
        'isUndefined': false,
        'isDefined': false,
        'isObject': false,
        'isString': false,
        'isNumber': false,
        'isNumberNaN': false,
        'isDate': false,
        'isError': false,
        'isArray': false,
        'isFunction': false,
        'isRegExp': false,
        'isWindow': false,
        'isScope': false,
        'isFile': false,
        'isBlob': false,
        'isBoolean': false,
        'trim': false,
        'isElement': false,
        'isPromiseLike': false,
        'makeMap': false,
        'map': false,
        'includes': false,
        'arrayRemove': false,
        'copy': false,
        'shallowCopy': false,
        'equals': false,
        'csp': false,
        'jq': false,
        'concat': false,
        'sliceArgs': false,
        'bind': false,
        'toJsonReplacer': false,
        'toJson': false,
        'fromJson': false,
        'startingTag': false,
        'tryDecodeURIComponent': false,
        'parseKeyValue': false,
        'toKeyValue': false,
        'encodeUriSegment': false,
        'encodeUriQuery': false,
        'angularInit': false,
        'bootstrap': false,
        'snake_case': false,
        'bindJQuery': false,
        'assertArg': false,
        'assertArgFn': false,
        'assertNotHasOwnProperty': false,
        'getter': false,
        'getBlockNodes': false,
        'createMap': false,
        'VALIDITY_STATE_PROPERTY': true,
        'allowAutoBootstrap': false,
        'isAutoBootstrapAllowed': false,

        /* AngularPublic.js */
        'version': false,
        'publishExternalAPI': false,

        /* minerr.js */
        'minErr': false,

        /* loader.js */
        'setupModuleLoader': false,

        /* jqLite.js */
        'BOOLEAN_ATTR': false,
        'jqNextId': false,
        'kebabToCamel': false,
        'fnCamelCaseReplace': false,
        'jqLitePatchJQueryRemove': false,
        'JQLite': false,
        'jqLiteClone': false,
        'jqLiteDealoc': false,
        'jqLiteOff': false,
        'jqLiteRemoveData': false,
        'jqLiteExpandoStore': false,
        'jqLiteData': false,
        'jqLiteHasClass': false,
        'jqLiteRemoveClass': false,
        'jqLiteAddClass': false,
        'jqLiteAddNodes': false,
        'jqLiteController': false,
        'jqLiteInheritedData': false,
        'getBooleanAttrName': false,
        'createEventHandler': false,
        'JQLitePrototype': false,
        'jqLiteDocumentLoaded': false,

        /* apis.js */
        'hashKey': false,
        'NgMapShim': false,

        /* urlUtils.js */
        'urlResolve': false,
        'urlIsSameOrigin': false,
        'urlIsSameOriginAsBaseUrl': false,
        'urlIsAllowedOriginFactory': false,

        /* karma */
        'dump': false,
        'they': false,
        'fthey': false,
        'xthey': false,
        'assertCompareNodes': false,

        /* testabilityPatch / matchers */
        'inject': false,
        'module': false,
        'dealoc': false,
        '_jQuery': false,
        '_jqLiteMode': false,
        'sortedHtml': false,
        'childrenTagsOf': false,
        'assertHidden': false,
        'assertVisible': false,
        'provideLog': false,
        'spyOnlyCallsWithArgs': false,
        'createMockStyleSheet': false,
        'browserSupportsCssAnimations': false,
        'browserTrigger': false,
        'jqLiteCacheSize': false,
        'createAsync': false,
        'support': false
      })
    },
    rules: testRulesOff
  },

  // test/ngAnimate/.eslintrc.json
  {
    files: ['test/ngAnimate/**/*.js'],
    rules: {
      'new-cap': 'off'
    },
    languageOptions: {
      globals: {
        'getDomNode': false,
        'helpers': false,
        'mergeAnimationDetails': false,
        'prepareAnimationOptions': false,
        'applyAnimationStyles': false,
        'applyAnimationFromStyles': false,
        'applyAnimationToStyles': false,
        'applyAnimationClassesFactory': false,
        'TRANSITIONEND_EVENT': false,
        'TRANSITION_PROP': false,
        'ANIMATION_PROP': false,
        'ANIMATIONEND_EVENT': false,
        'ANIMATE_TIMER_KEY': false
      }
    }
  },

  // test/security/.eslintrc.json: test config plus `env: node` (which also
  // gave CommonJS function scope).
  // It also turned off no-console, which was never on.
  {
    files: ['test/security/**/*.js'],
    languageOptions: {sourceType: 'commonjs', globals: globals.node}
  },

  // test/e2e/fixtures/.eslintrc.json
  {
    files: TEST_FIXTURE_FILES,
    languageOptions: {
      globals: {
        'jQuery': false,
        '$': false
      }
    }
  },

  // Files that had an inline `/* eslint-env */`, which ESLint 9+ no longer
  // reads. The comments are removed and the env lives here instead. Listed
  // after the regions above so these options win.
  {
    // benchmarks/*/bp.conf.js: `/* eslint-env node */` on the browser config.
    files: ['benchmarks/**/bp.conf.js'],
    languageOptions: {sourceType: 'commonjs', globals: globals.node}
  },
  {
    // `/* eslint-env worker */` on the root node config.
    files: ['docs/app/assets/js/search-worker.js'],
    languageOptions: {globals: globals.worker}
  },

  // Legacy rules whose checks have grown since ESLint 3 and that now flag
  // existing code. Scoped to the files that trip them so the rules stay on
  // everywhere else.
  {
    // ESLint 6+ reports a `/* global x */` comment for a name the same file
    // also declares (or lists twice). 32 hits, all such comments; none is a
    // real `var` redeclaration.
    files: [
      'src/AngularPublic.js',
      'src/jqLite.js',
      'src/ng/browser.js',
      'src/ng/directive/ngModel.js',
      'src/ng/filter.js',
      'src/ng/location.js',
      'src/ngMessageFormat/messageFormatService.js',
      'src/ngTouch/touch.js',
      'src/routeToRegExp.js',
      'src/shallowCopy.js',
      'test/jquery_alias.js',
      'test/jquery_remove.js'
    ],
    rules: {'no-redeclare': 'off'}
  },
  {
    // `value.getTime() !== value.getTime()`: the invalid-Date (NaN) check.
    // ESLint 3 compared only identifiers; current no-self-compare compares
    // any matching expressions. 1 hit.
    files: ['src/ng/directive/input.js'],
    rules: {'no-self-compare': 'off'}
  },
  {
    // `/[^\u0001-\u007f]/`: ESLint 3 ignored \u escapes. 1 hit, intentional.
    files: ['i18n/spec/closureI18nExtractorSpec.js'],
    rules: {'no-control-regex': 'off'}
  },
  {
    // The parser tests compare $eval against the same constant JS expression
    // (`expect(scope.$eval('0?0:2')).toEqual(0 ? 0 : 2)`). 56 + 35 hits, all
    // intentional.
    files: ['test/ng/parseSpec.js'],
    rules: {
      'no-constant-condition': 'off',
      'no-constant-binary-expression': 'off'
    }
  }
];
