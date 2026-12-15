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

export interface AnniversaryTempResult {
  sent: number;
  /** Leads we can tie to a visit (messages sent after the per-lead tag was added). */
  clicked: number;
  booked: number;
  paid: number;
}

export interface AnniversaryMonth {
  /** Booking month, YYYY-MM. */
  key: string;
  /** Calls marked completed that month. */
  completed: number;
  hot: number;
  warm: number;
  cold: number;
  /** Completed calls nobody rated, so they have no hot, warm or cold and cannot be sent to. */
  unrated: number;
  sent: number;
  pending: number;
}

/** What the send has produced so far. null when the backend could not work it out. */
export interface AnniversaryInsights {
  /** First message sent, ISO time. null before any send. */
  since: string | null;
  clicks: {
    /** Visits and distinct visitors to the booking page from each channel (whatsapp, email), since the first send. */
    channels: Record<string, { visits: number; people: number }>;
    /** Leads whose own link was opened. Only counts messages sent with the per-lead tag. */
    clickedLeads: number;
    /** New bookings that carry utm_campaign=anniversary. */
    tagged: number;
  };
  /** People we messaged who made a NEW booking after the message. */
  booked: number;
  /** People we messaged who now have a paid booking. */
  paid: number;
  byTemp: { hot: AnniversaryTempResult; warm: AnniversaryTempResult; cold: AnniversaryTempResult };
  months: AnniversaryMonth[];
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
  insights: AnniversaryInsights | null;
  recentFailures: { phone: string; error: string | null; at: string | null; attempts: number }[];
}

export type AnniversarySettingsUpdate = Partial<AnniversarySettings>;
