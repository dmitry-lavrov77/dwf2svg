'use strict';

const fs = require('fs');
const path = require('path');
const { parseDWF } = require('./lib/parser');
const { SvgWriter } = require('./lib/svg');

function convert(inputPath, outputPath) {
  const doc = parseDWF(inputPath);

  const view = doc.theView;
  const svg = new SvgWriter(view.left, view.top, view.right, view.bottom);

  if (doc.title) {
    svg.SaveTitle(doc.title);
  }

  svg.StartUnitsDefs();
  svg.AddUnitsTextValue(doc.units || '');
  svg.StartUnitsMatrix();
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      svg.AddUnitsMatrixCell(i, j, doc.mUnits[i][j]);
    }
  }
  svg.EndUnitsMatrix();
  svg.AddConvenientMatrix();
  svg.AddDWG2SVG();
  svg.EndUnitsDefs();

  svg.StartLayerDefs();
  for (const layer of doc.layers) {
    svg.addLayer(layer.id, layer.name || '');
  }
  svg.StopLayerDefs();

  for (const op of doc.opcodes) {
    svg.iargs = op.iargs.slice();
    svg.sargs = op.sargs.slice();
    svg.wstr = op.wstr;
    svg.cmode = op.cmode;
    if (op.layerId !== -1) {
      svg.execOpCode(op.className, op.layerId);
    } else {
      svg.execOpCode(op.className, -1);
    }
  }

  svg.CloseLayer();
  for (const link of doc.links) {
    svg.SaveLink(link.name || '', link.alias || '', link.left, link.top, link.right, link.bottom);
  }

  const out = svg.flush();
  fs.writeFileSync(outputPath, out, 'utf8');
}

function main() {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error('Usage:  node dwf2svg.js <input.dwf> [output.svg]');
    console.error('        node dwf2svg.js <directory>');
    console.error('        node dwf2svg.js <file1.dwf> <file2.dwf> ...');
    process.exit(1);
  }

  // First arg is a directory → all .dwf inside
  const firstPath = path.resolve(args[0]);
  if (fs.existsSync(firstPath) && fs.statSync(firstPath).isDirectory()) {
    const files = collectDwfFiles(firstPath);
    if (files.length === 0) {
      console.error('No .dwf files found in ' + firstPath);
      process.exit(1);
    }
    batchConvert(files);
    return;
  }

  // 2 args, second is NOT .dwf → output file name
  if (args.length === 2 && !/\.dwf$/i.test(args[1])) {
    try {
      convert(path.resolve(args[0]), path.resolve(args[1]));
      console.log('Saved: ' + path.resolve(args[1]));
    } catch (e) {
      console.error('FAIL: ' + path.resolve(args[0]) + ' — ' + (e && e.message ? e.message : String(e)));
      process.exit(1);
    }
    return;
  }

  // Single file or multiple files → auto-output alongside each
  batchConvert(args.map(a => path.resolve(a)));
}

function collectDwfFiles(dir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectDwfFiles(full, out);
    } else if (entry.isFile() && /\.dwf$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function batchConvert(fileList) {
  let ok = 0, err = 0;
  for (const input of fileList) {
    const output = input.replace(/\.dwf$/i, '.svg');
    try {
      convert(input, output);
      console.log('OK  : ' + output);
      ok++;
    } catch (e) {
      console.error('FAIL: ' + input + ' — ' + (e && e.message ? e.message : String(e)));
      err++;
    }
  }
  const total = ok + err;
  if (total > 1) {
    console.log('-------------------');
    console.log('Сконвертировано: ' + ok + ', ошибок: ' + err + ' (из ' + total + ')');
  }
}

if (require.main === module) {
  main();
}

module.exports = { convert };