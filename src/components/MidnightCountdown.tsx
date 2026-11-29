import { useEffect, useState } from 'react';
import { formatTimeUntilMidnight } from '../utils/sound';

export function MidnightCountdown() {
  const [timeLeft, setTimeLeft] = useState<string>(() => formatTimeUntilMidnight());

  useEffect(() => {
    const syncTime = () => {
      const next = formatTimeUntilMidnight();
      setTimeLeft((prev) => (prev === next ? prev : next));
    };
    const id = window.setInterval(syncTime, 1000);
    return () => window.clearInterval(id);
  }, []);

  return <>{timeLeft}</>;
}
