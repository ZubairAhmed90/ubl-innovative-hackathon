import { Platform } from 'react-native';

/**
 * Safe OTA helpers. Never throw into the UI thread — missing native
 * modules or mid-hydration reloads are common crash sources after OTA.
 */
export async function checkAndApplyOtaUpdate(opts?: {
  /** Wait before reload so React + Zustand finish mounting */
  delayMs?: number;
}): Promise<'updated' | 'none' | 'skipped' | 'error'> {
  if (__DEV__) return 'skipped';
  if (Platform.OS === 'web') return 'skipped';

  const delayMs = opts?.delayMs ?? 1200;

  try {
    // Lazy require so a broken expo-updates native bridge cannot crash import
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require('expo-updates') as typeof import('expo-updates');

    if (!Updates?.isEnabled) return 'skipped';
    if (typeof Updates.checkForUpdateAsync !== 'function') return 'skipped';

    const result = await Updates.checkForUpdateAsync();
    if (!result?.isAvailable) return 'none';

    await Updates.fetchUpdateAsync();

    // Let the current JS tree settle before tearing it down
    await new Promise((r) => setTimeout(r, delayMs));

    if (typeof Updates.reloadAsync === 'function') {
      await Updates.reloadAsync();
      return 'updated';
    }
    return 'none';
  } catch {
    return 'error';
  }
}
