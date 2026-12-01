// DuckBread lighting packets and 60% matrix adapted from MIT-licensed mad68-linux.
// The 373B:1054 matrix and VIA version were checked on a connected MAD60 HE RGB.
const MAD60 = {
  id: '373B:1054',
  name: 'MAD60 HE RGB',
  matrix: {rows:5, columns:14},
  colorPacketKeys: 8,
  gridUnits: 60,
  lutSampleKeys: [0,4,16,34,62],
  lighting: {custom:1, static:2, off:0, spectrumBreathing:26, colorStream:28, maxBrightness:210, minSpeed:1, maxSpeed:255},
  filter: {vendorId:0x373b, productId:0x1054, usagePage:0xff60, usage:0x61},
  rows: [
    ['Esc','1','2','3','4','5','6','7','8','9','0','−','=','Backspace'],
    ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
    ['Caps','A','S','D','F','G','H','J','K','L',';',"'",null,'Enter'],
    ['Shift',null,'Z','X','C','V','B','N','M',',','.','/',null,'Shift'],
    ['Ctrl','Win','Alt',null,null,null,'Space',null,null,null,'Alt','Menu','Ctrl','Fn']
  ],
  widths: [{13:8},{0:6,13:6},{0:7,13:9},{0:9,13:11},{0:5,1:5,2:5,6:25,10:5,11:5,12:5,13:5}],
  effects: [
    [0,'Tắt đèn'],[1,'Tùy chỉnh từng phím'],[2,'Màu tĩnh',1],[3,'Tập trung',1],
    [4,'Cầu vồng dọc',1],[5,'Cầu vồng ngang',1],[6,'Nhịp thở',1,1],
    [7,'Sóng dải 1',1,1],[8,'Sóng dải 2',1,1],[9,'Vòng xoay 1',1,1],[11,'Vòng xoay 2',1,1],
    [13,'Đổi màu tuần hoàn',0,1],[19,'Xoáy màu 1',0,1],[23,'Xoáy màu 2',0,1],
    [25,'Giáng sinh'],[26,'Nhịp thở đa sắc',1,1],[28,'Dải màu chuyển động',1,1],
    [30,'Mưa kỹ thuật số'],[31,'Sáng khi gõ',1,1],[36,'Tỏa theo hình chữ thập',1,1],[39,'Cầu vồng khi gõ',0,1]
  ]
};
