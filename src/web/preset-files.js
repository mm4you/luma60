const lutTiles = [];

for (const preset of BUNDLED_PRESETS) {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'lut';
  tile.dataset.lut = preset.id;
  tile.title = preset.description;
  const label = document.createElement('span');
  label.textContent = preset.id;
  const swatch = document.createElement('span');
  swatch.className = 'lut-strip';
  for (const index of model.lutSampleKeys) {
    const sample = document.createElement('i');
    sample.style.setProperty('--sample',preset.colors[index]);
    swatch.append(sample);
  }
  tile.append(swatch,label);
  tile.addEventListener('click',() => {
    update(parsePreset(preset),{live:false});
    if (session?.device.opened) queueLighting(draft,preset.id);
    else note(preset.id+' đang hiển thị trên sơ đồ. Kết nối USB để thử trên bàn phím.');
  });
  lutTiles.push(tile);
  $('preset-tiles').append(tile);
}

function parsePreset(data) {
  const {effect,brightness,speed,color,colors} = data || {};
  if (data?.format !== 'luma60/1' || data.model !== model.id || !model.effects.some(item => item[0] === effect) ||
      !Number.isInteger(brightness) || brightness<0 || brightness>model.lighting.maxBrightness ||
      !Number.isInteger(speed) || speed<model.lighting.minSpeed || speed>model.lighting.maxSpeed ||
      typeof color !== 'string' || !validColor.test(color) || !Array.isArray(colors) || colors.length!==model.matrix.rows*model.matrix.columns ||
      colors.some(item => typeof item !== 'string' || !validColor.test(item))) throw new Error('Preset không hợp lệ hoặc dành cho bàn phím khác.');
  return {effect,brightness,speed,color:color.toUpperCase(),colors:colors.map(value=>value.toUpperCase())};
}
const presetMenu = $('preset-menu');
function closePresetMenu(restoreFocus=false) {
  if (!presetMenu.open) return;
  presetMenu.open = false;
  if (restoreFocus) presetMenu.querySelector('summary').focus();
}
document.addEventListener('pointerdown',event => {
  if (!presetMenu.contains(event.target)) closePresetMenu();
});
presetMenu.addEventListener('keydown',event => {
  if (event.key === 'Escape') closePresetMenu(true);
});
$('import').addEventListener('click',() => {
  closePresetMenu(true);
  $('preset-file').click();
});
$('preset-file').addEventListener('change',async event => {
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 16384) throw new Error('Tệp preset vượt quá 16 KB.');
    update(parsePreset(JSON.parse(await file.text())));
    note('Đã mở preset '+file.name+'.');
  } catch (error) { note(error instanceof SyntaxError ? 'Tệp không phải JSON hợp lệ.' : error.message,true); }
});
$('export').addEventListener('click',() => {
  closePresetMenu(true);
  const blob = new Blob([JSON.stringify({format:'luma60/1',model:model.id,...draft},null,2)+'\n'],{type:'application/json'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Luma60-preset.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
  note('Đã tạo tệp preset. Xem mục tải xuống của trình duyệt.');
});
