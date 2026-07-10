import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/dashboard/_layout/")({
  component: DashboardIndex,
});

function DashboardIndex() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stats")
      .then(async (res) => {
        if (!res.ok) { navigate({ to: "/auth/login" }); return null; }
        return res.json();
      })
      .then((data) => setStats(data))
      .catch(() => navigate({ to: "/auth/login" }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!stats) return null;

  const cards = [
    { label: "Total Conversations", value: stats.totalConversations, trend: stats.recentConversations, icon: <ConversationsIcon /> },
    { label: "Total Leads", value: stats.totalLeads, trend: stats.recentLeads, icon: <LeadsIcon /> },
    { label: "Appointments", value: stats.totalAppointments, trend: 0, icon: <AppointmentsIcon /> },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Dashboard Overview</h1>
        <p className="text-sm text-gray-500">Welcome back! Here's what's happening with your AI assistant.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <span className="h-6 w-6">{card.icon}</span>
              </div>
              {card.trend > 0 && (
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                  +{card.trend} this week
                </span>
              )}
            </div>
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-500">{card.label}</p>
              <h2 className="text-3xl font-bold tracking-tight text-gray-900">{card.value}</h2>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900">Quick Actions</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
             <button onClick={() => navigate({ to: "/dashboard/settings" })} className="flex items-center gap-3 rounded-lg border border-gray-100 p-4 transition hover:bg-gray-50">
               <div className="rounded-full bg-indigo-100 p-2 text-indigo-600">
                 <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
               </div>
               <div className="text-left">
                 <p className="text-sm font-bold">Add FAQ</p>
                 <p className="text-xs text-gray-500">Train your AI assistant</p>
               </div>
             </button>
             <button onClick={() => navigate({ to: "/dashboard/widget" })} className="flex items-center gap-3 rounded-lg border border-gray-100 p-4 transition hover:bg-gray-50">
               <div className="rounded-full bg-indigo-100 p-2 text-indigo-600">
                 <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
               </div>
               <div className="text-left">
                 <p className="text-sm font-bold">Widget Code</p>
                 <p className="text-xs text-gray-500">Install on your site</p>
               </div>
             </button>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900">AI Status</h3>
          <div className="mt-4 flex items-center gap-4 rounded-lg bg-emerald-50 p-4">
             <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
             </div>
             <div>
               <p className="text-sm font-bold text-emerald-900">Active & Online</p>
               <p className="text-xs text-emerald-700">Your AI is currently handling visitors.</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConversationsIcon() { return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>; }
function LeadsIcon() { return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>; }
function AppointmentsIcon() { return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>; }