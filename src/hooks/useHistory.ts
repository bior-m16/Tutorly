import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notifyChanged, notifyDeleted, onSynced } from '../services/cloud';
import { HomeworkResult } from '../types';

const STORAGE_KEY = 'tutorly_history';

export function useHistory() {
  const [history, setHistory] = useState<HomeworkResult[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setHistory(JSON.parse(stored) as HomeworkResult[]);
      }
    } catch {
      // start with empty history on error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
    return onSynced(() => void loadHistory());
  }, [loadHistory]);

  const saveResult = useCallback(async (result: HomeworkResult) => {
    setHistory((prev) => {
      const updated = [result, ...prev];
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).then(() => notifyChanged('history'));
      return updated;
    });
  }, []);

  const deleteResult = useCallback(async (id: string) => {
    setHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      void notifyDeleted('history', [id]);
      return updated;
    });
  }, []);

  const clearHistory = useCallback(async () => {
    const ids = history.map((h) => h.id);
    await AsyncStorage.removeItem(STORAGE_KEY);
    setHistory([]);
    void notifyDeleted('history', ids);
  }, [history]);

  return { history, loading, saveResult, deleteResult, clearHistory, reload: loadHistory };
}
