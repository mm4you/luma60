const tabs = [...document.querySelectorAll('[role=tab]')];

for (const [id,name] of model.effects) $('effect').add(new Option(name,id));

function openTab(tab,focus=false) {
  for (const item of tabs) {
    const active = item === tab;
    item.setAttribute('aria-selected',String(active));
    item.tabIndex = active ? 0 : -1;
    $(item.getAttribute('aria-controls')).hidden = !active;
  }
  if (focus) tab.focus();
}
tabs.forEach((tab,index) => {
  tab.addEventListener('click',() => openTab(tab));
  tab.addEventListener('keydown',event => {
    const target = {ArrowLeft:(index+tabs.length-1)%tabs.length, ArrowRight:(index+1)%tabs.length, Home:0, End:tabs.length-1};
    if (!Object.hasOwn(target,event.key)) return;
    event.preventDefault();
    openTab(tabs[target[event.key]],true);
  });
});

function setBrush(next) {
  brush = next.toUpperCase();
  $('hex').value = brush;
  $('hex').removeAttribute('aria-invalid');
  $('picker').value = brush;
}

for (const color of ['#71AEFF','#78DFFF','#86F6B7','#FFE391','#FF8C9F','#BC9BFF','#FFFFFF','#000000']) {
  const button = document.createElement('button');
  button.type = 'button';
  button.style.setProperty('--swatch',color);
  button.title = color;
  button.setAttribute('aria-label','Màu '+color);
  button.addEventListener('click',() => {
    setBrush(color);
    if (selected.size) paintSelection();
  });
  $('swatches').append(button);
}

function paintedSettings() {
  return {...draft,effect:model.lighting.custom,colors:draft.colors.map((color,index) => selected.has(index) ? brush : color)};
}

function paintSelection() {
  if (!validColor.test($('hex').value)) {
    note('Nhập mã màu theo dạng #78DFFF.',true);
    $('hex').focus();
    return;
  }
  update(paintedSettings());
}
$('picker').addEventListener('input',event => {
  setBrush(event.target.value);
  if (selected.size) paintSelection();
});
$('picker').addEventListener('change',() => { if (selected.size) paintSelection(); });
$('hex').addEventListener('keydown',event => {
  if (event.key === 'Enter' && selected.size) paintSelection();
});
$('hex').addEventListener('input',event => {
  const value = event.target.value.trim();
  event.target.setAttribute('aria-invalid',String(!validColor.test(value)));
  if (validColor.test(value)) {
    setBrush(value);
    if (selected.size) paintSelection();
  }
});
$('effect-picker').addEventListener('input',event => update({...draft,color:event.target.value.toUpperCase()}));
$('effect-hex').addEventListener('input',event => {
  const value = event.target.value.trim();
  event.target.setAttribute('aria-invalid',String(!validColor.test(value)));
  if (validColor.test(value)) update({...draft,color:value.toUpperCase()});
});
$('effect').addEventListener('change',event => update({...draft,effect:Number(event.target.value)}));
for (const id of ['brightness','speed']) {
  $(id).min = id === 'speed' ? model.lighting.minSpeed : 0;
  $(id).max = id === 'speed' ? model.lighting.maxSpeed : model.lighting.maxBrightness;
  $(id).addEventListener('change',event => {
    previewAdjustments[id] = undefined;
    update({...draft,[id]:Number(event.target.value)});
  });
  $(id).addEventListener('input',event => {
    const value = Number(event.target.value);
    previewAdjustments[id] = value;
    $(id+'-val').value = percent(id,value);
    drawPreview(performance.now());
    queueLighting({...draft,[id]:value});
  });
}

function percent(control,value) {
  const {minSpeed,maxSpeed,maxBrightness} = model.lighting;
  return Math.round(control === 'speed' ? (value-minSpeed)*100/(maxSpeed-minSpeed) : value*100/maxBrightness)+'%';
}
