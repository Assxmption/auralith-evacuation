/**
 * Offline storage with encryption for Auralith.
 * 
 * All SOS signals containing GPS coordinates are encrypted at rest
 * using AES-256-GCM via the Web Crypto API before being stored in IndexedDB.
 * Data integrity is verified via HMAC on retrieval.
 */

import type { SOSSignal } from '@/data/rescueCenters';
import { encryptData, decryptData, generateHMAC, verifyHMAC } from './security';
import { syncSignalsToCloud, isSupabaseConfigured } from './supabaseClient';

const DB_NAME = 'auralith-offline';
const DB_VERSION = 2; // Bumped for encrypted schema

const STORES = {
  PENDING_SOS: 'pending_sos_encrypted',
  CACHED_DATA: 'cached_data',
  AUDIT_LOG: 'audit_log',
} as const;

interface EncryptedRecord {
  id: string;
  encryptedPayload: string;
  hmac: string;
  createdAt: number;
}

interface AuditEntry {
  id: string;
  action: 'sos_created' | 'sos_synced' | 'sos_deleted' | 'data_cleared';
  timestamp: number;
  metadata: string; // Non-sensitive metadata only
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      
      // Delete old unencrypted stores if they exist
      if (db.objectStoreNames.contains('pending_sos')) {
        db.deleteObjectStore('pending_sos');
      }
      
      if (!db.objectStoreNames.contains(STORES.PENDING_SOS)) {
        db.createObjectStore(STORES.PENDING_SOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.CACHED_DATA)) {
        db.createObjectStore(STORES.CACHED_DATA, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.AUDIT_LOG)) {
        const auditStore = db.createObjectStore(STORES.AUDIT_LOG, { keyPath: 'id' });
        auditStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Save a pending SOS signal — encrypted at rest.
 * GPS coordinates and personal details are AES-256-GCM encrypted.
 */
export async function savePendingSOS(signal: SOSSignal): Promise<void> {
  const db = await openDB();
  
  // Encrypt the full signal payload
  const payload = JSON.stringify(signal);
  const encryptedPayload = await encryptData(payload);
  const hmac = await generateHMAC(payload);

  const record: EncryptedRecord = {
    id: signal.id,
    encryptedPayload,
    hmac,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.PENDING_SOS, 'readwrite');
    tx.objectStore(STORES.PENDING_SOS).put(record);
    tx.oncomplete = () => {
      // Audit log entry (no sensitive data)
      logAudit('sos_created', `severity=${signal.severity}, family=${signal.familySize}`);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Get all pending SOS signals — decrypted and integrity-verified.
 */
export async function getPendingSOS(): Promise<SOSSignal[]> {
  const db = await openDB();
  
  const records: EncryptedRecord[] = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.PENDING_SOS, 'readonly');
    const request = tx.objectStore(STORES.PENDING_SOS).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  const signals: SOSSignal[] = [];

  for (const record of records) {
    try {
      const payload = await decryptData(record.encryptedPayload);
      
      // Verify data integrity
      const isValid = await verifyHMAC(payload, record.hmac);
      if (!isValid) {
        console.error(`[Security] HMAC verification failed for SOS ${record.id} — data may be tampered`);
        continue; // Skip tampered records
      }

      signals.push(JSON.parse(payload));
    } catch (error) {
      console.error(`[Security] Failed to decrypt SOS ${record.id}:`, error);
      // Don't expose the error — skip silently
    }
  }

  return signals;
}

/**
 * Remove a pending SOS signal (after successful sync).
 */
export async function removePendingSOS(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.PENDING_SOS, 'readwrite');
    tx.objectStore(STORES.PENDING_SOS).delete(id);
    tx.oncomplete = () => {
      logAudit('sos_synced', `id=${id.slice(0, 8)}...`);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Get count of pending SOS signals.
 */
export async function getPendingSOSCount(): Promise<number> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.PENDING_SOS, 'readonly');
    const request = tx.objectStore(STORES.PENDING_SOS).count();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Attempt to sync all pending offline SOS signals to the Supabase backend.
 * Deletes them from local storage upon successful sync.
 */
export async function syncPendingSOS(): Promise<void> {
  if (!navigator.onLine || !isSupabaseConfigured) return;

  try {
    const pendingSignals = await getPendingSOS();
    if (pendingSignals.length === 0) return;

    console.info(`[Sync] Attempting to sync ${pendingSignals.length} SOS signals to cloud...`);
    const { success, error } = await syncSignalsToCloud(pendingSignals);

    if (success) {
      // Remove successfully synced records
      for (const signal of pendingSignals) {
        await removePendingSOS(signal.id);
      }
      console.info('[Sync] Successfully synced all pending SOS signals.');
    } else {
      console.error('[Sync] Cloud sync failed:', error);
    }
  } catch (err) {
    console.error('[Sync] Unexpected error during background sync:', err);
  }
}

// Automatically sync when device comes back online
if (typeof window !== 'undefined') {
  window.addEventListener('online', syncPendingSOS);
  // Also attempt sync periodically every 60 seconds if online
  setInterval(syncPendingSOS, 60000);
}

/**
 * Save arbitrary cached data (unencrypted — no sensitive content).
 */
export async function setCachedData(key: string, value: unknown): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CACHED_DATA, 'readwrite');
    tx.objectStore(STORES.CACHED_DATA).put({ key, value, cachedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Get cached data by key.
 */
export async function getCachedData<T>(key: string): Promise<{ value: T; cachedAt: number } | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CACHED_DATA, 'readonly');
    const request = tx.objectStore(STORES.CACHED_DATA).get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Audit log — records non-sensitive action metadata for forensic analysis.
 */
async function logAudit(action: AuditEntry['action'], metadata: string): Promise<void> {
  try {
    const db = await openDB();
    const entry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      action,
      timestamp: Date.now(),
      metadata,
    };
    const tx = db.transaction(STORES.AUDIT_LOG, 'readwrite');
    tx.objectStore(STORES.AUDIT_LOG).put(entry);
  } catch {
    // Audit logging should never break the main flow
  }
}
