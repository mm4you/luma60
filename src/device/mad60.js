// Measured on 373B:1054, VIA v9. The device preserves hue and saturation
// approximately, while remapping the brightest channel of each custom color.
const MAD60_LEVELS = [[0,0],[32,4],[64,12],[96,26],[128,48],[160,80],[192,125],[224,183],[240,219],[255,255]];
function scaleMad60(value, reverse = false) {
  const x = Number(reverse), y = 1-x;
  const at = MAD60_LEVELS.findIndex(point => point[x] >= value);
  if (at <= 0) return 0;
  const a = MAD60_LEVELS[at-1], b = MAD60_LEVELS[at];
  return Math.round(a[y] + (value-a[x])*(b[y]-a[y])/(b[x]-a[x]));
}

function decodeMad60(bytes, global = false) {
  const level = Math.max(...bytes);
  if (!level) return '#000000';
  const target = global ? 255 : scaleMad60(level,true);
  return hexColor(Array.from(bytes, channel=>Math.round(channel*target/level)));
}

function confirmsMad60(actual, desired) {
  const raw = rgb(actual), input = rgb(desired);
  const inLevel = Math.max(...input), outLevel = Math.max(...raw);
  if (!inLevel) return outLevel === 0;
  if (Math.abs(outLevel-scaleMad60(inLevel)) > 5) return false;
  return raw.every((channel,index) => Math.abs(channel-input[index]*outLevel/inLevel) <= 2+outLevel*.065);
}

