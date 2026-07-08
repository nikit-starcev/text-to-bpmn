/**
 * BPMN DSL Parser
 * Parses a Mermaid-like text description into an intermediate representation.
 *
 * DSL Format:
 *   BPMN
 *     pool "Name" as poolId (x, y)
 *       lane "Name" as laneId
 *         elementType "Label" as elementId (x, y)
 *         ...
 *     flow sourceId -> targetId: "condition"
 *     message sourceId --> targetId: "label"
 *     dataObject "Label" as id (x, y)
 *     textAnnotation "Text" as id (x, y) associatedWith targetId
 *
 * Supported element types:
 *   startEvent, endEvent, intermediateCatchEvent, intermediateThrowEvent
 *   task, userTask, serviceTask, sendTask, receiveTask, scriptTask, manualTask, businessRuleTask
 *   exclusiveGateway, inclusiveGateway, parallelGateway, eventBasedGateway, complexGateway
 *   subProcess, callActivity
 *   boundaryEvent
 */

const ELEMENT_TYPES = new Set([
  'startEvent', 'endEvent',
  'intermediateCatchEvent', 'intermediateThrowEvent',
  'task', 'userTask', 'serviceTask', 'sendTask', 'receiveTask',
  'scriptTask', 'manualTask', 'businessRuleTask',
  'exclusiveGateway', 'inclusiveGateway', 'parallelGateway',
  'eventBasedGateway', 'complexGateway',
  'subProcess', 'callActivity',
  'boundaryEvent',
]);

const POOL_RE = /^\s*pool\s+"([^"]*)"(?:\s+as\s+(\w+))?(?:\s*\(\s*(\d+)\s*,\s*(\d+)\s*\))?\s*$/;
const LANE_RE = /^\s*lane\s+"([^"]*)"(?:\s+as\s+(\w+))?\s*$/;

const ELEMENT_RE = () => new RegExp(
  `^\\s*(${[...ELEMENT_TYPES].join('|')})\\s+"([^"]*)"` +
  `(?:\\s+as\\s+(\\w+))?` +
  `(?:\\s*\\(\\s*(-?\\d+)\\s*,\\s*(-?\\d+)\\s*\\))?\\s*$`
);

const FLOW_RE = /^\s*flow\s+(\w+)\s*->\s*(\w+)(?:\s*:\s*"([^"]*)")?\s*$/;
const MESSAGE_RE = /^\s*message\s+(\w+)\s*-->\s*(\w+)(?:\s*:\s*"([^"]*)")?\s*$/;
const DATA_OBJECT_RE = /^\s*dataObject\s+"([^"]*)"(?:\s+as\s+(\w+))?(?:\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\))?\s*$/;
const DATA_STORE_RE = /^\s*dataStore\s+"([^"]*)"(?:\s+as\s+(\w+))?(?:\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\))?\s*$/;
const TEXT_ANNOTATION_RE = /^\s*textAnnotation\s+"([^"]*)"(?:\s+as\s+(\w+))?(?:\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\))?\s*(?:associatedWith\s+(\w+))?\s*$/;
const GROUP_RE = /^\s*group\s+"([^"]*)"(?:\s+as\s+(\w+))?(?:\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\))?\s*$/;

const HEADER_RE = /^\s*BPMN\s*$/;
const NAME_RE = /^\s*name\s+"([^"]+)"\s*$/;

function autoId(prefix, counter) {
  return `${prefix}_${counter}`;
}

function getIndent(line) {
  const match = line.match(/^(\s*)/);
  return match ? match[0].length : 0;
}

