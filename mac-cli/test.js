// Executed only by --self-test. The simulated transport never opens USB hardware.
globalThis.testDone = false;
globalThis.testError = '';
function assert(value, message) { if (!value) throw new Error(message); }

function patchVectors(api) {
  const hashes = [];
  const hookWin = new Uint8Array([0, 32, 33, 240, 246, 251, 136, 177]);
  const add = opts => {
    const patch = api.collectV21Patches(opts);
    const copy = api.buildCopyBlob(patch.pal25, patch.hooksBlob, !!opts.all_i && !patch.pal25);
    const image = api.buildPostboot2V21Image(opts, hookWin);
    const ram = api.buildRamCommandBuffer(
      0,
      patch.all32.map(([a, , p]) => [a, p]),
      patch.all16.map(([a, , p]) => [a, p]),
      copy
    );
    hashes.push(api.sha256Hex(image) + api.sha256Hex(ram));
  };
  const bitrates = ['200m', '150m', '100m', '72m'];
  const scope24ResList = ['6k_scope', '4k_scope', 'uhd_scope', '288k_scope'];
  const ntscScope48Rates = ['4795p', '4800p', '5994p'];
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
            const scope48_rate = ntscScope48Rates[idx % ntscScope48Rates.length];
            idx++;
            if (pal) {
              add(base);
              // Isolated PAL CinemaScope 25p-only, 50p-only, and combined hook layouts.
              add({...base, scope24: true, scope24_res, scope24_bitrate: bitrate});
              add({...base, scope48: true, scope48_rate: '5000p', scope48_bitrate: bitrate});
              add({...base, scope24: true, scope24_res, scope24_bitrate: bitrate,
                scope48: true, scope48_rate: '5000p', scope48_bitrate: bitrate});
            } else {
              for (const all_i of [false, true]) {
                const b = {...base, all_i};
                add(b);
                // Independently disabled extras exercise different hook layouts (including #25).
                add({...b, scope24: true, scope24_res, scope24_mode, scope24_bitrate: bitrate});
                add({...b, scope48: true, scope48_rate, scope48_exact: scope48_rate === '4800p', scope48_bitrate: bitrate});
                add({...b, scope24: true, scope24_res, scope24_mode, scope24_bitrate: bitrate,
                  scope48: true, scope48_rate, scope48_exact: scope48_rate === '4800p', scope48_bitrate: bitrate});
              }
            }
          }
        }
      }
    }
  }
  // Full cross-products of CinemaScope resolutions, frame rates, and bitrates (NTSC + PAL).
  for (const scope24_res of scope24ResList) {
    for (const scope24_bitrate of bitrates) {
      add({res_key: '6k', bitrate: '200m', mode: 'pal_standard', fhd120: false,
        scope24: true, scope24_res, scope24_bitrate});
      for (const scope24_mode of ['scope_2398', 'scope_2400'])
        add({res_key: '6k', bitrate: '200m', mode: 'standard', fhd120: true, all_i: true,
          scope24: true, scope24_res, scope24_mode, scope24_bitrate});
      for (const scope48_bitrate of bitrates) {
        add({res_key: '6k', bitrate: '200m', mode: 'pal_standard', fhd120: false,
          scope24: true, scope24_res, scope24_bitrate,
          scope48: true, scope48_rate: '5000p', scope48_bitrate});
        for (const scope24_mode of ['scope_2398', 'scope_2400'])
          for (const scope48_rate of ntscScope48Rates)
            add({res_key: '6k', bitrate: '200m', mode: 'standard', fhd120: true, all_i: true,
              scope24: true, scope24_res, scope24_mode, scope24_bitrate,
              scope48: true, scope48_rate, scope48_exact: scope48_rate === '4800p', scope48_bitrate});
      }
    }
  }
  for (const scope48_bitrate of bitrates) {
    add({res_key: '6k', bitrate: '200m', mode: 'pal_standard', fhd120: false,
      scope48: true, scope48_rate: '5000p', scope48_bitrate});
    for (const scope48_rate of ntscScope48Rates)
      add({res_key: '6k', bitrate: '200m', mode: 'standard', fhd120: true, all_i: false,
        scope48: true, scope48_rate, scope48_exact: scope48_rate === '4800p', scope48_bitrate});
  }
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
    const patch = api.collectV21Patches(engine.profile().options);
    for (const [a,s] of patch.all32) put32(a,s);
    for (const [a,s] of patch.all16) put16(a,s);
    const bytes = api.makeStockPb28k();
    for (let i=0; i<bytes.length; i+=2) put16(0x876E7000+i, bytes[i] | bytes[i+1]<<8);
  }
  // Verify PB2 image classification for stock and v2.2.1 8 KiB images.
  const fullPb2 = new Uint8Array(0x20000); fullPb2.fill(0xFF);
  fullPb2.set(api.makeStockPb28k(), 0);
  assert(api.classifyPb2(fullPb2).kind === 'stock', 'Stock PB2 classification failed');
  fullPb2.fill(0xFF);
  fullPb2.set(api.buildPostboot2V21Image(engine.profile().options, new Uint8Array([0,32,33,240,246,251,136,177])), 0);
  assert(api.classifyPb2(fullPb2).kind === 'v21_8k', 'v21_8k PB2 classification failed');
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
      const base = 0x870F0000;
      for (const [offset,width] of [[api.RAM_CMD_U32_OFF,4],[api.RAM_CMD_U16_OFF,2]]) {
        for (let at=base+offset; get32(at); at+=8) {
          if (width === 4) put32(get32(at),get32(at+4));
          else put16(get32(at),get16(at+4));
        }
      }
      for (let i=0; i<get32(base+8); i+=2) put16(0x870DD200+i,get16(base+api.RAM_CMD_COPY_OFF+i));
      put32(0x870DD108,1380011314);
    } else {
      for (let i=0; i<api.V21_IMG_SIZE; i+=2) put16(0x870F2000+i,get16(0x870F0000+i));
      put32(0x870DD108,0); put32(0x870DD10C,0x44414F4C); put32(0x870DD110,1);
    }
    put32(0x870DD100,1); put32(0x870DD104,0);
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
  // PAL exposes CinemaScope 25p & 50p, but hides ALL-I and NTSC frame-rate selectors.
  const palExtras = terminal.snapshot().rows;
  assert(palExtras.some(r => r.id === 'btnToggleScope24' && r.text.includes('25p')), 'PAL missing CinemaScope 25p');
  assert(palExtras.some(r => r.id === 'btnToggleScope48' && r.text.includes('50p')), 'PAL missing CinemaScope 50p');
  assert(!palExtras.some(r => r.id === 'btnToggleAllI'), 'PAL exposes NTSC ALL-I');
  await click('btnEditScope24'); await click('btnToggleScope48');
  const palOpen = terminal.snapshot().rows;
  for (const ntscId of ['sc24_2398','sc24_2400','sc48_4795','sc48_4800','sc48_5994'])
    assert(!palOpen.some(r => r.id === ntscId), 'PAL exposes NTSC FPS option ' + ntscId);
  await click('btnNextConfirm');
  const palOpts = engine.profile().options;
  assert(!palOpts.fhd120 && !palOpts.all_i && palOpts.scope24 && palOpts.scope48 && palOpts.scope48_rate === '5000p' && palOpts.bitrate === '72m', 'PAL profile mismatch');
  stock();
  await click('btnUnlockRam'); view('commit');
  await click('btnVerify'); view('commit'); // Menu has not been opened yet.
  await click('btnCancelCommit'); view('ready');
  assert(get16(0x866930EA) === 0xF021, 'Cancel did not restore hook');
  await click('btnUnlockRam'); runCameraStub(); await click('btnVerify'); view('ram_armed');
  await click('btnRestoreRam'); runCameraStub(); await click('btnVerify'); view('ready');
  const patch = api.collectV21Patches(engine.profile().options);
  for (const [a,s] of patch.all32) assert(get32(a) === s >>> 0, 'RAM restore u32 mismatch');
  for (const [a,s] of patch.all16) assert(get16(a) === (s & 65535), 'RAM restore u16 mismatch');
  // Exercise NTSC ALL-I + CinemaScope 59.94p in Temporary and Always On flows.
  for (let i = 0; i < 3; i++) await click('btnWizardBack');
  await click('btnRegionNtsc');
  await click('btnNextSize'); await click('btnNextExtras');
  await click('sc48_5994'); await click('btnToggleAllI');
  await click('btnNextConfirm');
  const ntscOpts = engine.profile().options;
  assert(ntscOpts.fhd120 && ntscOpts.all_i && ntscOpts.scope48_rate === '5994p', 'NTSC v2.2.1 profile mismatch');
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
  await click('ackUninstallFlash'); await click('btnUninstallFlash');
  runCameraStub(); await click('btnVerify'); view('uninstalled');
  await click('btnDoneStartOverUninstall'); stock();
  await click('btnConnect'); await click('tabModePersistent'); await review();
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
