// Executed only by --self-test. The simulated transport never opens USB hardware.
globalThis.testDone = false;
globalThis.testError = '';
function assert(value, message) { if (!value) throw new Error(message); }

function patchVectors(api) {
  const hashes = [];
  const hookWin = new Uint8Array([0, 32, 33, 240, 246, 251, 136, 177]);
  const add = opts => {
    const patch = api.collectV24Patches(opts);
    const image = api.buildPostboot2V24HybridImage(opts, hookWin);
    const ram = api.buildRamCommandBuffer(
      0,
      patch.all32.map(([a, , p]) => [a, p]),
      patch.all16.map(([a, , p]) => [a, p]),
      patch.copyBlob
    );
    hashes.push(api.sha256Hex(image) + api.sha256Hex(ram));
  };
  // Fix #32: stock 5.9K 23.98p (0x00F1) stays in the NTSC menu when
  // CinemaScope 24p is off, and appears exactly once when it is on.
  const stockQids = api.PB2.ui_wl.V23_STOCK_NTSC.map(([qid]) => qid);
  assert(stockQids.includes(0x00F1), 'V23_STOCK_NTSC missing stock 0x00F1 (#32)');
  const uiQids = opts => {
    const blob = api.collectV24Patches(opts).copyBlob;
    const view = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
    const out = [];
    for (let off = api.PB2.layout.ALLI_UI_OFF_IN_BLOB; view.getUint16(off, true) !== 0xFFFF; off += 8)
      out.push(view.getUint16(off, true));
    return out;
  };
  const baseNtsc = {res_key: '6k', bitrate: '200m', mode: 'standard', fhd120: true};
  assert(uiQids(baseNtsc).includes(0x00F1), 'NTSC menu lost stock 0x00F1 with scope24 disabled (#32)');
  for (const scope24_mode of ['scope_2398', 'scope_2400']) {
    const onList = uiQids({...baseNtsc, scope24: true, scope24_res: '6k_scope', scope24_mode, scope24_bitrate: '200m'});
    assert(onList.filter(q => q === 0x00F1).length === 1, 'NTSC menu duplicates 0x00F1 with scope24 enabled (#32)');
  }
  // v2.6: 3K Open Gate 24p (NTSC, QID 0x008D) and 25p (PAL, QID 0x008E)
  // appear in the dynamic menu list only when enabled, with tag bits
  // 0x8000 (og24) and 0x0080 (og25).
  const basePal = {res_key: '6k', bitrate: '200m', mode: 'pal_standard'};
  assert(!uiQids(baseNtsc).includes(0x008D), 'NTSC menu shows 0x008D with og24 disabled');
  assert(uiQids({...baseNtsc, og24: true, og24_bitrate: '200m'}).includes(0x008D), 'NTSC menu missing 0x008D with og24 enabled');
  assert(!uiQids(basePal).includes(0x008E), 'PAL menu shows 0x008E with og25 disabled');
  assert(uiQids({...basePal, og25: true, og25_bitrate: '200m'}).includes(0x008E), 'PAL menu missing 0x008E with og25 enabled');
  const tagOf = opts => api.collectV24Patches(opts).tag;
  assert((tagOf({...baseNtsc, og24: true}) & 0x8000) !== 0, 'og24 tag bit 0x8000 missing');
  assert((tagOf(baseNtsc) & 0x8000) === 0, 'og24 tag bit set while disabled');
  assert((tagOf({...basePal, og25: true}) & 0x0080) !== 0, 'og25 tag bit 0x0080 missing');
  assert((tagOf(basePal) & 0x0080) === 0, 'og25 tag bit set while disabled');
  const bitrates = ['200m', '150m', '100m', '72m'];
  const scope24ResList = ['6k_scope', '4k_scope', 'uhd_scope', '288k_scope'];
  const allAllIKeys = api.PB2.ui_wl.V23_ALLI_CATALOG.map(([k]) => k);
  const alliSets = [
    [],
    ['c4k_2400', '4k_2400', '4ka_2400', 'fhd_2400'],
    ['c4k_2398', 'c4k_2400', '4k_2398', '4k_2400', '4ka_2398', '4ka_2400'],
    allAllIKeys,
  ];
  const ntscOgHi = [
    {},
    {og48: true, og48_fps: '48.00p'},
    {og60: true, og48_fps: '59.94p'},
    {og48: true, og60: true, og48_fps: 'both'},
  ];
  let idx = 0;
  for (const res_key of ['6k', '46k', '42k', '384k', '288k']) {
    for (const bitrate of bitrates) {
      for (const fps of ['ntsc', 'true24', 'pal']) {
        for (const cinema of [false, true]) {
          for (const hdmi1080 of [false, true]) {
            const pal = fps === 'pal';
            const base = {
              res_key, bitrate, cinema, hdmi1080,
              mode: pal ? 'pal_standard' : 'standard',
              open_gate_true24: fps === 'true24',
              fhd120: !pal
            };
            const scope24_res = scope24ResList[idx % scope24ResList.length];
            const scope24_mode = (idx & 1) ? 'scope_2400' : 'scope_2398';
            const ogPick = ntscOgHi[idx % ntscOgHi.length];
            const alli_keys = alliSets[idx % alliSets.length];
            const s35_uhd48 = ((idx >> 1) & 1) === 1;
            const true24_4k = (idx & 1) === 0;
            const ana4k_lg = ((idx >> 2) & 1) === 1;
            const og24 = ((idx >> 3) & 1) === 1;
            idx++;
            if (pal) {
              const ogPal = (idx & 1) ? {og48: true, og48_fps: '50.00p', og48_bitrate: bitrate} : {};
              const og25Pick = ((idx >> 1) & 1) ? {og25: true, og25_bitrate: bitrate} : {};
              add({...base, ...ogPal, ...og25Pick});
              add({...base, ...ogPal, ...og25Pick, scope24: true, scope24_res, scope24_bitrate: bitrate});
              add({...base, ...ogPal, ...og25Pick, scope48: true, scope48_rate: '5000p', scope48_bitrate: bitrate});
              add({...base, ...ogPal, ...og25Pick, scope24: true, scope24_res, scope24_bitrate: bitrate,
                scope48: true, scope48_rate: '5000p', scope48_bitrate: bitrate});
            } else {
              const b = {
                ...base, ...ogPick, og48_bitrate: bitrate,
                s35_uhd48, s35_uhd48_bitrate: bitrate,
                og24, og24_bitrate: bitrate,
                true24_4k, ana4k_lg,
                all_i: alli_keys.length > 0, alli_keys
              };
              add(b);
              add({...b, scope24: true, scope24_res, scope24_mode, scope24_bitrate: bitrate});
              add({...b, scope48: true, scope48_rate: '4800p', scope48_exact: true, scope48_bitrate: bitrate});
              add({...b, scope24: true, scope24_res, scope24_mode, scope24_bitrate: bitrate,
                scope48: true, scope48_rate: '4800p', scope48_exact: true, scope48_bitrate: bitrate});
            }
          }
        }
      }
    }
  }
  // Exhaustive v2.6 runtime hook-layout matrix (NTSC: scope24 x scope48 x og48 x og60 x s35_uhd48 x og24).
  for (const scope24 of [false, true]) {
    for (const scope48 of [false, true]) {
      for (const og48 of [false, true]) {
        for (const og60 of [false, true]) {
          for (const s35_uhd48 of [false, true]) {
            for (const og24 of [false, true]) {
              add({
                res_key: '6k', bitrate: '200m', mode: 'standard', open_gate_true24: true, fhd120: true,
                true24_4k: true, ana4k_lg: true, all_i: true, alli_keys: allAllIKeys,
                scope24, ...(scope24 && {scope24_res: '6k_scope', scope24_mode: 'scope_2400', scope24_bitrate: '200m'}),
                scope48, ...(scope48 && {scope48_rate: '4800p', scope48_exact: true, scope48_bitrate: '150m'}),
                og48, og60, og48_fps: (og48 && og60) ? 'both' : (og60 ? '59.94p' : '48.00p'), og48_bitrate: '150m',
                s35_uhd48, s35_uhd48_bitrate: '100m',
                og24, og24_bitrate: '150m'
              });
            }
          }
        }
      }
    }
  }
  // Exhaustive PAL hook-layout matrix (scope24 x scope48 x og50 x og25) across bitrates.
  for (const scope24 of [false, true]) {
    for (const scope48 of [false, true]) {
      for (const og48 of [false, true]) {
        for (const og25 of [false, true]) {
          for (const br of bitrates) {
            add({
              res_key: '6k', bitrate: br, mode: 'pal_standard', fhd120: false,
              scope24, ...(scope24 && {scope24_res: '4k_scope', scope24_bitrate: br}),
              scope48, ...(scope48 && {scope48_rate: '5000p', scope48_bitrate: br}),
              og48, og48_fps: '50.00p', og48_bitrate: br,
              og25, og25_bitrate: br
            });
          }
        }
      }
    }
  }
  // Full cross-products of CinemaScope 24p/25p resolutions, modes, and bitrates + High-FPS bitrates.
  for (const scope24_res of scope24ResList) {
    for (const scope24_bitrate of bitrates) {
      add({res_key: '6k', bitrate: '200m', mode: 'pal_standard', fhd120: false,
        scope24: true, scope24_res, scope24_bitrate});
      for (const scope24_mode of ['scope_2398', 'scope_2400'])
        add({res_key: '6k', bitrate: '200m', mode: 'standard', fhd120: true, true24_4k: true,
          scope24: true, scope24_res, scope24_mode, scope24_bitrate});
    }
  }
  for (const br of bitrates) {
    add({res_key: '6k', bitrate: '200m', mode: 'standard', fhd120: true,
      scope48: true, scope48_rate: '4800p', scope48_exact: true, scope48_bitrate: br,
      og48: true, og60: true, og48_fps: 'both', og48_bitrate: br,
      s35_uhd48: true, s35_uhd48_bitrate: br});
  }
  // 3K Open Gate 24p (NTSC) / 25p (PAL) bitrates.
  for (const br of bitrates) {
    add({res_key: '6k', bitrate: '200m', mode: 'standard', fhd120: true,
      og24: true, og24_bitrate: br});
    add({res_key: '6k', bitrate: '200m', mode: 'pal_standard', fhd120: false,
      og25: true, og25_bitrate: br});
  }
  // Granular ALL-I catalog subsets + LongGOP toggles.
  for (const alli_keys of alliSets) {
    for (const true24_4k of [false, true]) {
      for (const ana4k_lg of [false, true]) {
        add({res_key: '6k', bitrate: '200m', mode: 'standard', open_gate_true24: true, fhd120: true,
          true24_4k, ana4k_lg, all_i: alli_keys.length > 0, alli_keys});
      }
    }
  }
  // 24-bit 48 kHz LPCM audio (MOV) across PAL, standard NTSC, and max-feature NTSC headroom check.
  const maxNtscOpts = {
    res_key: '46k', bitrate: '150m', mode: 'standard', cinema: true, hdmi1080: true,
    open_gate_true24: true, fhd120: true, true24_c4k: true, true24_4k: true, ana4k_lg: true,
    all_i: true, alli_keys: allAllIKeys,
    scope24: true, scope24_res: '4k_scope', scope24_mode: 'scope_2400', scope24_bitrate: '150m',
    scope48: true, scope48_rate: '4800p', scope48_exact: true, scope48_bitrate: '150m',
    og48: true, og60: true, og48_fps: 'both', og48_bitrate: '150m',
    s35_uhd48: true, s35_uhd48_bitrate: '100m',
    og24: true, og24_bitrate: '150m',
  };
  const maxWithoutAudio24 = api.collectV24Patches({...maxNtscOpts, audio24: false});
  const maxWithAudio24 = api.collectV24Patches({...maxNtscOpts, audio24: true});
  assert(maxWithAudio24.all32.length === maxWithoutAudio24.all32.length + 5, 'audio24 expected +5 u32 entries');
  assert(maxWithAudio24.all16.length === maxWithoutAudio24.all16.length + 3, 'audio24 expected +3 u16 entries');
  // v2.6: tag bit 0x8000 is effOg24 upstream, so audio24 sets no tag bit (tag bits are telemetry-only).
  assert(maxWithAudio24.tag === maxWithoutAudio24.tag, 'audio24 must not alter the v2.6 tag');
  add({...maxNtscOpts, audio24: true});
  add({...baseNtsc, audio24: true});
  add({res_key: '6k', bitrate: '200m', mode: 'pal_standard', fhd120: false, audio24: true});
  add({res_key: '46k', bitrate: '100m', mode: 'pal_standard', cinema: true, hdmi1080: true, audio24: true,
    scope24: true, scope24_res: '4k_scope', scope24_bitrate: '100m',
    scope48: true, scope48_rate: '5000p', scope48_bitrate: '100m',
    og48: true, og48_fps: '50.00p', og48_bitrate: '100m',
    og25: true, og25_bitrate: '100m'});
  const bytes = new Uint8Array(hashes.join('').split('').map(c => c.charCodeAt(0)));
  return {count: hashes.length, digest: api.sha256Hex(bytes)};
}

