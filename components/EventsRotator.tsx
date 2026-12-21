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
          <div className="no-events-inner" style={{ textAlign: 'center' }}>
            <h2
              className="no-events-title"
              style={{
                color: '#fff',
                fontFamily: "'ShermanSans', Arial, sans-serif",
                fontSize: 48,
                fontWeight: 'bold',
                lineHeight: 1.05,
                textAlign: 'center',
              }}
            >
              No upcoming events
            </h2>
            <p
              className="no-events-text"
              style={{
                color: '#fff',
                fontFamily: "'ShermanSans', Arial, sans-serif",
                fontSize: 24,
                fontWeight: 'normal',
                lineHeight: 1.5,
                textAlign: 'center',
              }}
            >
              Check back soon or visit <em style={{ fontFamily: "'ShermanSans', Arial, sans-serif", fontStyle: 'italic' }}>newhouse.syracuse.edu</em>.
            </p>
            <div className="event-qr-code no-events-qr" style={{ textAlign: 'center' }}>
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
            <div className="landscape-rotator">
              {events.slice(0, 3).map((event, index) => (
                <div
                  key={event.id}
                  className="landscape-card-wrapper landscape-slide"
                  style={{ display: index === 0 ? 'block' : 'none' }}
                >
                  <LegacyEventCard event={event} orientation="landscape" />
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      <script src="/signage.js" defer />
    </>
  );
}
