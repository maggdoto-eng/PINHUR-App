import { Capacitor } from '@capacitor/core';

async function getHaptics() {
  if (!Capacitor.isNativePlatform()) return null as any;
  try {
    const mod = await import('@capacitor/haptics');
    // @ts-ignore
    return mod.Haptics;
  } catch {
    return null as any;
  }
}

export async function hapticLight() {
  const Haptics = await getHaptics();
  if (!Haptics) return;
  try {
    await Haptics.impact({ style: 'light' as any });
  } catch {}
}

export async function hapticMedium() {
  const Haptics = await getHaptics();
  if (!Haptics) return;
  try {
    await Haptics.impact({ style: 'medium' as any });
  } catch {}
}

export async function hapticSelection() {
  const Haptics = await getHaptics();
  if (!Haptics) return;
  try {
    await Haptics.selectionChanged();
  } catch {}
}

export async function hapticNotification(type: 'success' | 'warning' | 'error' = 'success') {
  const Haptics = await getHaptics();
  if (!Haptics) return;
  try {
    await Haptics.notification({ type: type as any });
  } catch {}
}
