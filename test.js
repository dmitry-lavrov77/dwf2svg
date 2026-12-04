'use strict';

// Smoke test: build a synthetic W2D stream and convert to SVG.
const fs = require('fs');
const path = require('path');
const { convert } = require('./dwf2svg');

const testDir = __dirname;
const input = path.join(testDir, 'test_sample.dwf');
const output = path.join(testDir, 'test_sample.svg');

// Header + view + colour + line + polyline + circle
const content =
  '(DWF V20.00)' +
  '(View 0,0 1000,1000)' +
  '(Color 255,0,0,255)' +
  'L100,100 200,200 ' +
  '(Color 0,0,255,255)' +
  'R100,100 50 ' +
  'P3 300,100 400,300 300,400 ';
fs.writeFileSync(input, Buffer.from(content, 'latin1'));

convert(input, output);

const svg = fs.readFileSync(output, 'utf8');
console.log('=== SVG OUTPUT ===');
console.log(svg);
