import { Capacitor } from '@capacitor/core';
// We use the Capgo Capacitor Updater plugin for OTA updates
// https://github.com/Cap-go/capacitor-updater
// Install: npm i @capgo/capacitor-updater && npx cap sync
// The plugin exports `CapacitorUpdater` (not `Updater`) from its ESM build.
import { CapacitorUpdater as Updater } from '@capgo/capacitor-updater';

export interface OtaManifest {
  version: string; // semantic ID for this web bundle
  url: string;     // https URL to a zip of the Vite "dist" folder
  // optional: require a certain native version
  minNativeVersion?: number;
}

async function fetchManifest(manifestUrl: string): Promise<OtaManifest | null> {
  try {
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as OtaManifest;
    if (!json?.version || !json?.url) return null;
    return json;
  } catch {
    return null;
  }
}

export async function notifyReady() {
  try {
    await Updater.notifyAppReady();
  } catch {
    // ignore
  }
}

export async function checkForOtaUpdate() {
  if (!Capacitor.isNativePlatform()) return;

  const manifestUrl = (import.meta as any).env?.VITE_OTA_MANIFEST_URL as string | undefined;
  if (!manifestUrl) return; // OTA disabled without a manifest URL

  // Ensure native is marked healthy for previous update
  await notifyReady();

  const manifest = await fetchManifest(manifestUrl);
  if (!manifest) return;

  // Optional: enforce a minimum native (APK) version if the update needs new plugins
  const minNative = manifest.minNativeVersion ?? 0;
  try {
    // @ts-ignore - getNativeVersion may not exist on all versions; ignore if it does not
    const nativeVer: number | undefined = (await (Updater as any).getNativeVersion?.())?.version;
    if (nativeVer && nativeVer < minNative) {
      return; // require a store update first
    }
  } catch {
    // ignore
  }

  // Compare current OTA version
  let currentId: string | undefined;
  try {
    const current = await Updater.getCurrentVersion();
    // Some versions return {id} or {version}
    currentId = (current as any)?.id ?? (current as any)?.version;
  } catch {
    // ignore
  }
  if (currentId === manifest.version) return; // up to date

  // Download and apply the update
  try {
    // Some plugin versions expect { url, version }, others { url, id }
    // We'll call both forms safely
    try {
      // @ts-ignore
      await Updater.download({ url: manifest.url, version: manifest.version });
    } catch {
      // @ts-ignore
      await Updater.download({ url: manifest.url, id: manifest.version });
    }

    try {
      // @ts-ignore
      await Updater.set({ version: manifest.version });
    } catch {
      // @ts-ignore
      await Updater.set({ id: manifest.version });
    }
    // The app may reload automatically after set(); if not, the new bundle
    // will load on next cold start.
  } catch (err) {
    // On any failure, keep current bundle and continue silently
    console.warn('OTA update failed', err);
  }
}
