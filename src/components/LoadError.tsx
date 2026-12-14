import { useEffect } from 'react';

interface LoadErrorProps {
  /** Short sentence describing what failed. Goes to the console only. */
  message?: string;
  /** Kept so call sites stay unchanged; the banner is hidden, so nothing triggers it. */
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}

/**
 * A failed data load is logged to the console and shows nothing on screen. People refresh the page by hand.
 * Every view that loads data goes through this, so one change here hides the banner everywhere.
 */
export default function LoadError({ message = "Couldn't load this right now." }: LoadErrorProps) {
  useEffect(() => {
    console.error(`[load error] ${message}`);
  }, [message]);
  return null;
}
