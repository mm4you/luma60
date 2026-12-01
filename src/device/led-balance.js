const NEUTRAL_LED_BALANCE = [100,100,100];

function balanceColor(hex, balance) {
  return hexColor(rgb(hex).map((channel,index) => Math.round(channel*balance[index]/100)));
}
