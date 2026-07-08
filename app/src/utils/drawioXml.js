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

const STYLES = {
  startEvent: 'ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;strokeWidth=2;',
  endEvent: 'ellipse;whiteSpace=wrap;html=1;fillColor=#000000;strokeColor=#000000;fontColor=#FFFFFF;strokeWidth=3;',
  intermediateCatchEvent: 'ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;dashed=1;strokeWidth=2;',
  intermediateThrowEvent: 'ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;strokeWidth=2;',
  boundaryEvent: 'ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;dashed=1;strokeWidth=2;',
  task: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;arcSize=10;',
  userTask: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#DAE8FC;strokeColor=#6C8EBF;arcSize=10;',
  serviceTask: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFF2CC;strokeColor=#D6B656;arcSize=10;',
  sendTask: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#D5E8D4;strokeColor=#82B366;arcSize=10;',
  receiveTask: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#E1D5E7;strokeColor=#9673A6;arcSize=10;',
  scriptTask: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#F8CECC;strokeColor=#B85450;arcSize=10;',
  manualTask: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#F5F5F5;strokeColor=#666666;arcSize=10;',
  businessRuleTask: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#E3F2FD;strokeColor=#1E88E5;arcSize=10;',
  subProcess: 'whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;arcSize=10;',
  callActivity: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;dashed=1;arcSize=10;',
  exclusiveGateway: 'rhombus;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;strokeWidth=2;',
  inclusiveGateway: 'rhombus;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;strokeWidth=2;',
  parallelGateway: 'rhombus;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;strokeWidth=2;',
  eventBasedGateway: 'rhombus;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;strokeWidth=2;',
  complexGateway: 'rhombus;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;strokeWidth=2;',
  dataObjectReference: 'shape=note;whiteSpace=wrap;html=1;fillColor=#FFF2CC;strokeColor=#D6B656;',
  dataStoreReference: 'shape=cylinder3;whiteSpace=wrap;html=1;fillColor=#DAE8FC;strokeColor=#6C8EBF;',
  textAnnotation: 'shape=note;whiteSpace=wrap;html=1;fillColor=#FFF2CC;strokeColor=#D6B656;align=left;',
  group: 'group;whiteSpace=wrap;html=1;fillColor=none;strokeColor=#000000;dashed=1;',
};

