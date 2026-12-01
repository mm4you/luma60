function redraw() {
  $('breathing-options').hidden = draft.effect !== model.lighting.spectrumBreathing;
  $('stream-options').hidden = draft.effect !== model.lighting.colorStream;
  const preset = BUNDLED_PRESETS.find(preset => preset.effect === draft.effect &&
    preset.brightness === draft.brightness && preset.speed === draft.speed && preset.color === draft.color &&
    preset.colors.every((color,index) => color === draft.colors[index]));
  for (const tile of lutTiles) tile.setAttribute('aria-pressed',String(tile.dataset.lut===preset?.id));
  $('preset-description').textContent = preset?.description || 'Chọn một bộ màu để thử trên sơ đồ.';
  const [id,name,tint,speed] = metadata();
  if (![...$('effect').options].some(option => Number(option.value) === id)) $('effect').add(new Option(name,id));
  $('effect').value = id;
  $('count').textContent = selected.size + ' phím được chọn';
  $('count').hidden = selected.size === 1;
  selectionReadout();
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  $('effect-color').hidden = !tint || usesLiveEffect(draft);
  $('picker').value = brush;
  $('hex').value = brush;
  $('hex').removeAttribute('aria-invalid');
  $('effect-picker').value = draft.color;
  $('effect-hex').value = draft.color;
  $('effect-hex').removeAttribute('aria-invalid');
  $('brightness').value = draft.brightness;
  $('brightness').disabled = id === model.lighting.off;
  $('brightness-val').value = percent('brightness',draft.brightness);
  $('speed').value = draft.speed;
  $('speed').disabled = !speed;
  $('speed-val').value = percent('speed',draft.speed);
  for (const key of keys) key.button.setAttribute('aria-pressed',selected.has(key.index));
  drawPreview(performance.now());
  controls();
}

$('undo').addEventListener('click',() => moveHistory(undo,redo));
$('redo').addEventListener('click',() => moveHistory(redo,undo));
document.addEventListener('keydown',event => {
  if (event.target.matches?.('input,select,textarea')) return;
  if (event.ctrlKey && ['z','y'].includes(event.key.toLowerCase())) {
    event.preventDefault();
    if (event.key.toLowerCase()==='y' || event.shiftKey) moveHistory(redo,undo);
    else moveHistory(undo,redo);
  }
  if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || ![31,36,39].includes(draft.effect)) return;
  const pressed = keys.filter(key=>key.label.toLowerCase()===event.key.toLowerCase() ||
    (key.label==='Space' && event.code==='Space'));
  for (const key of pressed) {
    const now = performance.now();
    key.hit = now;
    if (draft.effect === 36) for (const other of keys) {
      if (other.row===key.row || other.col===key.col) other.hit=now;
    }
    drawPreview(now);
  }
});

$('model-name').textContent = model.name;
redraw();
requestAnimationFrame(frame);
