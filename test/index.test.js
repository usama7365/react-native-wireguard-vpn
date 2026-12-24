const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const { join } = require('node:path');
const { test } = require('node:test');

const root = join(__dirname, '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

/** Load lib/index.js with a stand-in for react-native. */
function load(nativeModule) {
  const original = Module._load;
  Module._load = (request, ...rest) => request === 'react-native'
    ? { NativeModules: { WireGuardVpnModule: nativeModule }, Platform: { select: (o) => o.ios } }
    : original(request, ...rest);
  try {
    delete require.cache[require.resolve('../lib/index.js')];
    return require('../lib/index.js').default;
  } finally {
    Module._load = original;
  }
}

test('calls reach the native module with their arguments', async () => {
  const calls = [];
  const native = new Proxy({}, {
    get: (_, name) => async (...args) => { calls.push([name, ...args]); return name; },
  });
  const vpn = load(native);
  const config = { privateKey: 'k' };
  for (const name of ['initialize', 'disconnect', 'getStatus', 'isSupported']) {
    assert.equal(await vpn[name](), name);
  }
  await vpn.connect(config);
  assert.deepEqual(calls.at(-1), ['connect', config]);
  assert.equal(calls.length, 5);
});

test('a missing native module explains what to do', () => {
  assert.throws(() => load(undefined).initialize(), /doesn't seem to be linked[\s\S]*pod install/);
});

test('native code does not log: the config holds private keys', () => {
  assert.doesNotMatch(read('android/src/main/java/com/wireguardvpn/WireGuardVpnModule.kt'),
    /println|printStackTrace|\bLog\.[a-z]+\(/);
  assert.doesNotMatch(read('ios/WireGuardVpn.m'), /NSLog|os_log|printf/);
});

test('Expo is optional', () => {
  assert.equal(require('../package.json').peerDependenciesMeta.expo.optional, true);
});
