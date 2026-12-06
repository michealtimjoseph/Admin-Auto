import { useEffect, useState } from 'react';

import { todayKey } from './model';

export function useToday() {
  const [today, setToday] = useState(todayKey);

  useEffect(() => {
    const timer = setInterval(() => setToday(todayKey()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return today;
}
