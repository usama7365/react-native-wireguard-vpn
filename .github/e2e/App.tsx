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
      privateKey: 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHn8=',
      publicKey: 'HIgo9xNzJMWLKASShiTqIybxZ0U3wGLiUeJ1PKf8ykw=',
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
  log('done', true);
}

export default function App() {
  useEffect(() => {
    run();
  }, []);
  return <Text>WireGuard test</Text>;
}
