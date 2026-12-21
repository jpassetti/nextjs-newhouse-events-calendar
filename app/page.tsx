import { EventsRotator } from '../components/EventsRotator';
import { getEvents } from '../lib/events';

// Pre-render HTML and regenerate it at most once every five minutes.
export const revalidate = 300;

export default async function Home() {
  const events = await getEvents();
  return (
    <>
      <main>
        <EventsRotator events={events} />
      </main>
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: 0,
          bottom: 0,
          width: '100%',
          height: 0,
          borderBottom: '1rem solid #f76900',
          zIndex: 1000,
          pointerEvents: 'none',
        }}
      />
    </>
  );
}
