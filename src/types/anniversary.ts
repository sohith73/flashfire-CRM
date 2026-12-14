/** Settings an admin edits for the anniversary WhatsApp send (backend Utils/AnniversaryBlast.js). */
export interface AnniversarySettings {
  enabled: boolean;
  /** How many people to message per day, 1 to 1000. */
  dailyLimit: number;
  /** 24 hour clock in IST, like 19:00. */
  sendTime: string;
  /** Last day a send can go out, YYYY-MM-DD. The message names this date as the end of the offer. */
  endDate: string;
}

export interface AnniversaryStatus {
  success: true;
  settings: AnniversarySettings;
  /** The end date in words, as the message says it: "21 December 2026". */
  expiryText: string;
  template: string;
  audience: { total: number; rated: number; paidSkipped: number; badPhone: number };
  pending: { total: number; hot: number; warm: number; cold: number };
  sent: { total: number; today: number; failed: number };
  lastRunDay: string | null;
  /** null when nothing more will go out (paused, finished, or past the end date). */
  nextSend: { day: string; time: string } | null;
  recentFailures: { phone: string; error: string | null; at: string | null; attempts: number }[];
}

export type AnniversarySettingsUpdate = Partial<AnniversarySettings>;
