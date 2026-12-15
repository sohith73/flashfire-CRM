import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AnniversaryView from './AnniversaryView';
import type { AnniversaryStatus } from '../types/anniversary';

vi.mock('../auth/CrmAuthContext', () => ({ useCrmAuth: () => ({ token: 'tok', user: { email: 'a@x', name: 'A', role: 'admin', isAdmin: true, permissions: [] } }) }));

const status = (over: Partial<AnniversaryStatus> = {}): AnniversaryStatus => ({
  success: true,
  settings: { enabled: true, dailyLimit: 200, sendTime: '19:00', endDate: '2026-12-21' },
  expiryText: '21 December 2026',
  template: 'anniversary_book_call_u',
  audience: { total: 830, rated: 925, paidSkipped: 88, badPhone: 0 },
  pending: { total: 630, hot: 88, warm: 362, cold: 180 },
  sent: { total: 200, today: 200, failed: 2 },
  lastRunDay: '2026-12-14',
  nextSend: { day: '2026-12-15', time: '19:00' },
  insights: {
    since: '2026-12-14T15:00:00.000Z',
    clicks: { channels: { whatsapp: { visits: 61, people: 55 }, email: { visits: 4, people: 3 } }, clickedLeads: 0, tagged: 2 },
    booked: 5,
    paid: 1,
    byTemp: { hot: { sent: 188, clicked: 0, booked: 3, paid: 1 }, warm: { sent: 461, clicked: 0, booked: 2, paid: 0 }, cold: { sent: 180, clicked: 0, booked: 0, paid: 0 } },
    months: [
      { key: '2026-06', completed: 93, hot: 0, warm: 2, cold: 0, unrated: 91, sent: 2, pending: 0 },
      { key: '2026-08', completed: 221, hot: 69, warm: 103, cold: 18, unrated: 31, sent: 35, pending: 116 },
    ],
  },
  recentFailures: [{ phone: '447000000001', error: 'not on WhatsApp', at: '2026-12-14T13:30:00.000Z', attempts: 1 }],
  ...over,
});

function setup(initial: AnniversaryStatus) {
  let current = initial;
  const calls: Array<{ method: string; body: unknown }> = [];
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    if (method === 'PUT') {
      const body = JSON.parse(String(init?.body));
      calls.push({ method, body });
      current = { ...current, settings: { ...current.settings, ...body } };
    } else {
      calls.push({ method, body: null });
    }
    return new Response(JSON.stringify(current), { status: 200, headers: { 'content-type': 'application/json' } });
  }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AnniversaryView />
    </QueryClientProvider>,
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe('AnniversaryView', () => {
  it('shows the numbers, the last day in words and when the next batch goes', async () => {
    setup(status());
    expect(await screen.findByText('Anniversary offer')).toBeInTheDocument();
    expect(screen.getByText('Sent today').parentElement).toHaveTextContent('200');
    expect(screen.getByText('Left to send').parentElement).toHaveTextContent('630');
    expect(screen.getByText(/88 hot, 362 warm, 180 cold/)).toBeInTheDocument();
    expect(screen.getByTestId('anniversary-state')).toHaveTextContent('Sending daily');
    expect(screen.getByText(/Messages go out until/).textContent).toMatch(/21 December 2026/);
    expect(screen.getByText(/Next send:/).textContent).toMatch(/15 December 2026, 7:00 PM IST/);
    expect(screen.getByText('447000000001')).toBeInTheDocument();
  });

  it('shows who opened and booked, by rating and by month', async () => {
    setup(status());
    const results = await screen.findByRole('region', { name: 'Results' });
    expect(results.textContent).toMatch(/Opened the link58/);
    expect(results.textContent).toMatch(/Booked a call5/);
    expect(results.textContent).toMatch(/WhatsApp 61 visits from 55 people/);
    expect(results.textContent).toMatch(/cannot say which lead opened it/);
    const rating = screen.getByRole('region', { name: 'By rating' });
    expect(within(rating).getByRole('row', { name: /hot 188 0 3 1/i })).toBeInTheDocument();
    const months = screen.getByRole('region', { name: 'By month' });
    expect(within(months).getByRole('row', { name: /June 93 0 2 0 91 2 0/ })).toBeInTheDocument();
    expect(within(months).getByRole('row', { name: /August 221 69 103 18 31 35 116/ })).toBeInTheDocument();
  });

  it('still renders when the backend could not work out the results', async () => {
    setup(status({ insights: null }));
    expect(await screen.findByText('Anniversary offer')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Results' })).not.toBeInTheDocument();
  });

  it('saves a new daily limit, time and last day in one request', async () => {
    const user = userEvent.setup();
    const calls = setup(status());
    const limit = await screen.findByLabelText('People per day');
    await user.clear(limit);
    await user.type(limit, '120');
    const time = screen.getByLabelText('Send time (IST)');
    await user.clear(time);
    await user.type(time, '20:15');
    const day = screen.getByLabelText('Last day');
    await user.clear(day);
    await user.type(day, '2026-12-23');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ enabled: true, dailyLimit: 120, sendTime: '20:15', endDate: '2026-12-23' });
    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
  });

  it('keeps Save off until something changed, and refuses a daily limit outside 1 to 1000', async () => {
    const user = userEvent.setup();
    setup(status());
    const save = await screen.findByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    const limit = screen.getByLabelText('People per day');
    await user.clear(limit);
    await user.type(limit, '5000');
    expect(save).toBeDisabled();
    expect(screen.getByText('Whole number from 1 to 1000')).toBeInTheDocument();
    await user.clear(limit);
    await user.type(limit, '50');
    expect(save).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Undo changes' }));
    expect(screen.getByLabelText('People per day')).toHaveValue(200);
    expect(save).toBeDisabled();
  });

  it('the switch pauses the send and the state says so', async () => {
    const user = userEvent.setup();
    const calls = setup(status());
    const sw = await screen.findByRole('switch', { name: 'Send the anniversary message' });
    expect(sw).toHaveAttribute('aria-checked', 'true');
    await user.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toMatchObject({ enabled: false }));
    await waitFor(() => expect(screen.getByTestId('anniversary-state')).toHaveTextContent('Paused'));
  });

  it('says nothing is left when the list is finished', async () => {
    setup(status({ nextSend: null, pending: { total: 0, hot: 0, warm: 0, cold: 0 } }));
    expect(await screen.findByTestId('anniversary-state')).toHaveTextContent('Nothing left to send');
  });

  it('shows the server message when the load fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ success: false, error: { code: 'forbidden', message: 'Admin access required' } }), { status: 403, headers: { 'content-type': 'application/json' } })));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><AnniversaryView /></QueryClientProvider>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Admin access required');
  });
});
