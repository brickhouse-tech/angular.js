#!/usr/bin/env node
'use strict';

// Downloads the old, known-vulnerable packages some tests need on purpose, so they are not
// dependencies of this package and are never installed for, or shipped to, anyone else.
//
//   angular@1.8.3, angular-sanitize@1.8.3, angular-resource@1.8.3
//       test/security/run.js --upstream proves each advisory's PoC fires on the last upstream release.
//   jquery@2.1.4, jquery@2.2.4
//       the jquery-2.1 / jquery-2.2 unit suites and the ng-jq-jquery e2e fixture.
//
// Each tarball is checked against the sha512 integrity pinned below (the registry's dist.integrity)
// before it is unpacked into cache/test-deps/<name>/. Verified tarballs are kept in
// cache/test-deps/tarballs/, so later runs work offline. (Not a dot-directory: the unit-test
// server does not serve those.) Every run unpacks again from the verified
// tarball, so the unpacked files always match it.

var crypto = require('crypto');
var fs = require('fs');
var path = require('path');
var zlib = require('zlib');

var ROOT = path.resolve(__dirname, '..');
var CACHE = path.join(ROOT, 'cache', 'test-deps');
var TARBALLS = path.join(CACHE, 'tarballs');
var REGISTRY = (process.env.npm_config_registry || 'https://registry.npmjs.org/').replace(/\/?$/, '/');

var DEPS = [
  {name: 'angular-upstream', pkg: 'angular', version: '1.8.3',
    integrity: 'sha512-5qjkWIQQVsHj4Sb5TcEs4WZWpFeVFHXwxEBHUhrny41D8UrBAd6T/6nPPAsLngJCReIOqi95W3mxdveveutpZw=='},
  {name: 'angular-sanitize-upstream', pkg: 'angular-sanitize', version: '1.8.3',
    integrity: 'sha512-2rxdqzlUVafUeWOwvY/FtyWk1pFTyCtzreeiTytG9m4smpuAEKaIJAjYeVwWsoV+nlTOcgpwV4W1OCmR+BQbUg=='},
  {name: 'angular-resource-upstream', pkg: 'angular-resource', version: '1.8.3',
    integrity: 'sha512-x3+4w2SyIDEIe6PUBTzcjDFI5MhZNWAPELUxkYK0QMOkOo4w3BN/qhpd+fO1deFiDS23mZKqT8kfctO1IDkCDA=='},
  {name: 'jquery-2.1', pkg: 'jquery', version: '2.1.4',
    integrity: 'sha512-wWR+eCq/T/Qt0NcFyM+QVho0ZVzWxFYANijmSMImXiM5mjr1aOaf4SF0eOEPc92bbK2L2vDpxw3lIszus7eO8Q=='},
  {name: 'jquery-2.2', pkg: 'jquery', version: '2.2.4',
    integrity: 'sha512-lBHj60ezci2u1v2FqnZIraShGgEXq35qCzMv4lITyHGppTnA13rwR0MgwyNJh9TnDs3aXUvd1xjAotfraMHX/Q=='}
];

function dir(name) {
  return path.join(CACHE, name);
}

function matchesIntegrity(buffer, integrity) {
  var expected = integrity.replace(/^sha512-/, '');
  return crypto.createHash('sha512').update(buffer).digest('base64') === expected;
}

async function tarball(dep) {
  var file = path.join(TARBALLS, dep.pkg + '-' + dep.version + '.tgz');
  if (fs.existsSync(file)) {
    var cached = fs.readFileSync(file);
    if (matchesIntegrity(cached, dep.integrity)) return cached;
    fs.rmSync(file);
  }
  var url = REGISTRY + dep.pkg + '/-/' + dep.pkg + '-' + dep.version + '.tgz';
  var res = await fetch(url);
  if (!res.ok) throw new Error('GET ' + url + ' failed: HTTP ' + res.status);
  var body = Buffer.from(await res.arrayBuffer());
  if (!matchesIntegrity(body, dep.integrity)) {
    throw new Error(url + ' does not match the pinned integrity ' + dep.integrity);
  }
  fs.mkdirSync(TARBALLS, {recursive: true});
  fs.writeFileSync(file, body);
  return body;
}

function readString(buf, start, length) {
  var s = buf.toString('utf8', start, start + length);
  var nul = s.indexOf('\0');
  return nul === -1 ? s : s.slice(0, nul);
}

// The regular files of a gzipped ustar archive, as [{path, data}], with the leading
// "package/" directory npm puts in every tarball removed.
function untar(gz) {
  var tar = zlib.gunzipSync(gz);
  var files = [];
  var paxPath = null;
  for (var offset = 0; offset + 512 <= tar.length;) {
    var header = tar.subarray(offset, offset + 512);
    if (header.every(function(b) { return b === 0; })) break;
    var size = parseInt(readString(header, 124, 12).trim() || '0', 8);
    var type = String.fromCharCode(header[156] || 48);
    var prefix = readString(header, 345, 155);
    var name = paxPath || (prefix ? prefix + '/' : '') + readString(header, 0, 100);
    var data = tar.subarray(offset + 512, offset + 512 + size);
    offset += 512 + Math.ceil(size / 512) * 512;
    paxPath = null;

    if (type === 'x') {
      var m = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(data.toString('utf8'));
      paxPath = m ? m[1] : null;
    } else if (type === '0' || type === '7') {
      var rel = name.split('/').slice(1).join('/');
      if (!rel || path.isAbsolute(rel) || rel.split('/').indexOf('..') !== -1) {
        throw new Error('Refusing to unpack unsafe path "' + name + '"');
      }
      files.push({path: rel, data: data});
    }
  }
  return files;
}

function unpack(dep, gz) {
  var target = dir(dep.name);
  var tmp = target + '.tmp-' + process.pid;
  fs.rmSync(tmp, {recursive: true, force: true});
  untar(gz).forEach(function(file) {
    var dest = path.join(tmp, file.path);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.writeFileSync(dest, file.data);
  });
  fs.rmSync(target, {recursive: true, force: true});
  fs.renameSync(tmp, target);
}

async function fetchAll() {
  for (var i = 0; i < DEPS.length; i++) {
    unpack(DEPS[i], await tarball(DEPS[i]));
  }
}

module.exports = {DEPS: DEPS, dir: dir, fetchAll: fetchAll};

if (require.main === module) {
  fetchAll().then(function() {
    console.log('test deps ready in ' + path.relative(ROOT, CACHE) + '/: ' +
      DEPS.map(function(d) { return d.name + ' (' + d.pkg + '@' + d.version + ')'; }).join(', '));
  }, function(e) {
    console.error(e && e.stack || e);
    process.exitCode = 1;
  });
}
