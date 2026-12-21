import { EventsRotator } from '../components/EventsRotator';
import { getEvents } from '../lib/events';

// Temporarily refresh the rendered page every five minutes while verifying the signs.
export const revalidate = 300;

export default async function Home() {
  const events = await getEvents();
  return (
    <main>
      <EventsRotator events={events} />
    </main>
  );
}
