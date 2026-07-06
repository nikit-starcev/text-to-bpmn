/**
 * BPMN 2.0 XML Generator
 */
const NS = {
  bpmn: 'http://www.omg.org/spec/BPMN/20100524/MODEL',
  bpmndi: 'http://www.omg.org/spec/BPMN/20100524/DI',
  dc: 'http://www.omg.org/spec/DD/20100524/DC',
  di: 'http://www.omg.org/spec/DD/20100524/DI',
  xsi: 'http://www.w3.org/2001/XMLSchema-instance',
};

function tag(name, attrs = {}, body = '', ns = null) {
  const nsPrefix = ns ? `${ns}:` : '';
  let attrStr = '';
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined && v !== '') {
      attrStr += ` ${k}="${escapeXml(String(v))}"`;
    }
  }
  if (body) return `<${nsPrefix}${name}${attrStr}>${body}</${nsPrefix}${name}>`;
  return `<${nsPrefix}${name}${attrStr} />`;
}

function escapeXml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const DIMS = {
  startEvent: [36, 36], endEvent: [36, 36],
  intermediateCatchEvent: [36, 36], intermediateThrowEvent: [36, 36],
  boundaryEvent: [36, 36],
  task: [100, 80], userTask: [100, 80], serviceTask: [100, 80],
  sendTask: [100, 80], receiveTask: [100, 80],
  scriptTask: [100, 80], manualTask: [100, 80], businessRuleTask: [100, 80],
  subProcess: [300, 200], callActivity: [100, 80],
  exclusiveGateway: [50, 50], inclusiveGateway: [50, 50], parallelGateway: [50, 50],
  eventBasedGateway: [50, 50], complexGateway: [50, 50],
  dataObjectReference: [36, 50], dataStoreReference: [50, 50],
  textAnnotation: [100, 30], group: [200, 100],
};

function getDims(type) { return DIMS[type] || [100, 80]; }

