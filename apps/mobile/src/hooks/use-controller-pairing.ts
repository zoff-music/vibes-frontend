import type { RemoteSessionV2 } from '@vibes/models';
import { safeWrap } from '@vibes/shared';
import { useRequest } from '@vibes/shared/use-request';
import { type BarcodeScanningResult, useCameraPermissions } from 'expo-camera';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ControllerRemoteSession } from '@/hooks/use-controller-session';
import { triggerSelectionFeedback } from '@/lib/interaction-feedback';
import { pairController } from '@/requests/pair-controller';

interface ControllerPairingOptions {
  onPaired: (remoteId: string, session: RemoteSessionV2) => Promise<void>;
  session: ControllerRemoteSession | null;
  setError: (message: string) => void;
}

export interface ControllerPairingState {
  pairingCode: string;
  pairing: boolean;
  scanDetected: boolean;
  remoteId: string;
  scannerVisible: boolean;
}

export interface ControllerPairingActions {
  clearCredentials: () => void;
  handleScan: (result: BarcodeScanningResult) => void;
  openScanner: () => Promise<void>;
  resetScan: () => void;
  pair: () => Promise<void>;
  pairWithToken: (remoteId: string, pairingToken: string) => Promise<void>;
  setPairingCode: (code: string) => void;
  setRemoteId: (remoteId: string) => void;
  setScannerVisible: (visible: boolean) => void;
}

export function useControllerPairing({
  onPaired,
  session,
  setError,
}: ControllerPairingOptions): readonly [
  ControllerPairingState,
  ControllerPairingActions,
] {
  const [remoteId, setRemoteId] = useState(session?.id ?? '');
  const [pairingCode, setPairingCode] = useState('');
  const [scannerVisible, setScannerVisible] = useState(false);
  const [pairing, setPairing] = useState(false);
  const [scanDetected, setScanDetected] = useState(false);
  const pairingRef = useRef(false);
  const scanConsumedRef = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [, requestPairing] = useRequest(pairController);

  useEffect(() => {
    setRemoteId(session?.id ?? '');
  }, [session?.id]);

  const applyPairing = useCallback(
    async (nextRemoteId: string, result: RemoteSessionV2 | null) => {
      if (!result) return false;

      setScannerVisible(false);
      setError('');
      setRemoteId(nextRemoteId);
      await onPaired(nextRemoteId, result);

      return true;
    },
    [onPaired, setError],
  );

  const pair = useCallback(async () => {
    if (pairingRef.current) return;

    const normalizedRemoteId = remoteId.trim();
    const normalizedPairingCode = pairingCode.trim();

    if (!normalizedRemoteId) {
      setError('Enter the remote ID.');

      return;
    }

    if (!normalizedPairingCode) {
      setError('Enter the pairing code.');

      return;
    }

    pairingRef.current = true;
    setPairing(true);
    setError('');

    const result = await requestPairing(normalizedRemoteId, {
      pairingCode: normalizedPairingCode,
    });
    if (!result) return;

    if (!(await applyPairing(normalizedRemoteId, result.data))) {
      setError(result.error || 'Could not pair this remote.');
    }

    pairingRef.current = false;
    setPairing(false);
  }, [applyPairing, pairingCode, requestPairing, remoteId, setError]);

  const resetScan = useCallback(() => {
    if (pairingRef.current) return;

    scanConsumedRef.current = false;
    setScanDetected(false);
    setError('');
  }, [setError]);

  const openScanner = useCallback(async () => {
    if (pairingRef.current) return;

    if (!permission?.granted) {
      const nextPermission = await requestPermission();

      if (!nextPermission.granted) {
        setError('Camera access is required to scan a remote QR code.');

        return;
      }
    }

    resetScan();
    setScannerVisible(true);
  }, [permission?.granted, requestPermission, resetScan, setError]);

  const pairWithToken = useCallback(
    async (nextRemoteId: string, pairingToken: string) => {
      if (pairingRef.current) return;

      pairingRef.current = true;
      setPairing(true);
      setError('');
      setRemoteId(nextRemoteId);

      const result = await requestPairing(nextRemoteId, { pairingToken });
      if (!result) return;

      if (!(await applyPairing(nextRemoteId, result.data))) {
        setError(result.error || 'Could not pair this remote.');
      }

      pairingRef.current = false;
      setPairing(false);
    },
    [applyPairing, requestPairing, setError],
  );

  const handleScan = useCallback(
    ({ data }: BarcodeScanningResult) => {
      if (scanConsumedRef.current || pairingRef.current) return;

      scanConsumedRef.current = true;
      setScanDetected(true);
      void triggerSelectionFeedback();

      const [urlError, url] = safeWrap(() => new URL(data));

      if (urlError || !url) {
        setError('That QR code is not a valid Zoff remote pairing code.');

        return;
      }

      const scannedRemoteId = url.searchParams.get('remoteId') ?? '';
      const pairingToken = url.searchParams.get('pair') ?? '';

      if (!scannedRemoteId || !pairingToken) {
        setError('That QR code is missing its remote pairing details.');

        return;
      }

      void pairWithToken(scannedRemoteId, pairingToken);
    },
    [pairWithToken, setError],
  );

  const clearCredentials = useCallback(() => {
    setRemoteId('');
    setPairingCode('');
    setScannerVisible(false);
  }, []);

  return [
    {
      pairingCode,
      pairing,
      scanDetected,
      remoteId,
      scannerVisible,
    },
    {
      clearCredentials,
      handleScan,
      openScanner,
      resetScan,
      pair,
      pairWithToken,
      setPairingCode,
      setRemoteId,
      setScannerVisible,
    },
  ];
}
