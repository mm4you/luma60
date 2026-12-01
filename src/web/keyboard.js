$('board').style.setProperty('--grid-units',model.gridUnits);
model.rows.forEach((columns,row) => {
  const strip = document.createElement('div');
  strip.className = 'key-row';
  let position = 0;
  columns.forEach((label,col) => {
    if (!label) return;
    const width = model.widths[row][col] || 4;
    const button = document.createElement('button');
    const index = row*model.matrix.columns+col;
    button.type = 'button';
    button.className = 'key';
    button.textContent = label;
    if (label === 'Space') button.dataset.space = '';
    button.style.gridColumn = 'span ' + width;
    button.setAttribute('aria-label',label + (label === 'Shift' || label === 'Alt' || label === 'Ctrl' ? (col < 3 ? ' trái' : ' phải') : ''));
    button.addEventListener('click',() => {
      if (selected.has(index)) selected.delete(index);
      else selected.add(index);
      if (selected.size === 1) {
        const [index] = selected;
        brush = draft.colors[index];
      }
      openTab($('tab-key'));
      redraw();
    });
    keys.push({button,index,row,col,label,x:(position+width/2)/model.gridUnits,hit:-1});
    position += width;
    strip.append(button);
  });
  $('board').append(strip);
});

document.querySelectorAll('[data-group]').forEach(button => button.addEventListener('click',() => {
  const group = button.dataset.group;
  selected.clear();
  for (const key of keys) {
    if (group === 'all' || (group === 'wasd' && ['W','A','S','D'].includes(key.label)) ||
      (group === 'numbers' && /^\d$/.test(key.label))) selected.add(key.index);
  }
  if (selected.size) openTab($('tab-key'));
  redraw();
}));

function selectionReadout() {
  const display = $('key-readout');
  display.hidden = selected.size !== 1;
  if (display.hidden) return;
  const [index] = selected;
  const color = draft.colors[index];
  display.textContent = keys.find(key => key.index === index).label + ' ' + color;
  display.style.setProperty('--readout-color',color);
}
