import { NextResponse } from 'next/server';
import { getEvents } from '../../../lib/events';

export const revalidate = 3600;

export async function GET() {
  try {
    return NextResponse.json(await getEvents());
  } catch {
    return NextResponse.json({ error: 'Could not fetch events' }, { status: 502 });
  }
}
