import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  waitForPendingWrites,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { NetMesaiData, OvertimeEntry, Profile, ThemeMode } from '../types';

export const DEFAULT_PROFILE: Profile = {
  netSalary: 0,
  extraPayments: [],
  monthlyDivisor: 225,
  normalMultiplier: 1.5,
  holidayMultiplier: 2,
};

export const EMPTY_DATA: NetMesaiData = {
  profile: DEFAULT_PROFILE,
  entries: [],
};

const LEGACY_DATA_STORAGE_KEY = 'netmesai_data_v1';
const THEME_STORAGE_KEY = 'netmesai_theme';

function generateDocId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '');
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeProfile(raw: unknown): Profile {
  if (!raw || typeof raw !== 'object') return DEFAULT_PROFILE;
  const obj = raw as Record<string, unknown>;
  const netSalary =
    typeof obj.netSalary === 'number' && Number.isFinite(obj.netSalary) && obj.netSalary >= 0
      ? Math.min(100000000, obj.netSalary)
      : 0;
  const monthlyDivisor =
    typeof obj.monthlyDivisor === 'number' &&
    Number.isFinite(obj.monthlyDivisor) &&
    obj.monthlyDivisor > 0
      ? Math.min(744, obj.monthlyDivisor)
      : 225;
  const normalMultiplier =
    typeof obj.normalMultiplier === 'number' &&
    Number.isFinite(obj.normalMultiplier) &&
    obj.normalMultiplier > 0
      ? Math.min(20, obj.normalMultiplier)
      : 1.5;
  const holidayMultiplier =
    typeof obj.holidayMultiplier === 'number' &&
    Number.isFinite(obj.holidayMultiplier) &&
    obj.holidayMultiplier > 0
      ? Math.min(20, obj.holidayMultiplier)
      : 2;

  const extraPayments = Array.isArray(obj.extraPayments)
    ? obj.extraPayments
        .slice(0, 50)
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((item) => ({
          id: typeof item.id === 'string' && item.id ? item.id.slice(0, 64) : generateDocId(),
          name: typeof item.name === 'string' ? item.name.slice(0, 48) : 'Ek Ödeme',
          amount:
            typeof item.amount === 'number' && Number.isFinite(item.amount) && item.amount >= 0
              ? item.amount
              : 0,
          includeInOvertime: !!item.includeInOvertime,
        }))
    : [];

  return {
    netSalary,
    extraPayments,
    monthlyDivisor,
    normalMultiplier,
    holidayMultiplier,
  };
}

function sanitizeEntries(raw: unknown): OvertimeEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .filter(
      (item) =>
        typeof item.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
        typeof item.hours === 'number' &&
        Number.isFinite(item.hours) &&
        item.hours > 0 &&
        item.hours <= 24
    )
    .map((item) => ({
      id:
        typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(item.id)
          ? item.id
          : generateDocId(),
      date: item.date as string,
      hours: item.hours as number,
      type: item.type === 'holiday' ? ('holiday' as const) : ('normal' as const),
      note: typeof item.note === 'string' && item.note.trim() ? item.note.trim().slice(0, 120) : undefined,
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
    }));
}

function loadLegacyLocalData(): NetMesaiData | null {
  try {
    const raw = localStorage.getItem(LEGACY_DATA_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const profile = sanitizeProfile(parsed.profile);
    const entries = sanitizeEntries(parsed.entries);
    if (profile.netSalary === 0 && profile.extraPayments.length === 0 && entries.length === 0) {
      return null;
    }
    return { profile, entries };
  } catch {
    return null;
  }
}

export function validateImportedData(raw: unknown): NetMesaiData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!obj.profile && !obj.entries) return null;
  return {
    profile: sanitizeProfile(obj.profile),
    entries: sanitizeEntries(obj.entries),
  };
}

function buildProfilePayload(uid: string, email: string, profile: Profile) {
  return {
    uid,
    email: (email || 'kullanici@mesaim.app').slice(0, 254),
    netSalary: Math.max(0, Math.min(100000000, profile.netSalary)),
    monthlyDivisor:
      profile.monthlyDivisor > 0 ? Math.min(744, profile.monthlyDivisor) : 225,
    normalMultiplier:
      profile.normalMultiplier > 0 ? Math.min(20, profile.normalMultiplier) : 1.5,
    holidayMultiplier:
      profile.holidayMultiplier > 0 ? Math.min(20, profile.holidayMultiplier) : 2,
    extraPayments: profile.extraPayments.slice(0, 50).map((item) => ({
      id: item.id.slice(0, 64),
      name: item.name.slice(0, 48),
      amount: Math.max(0, item.amount),
      includeInOvertime: !!item.includeInOvertime,
    })),
    updatedAt: Date.now(),
  };
}

