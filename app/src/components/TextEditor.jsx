import React, { useState } from 'react';
import { EXAMPLES, DEFAULT_EXAMPLE } from '../dsl/examples';

export default function TextEditor({ text, onTextChange, onGenerate }) {
  const [showHelp, setShowHelp] = useState(false);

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

      <textarea
        className="editor-textarea"
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder={DEFAULT_EXAMPLE}
        spellCheck={false}
      />

      <button className="btn btn-generate" onClick={onGenerate}>
        Generate BPMN Diagram
      </button>
    </div>
  );
}