export function generateBpmnXml(parsed, options = {}) {
  const { orthogonal = false } = options;
  const errors = [];
  const allById = {};
  const positions = {};

  for (const el of parsed.elements) allById[el.id] = { ...el, type: el.type };
  for (const o of parsed.dataObjects) allById[o.id] = { ...o, type: 'dataObjectReference' };
  for (const o of parsed.dataStores) allById[o.id] = { ...o, type: 'dataStoreReference' };
  for (const o of parsed.textAnnotations) allById[o.id] = { ...o, type: 'textAnnotation' };

  for (const f of parsed.flows) {
    if (!allById[f.source]) errors.push(`Flow source "${f.source}" not found`);
    if (!allById[f.target]) errors.push(`Flow target "${f.target}" not found`);
  }
  for (const f of parsed.messageFlows) {
    if (!allById[f.source]) errors.push(`Message source "${f.source}" not found`);
    if (!allById[f.target]) errors.push(`Message target "${f.target}" not found`);
  }

  const semantic = [];
  const shapes = [];
  const edges = [];
  const processDefs = [];

  // --- HELPER: compute pool/lane boundaries ---
  const PADDING = 50;
  const HEADER = 30;
  const MIN_LANE_H = 80;

  for (const pool of parsed.pools) {
    // Per-lane y ranges
    const laneRanges = pool.lanes.map(lane => {
      let top = Infinity, bot = -Infinity;
      for (const el of lane.elements) {
        const [, h] = getDims(el.type);
        const ey = el.y != null ? el.y : 0;
        if (ey < top) top = ey;
        if (ey + h > bot) bot = ey + h;
      }
      if (!isFinite(top)) { top = (pool.y || 100) + HEADER; bot = top + MIN_LANE_H; }
      return { top, bot };
    });

    // Reposition lanes vertically without overlap
    let currentY = (pool.y != null ? pool.y : (laneRanges[0]?.top || 100) - PADDING) + HEADER;
    for (let i = 0; i < laneRanges.length; i++) {
      if (i > 0) {
        const prevBot = currentY;
        const thisTop = laneRanges[i].top;
        if (thisTop < prevBot) currentY = prevBot;
        else currentY = thisTop;
      } else {
        if (laneRanges[i].top < currentY) currentY = laneRanges[i].top;
      }
      laneRanges[i].laneY = currentY;
      currentY += Math.max(laneRanges[i].bot - laneRanges[i].top, MIN_LANE_H) + PADDING / 2;
    }

    const py = (pool.y != null ? pool.y : (laneRanges[0]?.laneY || 80) - HEADER);
    const ph = currentY - py + PADDING / 2;

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    for (const lane of pool.lanes) {
      for (const el of lane.elements) {
        const [w, h] = getDims(el.type);
        const ex = el.x != null ? el.x : 0;
        const ey = el.y != null ? el.y : 0;
        if (ex < minX) minX = ex;
        if (ey < minY) minY = ey;
        if (ex + w > maxX) maxX = ex + w;
        if (ey + h > maxY) maxY = ey + h;
      }
    }
    if (!isFinite(minX)) { minX = pool.x || 60; maxX = minX + 600; minY = py; maxY = py + 200; }

    const px = (pool.x != null ? pool.x : minX - PADDING);
    pool._computedX = px;
    pool._computedY = py;
    pool._computedW = Math.max(maxX - px + PADDING, 400);
    pool._computedH = ph;
    pool._laneRanges = laneRanges;
  }

  // --- POOLS, LANES, ELEMENTS ---
  for (const pool of parsed.pools) {
    const px = pool._computedX, py = pool._computedY, pw = pool._computedW, ph = pool._computedH;

    // Participant shape
    shapes.push(tag('BPMNShape', { id: pool.id + '_di', bpmnElement: pool.id, isHorizontal: true, isExpanded: true },
      tag('Bounds', { x: px, y: py, width: pw, height: ph }, '', 'dc'), 'bpmndi'));

    // Lanes
    const laneXmls = pool.lanes.map((lane, i) => {
      const range = pool._laneRanges[i];
      const ly = range.laneY;
      const lh = pool._laneRanges[i + 1]
        ? pool._laneRanges[i + 1].laneY - ly - Math.floor(PADDING / 2)
        : (py + ph - ly - Math.floor(PADDING / 2));

      // Store lane position for element reference
      const flowNodeRefs = lane.elements.map(el =>
        tag('flowNodeRef', {}, '  ' + el.id + '\n', 'bpmn')
      ).join('');

      shapes.push(tag('BPMNShape', { id: lane.id + '_di', bpmnElement: lane.id, isHorizontal: true },
        tag('Bounds', { x: px, y: ly, width: pw, height: lh }, '', 'dc'), 'bpmndi'));

      return tag('lane', { id: lane.id, name: lane.label }, flowNodeRefs, 'bpmn');
    });

    pool._lanesXml = laneXmls;

    // Pool elements
    const poolSemantic = [];
    const poolElementIds = new Set();
    for (const lane of pool.lanes) {
      for (const el of lane.elements) {
        poolElementIds.add(el.id);
        const attrs = { id: el.id };
        if (el.label) attrs.name = el.label;
        if (el.type === 'boundaryEvent' && el.attachedTo) attrs.attachedToRef = el.attachedTo;
        poolSemantic.push(tag(el.type, attrs, '', 'bpmn'));

        const [w, h] = getDims(el.type);
        const ex = el.x != null ? el.x : px + 80;
        const ey = el.y != null ? el.y : py + 60;
        positions[el.id] = { x: ex, y: ey, w, h };

        shapes.push(tag('BPMNShape', { id: el.id + '_di', bpmnElement: el.id, isHorizontal: true },
          tag('Bounds', { x: ex, y: ey, width: w, height: h }, '', 'dc'), 'bpmndi'));
      }
    }

    // Internal flows
    for (const f of parsed.flows) {
      if (poolElementIds.has(f.source) && poolElementIds.has(f.target)) {
        const attrs = { id: f.id, sourceRef: f.source, targetRef: f.target };
        if (f.condition) attrs.name = f.condition;
        poolSemantic.push(tag('sequenceFlow', attrs, '', 'bpmn'));
        edges.push(makeEdge(f.id, f.source, f.target, positions, orthogonal));
      }
    }

    processDefs.push(tag('process', { id: pool.id + '_process', isExecutable: false },
      laneXmls.join('\n') + '\n' + poolSemantic.join('\n'), 'bpmn'));
  }

  // --- COLLABORATION ---
  let planeRef = '';
  if (parsed.pools.length > 0) {
    const participants = parsed.pools.map(p =>
      tag('participant', { id: p.id, name: p.label, processRef: p.id + '_process' }, '', 'bpmn'));

    const msgFlowXmls = [];
    for (const f of parsed.messageFlows) {
      const attrs = { id: f.id, sourceRef: f.source, targetRef: f.target };
      if (f.label) attrs.name = f.label;
      msgFlowXmls.push(tag('messageFlow', attrs, '', 'bpmn'));
      edges.push(makeEdge(f.id, f.source, f.target, positions, orthogonal));
    }

    const crossPool = parsed.flows.filter(f => {
      const a = allById[f.source], b = allById[f.target];
      return a && b && a.poolId && b.poolId && a.poolId !== b.poolId;
    });
    for (const f of crossPool) {
      const attrs = { id: f.id, sourceRef: f.source, targetRef: f.target };
      if (f.condition) attrs.name = f.condition;
      msgFlowXmls.push(tag('sequenceFlow', attrs, '', 'bpmn'));
      edges.push(makeEdge(f.id, f.source, f.target, positions, orthogonal));
    }

    planeRef = 'Collaboration_1';
    semantic.unshift(tag('collaboration', { id: planeRef },
      participants.join('\n') + '\n' + msgFlowXmls.join('\n'), 'bpmn'));
  } else {
    planeRef = 'Process_Standalone';
  }

  // --- STANDALONE ELEMENTS ---
  const standalone = [];
  for (const o of parsed.dataObjects) {
    standalone.push(tag('dataObjectReference', { id: o.id, name: o.label, dataObjectRef: o.id }, '', 'bpmn'));
    const ex = o.x != null ? o.x : 100 + parsed.dataObjects.indexOf(o) * 180;
    const ey = o.y != null ? o.y : 500;
    positions[o.id] = { x: ex, y: ey, w: 36, h: 50 };
    shapes.push(tag('BPMNShape', { id: o.id + '_di', bpmnElement: o.id, isHorizontal: true },
      tag('Bounds', { x: ex, y: ey, width: 36, height: 50 }, '', 'dc'), 'bpmndi'));
  }
  for (const o of parsed.dataStores) {
    standalone.push(tag('dataStoreReference', { id: o.id, name: o.label }, '', 'bpmn'));
    const ex = o.x != null ? o.x : 100 + parsed.dataStores.indexOf(o) * 180;
    const ey = o.y != null ? o.y : 600;
    positions[o.id] = { x: ex, y: ey, w: 50, h: 50 };
    shapes.push(tag('BPMNShape', { id: o.id + '_di', bpmnElement: o.id },
      tag('Bounds', { x: ex, y: ey, width: 50, height: 50 }, '', 'dc'), 'bpmndi'));
  }
  for (const o of parsed.textAnnotations) {
    standalone.push(tag('textAnnotation', { id: o.id }, tag('text', {}, escapeXml(o.text), 'bpmn'), 'bpmn'));
    const ex = o.x != null ? o.x : 100 + parsed.textAnnotations.indexOf(o) * 200;
    const ey = o.y != null ? o.y : 700;
    positions[o.id] = { x: ex, y: ey, w: 100, h: 30 };
    shapes.push(tag('BPMNShape', { id: o.id + '_di', bpmnElement: o.id },
      tag('Bounds', { x: ex, y: ey, width: 100, height: 30 }, '', 'dc'), 'bpmndi'));
    if (o.associatedWith) {
      const assocId = o.id + '_assoc';
      standalone.push(tag('association', { id: assocId, sourceRef: o.id, targetRef: o.associatedWith }, '', 'bpmn'));
      edges.push(makeEdge(assocId, o.id, o.associatedWith, positions, orthogonal));
    }
  }
  // Standalone flows
  for (const f of parsed.flows) {
    const a = allById[f.source], b = allById[f.target];
    if (a && b && !a.poolId && !b.poolId) {
      const attrs = { id: f.id, sourceRef: f.source, targetRef: f.target };
      if (f.condition) attrs.name = f.condition;
      standalone.push(tag('sequenceFlow', attrs, '', 'bpmn'));
      edges.push(makeEdge(f.id, f.source, f.target, positions, orthogonal));
    }
  }
  if (standalone.length > 0) {
    if (!planeRef || planeRef === 'Process_Standalone') {
      processDefs.push(tag('process', { id: 'Process_Standalone', isExecutable: false }, standalone.join('\n'), 'bpmn'));
      if (!planeRef) planeRef = 'Process_Standalone';
    }
  }

  // --- DIAGRAM ---
  const plane = tag('BPMNPlane', { bpmnElement: planeRef },
    shapes.join('\n') + '\n' + edges.join('\n'), 'bpmndi');

  const diagram = tag('BPMNDiagram', { id: 'BPMNDiagram_1' }, plane, 'bpmndi');

  const inner = semantic.join('\n') + '\n' + processDefs.join('\n') + '\n' + diagram;

  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    tag('definitions', {
      'xmlns:xsi': NS.xsi, 'xmlns:bpmn': NS.bpmn, 'xmlns:bpmndi': NS.bpmndi,
      'xmlns:dc': NS.dc, 'xmlns:di': NS.di,
      id: 'Definitions_1', targetNamespace: 'http://bpmn.io/schema/bpmn',
      exporter: 'BPMN Generator', exporterVersion: '1.0',
    }, inner, 'bpmn');

  return { xml, errors };
}