async function testFlows() {
  const api = engine.test;
  const memory = new Map();
  let writes = 0, transaction = null, responsePart = 0, connected = true, failWrite = false;
  const put16 = (address, value) => { memory.set(address >>> 0, value & 65535); };
  const get16 = address => memory.get(address >>> 0) ?? 65535;
  const put32 = (address, value) => { put16(address, value); put16(address + 2, value >>> 16); };
  const get32 = address => (get16(address) | get16(address + 2) << 16) >>> 0;
  const sum = bytes => bytes.slice(1, -2).reduce((s, b) => (s + b) & 255, 0);
  function stock() {
    memory.clear(); writes = 0; connected = true;
    for (const [address, allowed] of api.SIG_CHECKS) put16(address, allowed[0]);
    put16(0x866930E6, 0xD00A); put16(0x866930F0, 0x2805);
    [0x2000,0xF021,0xFBF6,0xB188].forEach((v,i) => put16(0x866930E8 + 2*i, v));
    put16(0x08AF70D8, 0);
    const patch = api.collectV24Patches(engine.profile().options);
    for (const [a,s] of patch.all32) put32(a,s);
    for (const [a,s] of patch.all16) put16(a,s);
    const bytes = api.makeStockPb216k();
    for (let i=0; i<bytes.length; i+=2) put16(0x876E7000+i, bytes[i] | bytes[i+1]<<8);
  }
  // Verify PB2 image classification for stock and v2.6 16 KiB hybrid images.
  assert(api.V24_HYBRID_SIZE === 16384, 'Expected 16 KiB PB2 hybrid image size');
  const fullPb2 = new Uint8Array(0x20000); fullPb2.fill(0xFF);
  fullPb2.set(api.makeStockPb216k(), 0);
  assert(api.classifyPb2(fullPb2).kind === 'stock', 'Stock PB2 classification failed');
  fullPb2.fill(0xFF);
  fullPb2.set(api.buildPostboot2V24HybridImage(engine.profile().options, new Uint8Array([0,32,33,240,246,251,136,177])), 0);
  assert(api.classifyPb2(fullPb2).kind === 'v26_16k', 'v26_16k PB2 classification failed');
  // Emulate the service-mode protocol at its frame boundary.
  const originalNative = native;
  globalThis.native = {
    decodeBase64: text => originalNative.decodeBase64(text),
    chooseDevice: () => ({ok:true, identity:'simulated'}),
    isOpen: () => connected,
    openDevice: () => ({ok:true}), configure: () => ({ok:true}),
    claim: () => ({ok:true, endpoints:[{type:'bulk',direction:'in',endpointNumber:2},{type:'bulk',direction:'out',endpointNumber:1}]}),
    prepare: () => ({ok:true}),
    write(endpoint, bytes) {
      assert(endpoint === 1 && bytes[bytes.length-2] === sum(bytes), 'Invalid outbound USB frame');
      const view = new DataView(new Uint8Array(bytes).buffer);
      transaction = {op: bytes[3], address: view.getUint32(4,true)};
      responsePart = 0;
      if (transaction.op === 0x9C) {
        if (failWrite) { failWrite = false; return {ok:false,error:'Injected USB write failure'}; }
        put16(transaction.address, view.getUint16(8,true)); writes++;
      }
      return {ok:true};
    },
    read(endpoint) {
      assert(endpoint === 2, 'Invalid input endpoint');
      const block = transaction.op === 0x5C;
      if (responsePart++ === 0) return {ok:true,bytes:[block ? 1 : 8]};
      const bytes = new Uint8Array(block ? 1030 : 16);
      bytes[0] = block ? 1 : 8; bytes[2] = 255;
      bytes[3] = block ? 5 : transaction.op === 0x9B ? 0x36 : 0;
      const view = new DataView(bytes.buffer);
      if (block) for (let i=0; i<1024; i+=2) view.setUint16(4+i,get16(transaction.address+i),true);
      else if (transaction.op === 0x9B) view.setUint16(4,get16(transaction.address),true);
      bytes[bytes.length-2] = sum(Array.from(bytes));
      return {ok:true,bytes:Array.from(bytes)};
    }
  };
  async function click(id) {
    const row = terminal.snapshot().rows.find(r => r.id === id);
    assert(row && row.enabled, 'Action unavailable ' + id);
    await terminal.activate(id);
    assert(!terminal.error, terminal.error);
  }
  function view(name) { assert(engine.state().currentUi === name, 'Expected screen ' + name + ', got ' + engine.state().currentUi); }
  async function review() {
    for (const id of ['btnNextLook','btnNextSize','btnNextExtras','btnNextConfirm']) await click(id);
  }
  function runCameraStub() {
    if (engine.state().pendingAction.startsWith('ram_')) {
      const base = api.SRC_RAM;
      for (const [offset,width] of [[api.RAM_CMD_U32_OFF,4],[api.RAM_CMD_U16_OFF,2]]) {
        for (let at=base+offset; get32(at); at+=8) {
          if (width === 4) put32(get32(at),get32(at+4));
          else put16(get32(at),get16(at+4));
        }
      }
      for (let i=0; i<get32(base+8); i+=2) put16(api.PB2.layout.COPY_DST_UNCACHED+i,get16(base+api.RAM_CMD_COPY_OFF+i));
      put32(api.STATUS_ADDR+8,api.RAM_MAGIC);
    } else {
      for (let i=0; i<api.V24_HYBRID_SIZE; i+=2) put16(api.RB_RAM+i,get16(api.SRC_RAM+i));
      put32(api.STATUS_ADDR+8,0); put32(api.STATUS_ADDR+12,0x44414F4C); put32(api.STATUS_ADDR+16,1);
      put32(api.STATUS_ADDR+20,api.FLASH_DONE_MAGIC);
    }
    put32(api.STATUS_ADDR+0,1); put32(api.STATUS_ADDR+4,0);
    put16(0x866930EA,0xF021); put16(0x866930EC,0xFBF6);
  }
  stock();
  assert(terminal.snapshot().rows.some(r => r.id === 'ackDisclaimer'), 'Missing disclaimer');
  await terminal.activate('btnAcceptDisclaimer'); view('disclaimer');
  await click('ackDisclaimer'); await click('btnAcceptDisclaimer');
  await click('btnCompat'); view('waiting');
  assert(writes === 0, 'Compatibility check wrote to camera');
  assert(elements.get('waitingHint').textContent.includes('compatible'), 'Compatibility failed');
  await click('btnConnect'); view('ready');
  await click('btnNextLook'); await click('btnRegionPal');
  await click('btnNextSize'); await click('btnRes46k'); await click('ogBr72');
  await click('btnNextExtras');
  // PAL exposes CinemaScope 25p/50p and 3K Open Gate 50p, but hides NTSC-only extras and FPS selectors.
  const palExtras = terminal.snapshot().rows;
  assert(palExtras.some(r => r.id === 'btnToggleScope24' && r.text.includes('25p')), 'PAL missing CinemaScope 25p');
  assert(palExtras.some(r => r.id === 'btnToggleScope48' && r.text.includes('50p')), 'PAL missing CinemaScope 50p');
  assert(palExtras.some(r => r.id === 'btnToggleOg24' && r.text.includes('25.00p')), 'PAL missing 3K Open Gate 25p');
  assert(palExtras.some(r => r.id === 'btnToggleOg48' && r.text.includes('50p')), 'PAL missing 3K Open Gate 50p');
  assert(palExtras.some(r => r.id === 'btnToggleAudio24'), 'PAL missing 24-bit audio toggle');
  for (const ntscOnly of ['btnToggleS35_48','btnToggleTrue24_c4k','btnToggleTrue24_4k','btnToggleAna4kLg','btnToggleAllI'])
    assert(!palExtras.some(r => r.id === ntscOnly), 'PAL exposes NTSC option ' + ntscOnly);
  await click('btnEditScope24'); await click('btnToggleScope48'); await click('btnToggleAudio24'); await click('btnToggleOg24'); await click('og24Br72'); await click('btnToggleOg48'); await click('og48Br100');
  const palOpen = terminal.snapshot().rows;
  for (const ntscId of ['sc24_2398','sc24_2400','sc48_4795','sc48_4800','sc48_5994','og48Fps48','og48Fps60','og48FpsBoth'])
    assert(!palOpen.some(r => r.id === ntscId), 'PAL exposes NTSC FPS option ' + ntscId);
  await click('btnNextConfirm');
  const palOpts = engine.profile().options;
  assert(!palOpts.fhd120 && !palOpts.all_i && !palOpts.s35_uhd48 && !palOpts.true24_c4k && !palOpts.true24_4k && !palOpts.ana4k_lg
    && palOpts.audio24 && palOpts.scope24 && palOpts.scope48 && palOpts.scope48_rate === '5000p'
    && palOpts.og48 && !palOpts.og60 && palOpts.og48_fps === '50.00p' && palOpts.og48_bitrate === '100m'
    && palOpts.og25 && !palOpts.og24 && palOpts.og25_bitrate === '72m'
    && palOpts.bitrate === '72m', 'PAL profile mismatch');
  stock();
  await click('btnUnlockRam'); view('commit');
  await click('btnVerify'); view('commit'); // Menu has not been opened yet.
  await click('btnCancelCommit'); view('ready');
  assert(get16(0x866930EA) === 0xF021, 'Cancel did not restore hook');
  await click('btnUnlockRam'); runCameraStub(); await click('btnVerify'); view('ram_armed');
  // v2.5.1 uninstall guard: removing from an unlocked mode offers Remove anyway.
  put16(0x08CC553A, 0x00F1);
  await click('btnRestoreRam'); view('ram_armed');
  assert(terminal.snapshot().rows.some(r => r.id === 'btnForceRestoreRam'), 'Missing Remove-anyway fallback');
  await click('btnForceRestoreRam'); runCameraStub(); await click('btnVerify'); view('ready');
  put16(0x08CC553A, 0xFFFF);
  await click('btnUnlockRam'); runCameraStub(); await click('btnVerify'); view('ram_armed');
  await click('btnRestoreRam'); runCameraStub(); await click('btnVerify'); view('ready');
  const patch = api.collectV24Patches(engine.profile().options);
  for (const [a,s] of patch.all32) assert(get32(a) === s >>> 0, 'RAM restore u32 mismatch');
  for (const [a,s] of patch.all16) assert(get16(a) === (s & 65535), 'RAM restore u16 mismatch');
  // Exercise NTSC v2.6 features: C4K 24p, CS4K 48.00p, 3K Open Gate 24p/48p/60p, S35 4K 48p, 4K-A 4:3, and granular ALL-I.
  for (let i = 0; i < 3; i++) await click('btnWizardBack');
  await click('btnRegionNtsc');
  await click('btnNextSize'); await click('btnNextExtras');
  const ntscExtras = terminal.snapshot().rows;
  assert(ntscExtras.some(r => r.id === 'btnToggleScope48' && r.text.includes('48.00p')), 'NTSC missing CS4K 48.00p');
  assert(ntscExtras.some(r => r.id === 'btnToggleOg24' && r.text.includes('24.00p')), 'NTSC missing 3K Open Gate 24p');
  assert(ntscExtras.some(r => r.id === 'btnToggleOg48' && r.text.includes('48p / 60p')), 'NTSC missing 3K Open Gate 48p/60p');
  assert(ntscExtras.some(r => r.id === 'btnToggleAudio24'), 'NTSC missing 24-bit audio toggle');
  for (const hiddenId of ['sc48_4795','sc48_4800','sc48_5994'])
    assert(!ntscExtras.some(r => r.id === hiddenId), 'Legacy CinemaScope 48p FPS selector visible: ' + hiddenId);
  await click('og48FpsBoth'); await click('og48Br150');
  await click('og24Br150'); // Already on from the PAL pass; just switch bitrate.
  await click('btnToggleS35_48'); await click('s35Br100');
  await click('btnToggleAna4kLg');
  await click('btnToggleAllI');
  assert(terminal.snapshot().rows.some(r => r.id === 'alliFmtC4k' && r.kind === 'toggle'), 'ALL-I format pill not rendered as toggle');
  await click('alliFmtFhd'); await click('alliRate24');
  await click('btnNextConfirm');
  const ntscOpts = engine.profile().options;
  assert(ntscOpts.fhd120 && ntscOpts.audio24 && ntscOpts.scope48 && ntscOpts.scope48_rate === '4800p' && ntscOpts.scope48_exact
    && ntscOpts.og48 && ntscOpts.og60 && ntscOpts.og48_bitrate === '150m'
    && ntscOpts.og24 && !ntscOpts.og25 && ntscOpts.og24_bitrate === '150m'
    && ntscOpts.s35_uhd48 && ntscOpts.s35_uhd48_bitrate === '100m'
    && ntscOpts.true24_c4k && ntscOpts.true24_4k && ntscOpts.ana4k_lg && ntscOpts.all_i
    && ntscOpts.alli_keys.join(',') === 'c4k_2398,c4k_2400,4k_2398,4k_2400,4ka_2398,4ka_2400',
    'NTSC v2.6 profile mismatch');
  stock();
  await click('btnUnlockRam'); runCameraStub(); await click('btnVerify'); view('ram_armed');
  await click('btnSwitchToPersistent'); runCameraStub(); await click('btnVerify'); view('ready');
  assert(engine.profile().installMode === 'persistent', 'Switch to Always On lost selection');
  await review();
  await terminal.activate('btnInstallFlash'); view('ready'); // Acknowledgement required.
  await click('ackInstallFlash'); await click('btnInstallFlash'); view('commit');
  await click('btnCancelCommit'); view('ready');
  assert(get32(api.DIRTY_MARKER_ADDR) === 0xFFFFFFFF, 'Cancelled flash left dirty marker');
  await click('ackInstallFlash'); await click('btnInstallFlash');
  runCameraStub(); await click('btnCancelCommit'); view('persistent_armed'); // Commit won race.
  await click('btnChangePermOptions'); await review();
  await click('ackInstallFlash'); await click('btnInstallFlash');
  runCameraStub(); await click('btnVerify'); view('persistent_armed');
  await click('ackUninstallFlash');
  put16(0x08CC553A, 0x00F1);
  await click('btnUninstallFlash'); view('persistent_armed'); // Guard blocks uninstall from an unlocked mode.
  assert(terminal.snapshot().rows.some(r => r.id === 'btnForceUninstallFlash'), 'Missing uninstall Remove-anyway fallback');
  await click('btnForceUninstallFlash');
  runCameraStub(); await click('btnVerify'); view('uninstalled');
  put16(0x08CC553A, 0xFFFF);
  await click('btnDoneStartOverUninstall'); stock();
  // v2.5.2: SD plugins running on the camera block any change until the card is removed.
  // Simulate Always On installed (v2.6 image in PB2) with loader telemetry present.
  const plugImg = api.buildPostboot2V24HybridImage(engine.profile().options, new Uint8Array([0,32,33,240,246,251,136,177]));
  for (let i = 0; i < plugImg.length; i += 2) put16(0x876E7000 + i, plugImg[i] | plugImg[i + 1] << 8);
  put32(0x876EA7E0, 1); put32(0x876EA7E4, 0); put32(0x876EA7E8, 1);
  await click('btnConnect'); view('recovery');
  assert(elements.get('recoveryLead').textContent.includes('SD plugins'), 'Missing plugin-block recovery');
  stock(); await click('btnRecoveryReconnect'); view('ready');
  await click('tabModePersistent'); await review();
  await click('ackInstallFlash'); failWrite = true;
  await click('btnInstallFlash'); view('recovery');
  stock(); await click('btnRecoveryReconnect'); view('ready'); await review();
  put16(0x08AF70D8, 6); const before = writes;
  await click('btnUnlockRam'); view('ready'); assert(writes === before, 'Wrote while recording');
  put16(0x08AF70D8, 0); await click('btnUnlockRam'); view('commit');
  connected = false; terminal.disconnect(); view('recovery');
  assert(elements.get('recoveryLead').textContent.includes('5 seconds'), 'Missing disconnect recovery');
  stock(); put16(0x8647F5DC, 0); await click('btnRecoveryReconnect');
  assert(writes === 0 && engine.state().currentUi === 'recovery', 'Unsupported camera accepted');
  globalThis.native = originalNative;
}

(async () => {
  try {
    const result = patchVectors(engine.test);
    await testFlows();
    globalThis.testReport = JSON.stringify({profiles: result.count, digest: result.digest, flows: 'passed'});
  } catch (error) { globalThis.testError = String(error.stack || error); }
  globalThis.testDone = true;
})();
