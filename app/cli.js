#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { parse, applyAutoLayout } from './src/dsl/parser.js';
import { generateBpmnXml } from './src/utils/bpmnXml.js';

function usage() {
  console.error(`Usage: node cli.js <input.bpmn> [output.bpmn]

Convert a BPMN DSL file (.bpmn) to standard BPMN 2.0 XML.

Options:
  <input.bpmn>          Path to DSL file (required)
  [output.bpmn]         Output path (default: stdout)
  --ortho               Use orthogonal edge routing
  --num                 Enable element numbering

Examples:
  node cli.js diagram.bpmn              # output to stdout
  node cli.js diagram.bpmn out.xml      # save to file
  node cli.js diagram.bpmn --ortho      # with orthogonal routing
  node cli.js diagram.bpmn out.xml --num --ortho
`);
}

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
  usage();
  process.exit(0);
}

const inputPath = args[0];
const outputPath = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const outIndex = args.findIndex(a => !a.startsWith('--') && a !== inputPath);
const outFile = outIndex > 0 ? args[outIndex] : null;
const ortho = args.includes('--ortho');
const num = args.includes('--num');

try {
  const fullPath = resolve(inputPath);
  const dsl = readFileSync(fullPath, 'utf-8');

  const parsed = parse(dsl);
  if (parsed.errors.length > 0) {
    console.error('Parsing errors:');
    parsed.errors.forEach(e => console.error(`  ${e}`));
    process.exit(1);
  }

  const laidOut = applyAutoLayout(parsed);
  const { xml, errors: genErrors } = generateBpmnXml(laidOut, { orthogonal: ortho, numbering: num });

  if (genErrors.length > 0) {
    console.error('Generation errors:');
    genErrors.forEach(e => console.error(`  ${e}`));
  }

  if (outFile) {
    writeFileSync(resolve(outFile), xml, 'utf-8');
    console.error(`Written to ${resolve(outFile)}`);
  } else {
    console.log(xml);
  }

  process.exit(genErrors.length > 0 ? 1 : 0);

} catch (e) {
  console.error(`Error: ${e.message}`);
  process.exit(1);
}