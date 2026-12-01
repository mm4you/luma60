let session = null;
let busy = false;
let queuedLighting = null;
let lightingTimer;

function queueLighting(settings,presetId='') {
  if (!session?.device.opened) return;
  queuedLighting = {settings,presetId};
  clearTimeout(lightingTimer);
  lightingTimer = setTimeout(flushLighting,100);
}

function flushLighting() {
  if (busy || !queuedLighting || !session?.device.opened) return;
  const {settings,presetId} = queuedLighting;
  queuedLighting = null;
  sendLighting(false,presetId,settings);
}

function clearLightingQueue() {
  queuedLighting = null;
  clearTimeout(lightingTimer);
}

function note(message,error=false) {
  $('message').textContent = message;
  $('message').dataset.error = String(error);
}

function controls() {
  const online = Boolean(session && session.device.opened);
  $('connect').disabled = busy;
  $('connect').textContent = online ? 'Ngắt kết nối' : 'Kết nối bàn phím';
  $('connection-label').textContent = online ? model.name : 'Chưa kết nối';
  $('status-dot').classList.toggle('online',online);
  $('read').disabled = !online || busy;
  $('test-rgb').disabled = !online || busy || Boolean(liveEffect);
  for (const id of ['apply','save']) $(id).disabled = !online || busy || !model.effects.some(effect => effect[0] === draft.effect);
  if (usesLiveEffect(draft)) $('save').disabled = true;
}

async function deviceAction(action) {
  if (busy) return;
  busy = true;
  controls();
  try { await action(); }
  catch(error) { note(error.message || 'Thao tác USB thất bại.',true); }
  finally {
    busy=false;
    controls();
    if (queuedLighting) {
      clearTimeout(lightingTimer);
      lightingTimer = setTimeout(flushLighting,100);
    }
  }
}
$('connect').addEventListener('click',() => deviceAction(async () => {
  if (session) {
    stopLiveEffect();
    clearLightingQueue();
    const current = session;
    await current.stopColorStream();
    session = null;
    await current.close();
    note('Đã ngắt kết nối.');
    return;
  }
  if (!navigator.hid) throw new Error('Hãy mở Luma60 bằng Chrome hoặc Edge trên Windows.');
  const filters = DEVICE_DRIVERS.map(driver => driver.model.filter);
  let devices;
  try { devices = await navigator.hid.requestDevice({filters}); }
  catch (error) {
    if (error.name === 'NotAllowedError') { note('Chưa cấp quyền USB.'); return; }
    throw error;
  }
  if (!devices.length) { note('Chưa chọn bàn phím.'); return; }
  const target = findKeyboard(devices);
  if (!target) throw new Error('Không tìm thấy giao diện LED được hỗ trợ.');
  await connectKeyboard(target);
}));

function findKeyboard(devices) {
  const found = devices.flatMap(device => DEVICE_DRIVERS.filter(driver=>matchesDriver(device,driver)).map(driver=>({device,driver})));
  return found.length === 1 ? found[0] : null;
}

async function connectKeyboard({device,driver}) {
  note('Đang đọc cài đặt LED từ bàn phím…');
  const current = await driver.open(device);
  session=current;
  try {
    if (!edited) {
      const currentRevision = revision;
      const settings = await current.read();
      if (revision === currentRevision) {
        draft = settings;
        undo.length = 0;
        redo.length = 0;
        redraw();
      }
    }
    note('Đã kết nối '+driver.model.name+'.');
  } catch(error) {
    note('Đã kết nối USB. Đọc cài đặt thất bại. '+error.message,true);
  }
}
$('read').addEventListener('click',() => deviceAction(async () => {
  if (liveEffect) { note('Luma60 đang chạy hiệu ứng theo cấu hình hiện tại.'); return; }
  const currentRevision = revision;
  const settings = await session.read();
  if (revision !== currentRevision) { note('Bản chỉnh sửa đã thay đổi trong lúc đọc. Các thay đổi vẫn được giữ.'); return; }
  update(settings,{live:false});
  note('Đã đọc cài đặt LED hiện tại từ bàn phím.');
}));
for (const id of ['apply','save']) {
  $(id).addEventListener('click',() => sendLighting(id==='save'));
}
function sendLighting(save=false,presetId='',settings=draft) {
  if (!session?.device.opened) {
    if (presetId) note(presetId+' đang hiển thị trên sơ đồ. Kết nối USB để thử trên bàn phím.');
    return;
  }
  return deviceAction(async () => {
    if (save && usesLiveEffect(settings)) return;
    stopLiveEffect();
    if (save) clearLightingQueue();
    if (!usesLiveStream(settings)) await session.stopColorStream();
    note(save ? 'Đang lưu vào bàn phím…' : 'Đang gửi LED qua USB…');
    if (usesLiveEffect(settings)) {
      await startLiveEffect(settings);
      note(usesLiveStream(settings)
        ? 'Luma60 đang chạy dải màu. Giữ cửa sổ mở để hiệu ứng tiếp tục.'
        : 'Luma60 đang đổi màu và độ sáng. Giữ cửa sổ mở để hiệu ứng tiếp tục.');
      return;
    }
    await session.apply(settings,{save,repaint:Boolean(presetId),balance:ledBalance});
    note(save ? 'Bàn phím đã xác nhận lưu cài đặt LED.' : (presetId ? presetId+' đã áp dụng trên bàn phím.' : 'Đã áp dụng và kiểm tra phản hồi từ bàn phím.'));
  });
}
navigator.hid?.addEventListener('disconnect',event => {
  if (event.device !== session?.device) return;
  const current = session;
  stopLiveEffect();
  clearLightingQueue();
  session = null;
  current.close().catch(()=>{});
  controls();
  note('Đã rút USB. Bạn vẫn có thể chỉnh và xuất preset.');
});

if (navigator.hid?.getDevices) navigator.hid.getDevices().then(devices => {
  const target = findKeyboard(devices);
  if (target && !session && !busy) deviceAction(()=>connectKeyboard(target));
}).catch(()=>{});
