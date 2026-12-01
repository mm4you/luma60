const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let lastFrame = 0;
const previewAdjustments = {};

function drawPreview(now) {
  const rate = previewAdjustments.speed ?? draft.speed;
  const time = reducedMotion.matches ? 0 : now * (.0004 + rate*.000004);
  const power = (previewAdjustments.brightness ?? draft.brightness) / model.lighting.maxBrightness;
  for (const key of keys) {
    const configuredColor = draft.effect === model.lighting.custom ? draft.colors[key.index] : draft.color;
    let [r,g,b] = rgb(balanceColor(configuredColor,ledBalance));
    let brightness = power;
    switch (draft.effect) {
      case 0: brightness=0; break;
      case 3: brightness *= Math.max(.12,1-Math.abs(key.x-.5)*1.8); break;
      case 6: brightness *= .5+.5*Math.sin(time*3); break;
      case 28:
        if (usesLiveStream(draft)) {
          const elapsed = reducedMotion.matches ? 0 : now-(liveEffect?.started ?? 0);
          [r,g,b] = rgb(balanceColor(streamColor(key.x,rate,elapsed),ledBalance));
          break;
        }
        // The firmware mode uses the selected color.
      case 7: case 8: case 9: case 11:
        brightness *= .52+.48*Math.sin(time*4-key.x*11-key.row*.5); break;
      case 31: case 36: case 39: {
        const age = now-key.hit;
        brightness *= key.hit < 0 ? .08 : Math.max(.08,1-age/650);
        if (draft.effect === 39) [r,g,b] = rainbow(key.x);
        break;
      }
      case 4: [r,g,b] = rainbow(key.row*.18); break;
      case 5: [r,g,b] = rainbow(key.x); break;
      case 13: [r,g,b] = rainbow(time*.35); break;
      case 19: case 23: [r,g,b] = rainbow(time*.35-key.x+key.row*.16); break;
      case 25: [r,g,b] = (key.col+key.row)%2 ? [242,65,88] : [71,220,116]; break;
      case 26: [r,g,b] = rainbow(time*.32); brightness*=.55+.45*Math.sin(time*3); break;
      case 30: [r,g,b] = [90,245,142]; brightness*=.52+.48*Math.sin(time*6+key.row*1.1+key.col*2.47); break;
    }
    const color = [r,g,b];
    const led = color.map(channel=>Math.round(channel*brightness));
    key.button.style.setProperty('--led','rgb('+led.join(',')+')');
    const active = brightness > 0 && Math.max(r,g,b) > 0;
    const tint = active ? .69*brightness : 0;
    const face = color.map((channel,index) => Math.round(channel*tint+[228,229,231][index]*(1-tint)));
    key.button.style.setProperty('--face','rgb('+face.join(',')+')');
    key.button.style.setProperty('--key-sample',active ? 'rgb('+color.join(',')+')' : 'transparent');
    if (draft.effect === model.lighting.custom) key.button.title = key.label+' · '+draft.colors[key.index];
    const top = face.map(channel=>channel/255);
    const luminance = top.reduce((total,channel,index) => total + [.2126,.7152,.0722][index] * (channel <= .04045 ? channel/12.92 : ((channel+.055)/1.055)**2.4),0);
    key.button.style.setProperty('--legend',luminance>.20 ? '#101916' : '#f7faf6');
  }
}

function rainbow(phase) {
  return [0,2,4].map(offset => Math.round(128+127*Math.cos(phase*Math.PI*2+offset)));
}

function frame(now) {
  if (!reducedMotion.matches && now-lastFrame>65 && ![0,1,2,3,4,5,25].includes(draft.effect)) {
    drawPreview(now);
    lastFrame = now;
  }
  requestAnimationFrame(frame);
}
