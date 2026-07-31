import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Feather } from '@expo/vector-icons';
import { theme } from '../constants/theme';

export type ScannedCardResult = {
  cardNumber: string;
  holderName: string;
  expiryMonth: string;
  expiryYear: string;
};

type CardScannerProps = {
  visible: boolean;
  bankName?: string;
  network?: string;
  holderHint?: string;
  onClose: () => void;
  onScanned: (result: ScannedCardResult) => void;
};

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

/** Demo OCR — generates a realistic PAN for the selected bank/network */
export function simulateCardOcr(input: {
  network?: string;
  holderHint?: string;
}): ScannedCardResult {
  const isMaster = (input.network || '').toLowerCase().includes('master');
  const prefix = isMaster ? '5412' : '4111';
  const mid = String(Math.floor(10000000 + Math.random() * 89999999));
  const last4 = String(Math.floor(1000 + Math.random() * 9000));
  const pan = `${prefix}${mid.slice(0, 8)}${last4}`.slice(0, 16);

  const now = new Date();
  const month = String(((now.getMonth() + 6) % 12) + 1).padStart(2, '0');
  const year = String(now.getFullYear() + 3);

  return {
    cardNumber: formatCardNumber(pan),
    holderName: (input.holderHint || 'ZARA AHMED').toUpperCase(),
    expiryMonth: month,
    expiryYear: year,
  };
}

export function CardScanner({
  visible,
  bankName,
  network,
  holderHint,
  onClose,
  onScanned,
}: CardScannerProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const scanLine = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      setScanning(false);
      scanLine.setValue(0);
      return;
    }
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [visible, permission, requestPermission, scanLine]);

  useEffect(() => {
    if (!scanning) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLine, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(scanLine, {
          toValue: 0,
          duration: 1100,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [scanning, scanLine]);

  const runScan = async () => {
    if (scanning) return;
    setScanning(true);

    try {
      if (cameraReady && cameraRef.current && !cameraError) {
        await cameraRef.current.takePictureAsync({
          quality: 0.4,
          shutterSound: false,
        });
      }
    } catch {
      // Picture is optional — demo OCR still completes
    }

    // Simulated OCR processing for the hackathon demo
    await new Promise((r) => setTimeout(r, 1600));

    const result = simulateCardOcr({ network, holderHint });
    setScanning(false);
    onScanned(result);
  };

  const showCamera = permission?.granted && !cameraError;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {showCamera ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            onCameraReady={() => setCameraReady(true)}
            onMountError={() => setCameraError(true)}
          />
        ) : (
          <View style={styles.fallbackBg}>
            <View style={styles.fallbackCard}>
              <Text style={styles.fallbackBank}>
                {bankName || 'Your bank'}
              </Text>
              <Text style={styles.fallbackPan}>••••  ••••  ••••  ••••</Text>
              <Text style={styles.fallbackHint}>
                {permission?.granted
                  ? 'Align your card in the frame to continue'
                  : 'Camera permission needed for live preview'}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.overlay} pointerEvents="box-none">
          <View style={styles.topBar}>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Feather name="x" size={22} color="#fff" />
            </Pressable>
            <View style={styles.topCopy}>
              <Text style={styles.title}>Scan your card</Text>
              <Text style={styles.subtitle}>
                Align the card inside the frame
                {bankName ? ` · ${bankName}` : ''}
              </Text>
            </View>
            <View style={{ width: 42 }} />
          </View>

          <View style={styles.frameWrap}>
            <View style={styles.frame}>
              <View style={[styles.corner, styles.tl]} />
              <View style={[styles.corner, styles.tr]} />
              <View style={[styles.corner, styles.bl]} />
              <View style={[styles.corner, styles.br]} />
              {scanning ? (
                <Animated.View
                  style={[
                    styles.laser,
                    {
                      transform: [
                        {
                          translateY: scanLine.interpolate({
                            inputRange: [0, 1],
                            outputRange: [8, 168],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              ) : null}
            </View>
          </View>

          <View style={styles.bottom}>
            {scanning ? (
              <View style={styles.scanningRow}>
                <ActivityIndicator color="#fff" />
                <Text style={styles.scanningText}>Reading card details…</Text>
              </View>
            ) : (
              <>
                {!permission?.granted ? (
                  <Pressable
                    style={styles.permBtn}
                    onPress={requestPermission}
                  >
                    <Text style={styles.permText}>Allow camera access</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  style={styles.capture}
                  onPress={runScan}
                  accessibilityRole="button"
                >
                  <View style={styles.captureInner}>
                    <Feather name="camera" size={26} color={theme.colors.navy} />
                  </View>
                </Pressable>
                <Text style={styles.captureHint}>
                  Tap to scan · only last 4 digits are stored
                </Text>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0b1a2e',
  },
  fallbackBg: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0f2744',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackCard: {
    width: '78%',
    aspectRatio: 1.586,
    borderRadius: 16,
    backgroundColor: theme.colors.navy,
    padding: 20,
    justifyContent: 'space-between',
    ...theme.shadow.navy,
  },
  fallbackBank: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '700',
    fontSize: 14,
  },
  fallbackPan: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 2,
  },
  fallbackHint: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    lineHeight: 18,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 36,
    paddingBottom: 36,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCopy: { flex: 1, alignItems: 'center' },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  frameWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: '86%',
    aspectRatio: 1.586,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    overflow: 'hidden',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: theme.colors.teal,
  },
  tl: {
    top: 10,
    left: 10,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 8,
  },
  tr: {
    top: 10,
    right: 10,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 8,
  },
  bl: {
    bottom: 10,
    left: 10,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 8,
  },
  br: {
    bottom: 10,
    right: 10,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 8,
  },
  laser: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 2,
    backgroundColor: theme.colors.teal,
    shadowColor: theme.colors.teal,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 4,
  },
  bottom: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  scanningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 18,
  },
  scanningText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  permBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
  },
  permText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  capture: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureHint: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});
