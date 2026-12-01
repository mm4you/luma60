import json
import pathlib
import sys
from playwright.sync_api import expect, sync_playwright

root = pathlib.Path(__file__).resolve().parents[1]
page_url = (root / "dist" / "Luma60.html").as_uri()
preview = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None

mock_hid = """
(() => {
  const device = new EventTarget();
  Object.assign(device, { vendorId: 0x373b, productId: 0x1054,
    collections: [{usagePage: 0xff60, usage: 0x61}], opened: false,
    async open() { this.opened = true; }, async close() { this.opened = false; } });
  let light = [19,0,127,156,0,0,210];
  const colors = new Uint8Array(210);
  const commands = [];
  const frames = [];
  const levels = [0,4,12,26,48,80,125,183,255];
  const gamma = value => {
    const stop = Math.min(7,Math.floor(value/32));
    return Math.round(levels[stop]+(levels[stop+1]-levels[stop])*(value-stop*32)/(stop===7?31:32));
  };
  device.sendReport = async (id, payload) => {
    if (id !== 0 || payload.length !== 32) throw new Error('Wrong HID packet');
    const [a,b,c,d,e] = payload;
    const reply = payload.slice();
    commands.push([a,b,c]);
    if (a === 1) reply[2] = 9;
    if (a === 8 && b === 0x41) reply.set(light,2);
    if (a === 7 && b === 0x41) {
      light = [...payload.slice(2,9)];
      frames.push(light);
    }
    if (a === 8 && b === 0x45) reply.set(colors.slice((c*14+d)*3,(c*14+d+e)*3),5);
    if (a === 7 && b === 0x42) {
      for (let i = 0; i < e; i++) {
        const input = [...payload.slice(5+i*3,8+i*3)];
        const max = Math.max(...input);
        const slot = (c*14+d+i)*3;
        if (slot<colors.length) colors.set(input.map(v=>max ? Math.round(v*gamma(max)/max) : 0),slot);
      }
    }
    device.dispatchEvent(new MessageEvent('inputreport',{data:new DataView(reply.buffer)}));
  };
  const send = device.sendReport;
  device.sendReport = async (id,payload) => {
    const original = device.dispatchEvent.bind(device);
    device.dispatchEvent = e => {
      Object.defineProperty(e,'reportId',{value:0});
      return original(e);
    };
    try { await send(id,payload); } finally { delete device.dispatchEvent; }
  };
  const hid = new EventTarget();
  hid.requestDevice = async ({filters}) => {
    if (filters.length !== 1 || filters[0].productId !== 0x1054) throw new Error('Wrong filter');
    return [device];
  };
  Object.defineProperty(navigator,'hid',{value:hid});
  window.mock = {device,hid,colors,commands,frames};
})();
"""

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", headless=True)
    desktop = browser.new_page(viewport={"width": 1240, "height": 790}, reduced_motion="reduce",color_scheme="light")
    errors = []
    desktop.on("pageerror", lambda error: errors.append(str(error)))
    desktop.goto(page_url)
    assert desktop.evaluate("isSecureContext && 'hid' in navigator")
    assert desktop.locator(".key").count() == 61
    size = desktop.get_by_role('button',name='W',exact=True).bounding_box()
    assert abs(size['width']-size['height']) < 2, size
    assert desktop.locator("h1").inner_text() == "Luma60"
    assert desktop.locator('#stage-title').inner_text() == 'Xem trước'
    assert not desktop.locator("#apply").is_enabled()
    desktop.get_by_role("button", name="WASD", exact=True).click()
    assert desktop.locator("#count").inner_text() == "4 phím được chọn"
    desktop.get_by_role("button", name="Màu #86F6B7", exact=True).click()
    assert desktop.get_by_role("button", name="W", exact=True).evaluate(
        "(key) => key.style.getPropertyValue('--led')"
    ) == "rgb(102,187,139)"
    desktop.locator("#undo").click()
    desktop.locator("#redo").click()
    assert desktop.evaluate("document.fonts.load('590 12px Obel\\ Mono').then(fonts => fonts.length)") == 1
    if preview:
        desktop.locator("#tab-lut").click()
        desktop.screenshot(path=str(preview), full_page=True)
        desktop.get_by_role('button',name='Chuyển sang giao diện tối').click()
        assert desktop.locator("html").get_attribute("data-theme") == "dark"
        desktop.screenshot(path=str(preview.with_stem(preview.stem+"-dark")), full_page=True)
        desktop.reload()
        assert desktop.locator('html').get_attribute('data-theme') == 'dark'
        desktop.get_by_role('button',name='Chuyển sang giao diện sáng').click()
        desktop.get_by_role("button", name="WASD", exact=True).click()
        desktop.get_by_role("button", name="Màu #86F6B7", exact=True).click()
    with desktop.expect_download() as download:
        desktop.locator('#preset-menu summary').click()
        desktop.locator("#export").click()
    preset = json.loads(pathlib.Path(download.value.path()).read_text("utf-8"))
    assert preset["colors"][16] == "#86F6B7"
    desktop.locator("#tab-effect").click()
    desktop.locator("#effect").select_option("2")
    assert desktop.locator('#test-rgb').is_visible()
    desktop.locator("#preset-file").set_input_files(
        {"name":"round-trip.json", "mimeType":"application/json", "buffer":json.dumps(preset).encode()}
    )
    assert desktop.locator("#effect").input_value() == "1"
    desktop.locator("#preset-file").set_input_files(
        {"name":"invalid.json", "mimeType":"application/json", "buffer":b"{}"}
    )
    assert desktop.locator("#message").get_attribute("data-error") == "true"
    assert not errors, errors

    mobile = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    mobile.goto(page_url)
    assert mobile.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert mobile.locator(".board-window").evaluate("e => e.scrollWidth > e.clientWidth")
    assert mobile.locator("#panel-lut").is_visible()
    mobile.locator("#tab-key").click()
    assert mobile.locator("#hex").is_visible()

    connected = browser.new_page()
    connected.add_init_script(mock_hid)
    connected.goto(page_url)
    connected.locator("#connect").click()
    expect(connected.locator('#connection-label')).to_have_text('MAD60 HE RGB')
    assert connected.locator("#effect").input_value() == "19"
    connected.get_by_role("button",name="LUT-02",exact=True).click()
    expect(connected.locator('#message')).to_contain_text('LUT-02 đã áp dụng')
    assert connected.evaluate("Array.from(mock.colors.slice(48,51))") == [19,255,22]
    assert not connected.evaluate("mock.commands.some(c=>c[0]===3)")
    connected.locator('#tab-effect').click()
    connected.locator('.balance-panel summary').click()
    connected.locator('#gain-green').evaluate("e=>{e.value=50;e.dispatchEvent(new Event('input',{bubbles:true}));}")
    expect(connected.locator('#message')).to_contain_text('Đã áp dụng')
    assert connected.evaluate('mock.colors[49]') < 255
    assert connected.get_by_role('button',name='W',exact=True).evaluate(
        "key => getComputedStyle(key, '::after').backgroundColor"
    ) == 'rgb(19, 128, 22)'
    assert not connected.evaluate("mock.commands.some(c=>c[0]===3)")
    connected.locator("#save").click()
    expect(connected.locator('#message')).to_contain_text('xác nhận lưu')
    saved_colors = connected.evaluate('Array.from(mock.colors)')
    save_count = connected.evaluate('mock.commands.filter(c=>c[0]===3).length')
    connected.locator('#effect').select_option('28')
    expect(connected.locator('#message')).to_contain_text('Luma60 đang chạy dải màu')
    assert not connected.locator('#save').is_enabled()
    first_stream = connected.evaluate('Array.from(mock.colors)')
    assert first_stream[:3] != first_stream[18:21]
    expect(connected.locator('#test-rgb')).to_be_disabled()
    connected.wait_for_function('(first) => mock.colors.some((value,index)=>value!==first[index])', arg=first_stream)
    connected.locator('#host-stream').uncheck()
    expect(connected.locator('#message')).to_contain_text('Đã áp dụng')
    assert connected.evaluate('Array.from(mock.colors)') == saved_colors
    assert connected.evaluate('mock.frames.at(-1)[0]') == 28
    assert connected.evaluate('mock.commands.filter(c=>c[0]===3).length') == save_count
    assert connected.locator('#save').is_enabled()
    assert connected.evaluate("mock.commands.some(c=>c.join(',')==='3,150,18')")
    connected.locator('#brightness').evaluate("e=>{e.value=0;e.dispatchEvent(new Event('change',{bubbles:true}));}")
    expect(connected.locator('#message')).to_contain_text('Đã áp dụng')
    connected.wait_for_function("() => mock.frames.at(-1)[0] === 0")
    connected.locator('#brightness').evaluate("e=>{e.value=100;e.dispatchEvent(new Event('change',{bubbles:true}));}")
    connected.locator('#effect').select_option('26')
    expect(connected.locator('#message')).to_contain_text('Luma60 đang đổi màu')
    assert not connected.locator('#save').is_enabled()
    for _ in range(12):
        frames = connected.evaluate('mock.frames.filter(f=>f[0]===2)')
        if len({tuple(f[3:6]) for f in frames})>2 and len({f[6] for f in frames})>2:
            break
        connected.wait_for_timeout(125)
    else:
        raise AssertionError('Live breathing must change both RGB and brightness')
    connected.locator('#host-breathing').uncheck()
    expect(connected.locator('#message')).to_contain_text('Đã áp dụng')
    assert connected.evaluate('mock.frames.at(-1)[0]') == 26
    assert connected.locator('#save').is_enabled()
    connected.evaluate("""() => {
      const event = new Event('disconnect');
      Object.defineProperty(event,'device',{value:mock.device});
      mock.hid.dispatchEvent(event);
    }""")
    assert not connected.locator("#apply").is_enabled()
    browser.close()
print("OK: Chrome file origin, 61 keys, groups, colors, undo/redo, import/export, viewport, connect/apply/save/disconnect with mocked HID.")
