// Replaces the template's App.tsx in CI: brings the tunnel up and down and logs each step.
import React, { useEffect } from 'react';
import { Text } from 'react-native';
import WireGuard from 'react-native-wireguard-vpn';

const log = (step: string, value: unknown) => console.log(`WGTEST ${step} ${JSON.stringify(value)}`);

async function run() {
  try {
    await WireGuard.initialize();
    log('before', await WireGuard.getStatus());
    await WireGuard.connect({
      // Throwaway test keys. 192.0.2.1 is reserved for documentation, so nothing answers.
      privateKey: 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=',
      publicKey: 'ZGVmZ2hpamtsbW5vcHFyc3R1dnd4eXp7fH1+f4CBgoM=',
      presharedKey: 'QEFCQ0RFRkdISUpLTE1OT1BRUlNUVVZXWFlaW1xdXl8=',
      serverAddress: '192.0.2.1',
      serverPort: 51820,
      address: '10.64.0.1/32',
      allowedIPs: ['10.64.0.0/24'],
    });
    log('connected', await WireGuard.getStatus());
    await WireGuard.disconnect();
    log('disconnected', await WireGuard.getStatus());
  } catch (error) {
    log('error', String(error));
  }
  try {
    await WireGuard.connect({
      privateKey: 'not-a-key-but-secret',
      publicKey: 'x',
      serverAddress: '192.0.2.1',
      serverPort: 51820,
      allowedIPs: ['10.64.0.0/24'],
    });
  } catch (error) {
    log('badkey', String(error));
  }
  log('done', true);
}

export default function App() {
  useEffect(() => {
    run();
  }, []);
  return <Text>WireGuard test</Text>;
}
