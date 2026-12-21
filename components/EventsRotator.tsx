import { toDataURL } from 'qrcode';
import type { SUEvent } from '../types/SUEvent';
import { LegacyEventCard } from './LegacyEventCard';

export async function EventsRotator({ events }: { events: SUEvent[] }) {
  const websiteQr = events.length === 0
    ? await toDataURL('https://newhouse.syracuse.edu', { width: 160 })
    : '';

  return (
    <>
      {events.length === 0 ? (
        <div className="no-events-screen">
          <div className="no-events-inner">
            <h2 className="no-events-title">No upcoming events</h2>
            <p className="no-events-text">Check back soon or visit <em>newhouse.syracuse.edu</em>.</p>
            <div className="event-qr-code no-events-qr">
              <img src={websiteQr} width="160" height="160" alt="QR code to Newhouse website" />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="portrait-display">
            {events.map((event, index) => (
              <div key={event.id} className="portrait-slide" style={{ display: index === 0 ? 'block' : 'none' }}>
                <LegacyEventCard event={event} orientation="portrait" />
              </div>
            ))}
          </div>
          <div className="landscape-display">
            <div className="landscape-layout">
              <div className="landscape-banner">
                <img src="/upcoming-events.svg" alt="Upcoming events" />
              </div>
              <div className={`landscape-rotator landscape-cards-${Math.min(events.length, 3)}`}>
                {events.slice(0, 3).map(event => (
                  <div key={event.id} className="landscape-card-wrapper">
                    <LegacyEventCard event={event} orientation="landscape" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
      <script src="/signage.js" defer />
    </>
  );
}
