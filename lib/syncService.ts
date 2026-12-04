// lib/syncService.ts
import { VacationRequest } from './vacationRules';

// Публічний ендпоінт для збереження та читання спільних даних у мережі
const BIN_ID = '67c71a35ad19ca34f8c7b80a'; // Публічний ключ/ідентифікатор вашої бази
const API_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;

export async function fetchRemoteRequests(): Promise<VacationRequest[]> {
  try {
    const res = await fetch(`${API_URL}/latest`, {
      method: 'GET',
      headers: {
        'X-Master-Key': '$2a$10$wT8K8C/XJ6kM3g4fR1bZue.8yv2KzO.yF9lV5XW0Z3gN.vW7u0G2W', // Замініть на ваш ключ jsonbin.io за потреби
      },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.record?.requests || [];
  } catch (err) {
    console.error('Помилка отримання даних з мережі:', err);
    return [];
  }
}

export async function saveRemoteRequests(requests: VacationRequest[]): Promise<boolean> {
  try {
    const res = await fetch(API_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': '$2a$10$wT8K8C/XJ6kM3g4fR1bZue.8yv2KzO.yF9lV5XW0Z3gN.vW7u0G2W',
      },
      body: JSON.stringify({ requests }),
    });
    return res.ok;
  } catch (err) {
    console.error('Помилка збереження даних в мережу:', err);
    return false;
  }
}