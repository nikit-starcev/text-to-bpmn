import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import Modeler from 'bpmn-js/lib/Modeler';

const BpmnModeler = forwardRef(function BpmnModeler({ xml }, ref) {
  const containerRef = useRef(null);
  const modelerRef = useRef(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);

  useImperativeHandle(ref, () => ({
    async saveXml() {
      if (!modelerRef.current) throw new Error('Modeler not ready');
      const result = await modelerRef.current.saveXML({ format: true });
      return result.xml;
    },
    async saveSvg() {
      if (!modelerRef.current) throw new Error('Modeler not ready');
      const result = await modelerRef.current.saveSVG();
      return result.svg;
    },
  }), []);

  useEffect(() => {
    const modeler = new Modeler({
      container: containerRef.current,
      keyboard: { bindTo: document },
    });

    modelerRef.current = modeler;
    setReady(true);

    return () => {
      modeler.destroy();
      modelerRef.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    if (!ready || !modelerRef.current || !xml) return;

    setError(null);

    modelerRef.current.importXML(xml)
      .then(({ warnings }) => {
        if (warnings.length) {
          console.warn('Import warnings:', warnings);
        }
        const canvas = modelerRef.current.get('canvas');
        canvas.zoom('fit-viewport', 'auto');
      })
      .catch((err) => {
        console.error('Import error:', err);
        setError('Failed to render diagram: ' + (err.message || 'Unknown error'));
      });
  }, [xml, ready]);

  return (
    <div className="bpmn-modeler">
      {error && <div className="modeler-error">{error}</div>}
      <div ref={containerRef} className="modeler-container" />
    </div>
  );
});

export default BpmnModeler;