import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';

const DEFAULT_USERS = [
  { email: 'user1@checkbox.ua', fullName: 'Анна Ковальчук', password: 'password123', hireDate: '2024-01-15' },
  { email: 'user2@checkbox.ua', fullName: 'Дмитро Бондаренко', password: 'password123', hireDate: '2024-02-01' },
  { email: 'user3@checkbox.ua', fullName: 'Марія Мельник', password: 'password123', hireDate: '2024-03-10' },
  { email: 'user4@checkbox.ua', fullName: 'Сергій Ткаченко', password: 'password123', hireDate: '2024-04-05' },
];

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