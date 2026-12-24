# react-native-wireguard-vpn

[![CI](https://github.com/usama7365/react-native-wireguard-vpn/actions/workflows/ci.yml/badge.svg)](https://github.com/usama7365/react-native-wireguard-vpn/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/react-native-wireguard-vpn)](https://www.npmjs.com/package/react-native-wireguard-vpn)
[![Downloads](https://img.shields.io/npm/dm/react-native-wireguard-vpn)](https://www.npmjs.com/package/react-native-wireguard-vpn)
[![MIT](https://img.shields.io/badge/license-MIT-lightgrey)](https://github.com/usama7365/react-native-wireguard-vpn/blob/main/LICENSE)

**Connect a React Native app to a WireGuard server, with one JavaScript API for Android and iOS.**

```ts
import WireGuard from 'react-native-wireguard-vpn';

await WireGuard.initialize();
await WireGuard.connect({
  privateKey: 'YOUR_PRIVATE_KEY',
  publicKey: 'SERVER_PUBLIC_KEY',
  serverAddress: 'vpn.example.com',
  serverPort: 51820,
  address: '10.64.0.2/32',
  allowedIPs: ['0.0.0.0/0', '::/0'],
  dns: ['1.1.1.1'],
});
```

- **Android:** a complete tunnel, using the official WireGuard library
- **iOS:** starts and controls a Packet Tunnel extension that you add in Xcode
- **Google Play's 16 KB page rule:** supported since 1.1.0
- **Expo:** config plugin included (development builds, not Expo Go)

> **Update to 1.1.0.** Versions 1.0.10 to 1.0.22 wrote the private key to the Android log, and all older
> versions lack 16 KB page support. See [Upgrading](#upgrading-to-110).

## Install

```sh
npm install react-native-wireguard-vpn
```

| Needs | Version |
| --- | --- |
| React Native | 0.73 or newer |
| Android | API 21 or newer |
| iOS | 12.0 or newer, and a paid Apple Developer account for the Network Extension |

Rebuild the app after installing. Reloading JavaScript is not enough.

### Android

The permissions and the VPN service are added to your app automatically.

Android asks the user once before an app may create a VPN. This package does not show that dialog yet,
so call [`VpnService.prepare()`](https://developer.android.com/reference/android/net/VpnService#prepare(android.content.Context))
from your activity before the first `connect()`. Without it, `connect()` fails with
`VPN_NOT_AUTHORIZED`.

### iOS

1. **Install CocoaPods dependencies** (required for the native module to link):
```bash
cd ios && pod install && cd ..
```
   Or from project root: `npx pod-install` (if you use `pod-install`).
   After adding the package, you must run `pod install` and **rebuild the app** (e.g. `npx expo run:ios` or build from Xcode).

2. Add the following entries to your Info.plist:
```xml
<key>NSLocalNetworkUsageDescription</key>
<string>This app requires access to network features for VPN functionality</string>
<key>UIBackgroundModes</key>
<array>
    <string>network-authentication</string>
    <string>network</string>
</array>
```

3. Add a **Packet Tunnel** Network Extension to your iOS project:
   - In Xcode: File → New → Target → **Network Extension** → **Packet Tunnel Provider**. Name it e.g. "WireGuardTunnel".
   - Set the extension target’s **Bundle Identifier** to `com.wireguardvpn.tunnel` (or the same value your app uses when starting the tunnel). The library uses `com.wireguardvpn.tunnel` by default in the native code.
   - In your **main app target**: Signing & Capabilities → "+" → add **Network Extensions** and enable **Packet Tunnel**.
   - Use a real device for testing; VPN/Network Extension often does not work in the simulator.

### Expo

```json
{
  "expo": {
    "plugins": ["react-native-wireguard-vpn"]
  }
}
```

Then run `npx expo prebuild --clean` and make a development build. The plugin adds the iOS entitlements,
the Info.plist keys and the Android permissions. It does not create the Packet Tunnel target: do that
in Xcode, as described above.

## API

### Methods

#### `initialize(): Promise<void>`
Initializes the VPN service. Must be called before any other operations.

#### `connect(config: WireGuardConfig): Promise<void>`
Connects to the VPN using the provided configuration.

#### `disconnect(): Promise<void>`
Disconnects from the VPN.

#### `getStatus(): Promise<WireGuardStatus>`
Gets the current VPN connection status.

#### `isSupported(): Promise<boolean>`
Checks if WireGuard VPN is supported on the device.

### Events

`vpnStateChanged` (iOS + Android)

This event is emitted when the VPN/tunnel state changes.

Payload:
- `isConnected: boolean`
- `tunnelState: 'ACTIVE' | 'INACTIVE' | 'CONNECTING' | 'DISCONNECTING' | 'ERROR' | 'UNKNOWN'`
- `status: 'CONNECTED' | 'DISCONNECTED' | 'CONNECTING' | 'DISCONNECTING' | 'ERROR' | 'UNKNOWN'`

Example:

```ts
import { NativeEventEmitter, NativeModules } from 'react-native';

const emitter = new NativeEventEmitter(NativeModules.WireGuardVpnModule);

const sub = emitter.addListener('vpnStateChanged', (payload) => {
  console.log('vpnStateChanged', payload);
});

// sub.remove();
```

### Types

```typescript
interface WireGuardConfig {
  privateKey: string;
  publicKey: string;
  serverAddress: string;
  serverPort: number;
  address?: string | string[];  // optional; tunnel IP e.g. "10.64.0.1/32" (defaults to 10.64.0.1/32)
  allowedIPs: string[];         // routing only; use ::/0 for IPv6 default
  dns?: string[];
  mtu?: number;
  presharedKey?: string;
}

interface WireGuardStatus {
  isConnected: boolean;
  tunnelState:
    | 'ACTIVE'
    | 'INACTIVE'
    | 'CONNECTING'
    | 'DISCONNECTING'
    | 'ERROR'
    | 'UNKNOWN';
  status:
    | 'CONNECTED'
    | 'DISCONNECTED'
    | 'CONNECTING'
    | 'DISCONNECTING'
    | 'ERROR'
    | 'UNKNOWN';
  error?: string;
}
```

## Upgrading to 1.1.0

- **Private keys were logged.** From 1.0.10 to 1.0.22, `connect()` printed the whole configuration to the Android
  log, and an invalid key was repeated in the error message. If you collect device logs or send errors
  to a crash reporter, treat those keys as exposed and replace them.
- **16 KB pages.** From February 1, 2027, Google Play
  [does not accept updates](https://developer.android.com/guide/practices/page-sizes) without them for
  apps that target Android 15 or newer. The native WireGuard libraries here are now aligned to 16 KB.
  React Native's own libraries are too, from 0.77. Check your whole app with
  [`npx so16k app-release.apk`](https://github.com/usama7365/so16k).
- **React Native 0.72 is no longer supported.** Its Android build tools cannot process the new library.
- Expo is now optional, so npm no longer installs it into apps that do not use it.

## Limits

- On iOS, `address` and `presharedKey` are not passed to the extension yet.
- On iOS, the extension's bundle identifier must be `com.wireguardvpn.tunnel`.
- One tunnel and one peer at a time.

## Troubleshooting

### "The package doesn't seem to be linked"

Run `pod install` in `ios`, then rebuild the app. Expo Go cannot load native modules: use a development
build.

### "VPN_NOT_AUTHORIZED" (Android)

The user has not accepted Android's VPN dialog. See [Android](#android).

### "Bad address" (Android)

`address` is your own IP inside the tunnel, such as `10.64.0.2/32`: use the `Address` line from the
`[Interface]` section your provider gives you. `allowedIPs` is what to route through the VPN, such as
`0.0.0.0/0`. Do not swap them.

### `NEConfigurationErrorDomain Code=10` — "permission denied" (real device)

This comes from **iOS / Apple Developer**, not from JavaScript. Common fixes:

1. **Paid Apple Developer Program** — Packet Tunnel VPN usually needs an **enrolled paid** account ($99/year). A free “Personal Team” often cannot provision Network Extension entitlements correctly on device.

2. **Developer Portal — App IDs** — For **both** the main app and the **Packet Tunnel extension** target:
   - Register each Bundle ID at [developer.apple.com](https://developer.apple.com/account/resources/identifiers/list).
   - Enable **Network Extensions** (and **Packet Tunnel** as needed) on **each** App ID that participates in the VPN.

3. **Provisioning profiles** — After changing capabilities, **regenerate** Development/Distribution profiles, download them (or let Xcode refresh), then **clean build** (Product → Clean Build Folder) and reinstall on the device.

4. **Extension Bundle ID must match the library** — The native code uses `providerBundleIdentifier` **`com.wireguardvpn.tunnel`**. Your extension target’s Bundle Identifier must be **exactly** that, **or** you must change `WireGuardVpn.m` (and rebuild the pod) to match your extension ID (e.g. `com.yourcompany.yourapp.tunnel`).

5. **Capabilities in Xcode** — For WireGuard-style tunnels you need **Network Extensions → Packet Tunnel**. **Personal VPN** is a different API; you can try **removing Personal VPN** if you only use a custom Packet Tunnel, to avoid entitlement mismatches. **App Proxy** is not required for Packet Tunnel only — enable only what your provisioning profile actually includes.

6. **Team & signing** — Main app and extension must use the **same team**, correct **Signing Certificate**, and profiles that include Network Extension entitlements.

## How it is tested

Every change builds real apps on React Native 0.73, 0.76 and 0.89. The newest one runs on an Android
emulator with 16 KB pages, where the tunnel is brought up and down, and the device log is searched for
keys. The iOS code is not covered by these tests.

```sh
npm install
npm test
```

Bug reports are welcome. Please remove your keys from any configuration you paste.

## License

[MIT](https://github.com/usama7365/react-native-wireguard-vpn/blob/main/LICENSE)

WireGuard is a registered trademark of Jason A. Donenfeld. This project is not affiliated with it.
