import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_CONFIG } from '../config.js';
import { isSupabaseConfigured, PUBLIC_COLUMNS, supabase } from '../lib/supabase.js';

export function usePosts({ city = '', animalType = 'semua', status = 'semua' } = {}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(null);
  const pageRef = useRef(0);
  const requestIdRef = useRef(0);

  const fetchPage = useCallback(
    async (pageIndex, append = false) => {
      if (!isSupabaseConfigured || !supabase) {
        setPosts([]);
        setLoading(false);
        setHasMore(false);
        return;
      }

      const currentReqId = ++requestIdRef.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }

      const from = pageIndex * APP_CONFIG.pageSize;
      const to = from + APP_CONFIG.pageSize - 1;

      try {
        let query = supabase
          .from('posts')
          .select(PUBLIC_COLUMNS, { count: 'exact' })
          .order('created_at', { ascending: false })
          .range(from, to);

        const cleanCity = city.trim();
        if (cleanCity) {
          query = query.ilike('city', `%${cleanCity}%`);
        }

        if (animalType === 'kucing' || animalType === 'anjing') {
          query = query.eq('animal_type', animalType);
        }

        if (['adopt', 'foster', 'darurat', 'adopted'].includes(status)) {
          query = query.eq('status', status);
        }

        const { data, error: queryError, count } = await query;

        if (currentReqId !== requestIdRef.current) return;

        if (queryError) {
          throw queryError;
        }

        const rows = Array.isArray(data) ? data : [];
        pageRef.current = pageIndex;
        setTotalCount(typeof count === 'number' ? count : null);
        setPosts((prev) => {
          if (!append) return rows;
          const seen = new Set(prev.map((item) => item.id));
          return [...prev, ...rows.filter((item) => !seen.has(item.id))];
        });
        setHasMore(
          typeof count === 'number'
            ? from + rows.length < count
            : rows.length === APP_CONFIG.pageSize
        );
        setError(null);
      } catch (err) {
        if (currentReqId !== requestIdRef.current) return;
        setError(err?.message || 'Gagal memuat papan postingan.');
      } finally {
        if (currentReqId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [animalType, city, status]
  );

  useEffect(() => {
    pageRef.current = 0;
    fetchPage(0, false);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    fetchPage(pageRef.current + 1, true);
  }, [fetchPage, hasMore, loading, loadingMore]);

  const refetch = useCallback(() => {
    pageRef.current = 0;
    fetchPage(0, false);
  }, [fetchPage]);

  const updatePostLocally = useCallback((postId, patch) => {
    setPosts((prev) =>
      prev.map((item) => (item.id === postId ? { ...item, ...patch } : item))
    );
  }, []);

  const removePostLocally = useCallback((postId) => {
    setPosts((prev) => prev.filter((item) => item.id !== postId));
    setTotalCount((prev) => (typeof prev === 'number' && prev > 0 ? prev - 1 : prev));
  }, []);

  return {
    posts,
    loading,
    loadingMore,
    error,
    hasMore,
    totalCount,
    loadMore,
    refetch,
    updatePostLocally,
    removePostLocally,
  };
}
