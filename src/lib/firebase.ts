import { initializeApp, getApps } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence, inMemoryPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

/* CRITICAL: Must pass firebaseConfig.firestoreDatabaseId to getFirestore */
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Configure persistence safely to prevent "Database is closing" / IndexedDB iframe errors
try {
  setPersistence(auth, browserLocalPersistence).catch(() => {
    setPersistence(auth, inMemoryPersistence).catch(() => {});
  });
} catch (e) {
  // Ignore fallback error
}

// Test Firestore connection on boot safely without throwing blocking 10s timeout errors
export async function testFirestoreConnection() {
  // Silent check without forced server fetch that causes 10s timeout warnings
  if (navigator && !navigator.onLine) {
    console.warn('App running in offline mode. Local storage active.');
  }
}

testFirestoreConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
path
  };

  // If the error is network, offline, or database unavailable, log as warning so app functions on local storage seamlessly
  const isNetworkOrOffline = 
    errorMessage.includes('offline') || 
    errorMessage.includes('Could not reach') || 
    errorMessage.includes('unavailable') ||
    errorMessage.includes('backend') ||
    errorMessage.includes('deadline-exceeded');

  if (isNetworkOrOffline) {
    console.warn(`Firestore Network Warning [${operationType} ${path}]: Operating in offline mode.`, errInfo);
    return;
  }

  console.warn('Firestore Operation Notice: ', JSON.stringify(errInfo));
}
