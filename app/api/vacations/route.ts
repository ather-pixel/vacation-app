// app/api/vacations/route.ts
import { NextResponse } from 'next/server';

const DEFAULT_USERS = [
  { email: 'user1@checkbox.ua', fullName: 'Анна Ковальчук', password: 'password123', hireDate: '2024-01-15' },
  { email: 'user2@checkbox.ua', fullName: 'Дмитро Бондаренко', password: 'password123', hireDate: '2024-02-01' },
  { email: 'user3@checkbox.ua', fullName: 'Марія Мельник', password: 'password123', hireDate: '2024-03-10' },
  { email: 'user4@checkbox.ua', fullName: 'Сергій Ткаченко', password: 'password123', hireDate: '2024-04-05' },
];

let serverData = {
  requests: [] as any[],
  registeredUsers: DEFAULT_USERS as any[],
  leadEmails: ['oleksii.shalda@checkbox.ua'] as string[],
};

export async function GET() {
  return NextResponse.json(serverData, {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    if (Array.isArray(body.requests)) {
      serverData.requests = body.requests;
    }
    if (Array.isArray(body.registeredUsers)) {
      serverData.registeredUsers = body.registeredUsers;
    }
    if (Array.isArray(body.leadEmails)) {
      serverData.leadEmails = body.leadEmails;
    }

    return NextResponse.json({ success: true, ...serverData });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update' }, { status: 400 });
  }
}