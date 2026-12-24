import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue, set, get, Database } from 'firebase/database';
import { MarketplaceState } from '../types/marketplace';

/** User-provided Firebase configuration for real-time synchronization */
export const firebaseConfig = {
  apiKey: 'AIzaSyC0ufsDkglGIXuU8Tj3wg4-yexoI6oxBm4',
  authDomain: 'sabi-3ea84.firebaseapp.com',
  projectId: 'sabi-3ea84',
  storageBucket: 'sabi-3ea84.firebasestorage.app',
  messagingSenderId: '124632688151',
  appId: '1:124632688151:web:b4804b0cc7f301d30d9e52',
  measurementId: 'G-837LHT24Y3',
};

const RTDB_ROOT = 'tata_marketplace_v1';
let dbInstance: Database | null = null;
let initAttempted = false;

export function getRealtimeDb(): Database | null {
  if (initAttempted) return dbInstance;
  initAttempted = true;
  try {
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    dbInstance = getDatabase(app);
    return dbInstance;
  } catch {
    dbInstance = null;
    return null;
  }
}

export function subscribeToMarketplace(
  onData: (data: MarketplaceState | null) => void,
  onStatus: (status: 'connected' | 'local') => void
): () => void {
  const db = getRealtimeDb();
  if (!db) {
    onStatus('local');
    return () => {};
  }

  try {
    const rootRef = ref(db, RTDB_ROOT);
    const unsubscribe = onValue(
      rootRef,
      (snapshot) => {
        onStatus('connected');
        if (snapshot.exists()) {
          onData(snapshot.val() as MarketplaceState);
        } else {
          onData(null);
        }
      },
      () => {
        onStatus('local');
      }
    );
    return () => unsubscribe();
  } catch {
    onStatus('local');
    return () => {};
  }
}

export async function pushMarketplaceState(state: MarketplaceState): Promise<boolean> {
  const db = getRealtimeDb();
  if (!db) return false;
  try {
    await set(ref(db, RTDB_ROOT), state);
    return true;
  } catch {
    return false;
  }
}

export async function fetchInitialMarketplaceState(): Promise<MarketplaceState | null> {
  const db = getRealtimeDb();
  if (!db) return null;
  try {
    const snap = await get(ref(db, RTDB_ROOT));
    return snap.exists() ? (snap.val() as MarketplaceState) : null;
  } catch {
    return null;
  }
}
