#!/usr/bin/env python3
"""Embed the v2 source and screen data in the native executable."""
from html.parser import HTMLParser
from pathlib import Path
import hashlib
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parent


class Screens(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = {"tag": "root", "attrs": {}, "children": []}
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = {"tag": tag, "attrs": dict(attrs), "children": []}
        self.stack[-1]["children"].append(node)
        if tag not in {"meta", "link", "input", "br", "hr", "img"}:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i]["tag"] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        self.stack[-1]["children"].append(data)


def generate():
    html = (ROOT.parent / "docs/index.html").read_text()
    script = html.split("<script>", 1)[1].split("</script>", 1)[0]
    ending = "  setUi('disclaimer', 'Waiting');\n})();"
    if script.count(ending) != 1:
        raise RuntimeError("Website initialization changed. Review the native adapter.")
    # Export references only. All patch, protocol, and recovery functions are verbatim.
    exports = """
  globalThis.engine = {
    state: () => ({busy, commitPhase, currentUi, pendingAction, flashDirty}),
    profile: selectedProfile,
    test: {collectV24Patches, buildPostboot2V24HybridImage, buildRamCommandBuffer,
      buildCopyBlob, makeStockPb216k, classifyPb2, sha256Hex, SIG_CHECKS,
      PB2, V24_CORE_SIZE, V24_HYBRID_SIZE, SRC_RAM, RB_RAM, STATUS_ADDR, DIRTY_MARKER_ADDR,
      RAM_MAGIC, FLASH_DONE_MAGIC, RAM_CMD_U32_OFF, RAM_CMD_U16_OFF, RAM_CMD_COPY_OFF,
      STOCK_PB2_SHA256, STOCK_HOOK_SHA256}
  };
"""
    script = script.replace(ending, exports + ending)
    parser = Screens()
    parser.feed(html.split("<script>", 1)[0])
    bundle = "globalThis.screenTree = " + json.dumps(parser.root) + ";\n"
    bundle += (ROOT / "terminal.js").read_text() + "\n" + script
    build = ROOT / "build"
    build.mkdir(exist_ok=True)
    (build / "engine.js").write_text(bundle)
    for name, data in [("engine", bundle.encode()),
                       ("tests", (ROOT / "test.js").read_bytes())]:
        values = ",".join(str(b) for b in data)
        (build / (name + ".h")).write_text(
            f"static const unsigned char {name}_source[] = {{{values},0}};\n")
    digest = hashlib.sha256(html.encode()).hexdigest()
    match = re.search(r"<title>\s*S5 Unlocker\s+([^<]+?)\s*</title>", html)
    version = match.group(1) if match else "v2"
    (build / "version.h").write_text(
        f'#define WEBSITE_VERSION "{version}"\n#define WEBSITE_SHA256 "{digest}"\n')


if __name__ == "__main__":
    generate()
    subprocess.run(["xcrun", "clang", "-fobjc-arc", "-Wall", "-Wextra",
                    "-Wno-deprecated-declarations", "-O2", "-framework", "Foundation",
                    "-framework", "IOKit", "-framework", "JavaScriptCore", "-lncurses",
                    str(ROOT / "s5.m"), "-o", str(ROOT / "build/s5-unlocker")], check=True)
    print(ROOT / "build/s5-unlocker")
