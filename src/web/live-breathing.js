const BREATHING_FRAME_MS = 125;
let liveBreathing = null;
let breathingTimer;

function usesLiveBreathing(settings) {
  return settings.effect === model.lighting.spectrumBreathing && settings.brightness > 0 && $('host-breathing').checked;
}

function breathingFrame(settings,elapsed) {
  const fraction = (settings.speed-model.lighting.minSpeed)/(model.lighting.maxSpeed-model.lighting.minSpeed);
  const cycles = elapsed / (8000-5500*fraction);
  return {
    color:hexColor(rainbow(cycles*.34)),
    brightness:Math.max(1,Math.round(settings.brightness*(.18+.82*(.5-.5*Math.cos(cycles*2*Math.PI)))))
  };
}

function stopLiveBreathing() {
  liveBreathing = null;
  clearTimeout(breathingTimer);
}

async function startLiveBreathing(settings) {
  const current = session;
  const pending = {current,settings,balance:ledBalance.slice(),started:performance.now()};
  const first = breathingFrame(settings,0);
  await current.apply({...settings,...first,effect:model.lighting.static},{balance:pending.balance});
  if (session !== current) return;
  liveBreathing = pending;
  runBreathingFrame(pending);
}

function runBreathingFrame(animation) {
  breathingTimer = setTimeout(async () => {
    if (liveBreathing !== animation || session !== animation.current) return;
    if (!busy && !queuedLighting) {
      const {color,brightness} = breathingFrame(animation.settings,performance.now()-animation.started);
      await deviceAction(async () => {
        try {
          await animation.current.renderStaticFrame(color,brightness,animation.settings.speed,animation.balance);
        } catch (error) {
          stopLiveBreathing();
          throw error;
        }
      });
    }
    if (liveBreathing === animation) runBreathingFrame(animation);
  },BREATHING_FRAME_MS);
}

$('host-breathing').addEventListener('change',() => {
  redraw();
  queueLighting(draft);
});
