const LIVE_FRAME_MS = 125;
let liveEffect = null;
let liveTimer;

function usesLiveBreathing(settings) {
  return settings.effect === model.lighting.spectrumBreathing && settings.brightness > 0 && $('host-breathing').checked;
}

function usesLiveStream(settings) {
  return settings.effect === model.lighting.colorStream && settings.brightness > 0 && $('host-stream').checked;
}

function usesLiveEffect(settings) {
  return usesLiveBreathing(settings) || usesLiveStream(settings);
}

function speedFraction(speed) {
  const {minSpeed,maxSpeed} = model.lighting;
  return (speed-minSpeed)/(maxSpeed-minSpeed);
}

function breathingFrame(settings,elapsed) {
  const cycles = elapsed / (8000-5500*speedFraction(settings.speed));
  return {
    color:hexColor(rainbow(cycles*.34)),
    brightness:Math.max(1,Math.round(settings.brightness*(.18+.82*(.5-.5*Math.cos(cycles*2*Math.PI)))))
  };
}

function streamColor(x,speed,elapsed) {
  const duration = 9200-6850*speedFraction(speed);
  return hexColor(rainbow(x*.8-elapsed/duration));
}

function streamFrame(settings,elapsed) {
  const colors = settings.colors.map(()=>'#000000');
  for (const key of keys) colors[key.index] = streamColor(key.x,settings.speed,elapsed);
  return colors;
}

function stopLiveEffect() {
  liveEffect = null;
  clearTimeout(liveTimer);
}

async function startLiveEffect(settings) {
  const current = session;
  const stream = usesLiveStream(settings);
  const animation = {current,settings,stream,balance:ledBalance.slice(),started:performance.now()};
  if (stream) {
    try {
      await current.startColorStream(settings,streamFrame(settings,0),animation.balance);
    } catch (error) {
      if (current.device.opened) await current.stopColorStream();
      throw error;
    }
  } else {
    const first = breathingFrame(settings,0);
    await current.apply({...settings,...first,effect:model.lighting.static},{balance:animation.balance});
  }
  if (session !== current) return;
  animation.started = performance.now();
  liveEffect = animation;
  runLiveFrame(animation);
}

function runLiveFrame(animation) {
  liveTimer = setTimeout(async () => {
    if (liveEffect !== animation || session !== animation.current) return;
    if (!busy && !queuedLighting) {
      const {current,settings,balance,stream,started} = animation;
      const elapsed = performance.now()-started;
      await deviceAction(async () => {
        try {
          if (stream) {
            await current.renderColorFrame(streamFrame(settings,elapsed),balance);
          } else {
            const {color,brightness} = breathingFrame(settings,elapsed);
            await current.renderStaticFrame(color,brightness,settings.speed,balance);
          }
        } catch (error) {
          stopLiveEffect();
          if (stream && current.device.opened) await current.stopColorStream();
          throw error;
        }
      });
    }
    if (liveEffect === animation) runLiveFrame(animation);
  },LIVE_FRAME_MS);
}

for (const id of ['host-breathing','host-stream']) {
  $(id).addEventListener('change',() => {
    redraw();
    queueLighting(draft);
  });
}
