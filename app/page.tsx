import { EventsRotator } from '../components/EventsRotator';
import { getEvents } from '../lib/events';

// Pre-render HTML and regenerate it at most once every five minutes.
export const revalidate = 300;

export default async function Home() {
  const events = await getEvents();
  return (
    <main>
      <EventsRotator events={events} />
    </main>
  );
}
