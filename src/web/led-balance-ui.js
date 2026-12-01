const balanceStorageKey = 'luma60.balance.'+model.id;
let ledBalance = NEUTRAL_LED_BALANCE.slice();
const balanceSliders = [...document.querySelectorAll('[data-led-channel]')];

try {
  const saved = JSON.parse(localStorage.getItem(balanceStorageKey));
  if (Array.isArray(saved) && saved.length === 3 && saved.every(value=>Number.isInteger(value) && value>=25 && value<=100)) {
    ledBalance = saved;
  }
} catch { /* Retain neutral balance when storage is unavailable. */ }

function showBalance() {
  balanceSliders.forEach((slider,index) => {
    slider.value = ledBalance[index];
    $(slider.id+'-out').value = ledBalance[index]+'%';
  });
}

function changeBalance(next) {
  ledBalance = next;
  showBalance();
  drawPreview(performance.now());
  try { localStorage.setItem(balanceStorageKey,JSON.stringify(ledBalance)); } catch { /* USB updates still work. */ }
  queueLighting(draft);
}

balanceSliders.forEach((slider,index) => slider.addEventListener('input',() => {
  changeBalance(ledBalance.map((value,channel)=>channel === index ? Number(slider.value) : value));
}));
$('reset-balance').addEventListener('click',()=>changeBalance(NEUTRAL_LED_BALANCE.slice()));
showBalance();
