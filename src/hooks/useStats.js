import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

export function useStats() {
  const [stats, setStats] = useState({
    waiting: 0,
    adopted: 0,
    urgent: 0,
  });
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const fetchStats = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [waitingRes, adoptedRes, urgentRes] = await Promise.all([
        supabase
          .from('posts')
          .select('id', { count: 'exact', head: true })
          .in('status', ['adopt', 'foster']),
        supabase
          .from('posts')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'adopted'),
        supabase
          .from('posts')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'darurat'),
      ]);

      const headCountsValid =
        !waitingRes.error &&
        !adoptedRes.error &&
        !urgentRes.error &&
        typeof waitingRes.count === 'number' &&
        typeof adoptedRes.count === 'number' &&
        typeof urgentRes.count === 'number';

      if (headCountsValid) {
        setStats({
          waiting: waitingRes.count,
          adopted: adoptedRes.count,
          urgent: urgentRes.count,
        });
        return;
      }

      // Fallback: count from the public status column (safe under column-level GRANT)
      const { data: rows, error: rowsError } = await supabase
        .from('posts')
        .select('status');

      if (!rowsError && Array.isArray(rows)) {
        let waiting = 0;
        let adopted = 0;
        let urgent = 0;
        for (const row of rows) {
          if (row.status === 'adopt' || row.status === 'foster') waiting += 1;
          else if (row.status === 'adopted') adopted += 1;
          else if (row.status === 'darurat') urgent += 1;
        }
        setStats({ waiting, adopted, urgent });
      }
    } catch {
      // Keep last known counts silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    const handleFocus = () => fetchStats();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchStats]);

  return { stats, loading, refetch: fetchStats };
}
