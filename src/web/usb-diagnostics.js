const RGB_CHANNELS = [['Đỏ','#FF0000'],['Xanh lá','#00FF00'],['Xanh lam','#0000FF']];

$('test-rgb').addEventListener('click',() => deviceAction(async () => {
  const current = session;
  const original = await current.read();
  if (!model.effects.some(effect=>effect[0]===original.effect)) throw new Error('Không thể khôi phục hiệu ứng đang chạy để kiểm tra RGB.');
  const phase = $('rgb-phase');
  try {
    phase.value = 'Đang thử tắt đèn';
    note('Kiểm tra xem LED trên bàn phím có tắt không.');
    await current.apply({...original,effect:model.lighting.off,brightness:0});
    await new Promise(resolve=>setTimeout(resolve,3400));
    for (const [name,color] of RGB_CHANNELS) {
      phase.value = 'Đang thử '+name.toLowerCase();
      note(phase.value+'. Quan sát LED trên bàn phím thật.');
      await current.apply({...original,effect:model.lighting.static,color,brightness:Math.round(model.lighting.maxBrightness*.45)});
      await new Promise(resolve=>setTimeout(resolve,3200));
    }
  } finally {
    phase.value = '';
    if (current.device.opened) await current.apply(original,{modeOnly:true});
  }
  note('Đã thử tắt LED, đỏ, xanh lá và xanh lam. Đã gửi lại cấu hình trước đó.');
}));
