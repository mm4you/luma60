function rgb(hex) {
  return [1,3,5].map(offset => parseInt(hex.slice(offset,offset+2),16));
}

function hexColor(bytes) {
  return '#' + Array.from(bytes, value => value.toString(16).padStart(2,'0')).join('').toUpperCase();
}

const validColor = /^#[\da-f]{6}$/i;
