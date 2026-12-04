'use client';

import VacationBooking from '../components/VacationBooking';

export default function Home() {
  const mockUser = {
    id: 'user-1',
    fullName: 'Тарас Шевченко',
    hireDate: '2025-01-15',
    usedDaysCount: 4,
  };

  const mockExistingRequests = [
    { start_date: '2026-04-01', end_date: '2026-04-05', user_id: 'user-2', status: 'approved' },
  ];

  const handleBookingSubmit = async (data: any) => {
    console.log('Готово до збереження в Supabase:', data);
  };

  return (
    <main className="min-h-screen bg-slate-100 py-12 px-4">
      <VacationBooking
        user={mockUser}
        existingRequests={mockExistingRequests}
        onSubmitRequest={handleBookingSubmit}
      />
    </main>
  );
}