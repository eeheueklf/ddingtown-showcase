"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { getJobConfig, saveJobConfig, type JobType } from '@/shared/service/job-config-service';

const DEBOUNCE_MS = 1500;

interface JobConfigSyncOptions<T> {
  job: JobType;
  userId: string | undefined;
  isUserLoading: boolean;
  config: T;
  setConfig: Dispatch<SetStateAction<T>>;
  mergeFromDb?: (dbConfig: T, localPrev: T) => T;
  transformForSave?: (c: T) => unknown;
}

export function useJobConfigSync<T>({
  job,
  userId,
  isUserLoading,
  config,
  setConfig,
  mergeFromDb,
  transformForSave,
}: JobConfigSyncOptions<T>) {
  const [isSyncing, setIsSyncing] = useState(false);

  const latestConfigRef = useRef(config);
  useEffect(() => { latestConfigRef.current = config; }, [config]);

  const userIdRef = useRef(userId);
  useEffect(() => { userIdRef.current = userId; }, [userId]);

  const mergeFromDbRef = useRef(mergeFromDb);
  useEffect(() => { mergeFromDbRef.current = mergeFromDb; }, [mergeFromDb]);

  const transformForSaveRef = useRef(transformForSave);
  useEffect(() => { transformForSaveRef.current = transformForSave; }, [transformForSave]);

  const skipNextSaveRef = useRef(false);
  const dbLoadedRef = useRef(false);
  const previousUserIdRef = useRef<string | undefined>(undefined);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPendingRef = useRef(false);

  // DB load — 유저 전환 시 refs 리셋 후 재로드
  useEffect(() => {
    if (previousUserIdRef.current !== userId) {
      dbLoadedRef.current = false;
      skipNextSaveRef.current = false;
      previousUserIdRef.current = userId;
    }
    if (isUserLoading || dbLoadedRef.current) return;
    if (!userId) { dbLoadedRef.current = true; return; }

    let cancelled = false;
    (async () => {
      try {
        const dbConfig = await getJobConfig<T>(userId, job);
        if (cancelled) return;
        if (dbConfig) {
          skipNextSaveRef.current = true;
          setConfig(prev => mergeFromDbRef.current ? mergeFromDbRef.current(dbConfig, prev) : dbConfig);
        } else {
          const payload = transformForSaveRef.current
            ? transformForSaveRef.current(latestConfigRef.current)
            : latestConfigRef.current;
          await saveJobConfig(userId, job, payload).catch(() => {});
        }
      } finally {
        if (!cancelled) dbLoadedRef.current = true;
      }
    })();

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, isUserLoading]);

  // debounce 저장
  useEffect(() => {
    if (!userId || !dbLoadedRef.current) return;
    if (skipNextSaveRef.current) { skipNextSaveRef.current = false; return; }

    setIsSyncing(true);
    hasPendingRef.current = true;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const payload = transformForSaveRef.current
        ? transformForSaveRef.current(latestConfigRef.current)
        : latestConfigRef.current;
      saveJobConfig(userId, job, payload)
        .catch(() => {})
        .finally(() => {
          hasPendingRef.current = false;
          setIsSyncing(false);
        });
      debounceRef.current = null;
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, userId]);

  // pending 저장 flush — 라우트 이동(unmount), 탭 숨김, 페이지 이탈 시
  useEffect(() => {
    const flush = (useKeepalive: boolean) => {
      const uid = userIdRef.current;
      if (!uid || !dbLoadedRef.current) return;
      if (!hasPendingRef.current) return;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      hasPendingRef.current = false;
      const payload = transformForSaveRef.current
        ? transformForSaveRef.current(latestConfigRef.current)
        : latestConfigRef.current;
      saveJobConfig(uid, job, payload, useKeepalive ? { keepalive: true } : undefined)
        .catch(() => {})
        .finally(() => setIsSyncing(false));
    };
    const onPageHide = () => flush(true);
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(true); };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
      flush(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isSyncing };
}
