const $ = id => document.getElementById(id);
const model = DEVICE_DRIVERS[0].model;
const keys = [];
const selected = new Set();
const undo = [];
const redo = [];

let draft = parsePreset(BUNDLED_PRESETS[0]);
let brush = '#78DFFF';

let edited = false;
let revision = 0;

function metadata() {
  return model.effects.find(effect => effect[0] === draft.effect) || [draft.effect,'Hiệu ứng từ bàn phím'];
}

function update(next,{live=true} = {}) {
  if (JSON.stringify(next) === JSON.stringify(draft)) return;
  undo.push(draft);
  if (undo.length>80) undo.shift();
  redo.length = 0;
  draft = next;
  edited = true;
  revision++;
  redraw();
  if (live) queueLighting(draft);
}

function moveHistory(from,to) {
  if (!from.length) return;
  to.push(draft);
  draft = from.pop();
  revision++;
  edited = true;
  redraw();
  queueLighting(draft);
}