export function useNetMesaiStorage() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [data, setData] = useState<NetMesaiData>(EMPTY_DATA);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const dataRef = useRef<NetMesaiData>(data);
  dataRef.current = data;

  const profileDirtyRef = useRef(false);
  const profileDebounceTimerRef = useRef<number | null>(null);
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  // Theme side-effects
  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#070B14' : '#FFFFFF');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Auth readiness gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        if (profileDebounceTimerRef.current !== null) {
          window.clearTimeout(profileDebounceTimerRef.current);
          profileDebounceTimerRef.current = null;
        }
        profileDirtyRef.current = false;
        setData(EMPTY_DATA);
        setCloudLoading(false);
        setSyncError(null);
      }
    });
    return unsub;
  }, []);

  const persistProfileNow = useCallback(async (targetUser: User, profileToSave: Profile) => {
    const path = `users/${targetUser.uid}`;
    setIsSyncing(true);
    try {
      await setDoc(
        doc(db, 'users', targetUser.uid),
        buildProfilePayload(targetUser.uid, targetUser.email ?? '', profileToSave),
        { merge: true }
      );
      profileDirtyRef.current = false;
      setSyncError(null);
    } catch (error) {
      setSyncError('Profil buluta kaydedilirken bir sorun oluştu.');
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Firestore real-time synchronization when authenticated
  useEffect(() => {
    if (!authReady || !user) return;

    const uid = user.uid;
    const email = user.email ?? '';
    let isMounted = true;
    let profileLoaded = false;
    let entriesLoaded = false;
    let initializedNewAccount = false;

    setCloudLoading(true);
    setSyncError(null);

    const markLoaded = () => {
      if (isMounted && profileLoaded && entriesLoaded) {
        setCloudLoading(false);
      }
    };

    const userDocRef = doc(db, 'users', uid);
    const unsubProfile = onSnapshot(
      userDocRef,
      { includeMetadataChanges: true },
      async (snapshot) => {
        if (!isMounted) return;
        if (snapshot.exists()) {
          if (!profileDirtyRef.current) {
            const nextProfile = sanitizeProfile(snapshot.data());
            setData((prev) => ({ ...prev, profile: nextProfile }));
          }
          profileLoaded = true;
          markLoaded();
          return;
        }

        // Only initialize a brand-new user doc once the SERVER confirms it doesn't exist
        if (!snapshot.metadata.fromCache && !initializedNewAccount) {
          initializedNewAccount = true;
          const legacy = loadLegacyLocalData();
          if (legacy) {
            try {
              const batch = writeBatch(db);
              batch.set(userDocRef, buildProfilePayload(uid, email, legacy.profile));
              for (const entry of legacy.entries.slice(0, 400)) {
                const entryRef = doc(db, 'users', uid, 'entries', entry.id);
                batch.set(entryRef, {
                  id: entry.id,
                  ownerId: uid,
                  date: entry.date,
                  hours: entry.hours,
                  type: entry.type,
                  ...(entry.note ? { note: entry.note } : {}),
                  createdAt: entry.createdAt,
                  updatedAt: Date.now(),
                });
              }
              await batch.commit();
              try {
                localStorage.removeItem(LEGACY_DATA_STORAGE_KEY);
              } catch {
                // ignore
              }
              if (isMounted) {
                setData(legacy);
              }
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
            }
          } else {
            try {
              await setDoc(userDocRef, buildProfilePayload(uid, email, DEFAULT_PROFILE));
            } catch (error) {
              handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
            }
          }
          profileLoaded = true;
          markLoaded();
        } else if (snapshot.metadata.fromCache) {
          // Offline on brand new device before initial server fetch completes
          profileLoaded = true;
          markLoaded();
        }
      },
      (error) => {
        if (!isMounted) return;
        setSyncError('Profil verileri senkronize edilemedi.');
        setCloudLoading(false);
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    );

    const entriesPath = `users/${uid}/entries`;
    const entriesQuery = query(
      collection(db, 'users', uid, 'entries'),
      where('ownerId', '==', uid),
      limit(500)
    );

    const unsubEntries = onSnapshot(
      entriesQuery,
      (snapshot) => {
        if (!isMounted) return;
        const loadedEntries = sanitizeEntries(
          snapshot.docs.map((d) => ({
            ...d.data(),
            id: d.id,
          }))
        ).sort((a, b) => b.createdAt - a.createdAt);
        setData((prev) => ({ ...prev, entries: loadedEntries }));
        entriesLoaded = true;
        markLoaded();
      },
      (error) => {
        if (!isMounted) return;
        setSyncError('Mesai kayıtları yüklenemedi.');
        setCloudLoading(false);
        handleFirestoreError(error, OperationType.LIST, entriesPath);
      }
    );

    return () => {
      isMounted = false;
      unsubProfile();
      unsubEntries();
    };
  }, [authReady, user]);

  // Flush pending profile changes before tab closes/backgrounds
  useEffect(() => {
    const flushOnHide = () => {
      if (
        document.visibilityState === 'hidden' &&
        profileDirtyRef.current &&
        userRef.current
      ) {
        if (profileDebounceTimerRef.current !== null) {
          window.clearTimeout(profileDebounceTimerRef.current);
          profileDebounceTimerRef.current = null;
        }
        void persistProfileNow(userRef.current, dataRef.current.profile);
      }
    };
    document.addEventListener('visibilitychange', flushOnHide);
    return () => document.removeEventListener('visibilitychange', flushOnHide);
  }, [persistProfileNow]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const updateProfile = useCallback(
    (updater: (prev: Profile) => Profile) => {
      const nextProfile = updater(dataRef.current.profile);
      setData((prev) => ({ ...prev, profile: nextProfile }));
      profileDirtyRef.current = true;

      if (profileDebounceTimerRef.current !== null) {
        window.clearTimeout(profileDebounceTimerRef.current);
      }

      const activeUser = userRef.current;
      if (!activeUser) return;

      profileDebounceTimerRef.current = window.setTimeout(() => {
        profileDebounceTimerRef.current = null;
        if (userRef.current) {
          void persistProfileNow(userRef.current, dataRef.current.profile);
        }
      }, 500);
    },
    [persistProfileNow]
  );

  const addEntry = useCallback((entry: Omit<OvertimeEntry, 'id' | 'createdAt'>) => {
    const activeUser = userRef.current;
    if (!activeUser) return;

    const id = generateDocId();
    const createdAt = Date.now();
    const cleanNote = entry.note?.trim().slice(0, 120);
    const newEntry: OvertimeEntry = {
      id,
      date: entry.date,
      hours: entry.hours,
      type: entry.type,
      ...(cleanNote ? { note: cleanNote } : {}),
      createdAt,
    };

    setData((prev) => ({ ...prev, entries: [newEntry, ...prev.entries] }));
    setIsSyncing(true);

    const path = `users/${activeUser.uid}/entries/${id}`;
    void setDoc(doc(db, 'users', activeUser.uid, 'entries', id), {
      id,
      ownerId: activeUser.uid,
      date: newEntry.date,
      hours: newEntry.hours,
      type: newEntry.type,
      ...(cleanNote ? { note: cleanNote } : {}),
      createdAt,
      updatedAt: createdAt,
    })
      .then(() => {
        setSyncError(null);
      })
      .catch((error) => {
        setSyncError('Mesai kaydı buluta yazılamadı.');
        handleFirestoreError(error, OperationType.CREATE, path);
      })
      .finally(() => {
        setIsSyncing(false);
      });
  }, []);

  const updateEntry = useCallback(
    (id: string, patch: Partial<Omit<OvertimeEntry, 'id' | 'createdAt'>>) => {
      const activeUser = userRef.current;
      if (!activeUser) return;

      const cleanNote = patch.note?.trim().slice(0, 120);
      setData((prev) => ({
        ...prev,
        entries: prev.entries.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                ...patch,
                note: cleanNote || undefined,
              }
            : entry
        ),
      }));

      setIsSyncing(true);
      const path = `users/${activeUser.uid}/entries/${id}`;
      const updatePayload: Record<string, unknown> = {
        updatedAt: Date.now(),
      };
      if (patch.date !== undefined) updatePayload.date = patch.date;
      if (patch.hours !== undefined) updatePayload.hours = patch.hours;
      if (patch.type !== undefined) updatePayload.type = patch.type;
      if ('note' in patch) {
        updatePayload.note = cleanNote ? cleanNote : deleteField();
      }

      void updateDoc(doc(db, 'users', activeUser.uid, 'entries', id), updatePayload)
        .then(() => {
          setSyncError(null);
        })
        .catch((error) => {
          setSyncError('Mesai güncellemesi buluta yazılamadı.');
          handleFirestoreError(error, OperationType.UPDATE, path);
        })
        .finally(() => {
          setIsSyncing(false);
        });
    },
    []
  );

  const deleteEntry = useCallback((id: string) => {
    const activeUser = userRef.current;
    if (!activeUser) return;

    setData((prev) => ({
      ...prev,
      entries: prev.entries.filter((entry) => entry.id !== id),
    }));

    setIsSyncing(true);
    const path = `users/${activeUser.uid}/entries/${id}`;
    void deleteDoc(doc(db, 'users', activeUser.uid, 'entries', id))
      .then(() => {
        setSyncError(null);
      })
      .catch((error) => {
        setSyncError('Mesai silme işlemi buluta yansıtılamadı.');
        handleFirestoreError(error, OperationType.DELETE, path);
      })
      .finally(() => {
        setIsSyncing(false);
      });
  }, []);

  const importData = useCallback(async (imported: NetMesaiData) => {
    const activeUser = userRef.current;
    if (!activeUser) return;

    setData(imported);
    setIsSyncing(true);
    try {
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'users', activeUser.uid),
        buildProfilePayload(activeUser.uid, activeUser.email ?? '', imported.profile)
      );
      for (const entry of imported.entries.slice(0, 400)) {
        const safeId = /^[a-zA-Z0-9_-]{1,64}$/.test(entry.id) ? entry.id : generateDocId();
        batch.set(doc(db, 'users', activeUser.uid, 'entries', safeId), {
          id: safeId,
          ownerId: activeUser.uid,
          date: entry.date,
          hours: entry.hours,
          type: entry.type,
          ...(entry.note ? { note: entry.note.slice(0, 120) } : {}),
          createdAt: entry.createdAt,
          updatedAt: Date.now(),
        });
      }
      await batch.commit();
      profileDirtyRef.current = false;
      setSyncError(null);
    } catch (error) {
      setSyncError('Yedek verileri buluta aktarılırken hata oluştu.');
      handleFirestoreError(error, OperationType.WRITE, `users/${activeUser.uid}`);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const resetAllData = useCallback(async () => {
    const activeUser = userRef.current;
    if (!activeUser) return;

    if (profileDebounceTimerRef.current !== null) {
      window.clearTimeout(profileDebounceTimerRef.current);
      profileDebounceTimerRef.current = null;
    }

    const currentEntries = dataRef.current.entries;
    setData(EMPTY_DATA);
    setIsSyncing(true);

    try {
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'users', activeUser.uid),
        buildProfilePayload(activeUser.uid, activeUser.email ?? '', DEFAULT_PROFILE)
      );
      for (const entry of currentEntries.slice(0, 450)) {
        batch.delete(doc(db, 'users', activeUser.uid, 'entries', entry.id));
      }
      await batch.commit();
      profileDirtyRef.current = false;
      setSyncError(null);
    } catch (error) {
      setSyncError('Veriler sıfırlanırken bir hata oluştu.');
      handleFirestoreError(error, OperationType.DELETE, `users/${activeUser.uid}`);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const activeUser = userRef.current;
    if (profileDebounceTimerRef.current !== null) {
      window.clearTimeout(profileDebounceTimerRef.current);
      profileDebounceTimerRef.current = null;
    }
    if (activeUser && profileDirtyRef.current) {
      await persistProfileNow(activeUser, dataRef.current.profile);
    }
    // Wait briefly for pending Firestore writes to settle when online
    if (typeof navigator === 'undefined' || navigator.onLine) {
      await Promise.race([
        waitForPendingWrites(db),
        new Promise((resolve) => window.setTimeout(resolve, 2500)),
      ]).catch(() => undefined);
    }
    await signOut(auth);
  }, [persistProfileNow]);

  return {
    user,
    authReady,
    cloudLoading,
    isSyncing,
    syncError,
    data,
    theme,
    toggleTheme,
    updateProfile,
    addEntry,
    updateEntry,
    deleteEntry,
    importData,
    resetAllData,
    logout,
  };
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return isOnline;
}
