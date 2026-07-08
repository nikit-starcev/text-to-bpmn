import React, { useState, useCallback, useRef, useEffect } from 'react';
import BpmnModeler from './components/BpmnModeler';
import TextEditor from './components/TextEditor';
import Toolbar from './components/Toolbar';
import { parse, applyAutoLayout } from './dsl/parser';
import { generateBpmnXml } from './utils/bpmnXml';
import { generateDrawio } from './utils/drawioXml';
import { DEFAULT_EXAMPLE } from './dsl/examples';
import './App.css';

export default function App() {
  const [dslText, setDslText] = useState(DEFAULT_EXAMPLE);
  const [bpmnXml, setBpmnXml] = useState(null);
  const [errors, setErrors] = useState([]);
  const [lastGeneratedXml, setLastGeneratedXml] = useState(null);
  const [orthogonal, setOrthogonal] = useState(true);
  const [numbering, setNumbering] = useState(false);
  const [autoLoaded, setAutoLoaded] = useState(false);
  const modelerRef = useRef(null);
  const prevOptsRef = useRef({ orthogonal, numbering });

  const doGenerate = useCallback((text) => {
    const parsed = parse(text);

    if (parsed.errors.length > 0) {
      setErrors(parsed.errors);
    } else {
      setErrors([]);
    }

    const laidOut = applyAutoLayout(parsed);
    const { xml, errors: genErrors } = generateBpmnXml(laidOut, { orthogonal, numbering });

    if (genErrors.length > 0) {
      setErrors(prev => [...prev, ...genErrors]);
    }

    setLastGeneratedXml(xml);
    setBpmnXml(xml);
  }, [orthogonal, numbering]);

  const handleGenerate = useCallback(() => {
    doGenerate(dslText);
  }, [dslText, doGenerate]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const loadPath = params.get('load');
    if (loadPath && !autoLoaded) {
      setAutoLoaded(true);
      fetch(`/api/load?path=${encodeURIComponent(loadPath)}`)
        .then(r => {
          if (!r.ok) throw new Error(r.statusText);
          return r.text();
        })
        .then(text => {
          setDslText(text);
          doGenerate(text);
        })
        .catch(err => {
          setErrors([`Failed to auto-load "${loadPath}": ${err.message}`]);
        });
    }
  }, [autoLoaded, doGenerate]);

  useEffect(() => {
    const prev = prevOptsRef.current;
    if ((prev.orthogonal !== orthogonal || prev.numbering !== numbering) && bpmnXml) {
      prevOptsRef.current = { orthogonal, numbering };
      handleGenerate();
    }
  }, [orthogonal, numbering, bpmnXml, handleGenerate]);

  const handleExportXml = useCallback(async () => {
    if (modelerRef.current) {
      try {
        const xml = await modelerRef.current.saveXml();
        downloadFile(xml, 'diagram.bpmn', 'application/xml');
      } catch (e) {
        if (lastGeneratedXml) {
          downloadFile(lastGeneratedXml, 'diagram.bpmn', 'application/xml');
        }
      }
    } else if (lastGeneratedXml) {
      downloadFile(lastGeneratedXml, 'diagram.bpmn', 'application/xml');
    }
  }, [lastGeneratedXml]);

  const handleExportSvg = useCallback(async () => {
    if (modelerRef.current) {
      try {
        const svg = await modelerRef.current.saveSvg();
        downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'diagram.svg');
      } catch (e) {
        if (lastGeneratedXml) {
          downloadFile(lastGeneratedXml, 'diagram.bpmn', 'application/xml');
        }
      }
    }
  }, [lastGeneratedXml]);

  const handleCopyXml = useCallback(async () => {
    let xml = null;
    if (modelerRef.current) {
      try {
        xml = await modelerRef.current.saveXml();
      } catch (e) {
        xml = lastGeneratedXml;
      }
    } else {
      xml = lastGeneratedXml;
    }
    if (xml) {
      navigator.clipboard.writeText(xml);
    }
  }, [lastGeneratedXml]);

  const handleExportDrawio = useCallback(() => {
    const parsed = parse(dslText);
    const laidOut = applyAutoLayout(parsed);
    const drawio = generateDrawio(laidOut, { numbering });
    downloadFile(drawio, 'diagram.drawio', 'application/xml');
  }, [dslText, numbering]);

  const handleReset = useCallback(() => {
    setDslText(DEFAULT_EXAMPLE);
    setBpmnXml(null);
    setErrors([]);
    setLastGeneratedXml(null);
  }, []);

  const handleFileLoaded = useCallback((content) => {
    setDslText(content);
    setBpmnXml(null);
    setErrors([]);
    setLastGeneratedXml(null);
  }, []);

  return (
    <div className="app">
      <Toolbar
        onExportXml={handleExportXml}
        onExportSvg={handleExportSvg}
        onExportDrawio={handleExportDrawio}
        onReset={handleReset}
        onCopyXml={handleCopyXml}
        onFileLoaded={handleFileLoaded}
        orthogonal={orthogonal}
        onToggleOrthogonal={() => setOrthogonal(o => !o)}
        numbering={numbering}
        onToggleNumbering={() => setNumbering(n => !n)}
        parserErrors={errors}
      />
      <div className="main-content">
        <div className="left-panel">
          <TextEditor
            text={dslText}
            onTextChange={setDslText}
            onGenerate={handleGenerate}
          />
          {errors.length > 0 && (
            <div className="errors-panel">
              <h4>Errors</h4>
              <ul>
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="right-panel">
          {bpmnXml ? (
            <BpmnModeler key={bpmnXml.substring(0, 100)} ref={modelerRef} xml={bpmnXml} />
          ) : (
            <div className="empty-state">
              <div className="empty-icon">&#x2699;</div>
              <h2>BPMN Diagram Generator</h2>
              <p>Edit your DSL description in the left panel and click <strong>Generate BPMN Diagram</strong></p>
              <p className="hint">All elements can be repositioned interactively after generation</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(blob, filename);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}