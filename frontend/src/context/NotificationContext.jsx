import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api.js';
import { useToast } from './ToastContext.jsx';
import usePolling from '../hooks/usePolling.js';

const NotificationContext = createContext({ unread: 0, pendingAck: 0, items: [], refresh: () => {} });

/** Polls for notifications and pops a toast whenever something new arrives. */
export function NotificationProvider({ children }) {
  const toast = useToast();
  const [state, setState] = useState({ items: [], unread: 0, pendingAck: 0 });
  const seen = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      if (seen.current === null) {
        seen.current = new Set(data.items.map((n) => n._id));
      } else {
        data.items
          .filter((n) => !seen.current.has(n._id) && !n.readAt)
          .reverse()
          .forEach((n) => {
            seen.current.add(n._id);
            toast.info(n.message);
          });
      }
      setState(data);
    } catch {
      /* transient errors are ignored; the next poll retries */
    }
  }, [toast]);

  useEffect(() => {
    refresh();
  }, [refresh]);
  usePolling(refresh, 20000);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => useContext(NotificationContext);
