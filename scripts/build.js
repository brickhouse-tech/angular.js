#!/usr/bin/env node
'use strict';

// Builds the AngularJS files into build/ (what `grunt validate-angular-files clean buildall write` did).
//
//   node scripts/build.js                          check angularFiles.js, clean build/ and tmp/, build every target
//   node scripts/build.js promises-aplus-adapter   build just these targets
//
// Each target concatenates its files, stamps the version, and keeps a single 'use strict'.

var fs = require('fs');
var os = require('os');
var path = require('path');
var globSync = require('glob').globSync;
var angularFiles = require('../angularFiles');
var versionInfo = require('../lib/versions/version-info');

var ROOT = path.resolve(__dirname, '..');
var files = angularFiles.files;
var mergeFilesFor = angularFiles.mergeFilesFor;

var CSP_CSS_HEADER = '/* Include this file in your html if you are using the CSP mode. */\n\n';

function wrap(src, name) {
  return ['src/' + name + '.prefix'].concat(src, 'src/' + name + '.suffix');
}

function testBundle(name, moduleFiles) {
  return {
    dest: 'build/test-bundles/' + name + '.js',
    prefix: 'src/module.prefix',
    src: mergeFilesFor(moduleFiles),
    suffix: 'src/module.suffix'
  };
}

var TARGETS = {
  angular: {
    dest: 'build/angular.js',
    src: wrap([files['angularSrc']], 'angular'),
    styles: {css: ['css/angular.css'], generateCspCssFile: true, minify: true}
  },
  loader: {dest: 'build/angular-loader.js', src: wrap(files['angularLoader'], 'loader')},
  touch: {dest: 'build/angular-touch.js', src: wrap(files['angularModules']['ngTouch'], 'module')},
  touchModuleTestBundle: testBundle('angular-touch', 'karmaModules-ngTouch'),
  mocks: {dest: 'build/angular-mocks.js', src: wrap(files['angularModules']['ngMock'], 'module'), strict: false},
  sanitize: {dest: 'build/angular-sanitize.js', src: wrap(files['angularModules']['ngSanitize'], 'module')},
  sanitizeModuleTestBundle: testBundle('angular-sanitize', 'karmaModules-ngSanitize'),
  resource: {dest: 'build/angular-resource.js', src: wrap(files['angularModules']['ngResource'], 'module')},
  resourceModuleTestBundle: testBundle('angular-resource', 'karmaModules-ngResource'),
  messageformat: {dest: 'build/angular-message-format.js', src: wrap(files['angularModules']['ngMessageFormat'], 'module')},
  messageformatModuleTestBundle: testBundle('angular-message-format', 'karmaModules-ngMessageFormat'),
  messages: {dest: 'build/angular-messages.js', src: wrap(files['angularModules']['ngMessages'], 'module')},
  messagesModuleTestBundle: testBundle('angular-messages', 'karmaModules-ngMessages'),
  animate: {dest: 'build/angular-animate.js', src: wrap(files['angularModules']['ngAnimate'], 'module')},
  route: {dest: 'build/angular-route.js', src: wrap(files['angularModules']['ngRoute'], 'module')},
  routeModuleTestBundle: testBundle('angular-route', 'karmaModules-ngRoute'),
  cookies: {dest: 'build/angular-cookies.js', src: wrap(files['angularModules']['ngCookies'], 'module')},
  cookiesModuleTestBundle: testBundle('angular-cookies', 'karmaModules-ngCookies'),
  aria: {dest: 'build/angular-aria.js', src: wrap(files['angularModules']['ngAria'], 'module')},
  ariaModuleTestBundle: testBundle('angular-aria', 'karmaModules-ngAria'),
  parseext: {dest: 'build/angular-parse-ext.js', src: wrap(files['angularModules']['ngParseExt'], 'module')},
  'promises-aplus-adapter': {
    dest: 'tmp/promises-aplus-adapter++.js',
    src: ['src/ng/q.js', 'lib/promises-aplus/promises-aplus-test-adapter.js']
  }
};

// Every pattern's matches in order, each sorted the way grunt's glob@7 sorted them; a file keeps
// its first position.
function expand(patterns) {
  var result = [];
  [].concat(patterns).flat(Infinity).forEach(function(pattern) {
    globSync(pattern, {cwd: ROOT, posix: true})
      .sort(function(a, b) { return a.localeCompare(b, 'en'); })
      .forEach(function(file) {
        if (result.indexOf(file) === -1) result.push(file);
      });
  });
  return result;
}

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/^\uFEFF/, '');
}

function write(file, contents) {
  file = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, contents);
}

