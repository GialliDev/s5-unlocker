// Screen state only. ncurses renders this data, and IOKit handles USB transfers.
const elements = new Map();
class ScreenNode {
  constructor(raw, parent = null) {
    this.tag = raw.tag;
    this.attrs = raw.attrs;
    this.parent = parent;
    this.id = this.attrs.id;
    this.className = this.attrs.class || '';
    this.disabled = 'disabled' in this.attrs;
    this.checked = false;
    this.style = {setProperty() {}};
    this.classList = {
      contains: name => this.className.split(/\s+/).includes(name),
      toggle: (name, force) => {
        const names = new Set(this.className.split(/\s+/).filter(Boolean));
        const on = force === undefined ? !names.has(name) : force;
        if (on) names.add(name); else names.delete(name);
        this.className = [...names].join(' ');
        return on;
      },
      add: name => this.classList.toggle(name, true),
      remove: name => this.classList.toggle(name, false)
    };
    this.children = raw.children.map(child => typeof child === 'string' ? child : new ScreenNode(child, this));
    if (this.id) elements.set(this.id, this);
  }
  get textContent() {
    return this.children.map(child => typeof child === 'string' ? child : child.textContent).join(' ');
  }
  set textContent(text) { this.children = [String(text)]; }
  set innerHTML(html) {
    // The only dynamic HTML in v2 is the two-item on-camera finish guide.
    this.children = [html.replace(/<\/li>/g, '\n').replace(/<[^>]*>/g, '')
      .replace(/&#8209;/g, '-').replace(/&nbsp;/g, ' ')
      .replace(/&rarr;/g, '→').replace(/&mdash;/g, '—')];
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
}
new ScreenNode(screenTree);
globalThis.document = {getElementById: id => elements.get(id)};
globalThis.atob = text => native.decodeBase64(text);

const usbListeners = new Map();
let device = null;
function checked(result) {
  if (!result.ok) throw new Error(result.error);
  return result;
}
globalThis.navigator = {usb: {
  async requestDevice() {
    const result = checked(native.chooseDevice());
    if (!device || device.identity !== result.identity) {
      device = {
        identity: result.identity,
        get opened() { return native.isOpen(); },
        configuration: null,
        async open() { checked(native.openDevice()); },
        async selectConfiguration(value) {
          checked(native.configure(value));
          this.configuration = {interfaces: []};
        },
        async claimInterface(value) {
          const result = checked(native.claim(value));
          this.configuration = {interfaces: [{alternate: {endpoints: result.endpoints}}]};
        },
        async controlTransferOut(setup) {
          checked(native.prepare(setup.index));
          return {status: 'ok'};
        },
        async transferOut(endpoint, data) {
          checked(native.write(endpoint, Array.from(data)));
          return {status: 'ok', bytesWritten: data.length};
        },
        async transferIn(endpoint, length) {
          const result = checked(native.read(endpoint, length));
          const bytes = new Uint8Array(result.bytes);
          return {status: 'ok', data: new DataView(bytes.buffer)};
        }
      };
    }
    return device;
  },
  addEventListener(name, callback) { usbListeners.set(name, callback); }
}};

const clean = text => text.replace(/\s+/g, ' ').trim();
function visible(node) {
  return node && !node.classList.contains('hidden') && (!node.parent || visible(node.parent));
}
globalThis.terminal = {
  error: '',
  running: false,
  disconnect() {
    if (device) usbListeners.get('disconnect')?.({device});
    device = null;
  },
  async activate(id) {
    const node = elements.get(id);
    if (!visible(node) || node.disabled || this.running || engine.state().busy) return;
    this.running = true;
    this.error = '';
    try {
      if (node.tag === 'input') {
        node.checked = !node.checked;
        await node.onchange?.();
      } else {
        await node.onclick?.();
      }
    } catch (error) {
      this.error = String(error.message || error);
    } finally {
      this.running = false;
    }
  },
  snapshot() {
    const rows = [];
    const add = (text, extra = {}) => { if (clean(text)) rows.push({text: clean(text), ...extra}); };
    // Visual separator between menu groups. Consecutive separators collapse.
    const sep = () => {
      if (!rows.length || rows[rows.length - 1].kind === 'separator') return;
      rows.push({text: '', kind: 'separator'});
    };
    const GROUP_DIVS = ['actions', 'choice-grid-2', 'region-tabs', 'res-strip', 'br-strip',
      'pill-group', 'sheet', 'sheet-row', 'drawer', 'ctrl-row', 'summary-box', 'list-card',
      'risk-box', 'frame-preview', 'prep-grid', 'prep-item', 'choice-grid'];
    function walk(node) {
      if (typeof node === 'string' || !visible(node)) return;
      if (['svg', 'style', 'script'].includes(node.tag)) return;
      if (node.tag === 'button') {
        const selected = ['active', 'active-ram', 'active-perm', 'on'].some(c => node.classList.contains(c));
        let label = node.attrs['aria-label'] || node.textContent;
        let role = 'choice';
        if (node.classList.contains('switch')) {
          role = 'toggle';
          let head = node.parent;
          while (head && !head.classList.contains('row-head')) head = head.parent;
          const findTitle = n => {
            if (typeof n === 'string') return null;
            if (n.classList.contains('row-title') && n.id) return n;
            for (const c of n.children) { const r = findTitle(c); if (r) return r; }
            return null;
          };
          const dynamicTitle = head && findTitle(head);
          if (dynamicTitle) label = 'Toggle ' + dynamicTitle.textContent;
        }
        else if (node.id && node.id.startsWith('alliFmt')) role = 'toggle';
        else if (node.classList.contains('btn-primary')) role = 'primary';
        else if (node.classList.contains('btn-signal')) role = 'danger';
        else if (node.classList.contains('btn-secondary')) role = 'secondary';
        else if (node.classList.contains('btn-subtle')) role = 'subtle';
        else if (node.classList.contains('back-link')) role = 'back';
        add(label, {id: node.id || '', enabled: !node.disabled, selected,
          kind: role === 'toggle' ? 'toggle' : 'button', role});
        return;
      }
      if (node.tag === 'label') {
        const input = elements.get(node.attrs.for);
        if (input) add(node.textContent, {id: input.id, enabled: !input.disabled, selected: input.checked, kind: 'check', role: 'check'});
        return;
      }
      if (node.classList.contains('prog')) {
        const bar = node.children.find(c => typeof c !== 'string');
        add('Progress ' + (bar?.style.width || '0%'), {kind: 'progress', role: 'status'});
        return;
      }
      if (node.id === 'permCameraGuide') {
        for (const line of node.textContent.split('\n')) add(line, {kind: 'guide', role: 'info'});
        return;
      }
      if (node.classList.contains('summary-row')) {
        add(node.children.filter(c => typeof c !== 'string').map(c => c.textContent).join('  ·  '), {kind: 'summary', role: 'info'});
        return;
      }
      if (node.classList.contains('connect-help-wrap')) {
        const link = node.children.find(c => typeof c !== 'string' && c.tag === 'a');
        const href = link?.attrs.href;
        const suffix = href ? ` (docs/${href.replace(/^\.\//, '')})` : '';
        add(node.textContent + suffix, {kind: link?.classList.contains('highlight') ? 'hint' : 'note', role: 'info'});
        return;
      }
      if (['p', 'h2', 'h3'].includes(node.tag) || node.id === 'stepCounter' || node.classList.contains('ctrl-lbl')) {
        const isHeading = /^h/.test(node.tag);
        let kind = isHeading ? 'heading' : 'body';
        if (!isHeading) {
          if (node.id === 'stepCounter') kind = 'step';
          else if (node.classList.contains('ctrl-lbl')) kind = 'label';
          else if (node.classList.contains('kicker') || node.classList.contains('field-kicker')) kind = 'kicker';
          else if (node.classList.contains('hint-msg') || node.classList.contains('hint')) kind = 'hint';
          else if (node.classList.contains('reassure') || node.classList.contains('summary-note')) kind = 'note';
          else if (node.classList.contains('lead')) kind = 'lead';
          else if (node.className.includes('risk')) kind = 'warning';
          else if (['disc-title', 'prep-title', 'list-card-title'].some(c => node.classList.contains(c))) kind = 'heading';
        }
        add(node.textContent, {heading: isHeading || kind === 'heading', kind, role: 'info'});
        return;
      }
      if (node.tag === 'div' && GROUP_DIVS.some(c => node.classList.contains(c))) sep();
      for (const child of node.children) walk(child);
    }
    for (const node of elements.values()) if (node.tag === 'section' && visible(node)) walk(node);
    if (this.error) add(this.error, {kind: 'error', role: 'alert'});
    return {rows, status: elements.get('statusLabel').textContent,
      log: elements.get('logBox').textContent, ...engine.state(), running: this.running};
  }
};
