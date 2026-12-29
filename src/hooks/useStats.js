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

      setStats({
        waiting: waitingRes.count ?? 0,
        adopted: adoptedRes.count ?? 0,
        urgent: urgentRes.count ?? 0,
      });
    } catch {
      // Keep last known counts silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, loading, refetch: fetchStats };
}