function xmlEscape(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

let cellIdCounter = 1;
function nextCellId() { return cellIdCounter++; }

export function generateDrawio(parsed, options = {}) {
  const { numbering = false } = options;
  cellIdCounter = 2;
  const cells = [];
  const posMap = {};
  let elementNumber = 0;

  const PADDING = 50;
  const HEADER = 30;
  const MIN_LANE_H = 100;

  cells.push('<mxCell id="0" />');
  cells.push('<mxCell id="1" parent="0" />');

  for (const pool of parsed.pools) {
    const laneRanges = pool.lanes.map(lane => {
      let top = Infinity, bot = -Infinity;
      for (const el of lane.elements) {
        const [, h] = getDims(el.type);
        const ey = el.y != null ? el.y : 0;
        if (ey < top) top = ey;
        if (ey + h > bot) bot = ey + h;
      }
      if (!isFinite(top)) { top = (pool.y || 100) + HEADER; bot = top + MIN_LANE_H; }
      if (bot - top < MIN_LANE_H) bot = top + MIN_LANE_H;
      return { top, bot };
    });

    let currentY = (pool.y != null ? pool.y : (laneRanges[0]?.top || 100) - PADDING) + HEADER;
    for (let i = 0; i < laneRanges.length; i++) {
      if (i > 0) currentY = Math.max(laneRanges[i].top, currentY);
      else currentY = Math.min(laneRanges[i].top, currentY);
      laneRanges[i].laneY = currentY;
      currentY += Math.max(laneRanges[i].bot - laneRanges[i].top, MIN_LANE_H) + PADDING;
    }

    const py = (pool.y != null ? pool.y : (laneRanges[0]?.laneY || 80) - HEADER);
    const ph = currentY - py;

    let minX = Infinity, maxX = -Infinity;
    for (const lane of pool.lanes) {
      for (const el of lane.elements) {
        const [w] = getDims(el.type);
        const ex = el.x != null ? el.x : 0;
        if (ex < minX) minX = ex;
        if (ex + w > maxX) maxX = ex + w;
      }
    }
    if (!isFinite(minX)) { minX = pool.x || 60; maxX = minX + 600; }

    const px = (pool.x != null ? pool.x : minX - PADDING);
    const pw = Math.max(maxX - px + PADDING, 400);

    const poolName = numbering ? `${++elementNumber}. ${pool.label}` : pool.label;
    const poolId = nextCellId();
    cells.push(`<mxCell id="${poolId}" value="${xmlEscape(poolName)}" style="swimlane;whiteSpace=wrap;html=1;startSize=30;horizontal=1;fillColor=#E8F8E8;strokeColor=#82B366;container=1;collapsible=1;childLayout=stackLayout;horizontalStack=0;resizeParent=1;resizeLast=0;" vertex="1" parent="1">`);
    cells.push(`<mxGeometry x="${px}" y="${py}" width="${pw}" height="${ph}" as="geometry" />`);
    cells.push('</mxCell>');

    for (let i = 0; i < pool.lanes.length; i++) {
      const lane = pool.lanes[i];
      const range = laneRanges[i];
      const ly = range.laneY;
      const lh = laneRanges[i + 1] ? laneRanges[i + 1].laneY - ly : (py + ph - ly);

      const laneId = nextCellId();
      cells.push(`<mxCell id="${laneId}" value="${xmlEscape(lane.label)}" style="swimlane;whiteSpace=wrap;html=1;startSize=20;horizontal=1;fillColor=#FFFFFF;strokeColor=#82B366;container=1;collapsible=1;childLayout=stackLayout;horizontalStack=0;resizeParent=1;resizeLast=0;" vertex="1" parent="${poolId}">`);
      cells.push(`<mxGeometry x="0" y="${ly - py}" width="${pw}" height="${lh}" as="geometry" />`);
      cells.push('</mxCell>');

      for (const el of lane.elements) {
        const [w, h] = getDims(el.type);
        const ex = el.x != null ? el.x : px + 80;
        const ey = el.y != null ? el.y : py + 60;
        const elName = numbering ? `${++elementNumber}. ${el.label}` : el.label;
        const style = STYLES[el.type] || 'rounded=1;whiteSpace=wrap;html=1;';
        const elId = nextCellId();
        cells.push(`<mxCell id="${elId}" value="${xmlEscape(elName)}" style="${style}" vertex="1" parent="${laneId}">`);
        cells.push(`<mxGeometry x="${ex - px}" y="${ey - ly}" width="${w}" height="${h}" as="geometry" />`);
        cells.push('</mxCell>');
        posMap[el.id] = { x: ex, y: ey, w, h };
      }
    }
  }

  const allById = {};
  for (const el of parsed.elements) allById[el.id] = el;
  for (const o of parsed.dataObjects) allById[o.id] = o;
  for (const o of parsed.dataStores) allById[o.id] = o;
  for (const o of parsed.textAnnotations) allById[o.id] = o;

  for (const f of parsed.flows) {
    const label = f.condition ? xmlEscape(f.condition) : '';
    cells.push(`<mxCell id="${nextCellId()}" value="${label}" style="edgeStyle=orthogonalEdgeStyle;endArrow=classic;html=1;rounded=0;fontSize=11;" edge="1" parent="1">`);
    cells.push(`<mxGeometry width="50" height="50" relative="1" as="geometry">`);
    cells.push(`<mxPoint x="${(posMap[f.source]?.x || 0) + (posMap[f.source]?.w || 100)}" y="${(posMap[f.source]?.y || 0) + (posMap[f.source]?.h || 80) / 2}" as="sourcePoint" />`);
    cells.push(`<mxPoint x="${posMap[f.target]?.x || 0}" y="${(posMap[f.target]?.y || 0) + (posMap[f.target]?.h || 80) / 2}" as="targetPoint" />`);
    cells.push('</mxGeometry>');
    cells.push('</mxCell>');
  }

  for (const f of parsed.messageFlows) {
    const label = f.label ? xmlEscape(f.label) : '';
    cells.push(`<mxCell id="${nextCellId()}" value="${label}" style="edgeStyle=orthogonalEdgeStyle;endArrow=open;dashed=1;html=1;rounded=0;fontSize=11;dashPattern=8;strokeColor=#001EBC;" edge="1" parent="1">`);
    cells.push(`<mxGeometry width="50" height="50" relative="1" as="geometry">`);
    cells.push(`<mxPoint x="${(posMap[f.source]?.x || 0) + (posMap[f.source]?.w || 100)}" y="${(posMap[f.source]?.y || 0) + (posMap[f.source]?.h || 80) / 2}" as="sourcePoint" />`);
    cells.push(`<mxPoint x="${posMap[f.target]?.x || 0}" y="${(posMap[f.target]?.y || 0) + (posMap[f.target]?.h || 80) / 2}" as="targetPoint" />`);
    cells.push('</mxGeometry>');
    cells.push('</mxCell>');
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<mxfile host="text-to-bpmn" modified="${new Date().toISOString()}">
  <diagram id="diagram-1" name="BPMN Diagram">
    <mxGraphModel dx="0" dy="0" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="827" pageHeight="1169" math="0" shadow="0">
      <root>
${cells.join('\n')}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

  return xml;
}