function singleStrict(src, insert) {
  return src
    .replace(/\s*("|')use strict("|');\s*/g, insert) // remove all file-specific strict mode flags
    .replace(/(\(function\([^)]*\)\s*\{)/, '$1\'use strict\';'); // add single strict mode flag
}

function stampVersion(src, version, strict) {
  var processed = src
    .replace(/(['"])NG_VERSION_FULL\1/g, version.full)
    .replace(/(['"])NG_VERSION_MAJOR\1/, version.major)
    .replace(/(['"])NG_VERSION_MINOR\1/, version.minor)
    .replace(/(['"])NG_VERSION_DOT\1/, version.patch)
    .replace(/(['"])NG_VERSION_CDN\1/, version.cdn)
    .replace(/(['"])NG_VERSION_CODENAME\1/, version.codeName);
  return strict === false ? processed : singleStrict(processed, '\n\n');
}

// Appends JS that injects each stylesheet, and returns {js, css}.
function addStyles(src, cssFiles, minify) {
  var js = [src];
  var css = [];
  cssFiles.forEach(function(file) {
    var style = read(file);
    css.push(style);
    if (minify) {
      style = style
        .replace(/\r?\n/g, '')
        .replace(/\/\*.*?\*\//g, '')
        .replace(/:\s+/g, ':')
        .replace(/\s*\{\s*/g, '{')
        .replace(/\s*\}\s*/g, '}')
        .replace(/\s*,\s*/g, ',')
        .replace(/\s*;\s*/g, ';');
    }
    style = style
      .replace(/\\/g, '\\\\')
      .replace(/'/g, '\\\'')
      .replace(/\r?\n/g, '\\n');
    js.push('!window.angular.$$csp().noInlineStyle && window.angular.element(document.head).prepend(window.angular.element(\'<style>\').text(\'' + style + '\'));');
  });
  return {js: js.join('\n'), css: css.join('\n')};
}

function build(target, version) {
  // Globs can reorder files, so prefix and suffix are kept at the ends explicitly.
  var sources = (target.prefix ? expand(target.prefix) : [])
    .concat(expand(target.src))
    .concat(target.suffix ? expand(target.suffix) : []);
  var output = stampVersion(sources.map(read).join(os.EOL), version, target.strict);
  if (target.styles) {
    var styled = addStyles(output, target.styles.css, target.styles.minify);
    output = styled.js;
    if (target.styles.generateCspCssFile) {
      write(target.dest.replace(/\.js$/, '') + '-csp.css', CSP_CSS_HEADER + styled.css);
    }
  }
  write(target.dest, output);
  console.log('File ' + target.dest + ' created.');
}

// Every file listed in angularFiles.js exists, and every file under each module's src/ directory
// is listed.
function validateAngularFiles() {
  var modules = Object.assign({}, files.angularModules, {ng: files.angularSrc, angularLoader: files.angularLoader});
  var listed = new Set();
  var errors = [];
  Object.keys(modules).forEach(function(section) {
    modules[section].forEach(function(file) {
      listed.add(file);
      if (!fs.existsSync(path.join(ROOT, file))) errors.push(file + ' does not exist in the local file structure.');
    });
  });
  Object.keys(modules).filter(function(section) { return section !== 'angularLoader'; }).forEach(function(section) {
    var dir = 'src/' + section;
    if (!fs.existsSync(path.join(ROOT, dir))) return;
    fs.readdirSync(path.join(ROOT, dir), {recursive: true, withFileTypes: true}).forEach(function(entry) {
      if (!entry.isFile()) return;
      var file = path.relative(ROOT, path.join(entry.parentPath || entry.path, entry.name)).split(path.sep).join('/');
      var hidden = file.split('/').some(function(segment) { return segment[0] === '.'; });
      if (!hidden && !listed.has(file)) errors.push(file + ' exists in the local file structure but isn\'t used by any module.');
    });
  });
  if (errors.length) {
    errors.forEach(function(e) { console.error(e); });
    throw new Error('Not all files were properly detected in the local file structure.');
  }
  console.log('All files were detected successfully!');
}

function main(names) {
  var version = Object.assign(versionInfo.currentVersion, {cdn: versionInfo.cdnVersion});
  if (versionInfo.cdnVersion == null) {
    throw new Error('Unable to read CDN version, are you offline or has the CDN not been properly pushed?\n' +
                    'Perhaps you want to set the NG1_BUILD_NO_REMOTE_VERSION_REQUESTS environment variable?');
  }
  names.forEach(function(name) {
    if (!TARGETS[name]) throw new Error('Unknown build target "' + name + '". Known: ' + Object.keys(TARGETS).join(', '));
  });

  var all = !names.length;
  if (all) {
    validateAngularFiles();
    fs.rmSync(path.join(ROOT, 'build'), {recursive: true, force: true});
    fs.rmSync(path.join(ROOT, 'tmp'), {recursive: true, force: true});
    names = Object.keys(TARGETS);
  }
  names.forEach(function(name) { build(TARGETS[name], version); });

  if (all) {
    write('build/version.txt', version.full);
    write('build/version.json', JSON.stringify(version));
    console.log('wrote build/version.txt and build/version.json');
  }
}

main(process.argv.slice(2));
