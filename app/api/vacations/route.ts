// app/api/vacations/route.ts
import { NextResponse } from 'next/server';

// Глобальне збереження на сервері Vercel
let serverRequests: any[] = [];

export async function GET() {
  return NextResponse.json({ requests: serverRequests }, {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (Array.isArray(body.requests)) {
      serverRequests = body.requests;
    }
    return NextResponse.json({ success: true, requests: serverRequests });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update' }, { status: 400 });
  }
}