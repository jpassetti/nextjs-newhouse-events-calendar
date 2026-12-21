import { normalizeEvents } from './normalizeEvents';

// Throw on upstream failures so ISR keeps the last successfully generated page.
export async function getEvents() {
  const url = process.env.EVENTS_API_URL;
  if (!url) throw new Error('Missing EVENTS_API_URL');
  const response = await fetch(url, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Could not fetch events');
  const now = Date.now();
  const start = (event: ReturnType<typeof normalizeEvents>[number]) =>
    new Date(event.event_instances?.[0]?.event_instance?.start || event.first_date || '').getTime();
  const raw = await response.json();
  if (!raw || (!Array.isArray(raw.events) && !Array.isArray(raw.data?.events))) {
    throw new Error('Invalid events feed');
  }
  return normalizeEvents(raw)
    .filter(event => start(event) > now)
    .sort((a, b) => start(a) - start(b))
    .slice(0, 6);
}