export function parse(text) {
  const lines = text.split('\n');
  const result = {
    name: '',
    pools: [],
    lanes: [],
    elements: [],
    flows: [],
    messageFlows: [],
    dataObjects: [],
    dataStores: [],
    textAnnotations: [],
    groups: [],
    errors: [],
  };

  const idSet = new Set();
  let idCounter = {};

  function nextId(prefix) {
    if (!idCounter[prefix]) idCounter[prefix] = 1;
    let id = autoId(prefix, idCounter[prefix]++);
    while (idSet.has(id)) id = autoId(prefix, idCounter[prefix]++);
    idSet.add(id);
    return id;
  }

  let currentPool = null;
  let currentLane = null;
  let poolIndent = -1;
  let laneIndent = -1;
  let elemIndent = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) continue;
    if (HEADER_RE.test(line)) continue;

    const nameMatch = line.match(NAME_RE);
    if (nameMatch) {
      result.name = nameMatch[1];
      continue;
    }

    const indent = getIndent(line);

    // Pool declaration
    const poolMatch = line.match(POOL_RE);
    if (poolMatch) {
      const [, label, id, x, y] = poolMatch;
      const poolId = id || nextId('Participant');
      const pool = {
        id: poolId,
        label,
        x: x ? parseInt(x, 10) : null,
        y: y ? parseInt(y, 10) : null,
        lanes: [],
      };
      result.pools.push(pool);
      currentPool = pool;
      currentLane = null;
      poolIndent = indent;
      laneIndent = -1;
      elemIndent = -1;
      continue;
    }

    // Lane declaration
    const laneMatch = line.match(LANE_RE);
    if (laneMatch) {
      const [, label, id] = laneMatch;
      if (!currentPool) {
        result.errors.push(`Line ${i + 1}: lane without pool`);
        continue;
      }
      const laneId = id || nextId('Lane');
      const lane = {
        id: laneId,
        label,
        poolId: currentPool.id,
        elements: [],
        x: null,
        y: null,
      };
      currentPool.lanes.push(lane);
      result.lanes.push(lane);
      currentLane = lane;
      laneIndent = indent;
      elemIndent = -1;
      continue;
    }

    // Element declaration
    const elemMatch = line.match(ELEMENT_RE());
    if (elemMatch) {
      const [, type, label, id, x, y] = elemMatch;
      const elemId = id || nextId(type.charAt(0).toUpperCase() + type.slice(1));

      const element = {
        id: elemId,
        type,
        label,
        x: x ? parseInt(x, 10) : null,
        y: y ? parseInt(y, 10) : null,
        poolId: currentPool ? currentPool.id : null,
        laneId: currentLane ? currentLane.id : null,
      };

      if (type === 'boundaryEvent' && currentLane) {
        element.attachedTo = currentLane.elements.length > 0 ? currentLane.elements[currentLane.elements.length - 1].id : null;
      }

      if (currentLane) {
        currentLane.elements.push(element);
      }
      result.elements.push(element);

      if (elemIndent === -1 && indent > (laneIndent > 0 ? laneIndent : poolIndent)) {
        elemIndent = indent;
      }
      continue;
    }

    // Flow declaration
    const flowMatch = line.match(FLOW_RE);
    if (flowMatch) {
      const [, source, target, condition] = flowMatch;
      result.flows.push({
        id: nextId('SequenceFlow'),
        source,
        target,
        condition: condition || '',
      });
      continue;
    }

    // Message flow declaration
    const msgMatch = line.match(MESSAGE_RE);
    if (msgMatch) {
      const [, source, target, label] = msgMatch;
      result.messageFlows.push({
        id: nextId('MessageFlow'),
        source,
        target,
        label: label || '',
      });
      continue;
    }

    // Data object reference
    const doMatch = line.match(DATA_OBJECT_RE);
    if (doMatch) {
      const [, label, id, x, y] = doMatch;
      result.dataObjects.push({
        id: id || nextId('DataObjectReference'),
        label,
        x: x ? parseInt(x, 10) : null,
        y: y ? parseInt(y, 10) : null,
      });
      continue;
    }

    // Data store reference
    const dsMatch = line.match(DATA_STORE_RE);
    if (dsMatch) {
      const [, label, id, x, y] = dsMatch;
      result.dataStores.push({
        id: id || nextId('DataStoreReference'),
        label,
        x: x ? parseInt(x, 10) : null,
        y: y ? parseInt(y, 10) : null,
      });
      continue;
    }

    // Text annotation
    const taMatch = line.match(TEXT_ANNOTATION_RE);
    if (taMatch) {
      const [, text, id, x, y, associatedWith] = taMatch;
      result.textAnnotations.push({
        id: id || nextId('TextAnnotation'),
        text,
        x: x ? parseInt(x, 10) : null,
        y: y ? parseInt(y, 10) : null,
        associatedWith: associatedWith || null,
      });
      continue;
    }

    // Group
    const grMatch = line.match(GROUP_RE);
    if (grMatch) {
      const [, label, id, x, y] = grMatch;
      result.groups.push({
        id: id || nextId('Group'),
        label,
        x: x ? parseInt(x, 10) : null,
        y: y ? parseInt(y, 10) : null,
      });
      continue;
    }

    result.errors.push(`Line ${i + 1}: unable to parse: "${trimmed}"`);
  }

  return result;
}

