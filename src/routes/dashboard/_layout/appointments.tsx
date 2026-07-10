import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/dashboard/_layout/appointments")({ component: AppointmentsPage });

function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/appointments").then(r => r.json()).then(setAppointments).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Appointments</h1>
        <p className="text-sm text-gray-500">Scheduled bookings from your AI assistant.</p>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr><th className="px-6 py-3">Title</th><th className="px-6 py-3">Start</th><th className="px-6 py-3">End</th><th className="px-6 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {appointments.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-gray-500 italic">No appointments yet.</td></tr>
              ) : (
                appointments.map((apt: any) => (
                  <tr key={apt.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900">{apt.title}</td>
                    <td className="px-6 py-4 text-gray-600">{new Date(apt.start_time).toLocaleString()}</td>
                    <td className="px-6 py-4 text-gray-600">{new Date(apt.end_time).toLocaleString()}</td>
                    <td className="px-6 py-4"><span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${apt.status === 'scheduled' ? 'bg-blue-50 text-blue-700' : apt.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-700'}`}>{apt.status}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}