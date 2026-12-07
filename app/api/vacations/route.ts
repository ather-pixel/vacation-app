import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';

const DEFAULT_DATA = {
  requests: [],
  registeredUsers: DEFAULT_USERS,
  leadEmails: ['oleksii.shalda@checkbox.ua'],
};

export async function GET() {
  try {
    let data = await kv.get<typeof DEFAULT_DATA>('shifton_vacation_data');
    if (!data) {
      data = DEFAULT_DATA;
      await kv.set('shifton_vacation_data', DEFAULT_DATA);
    }
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (error) {
    console.error('KV GET Error:', error);
    return NextResponse.json(DEFAULT_DATA);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    let currentData = (await kv.get<typeof DEFAULT_DATA>('shifton_vacation_data')) || DEFAULT_DATA;

    if (Array.isArray(body.requests)) currentData.requests = body.requests;
    if (Array.isArray(body.registeredUsers)) currentData.registeredUsers = body.registeredUsers;
    if (Array.isArray(body.leadEmails)) currentData.leadEmails = body.leadEmails;

    await kv.set('shifton_vacation_data', currentData);
    return NextResponse.json({ success: true, ...currentData });
  } catch (error) {
    console.error('KV POST Error:', error);
    return NextResponse.json({ success: false, error: 'Failed to save' }, { status: 400 });
  }
}