async function openMad60(device) {
  await device.open();
  let pending;
  let lastRawColors;
  let knownColors;
  let knownWireColors;
  let streamBackup;
  const {rows,columns} = MAD60.matrix;
  const keyCount = rows*columns;
  const blockKeys = MAD60.colorPacketKeys;

  function receive(event) {
    if (!pending || event.reportId !== 0 || event.data.byteLength !== 32) return;
    const bytes = new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength);
    if (bytes[0] !== 0xff && !pending.prefix.every((value,index) => value === bytes[index])) return;
    pending.finish(bytes[0] === 0xff ? new Error('Bàn phím từ chối lệnh LED.') : null, bytes.slice());
  }

  function exchange(bytes, prefix = bytes.slice(0,2)) {
    if (pending) return Promise.reject(new Error('Bàn phím đang xử lý lệnh khác.'));
    return new Promise((resolve,reject) => {
      const finish = (error, reply) => {
        clearTimeout(timer);
        pending = null;
        if (error) reject(error);
        else resolve(reply);
      };
      const timer = setTimeout(() => finish(new Error('Không nhận được phản hồi USB. Hãy đóng FGG HUB và kết nối lại.')),1000);
      const packet = new Uint8Array(32);
      packet.set(bytes);
      pending = {prefix, finish};
      const request = pending;
      device.sendReport(0,packet).catch(error => {
        if (pending === request) finish(error);
      });
    });
  }

  async function readRawColors() {
    const colors = [];
    for (let row=0; row<rows; row++) {
      for (let col=0; col<columns; col+=blockKeys) {
        const count = Math.min(blockKeys,columns-col);
        const address = [row,col,count];
        const reply = await exchange([0x08,0x45,...address],[0x08,0x45,...address]);
        for (let i=0;i<count;i++) colors.push(hexColor(reply.slice(5+i*3,8+i*3)));
      }
    }
    return colors;
  }

  async function read() {
    const light = await exchange([0x08,0x41]);
    const raw = await readRawColors();
    knownColors = raw.map((color,index) => color === lastRawColors?.[index] ? knownColors[index] : decodeMad60(rgb(color)));
    lastRawColors = raw;
    return {effect:light[2],speed:Math.max(1,light[4]),brightness:Math.min(210,light[8]),color:decodeMad60(light.slice(5,8),true),colors:knownColors.slice()};
  }

  async function apply(settings, {save=false, repaint=false, modeOnly=false, balance=NEUTRAL_LED_BALANCE} = {}) {
    const {off,custom} = MAD60.lighting;
    const effectId = settings.brightness === 0 ? off : settings.effect;
    const effect = MAD60.effects.find(item => item[0] === effectId);
    if (!effect) {
      throw new Error('Hiệu ứng này chưa được xác minh cho MAD60 HE RGB.');
    }
    const before = await exchange([0x08,0x41]);
    const brightness = effectId === off ? before[8] : settings.brightness;
    const applyMode = [0x07,0x41,effectId,0,settings.speed,...rgb(balanceColor(settings.color,balance)),brightness];
    const customMode = effectId === custom;
    const modeChanged = before[2] !== effectId || before[4] !== settings.speed || before[8] !== brightness;
    if (!customMode || modeChanged || repaint) await exchange(applyMode);
    if (customMode && !modeOnly) {
      const desired = settings.colors.map(color=>balanceColor(color,balance));
      const observed = await readRawColors();
      const shouldWrite = desired.map((color,index) => repaint ||
        (!(observed[index] === lastRawColors?.[index] && color === knownWireColors?.[index]) &&
        color !== decodeMad60(rgb(observed[index]))));
      lastRawColors = null;
      for (let start=0; start<keyCount;) {
        if (!shouldWrite[start]) {start++; continue;}
        const rowEnd = (Math.floor(start/columns)+1)*columns;
        const blockEnd = Math.min(start+blockKeys,rowEnd);
        let end = start+1;
        while (end < blockEnd && shouldWrite[end]) end++;
        const colors = desired.slice(start,end);
        await writeColorBlock(start,colors,repaint ? blockKeys : colors.length);
        start = end;
      }
      const verified = await readRawColors();
      if (verified.some((color,index) => shouldWrite[index] ? !confirmsMad60(color,desired[index]) : color !== observed[index])) {
        throw new Error('Màu đọc lại từ bàn phím khác cấu hình đã gửi.');
      }
      lastRawColors = verified;
      knownWireColors = desired;
      knownColors = settings.colors.slice();
    }
    const verify = await exchange([0x08,0x41]);
    if (verify[2] !== effectId || (effect[3] && verify[4] !== settings.speed) || (effectId !== off && verify[8] !== brightness)) {
      throw new Error('Bàn phím trả về hiệu ứng, tốc độ hoặc độ sáng khác cài đặt đã gửi.');
    }
    if (save) await exchange([0x03,0x96,0x12],[0x03,0x96,0x12]);
  }

  function writeColorBlock(start,colors,count) {
    const address = [Math.floor(start/columns),start%columns,count];
    // Full updates use eight positions and pad the short block at the end of each row.
    const wire = Array.from({length:count},(_,index)=>rgb(colors[index] || '#000000')).flat();
    return exchange([0x07,0x42,...address,...wire],[0x07,0x42,...address]);
  }

  async function renderColorFrame(colors,balance) {
    lastRawColors = null;
    for (let row=0; row<rows; row++) {
      for (let col=0; col<columns; col+=blockKeys) {
        const start = row*columns+col;
        const end = start+Math.min(blockKeys,columns-col);
        const wire = colors.slice(start,end).map(color=>balanceColor(color,balance));
        await writeColorBlock(start,wire,blockKeys);
      }
    }
  }

  async function startColorStream(settings,colors,balance) {
    if (!streamBackup) {
      const mode = await exchange([0x08,0x41]);
      const raw = await readRawColors();
      const wire = raw.map((color,index) =>
        color === lastRawColors?.[index] && knownWireColors?.[index] !== undefined
          ? knownWireColors[index] : decodeMad60(rgb(color)));
      streamBackup = {mode,wire};
    }
    await apply({...settings,effect:MAD60.lighting.custom},{modeOnly:true,repaint:true,balance});
    await renderColorFrame(colors,balance);
  }

  async function stopColorStream() {
    if (!streamBackup) return;
    const {mode,wire} = streamBackup;
    await renderColorFrame(wire,NEUTRAL_LED_BALANCE);
    const restoreColor = decodeMad60(mode.slice(5,8),true);
    await exchange([0x07,0x41,...mode.slice(2,5),...rgb(restoreColor),mode[8]]);
    streamBackup = null;
  }
  async function close() {
    device.removeEventListener('inputreport',receive);
    if (pending) pending.finish(new Error('Đã ngắt USB.'));
    if (device.opened) await device.close();
  }

  function renderStaticFrame(color,brightness,speed,balance) {
    return exchange([0x07,0x41,MAD60.lighting.static,0,speed,...rgb(balanceColor(color,balance)),brightness]);
  }

  device.addEventListener('inputreport',receive);
  try {
    const version = await exchange([0x01]);
    if (version[1] !== 0 || version[2] !== 9) throw new Error('Phiên bản giao thức USB này chưa được hỗ trợ.');
    return {device,read,apply,close,renderStaticFrame,startColorStream,renderColorFrame,stopColorStream};
  } catch (error) {
    await close();
    throw error;
  }
}
