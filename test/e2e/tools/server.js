'use strict';

// Static server for the e2e fixtures (zero dependencies). Serves the repo root and,
// for /e2e/fixtures/<name>/, the fixture's index.html with its <script src> values
// pointed at build/ (for AngularJS files) or at the fixture directory.

var fs = require('fs');
var http = require('http');
var path = require('path');

var projectRoot = path.resolve(__dirname, '../../..');
var fixtures = path.resolve(__dirname, '../fixtures');
var build = path.resolve(projectRoot, 'build');
var port = Number(process.env.PORT) || 8000;

var FIXTURE_INDEX = /^\/e2e\/fixtures\/([\w-]+)(\/(index\.html)?)?$/;
var FIXTURE_FILE = /^\/e2e\/fixtures\/([\w-]+)(\/.*)$/;
var SCRIPT_SRC = /(<script\b[^>]*\bsrc=")([^"]+)(")/g;

var CONTENT_TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.map': 'application/json'
};

function isFile(file) {
  try {
    return fs.statSync(file).isFile();
  } catch (e) {
    return false;
  }
}

function fixtureFileUrl(name, file) {
  if (/^https?:\/\//.test(file)) return file;
  file = file.replace(/^\/+/, '');
  return isFile(path.resolve(fixtures, name, file)) ? ['/test/e2e/fixtures', name, file].join('/') : null;
}

function renderFixture(name) {
  var html = fs.readFileSync(path.resolve(fixtures, name, 'index.html'), 'utf8');
  return html.replace(SCRIPT_SRC, function(match, before, src, after) {
    var url = isFile(path.resolve(build, src)) ? '/build/' + src : fixtureFileUrl(name, src);
    return url ? before + url + after : match;
  });
}

function send(res, status, type, body) {
  res.writeHead(status, {'Content-Type': type});
  res.end(body);
}

http.createServer(function(req, res) {
  var pathname = decodeURIComponent(req.url.split('?')[0]);
  var match;

  if ((match = FIXTURE_INDEX.exec(pathname))) {
    if (!isFile(path.resolve(fixtures, match[1], 'index.html'))) {
      return send(res, 404, 'text/plain', 'Fixture ' + match[1] + ' not found.');
    }
    return send(res, 200, 'text/html', renderFixture(match[1]));
  }

  if ((match = FIXTURE_FILE.exec(pathname))) {
    pathname = fixtureFileUrl(match[1], match[2]) || pathname;
  }

  var file = path.resolve(projectRoot, '.' + pathname, pathname.slice(-1) === '/' ? 'index.html' : '');
  if (file.indexOf(projectRoot + path.sep) !== 0 || !isFile(file)) {
    return send(res, 404, 'text/plain', 'Not found: ' + pathname);
  }
  send(res, 200, CONTENT_TYPES[path.extname(file)] || 'application/octet-stream', fs.readFileSync(file));
}).listen(port, function() {
  // eslint-disable-next-line no-console
  console.log('e2e fixture server on http://localhost:' + port + '/');
});