function makeEdge(edgeId, srcId, tgtId, positions, orthogonal) {
  const src = positions[srcId];
  const tgt = positions[tgtId];
  if (!src || !tgt) {
    return tag('BPMNEdge', { id: edgeId + '_di', bpmnElement: edgeId },
      tag('waypoint', { x: 0, y: 0 }, '', 'di') + '\n' + tag('waypoint', { x: 100, y: 100 }, '', 'di'), 'bpmndi');
  }

  const srcCx = src.x + src.w / 2;
  const srcCy = src.y + src.h / 2;
  const tgtCx = tgt.x + tgt.w / 2;
  const tgtCy = tgt.y + tgt.h / 2;

  let waypoints = [];

  if (!orthogonal) {
    // Straight routing (2 waypoints)
    let x1, y1, x2, y2;
    if (tgtCx > srcCx + src.w / 2) {
      x1 = src.x + src.w; y1 = srcCy;
      x2 = tgt.x; y2 = tgtCy;
    } else if (tgtCx < srcCx - src.w / 2) {
      x1 = src.x; y1 = srcCy;
      x2 = tgt.x + tgt.w; y2 = tgtCy;
    } else if (tgtCy > srcCy) {
      x1 = srcCx; y1 = src.y + src.h;
      x2 = tgtCx; y2 = tgt.y;
    } else {
      x1 = srcCx; y1 = src.y;
      x2 = tgtCx; y2 = tgt.y + tgt.h;
    }
    waypoints = [[x1, y1], [x2, y2]];

  } else {
    // Orthogonal routing (90° bends, 3-4 waypoints)
    const srcRight = src.x + src.w;
    const srcBottom = src.y + src.h;
    const tgtRight = tgt.x + tgt.w;
    const tgtBottom = tgt.y + tgt.h;

    const yOverlap = src.y < tgtBottom && srcBottom > tgt.y;

    if (tgt.x > srcRight && yOverlap) {
      // Target directly to the right, same row → straight horizontal
      const y = Math.max(src.y, tgt.y) + Math.min(src.h, tgt.h) / 2;
      waypoints = [[srcRight, Math.round(y)], [tgt.x, Math.round(y)]];
    } else if (tgtRight < src.x && yOverlap) {
      // Target directly to the left, same row → straight horizontal
      const y = Math.max(src.y, tgt.y) + Math.min(src.h, tgt.h) / 2;
      waypoints = [[src.x, Math.round(y)], [tgtRight, Math.round(y)]];
    } else if (tgt.y > srcBottom && src.x < tgtRight && srcRight > tgt.x) {
      // Target directly below, same column → straight vertical
      const x = Math.max(src.x, tgt.x) + Math.min(src.w, tgt.w) / 2;
      waypoints = [[Math.round(x), srcBottom], [Math.round(x), tgt.y]];
    } else if (tgtBottom < src.y && src.x < tgtRight && srcRight > tgt.x) {
      // Target directly above, same column → straight vertical
      const x = Math.max(src.x, tgt.x) + Math.min(src.w, tgt.w) / 2;
      waypoints = [[Math.round(x), src.y], [Math.round(x), tgtBottom]];
    } else if (tgt.x >= srcRight) {
      // Target to the right, different row → exit right, go to gap middle, turn, enter left
      const exitY = Math.round(srcCy);
      const enterY = Math.round(tgtCy);
      const gapMid = Math.round((srcRight + tgt.x) / 2);
      waypoints = [[srcRight, exitY], [gapMid, exitY], [gapMid, enterY], [tgt.x, enterY]];
    } else if (tgtRight <= src.x) {
      // Target to the left, different row → exit left, go to gap middle, turn, enter right
      const exitY = Math.round(srcCy);
      const enterY = Math.round(tgtCy);
      const gapMid = Math.round((src.x + tgtRight) / 2);
      waypoints = [[src.x, exitY], [gapMid, exitY], [gapMid, enterY], [tgtRight, enterY]];
    } else if (tgt.y >= srcBottom) {
      // Target below, different column → exit bottom, go to gap middle, turn, enter top
      const exitX = Math.round(srcCx);
      const enterX = Math.round(tgtCx);
      const gapMid = Math.round((srcBottom + tgt.y) / 2);
      waypoints = [[exitX, srcBottom], [exitX, gapMid], [enterX, gapMid], [enterX, tgt.y]];
    } else {
      // Target above, different column → exit top, go to gap middle, turn, enter bottom
      const exitX = Math.round(srcCx);
      const enterX = Math.round(tgtCx);
      const gapMid = Math.round((src.y + tgtBottom) / 2);
      waypoints = [[exitX, src.y], [exitX, gapMid], [enterX, gapMid], [enterX, tgtBottom]];
    }
  }

  const wpXml = waypoints.map(([x, y]) =>
    tag('waypoint', { x, y }, '', 'di')
  ).join('\n');

  return tag('BPMNEdge', { id: edgeId + '_di', bpmnElement: edgeId }, wpXml, 'bpmndi');
}