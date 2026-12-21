// Legacy-compatible event card for digital signage. Replace values as needed.
import React from 'react';
import QRCode from 'qrcode';
import type { SUEvent } from '../types/SUEvent';
import { getDisplayTitle, truncate, formatDate, parseHtmlDescription } from '../lib/eventUtils';
import { getFormattedLocation } from '../lib/locationLookup';
import Icon from './Icon';

function getPhotoFocusPercent(value: number | null | undefined): number {
  if (typeof value !== 'number' || !isFinite(value)) return 50;
  return Math.max(0, Math.min(100, value));
}

export interface LegacyEventCardProps {
  event: SUEvent;
  orientation?: 'portrait' | 'landscape';
}

export const LegacyEventCard = async ({ event, orientation = 'portrait' }: LegacyEventCardProps) => {

  // Fallbacks for missing data
  const imageUrl = event.photo_url || null;
  const signageImageUrl = typeof event.signage_photo_url === 'string' ? event.signage_photo_url.trim() : '';
  const imageFocusX = getPhotoFocusPercent(event.signage_photo_focus_x);
  const imageFocusY = getPhotoFocusPercent(event.signage_photo_focus_y);
  const title = getDisplayTitle(event.title);
  const isPortrait = orientation === 'portrait';
  const landscapeTextStyle = isPortrait ? undefined : { color: '#fff' };
  const portraitImageStyle = isPortrait && imageUrl
    ? { backgroundImage: `url("${imageUrl.replace(/(["\\])/g, '\\$1')}")` }
    : undefined;
  const dateStr = event?.event_instances?.[0]?.event_instance?.start || event?.first_date || '';
  const date = formatDate(dateStr);
  
  // Generate event URL with date in YYYY-MM-DD format and urlname
  const eventDate = dateStr ? new Date(dateStr).toISOString().split('T')[0] : '';
  const eventUrl = `https://newhouse.syracuse.edu/event/${eventDate}/${event.urlname}`;
  
  const rawDescription = event.description_text || event.description || '';
  const description = truncate(parseHtmlDescription(rawDescription));
  
  const formatted = event.room_number ? getFormattedLocation(event.room_number) : (event.location_name || '');

  // Generate a PNG on the server; the signage browser needs no canvas or React runtime.
  const qrImage = await QRCode.toDataURL(eventUrl, {
    width: 256,
    margin: 1,
    color: { dark: '#000E54', light: '#FFFFFF' },
  });

  return (
    <div
      className="event-card"
      data-photo-focus-x={imageFocusX}
      data-photo-focus-y={imageFocusY}
      data-signage-photo-url={orientation === 'landscape' ? signageImageUrl || undefined : undefined}
    >
      <div className="event-image-container">
        <div className="event-image">
          <div
            className={`event-image-inner${isPortrait && imageUrl ? ' event-image-inner--portrait' : ''}`}
            style={portraitImageStyle}
            role={isPortrait && imageUrl ? 'img' : undefined}
            aria-label={isPortrait && imageUrl ? title : undefined}
          >
            {imageUrl && !isPortrait && <img src={imageUrl} alt={title} />}
          </div>
        </div>
        <img src={qrImage} width="120" height="120" alt="Scan for event information" className="event-qr-code" />
      </div>
      <div className="event-details">
        <div className="event-details-inner">
          {orientation === 'landscape' && <p className="event-kicker">Newhouse Events</p>}
          <h2 className={`event-title ${orientation === 'landscape' ? 'event-title--medium' : ''}`} style={landscapeTextStyle}>{title}</h2>
          <div className="event-date-location-wrapper">
          <div className="event-date" style={landscapeTextStyle}>
            <span className="event-icon-box"><Icon name="calendar" size={20} color="#f76900" /></span>
            <span className="event-date-text">{date}</span>
          </div>
          {event.room_number && (
            <div className="event-location" style={landscapeTextStyle}>
              <span className="event-icon-box"><Icon name="location" size={20} color="#f76900" /></span>
              <span className="event-location-text">
                {event.room_number && <span dangerouslySetInnerHTML={{ __html: formatted }} />}
              </span>
            </div>
          )}
          </div>
          {description && (
            <div className="event-description">
              {description}
            </div>
          )}
          {orientation === 'portrait' && description && (
            <p className="event-qr-message">Scan QR code to view all event information.</p>
          )}
        </div>
      </div>
      <div style={{ clear: 'both' }}></div>
    </div>
  );
};