/**
 * Auto-layout: assign positions to elements that don't have them.
 * Simple left-to-right within each lane, with lane stacking.
 */
const ELEMENT_DIMS = {
  startEvent: [36, 36], endEvent: [36, 36],
  intermediateCatchEvent: [36, 36], intermediateThrowEvent: [36, 36],
  boundaryEvent: [36, 36],
  task: [100, 80], userTask: [100, 80], serviceTask: [100, 80],
  sendTask: [100, 80], receiveTask: [100, 80],
  scriptTask: [100, 80], manualTask: [100, 80], businessRuleTask: [100, 80],
  subProcess: [300, 200], callActivity: [100, 80],
  exclusiveGateway: [50, 50], inclusiveGateway: [50, 50], parallelGateway: [50, 50],
  eventBasedGateway: [50, 50], complexGateway: [50, 50],
};

function elemW(type) { return (ELEMENT_DIMS[type] || [100, 80])[0]; }

export function applyAutoLayout(parsed) {
  const LANE_HEIGHT = 140;
  const ELEM_GAP = 60;
  const POOL_HEADER = 50;
  const LANE_START_X = 100;
  const POOL_GAP = 40;
  let globalY = 100;

  for (const pool of parsed.pools) {
    const baseY = pool.y || globalY;
    let laneY = baseY + POOL_HEADER;

    for (const lane of pool.lanes) {
      let elemX = LANE_START_X;

      for (const element of lane.elements) {
        if (element.x === null || element.y === null) {
          element.x = elemX;
          element.y = laneY + 30;
          elemX += elemW(element.type) + ELEM_GAP;
        }
      }

      lane.y = laneY;
      laneY += LANE_HEIGHT;
    }

    if (!pool.x) pool.x = 60;
    if (!pool.y) pool.y = baseY;

    const lastLane = pool.lanes[pool.lanes.length - 1];
    const poolBottom = lastLane ? (lastLane.y || laneY) + 100 : (pool.y || globalY) + 200;

    globalY = poolBottom + POOL_GAP;
  }

  for (const obj of parsed.dataObjects) {
    if (obj.x === null) { obj.x = 100 + parsed.dataObjects.indexOf(obj) * 180; }
    if (obj.y === null) { obj.y = globalY; }
  }

  for (const store of parsed.dataStores) {
    if (store.x === null) { store.x = 100 + parsed.dataStores.indexOf(store) * 180; }
    if (store.y === null) { store.y = globalY + 80; }
  }

  for (const ta of parsed.textAnnotations) {
    if (ta.x === null) { ta.x = 100 + parsed.textAnnotations.indexOf(ta) * 200; }
    if (ta.y === null) { ta.y = globalY + 160; }
  }

  return parsed;
}