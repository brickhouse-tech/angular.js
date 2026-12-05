'use strict';

var gulp = require('gulp');
var concat = require('gulp-concat');
var Dgeni = require('dgeni');
var path = require('canonical-path');
var uglify = require('gulp-uglify');
var rename = require('gulp-rename');

// Each task returns its stream (or promise) so gulp knows when it has finished.

var outputFolder = '../build/docs';

var src = 'app/src/**/*.js';
var ignoredFiles = '!src/angular.bind.js';
var assets = 'app/assets/**/*';


var copyComponent = function(component, pattern, base, sourceFolder, packageFile) {
  pattern = pattern || '/**/*';
  base = base || '';
  sourceFolder = sourceFolder || '../node_modules';
  packageFile = packageFile || 'package.json';
  var version = require(path.resolve(sourceFolder, component, packageFile)).version;
  var copy = function() {
    return gulp
      .src(sourceFolder + '/' + component + pattern, {base: sourceFolder + '/' + component + '/' + base, encoding: false})
      .pipe(gulp.dest(outputFolder + '/components/' + component + '-' + version));
  };
  copy.displayName = 'copy ' + component + pattern;
  return copy;
};


function buildApp() {
  var file = 'docs.js';
  var minFile = 'docs.min.js';
  var folder = outputFolder + '/js/';

  return gulp.src([src, ignoredFiles], {sourcemaps: true})
    .pipe(concat(file))
    .pipe(gulp.dest(folder))
    .pipe(rename(minFile))
    .pipe(uglify())
    .pipe(gulp.dest(folder, {sourcemaps: '.'}));
}


function images() {
  return gulp.src(['img/**/*'], {encoding: false}).pipe(gulp.dest(outputFolder + '/img'));
}

function copyAssets() {
  return gulp.src([assets], {encoding: false}).pipe(gulp.dest(outputFolder));
}

// Every script in app/assets also gets a .min.js and source map next to it.
function minifyAssets() {
  return gulp.src([assets + '.js'], {sourcemaps: true})
    .pipe(uglify())
    .pipe(rename({extname: '.min.js'}))
    .pipe(gulp.dest(outputFolder, {sourcemaps: '.'}));
}

var assetsTask = gulp.parallel(
  images,
  copyAssets,
  minifyAssets,
  copyComponent('bootstrap', '/dist/css/bootstrap?(.min).css', 'dist'),
  copyComponent('bootstrap', '/dist/fonts/*', 'dist'),
  copyComponent('open-sans-fontface', '/fonts/{Regular,Semibold,Bold}/*'),
  copyComponent('lunr', '/lunr?(.min).js'),
  copyComponent('google-code-prettify', '/**/{lang-css,prettify}.js'),
  copyComponent('jquery', '/dist/jquery.js', 'dist'),
  copyComponent('marked', '/lib/marked.umd.js')
);


function docGen() {
  var dgeni = new Dgeni([require('./config')]);
  return dgeni.generate().catch(function() {
    process.exit(1);
  });
}


exports.assets = assetsTask;
exports['build-app'] = buildApp;
exports['doc-gen'] = docGen;

// The default task that will be run if no task is supplied
exports.default = gulp.parallel(assetsTask, docGen, buildApp);

exports.watch = function() {
  gulp.watch([src, ignoredFiles, assets], gulp.parallel(assetsTask, buildApp));
};
