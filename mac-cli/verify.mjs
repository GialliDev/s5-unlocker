// Compare native JavaScriptCore results with the original website in Node/V8.
// Node is a development-only dependency for this comparison.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createContext, runInContext} from 'node:vm';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';

const root = new URL('./', import.meta.url);
const native = promisify(execFile)(fileURLToPath(new URL('build/s5-unlocker', root)), ['--self-test'], {timeout: 600000});
const html = readFileSync(new URL('../docs/index.html', root), 'utf8');
const original = html.split('<script>')[1].split('</script>')[0];
const pure = original.slice(original.indexOf('  const VID'), original.indexOf('  const $ ='));
const vectors = readFileSync(new URL('test.js', root), 'utf8').split('async function testFlows()')[0];
const context = createContext({atob});
runInContext(pure + vectors + `
  globalThis.expected = patchVectors({collectV24Patches, buildPostboot2V24HybridImage,
    buildRamCommandBuffer, buildCopyBlob, sha256Hex, PB2});
`, context);
const {stdout} = await native;
const actual = JSON.parse(stdout);
assert.equal(actual.flows, 'passed');
assert.equal(actual.profiles, context.expected.count);
assert.equal(actual.digest, context.expected.digest);
console.log(`${actual.profiles} profiles match the original website byte for byte. Simulated USB workflows passed.`);
console.log(`Combined patch digest ${actual.digest}`);
