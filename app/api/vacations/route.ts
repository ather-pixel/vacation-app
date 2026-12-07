import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';

const KV_KEY = 'shifton_vacation_data';

const DEFAULT_DATA = {
  requests: [],
  registeredUsers: [],
  leadEmails: ['oleksii.shalda@checkbox.ua'],
};

export async function GET() {
  try {
    const data = await kv.get(KV_KEY);
    if (!data) {
      return NextResponse.json(DEFAULT_DATA);
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error('KV GET Error:', error);
    return NextResponse.json(DEFAULT_DATA);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    await kv.set(KV_KEY, body);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('KV POST Error:', error);
    return NextResponse.json({ success: false, error: 'Failed to save data' }, { status: 500 });
  }
}