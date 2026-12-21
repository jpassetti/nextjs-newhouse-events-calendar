import { EventsRotator } from '../components/EventsRotator';
import { getEvents } from '../lib/events';

// Pre-render HTML and regenerate it at most once an hour on the Next.js server.
export const revalidate = 3600;

export default async function Home() {
  const events = await getEvents();
  return (
    <main>
      <EventsRotator events={events} />
    </main>
  );
}
