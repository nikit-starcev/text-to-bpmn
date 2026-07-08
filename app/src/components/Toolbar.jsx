import React, { useState, useRef } from 'react';
import { loadFromPath, loadFromFile } from '../utils/api';

export default function Toolbar({ onExportXml, onExportSvg, onExportDrawio, onReset, onCopyXml, orthogonal, onToggleOrthogonal, numbering, onToggleNumbering, onFileLoaded, parserErrors }) {
  const [copied, setCopied] = useState(false);
  const [showFileDialog, setShowFileDialog] = useState(false);
  const [filePath, setFilePath] = useState('');
  const [loadError, setLoadError] = useState('');
  const fileInputRef = useRef(null);

  const handleCopyXml = () => {
    if (onCopyXml) {
      onCopyXml();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleLoadPath = async () => {
    if (!filePath.trim()) return;
    setLoadError('');
    try {
      const content = await loadFromPath(filePath.trim());
      onFileLoaded(content);
      setShowFileDialog(false);
      setFilePath('');
    } catch (e) {
      setLoadError(e.message);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const content = await loadFromFile(file);
      onFileLoaded(content);
    } catch (e) {
      setLoadError(e.message);
    }
    e.target.value = '';
  };

  return (
    <>
      <div className={`toolbar ${parserErrors && parserErrors.length > 0 ? 'has-errors' : ''}`}>
        <div className="toolbar-left">
          <span className="toolbar-title">BPMN Diagram Generator</span>
        </div>
        <div className="toolbar-right">
          {parserErrors && parserErrors.length > 0 && (
            <span className="toolbar-error-badge" title={parserErrors.join('\n')}>
              {parserErrors.length} error{parserErrors.length > 1 ? 's' : ''}
            </span>
          )}
          <label className="ortho-toggle" title="Element numbering">
            <input type="checkbox" checked={numbering} onChange={onToggleNumbering} />
            <span>Num</span>
          </label>
          <label className="ortho-toggle" title="90-degree orthogonal edge routing">
            <input type="checkbox" checked={orthogonal} onChange={onToggleOrthogonal} />
            <span>Ortho</span>
          </label>
          <button className="btn btn-toolbar" onClick={() => setShowFileDialog(true)}>
            Load File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".bpmn,.dsl,.txt,.md"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
          <button className="btn btn-toolbar" onClick={() => fileInputRef.current?.click()}>
            Browse...
          </button>
          <button className="btn btn-toolbar" onClick={onExportXml}>
            Export XML
          </button>
          <button className="btn btn-toolbar" onClick={onExportSvg}>
            Export SVG
          </button>
          <button className="btn btn-toolbar" onClick={onExportDrawio}>
            Export .drawio
          </button>
          <button className="btn btn-toolbar" onClick={handleCopyXml}>
            {copied ? 'Copied!' : 'Copy XML'}
          </button>
          <button className="btn btn-toolbar btn-reset" onClick={onReset}>
            Reset
          </button>
        </div>
      </div>

      {showFileDialog && (
        <div className="file-dialog-overlay" onClick={() => setShowFileDialog(false)}>
          <div className="file-dialog" onClick={e => e.stopPropagation()}>
            <h4>Load DSL from file path</h4>
            <p className="file-dialog-hint">Absolute or relative path to a .bpmn, .dsl, or .txt file</p>
            <div className="file-dialog-row">
              <input
                type="text"
                className="file-dialog-input"
                placeholder="/home/user/my_process.bpmn"
                value={filePath}
                onChange={e => setFilePath(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLoadPath()}
                autoFocus
              />
              <button className="btn btn-generate" onClick={handleLoadPath}>Load</button>
            </div>
            {loadError && <p className="file-dialog-error">{loadError}</p>}
            <div className="file-dialog-actions">
              <span>or</span>
              <button className="btn btn-toolbar" onClick={() => { fileInputRef.current?.click(); setShowFileDialog(false); }}>
                Browse local file...
              </button>
              <button className="btn btn-toolbar" onClick={() => setShowFileDialog(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}