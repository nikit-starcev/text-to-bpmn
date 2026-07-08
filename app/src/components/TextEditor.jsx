import React, { useState, useMemo } from 'react';
import { EXAMPLES, DEFAULT_EXAMPLE } from '../dsl/examples';

function highlightDsl(text) {
  const tokens = [];
  const lines = text.split('\n');
  const ELEMENT_TYPES = 'startEvent|endEvent|intermediateCatchEvent|intermediateThrowEvent|boundaryEvent|task|userTask|serviceTask|sendTask|receiveTask|scriptTask|manualTask|businessRuleTask|exclusiveGateway|inclusiveGateway|parallelGateway|eventBasedGateway|complexGateway|subProcess|callActivity';

  for (let y = 0; y < lines.length; y++) {
    const line = lines[y];
    if (y > 0) tokens.push('\n');

    const trimmed = line.trim();
    if (!trimmed) { tokens.push(line); continue; }

    if (/^\s*BPMN\s*$/.test(line)) {
      tokens.push(line.replace(/BPMN/, '<span class="hl-header">$&</span>'));
      continue;
    }

    if (/^\s*pool\s/.test(line)) {
      tokens.push(line.replace(
        /(pool\s+)("[^"]*")(?:\s+as\s+(\w+))?/,
        (m, p1, p2, p3) => {
          let r = `<span class="hl-keyword">${p1}</span><span class="hl-string">${p2}</span>`;
          if (p3) r += `<span class="hl-keyword"> as </span><span class="hl-id">${p3}</span>`;
          return r;
        }
      ));
      continue;
    }

    if (/^\s*lane\s/.test(line)) {
      tokens.push(line.replace(
        /(lane\s+)("[^"]*")(?:\s+as\s+(\w+))?/,
        (m, p1, p2, p3) => {
          let r = `<span class="hl-keyword">${p1}</span><span class="hl-string">${p2}</span>`;
          if (p3) r += `<span class="hl-keyword"> as </span><span class="hl-id">${p3}</span>`;
          return r;
        }
      ));
      continue;
    }

    if (new RegExp(`^\\s*(${ELEMENT_TYPES})\\s`).test(line)) {
      tokens.push(line.replace(
        new RegExp(`(${ELEMENT_TYPES})\\s+("[^"]*")(?:\\s+as\\s+(\\w+))?`),
        (m, type, label, id) => {
          let r = `<span class="hl-type">${type}</span> <span class="hl-string">${label}</span>`;
          if (id) r += ` <span class="hl-keyword">as</span> <span class="hl-id">${id}</span>`;
          return r;
        }
      ));
      continue;
    }

    if (/^\s*flow\s/.test(line)) {
      tokens.push(line.replace(
        /(flow\s+)(\w+)(\s*->\s*)(\w+)(.*)/,
        '<span class="hl-keyword">$1</span><span class="hl-id">$2</span>$3<span class="hl-id">$4$5</span>'
      ));
      continue;
    }

    if (/^\s*message\s/.test(line)) {
      tokens.push(line.replace(
        /(message\s+)(\w+)(\s*-->\s*)(\w+)(.*)/,
        '<span class="hl-keyword">$1</span><span class="hl-id">$2$3$4$5</span>'
      ));
      continue;
    }

    if (/^\s*(dataObject|dataStore|textAnnotation|group)\s/.test(line)) {
      tokens.push(line.replace(
        /(dataObject|dataStore|textAnnotation|group\s+)("[^"]*")(?:\s+as\s+(\w+))?/,
        (m, kw, label, id) => {
          let r = `<span class="hl-keyword">${kw}</span> <span class="hl-string">${label}</span>`;
          if (id) r += ` <span class="hl-keyword">as</span> <span class="hl-id">${id}</span>`;
          return r;
        }
      ));
      continue;
    }

    tokens.push(line);
  }

  return tokens.join('');
}

export default function TextEditor({ text, onTextChange, onGenerate }) {
  const [showHelp, setShowHelp] = useState(false);
  const html = useMemo(() => highlightDsl(text), [text]);

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onGenerate();
    }
  };

  const handleExampleSelect = (e) => {
    const key = e.target.value;
    if (key && EXAMPLES[key]) {
      onTextChange(EXAMPLES[key]);
    }
  };

  return (
    <div className="text-editor">
      <div className="editor-header">
        <h3>BPMN DSL Description</h3>
        <div className="editor-actions">
          <select onChange={handleExampleSelect} defaultValue="" className="example-select">
            <option value="" disabled>Load example...</option>
            {Object.keys(EXAMPLES).map(key => (
              <option key={key} value={key}>{key}</option>
            ))}
          </select>
          <button className="btn btn-help" onClick={() => setShowHelp(!showHelp)}>
            {showHelp ? 'Hide Help' : 'Syntax Help'}
          </button>
        </div>
      </div>

      {showHelp && (
        <div className="syntax-help">
          <h4>DSL Syntax Reference</h4>
          <table>
            <thead>
              <tr><th>Pattern</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>BPMN</code></td><td>Document header</td></tr>
              <tr><td><code>pool "Name" as id (x,y)</code></td><td>Pool (participant) with optional position</td></tr>
              <tr><td><code>lane "Name" as id</code></td><td>Lane within a pool</td></tr>
              <tr><td><code>elementType "Label" as id (x,y)</code></td><td>BPMN element with optional position</td></tr>
              <tr><td><code>flow source -&gt; target: "cond"</code></td><td>Sequence flow with optional condition</td></tr>
              <tr><td><code>message source --&gt; target: "lbl"</code></td><td>Message flow between pools</td></tr>
              <tr><td><code>dataObject "Label" as id (x,y)</code></td><td>Data object reference</td></tr>
              <tr><td><code>dataStore "Label" as id (x,y)</code></td><td>Data store reference</td></tr>
              <tr><td><code>textAnnotation "Text" as id (x,y)</code></td><td>Text annotation</td></tr>
            </tbody>
          </table>
          <h4>Element Types</h4>
          <p>
            <code>startEvent</code>, <code>endEvent</code>, <code>task</code>, <code>userTask</code>,
            <code>serviceTask</code>, <code>sendTask</code>, <code>receiveTask</code>,
            <code>scriptTask</code>, <code>manualTask</code>, <code>businessRuleTask</code>,
            <code>exclusiveGateway</code>, <code>inclusiveGateway</code>, <code>parallelGateway</code>,
            <code>eventBasedGateway</code>, <code>complexGateway</code>,
            <code>intermediateCatchEvent</code>, <code>intermediateThrowEvent</code>,
            <code>boundaryEvent</code>, <code>subProcess</code>, <code>callActivity</code>
          </p>
        </div>
      )}

      <div className="editor-textarea-wrapper">
        <div
          className="editor-textarea-highlight"
          dangerouslySetInnerHTML={{ __html: html + '\n' }}
        />
        <textarea
          className="editor-textarea"
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={DEFAULT_EXAMPLE}
          spellCheck={false}
        />
      </div>

      <button className="btn btn-generate" onClick={onGenerate}>
        Generate BPMN Diagram
      </button>
    </div>
  );
}