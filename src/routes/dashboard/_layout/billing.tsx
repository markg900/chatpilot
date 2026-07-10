import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/dashboard/_layout/billing")({ component: BillingPage });

const PLANS = [
  {
    name: "Starter",
    price: "$29",
    priceId: "price_1Tquo2EjlLmpqHSUzFO6bLVA",
    features: ["Up to 500 conversations/mo", "AI Chat Widget", "Lead Capture"],
    popular: false,
  },
  {
    name: "Pro",
    price: "$79",
    priceId: "price_1Tquo3EjlLmpqHSUFDcuOpAf",
    features: ["Up to 2,000 conversations/mo", "Appointment Booking", "Calendar Integration", "Custom Branding"],
    popular: true,
  },
  {
    name: "Business",
    price: "$149",
    priceId: "price_1Tquo3EjlLmpqHSUWA83f7Ly",
    features: ["Unlimited conversations", "Priority AI Support", "Team Collaboration", "API Access"],
    popular: false,
  },
];

function BillingPage() {
  const navigate = useNavigate();
  const search = useSearch({ from: "/dashboard/_layout/billing" }) as { session_id?: string; canceled?: string };
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  // Handle return from Stripe checkout
  useEffect(() => {
    if (search?.session_id) {
      setConfirming(true);
      fetch("/api/stripe/confirm-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: search.session_id }),
      })
        .then(r => r.json())
        .then(data => {
          if (data.success) {
            navigate({ to: "/dashboard/billing", replace: true });
            window.location.reload();
          }
        })
        .catch(console.error)
        .finally(() => setConfirming(false));
    }
  }, [search?.session_id]);

  useEffect(() => {
    fetch("/api/subscription")
      .then(r => r.json())
      .then(setSubscription)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const startCheckout = async (priceId: string) => {
    setCheckoutLoading(priceId);
    try {
      const res = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch (err) {
      console.error(err);
    } finally {
      setCheckoutLoading(null);
    }
  };

  const openPortal = async () => {
    const res = await fetch("/api/stripe/portal", { method: "POST" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  if (confirming) return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      <p className="text-sm text-gray-500">Confirming your subscription...</p>
    </div>
  );

  return (
    <div className="max-w-5xl space-y-8 pb-20">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Billing</h1>
        <p className="text-sm text-gray-500">Manage your subscription plan.</p>
      </div>

      {/* Current Plan */}
      {subscription?.plan !== 'free' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-6 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-sm font-medium text-indigo-700">Current Plan</p>
              <p className="text-xl font-bold text-indigo-900 capitalize">{subscription?.plan || 'Free'}</p>
              <p className="text-sm text-indigo-600 capitalize">Status: {subscription?.status}</p>
            </div>
            <button onClick={openPortal} className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition">
              Manage Billing
            </button>
          </div>
        </div>
      )}

      {subscription?.plan === 'free' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔓</span>
            <div>
              <p className="font-bold text-amber-900">You're on the Free plan</p>
              <p className="text-sm text-amber-700">Upgrade to unlock more conversations and premium features.</p>
            </div>
          </div>
        </div>
      )}

      {/* Plan Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map(plan => {
          const isCurrent = subscription?.plan === plan.name.toLowerCase();
          return (
            <div key={plan.name} className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm ${plan.popular ? 'border-indigo-600 ring-2 ring-indigo-600' : 'border-gray-200'}`}>
              {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-4 py-1 text-xs font-bold text-white uppercase tracking-wider">Popular</div>}

              <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-bold tracking-tight">{plan.price}</span>
                <span className="text-sm text-gray-500">/mo</span>
              </div>

              <ul className="mt-6 space-y-3 text-sm text-gray-600 flex-grow">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2">
                    <svg className="h-4 w-4 shrink-0 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                    {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => startCheckout(plan.priceId)}
                disabled={checkoutLoading === plan.priceId || isCurrent}
                className={`mt-6 w-full rounded-xl py-3 text-sm font-bold transition ${
                  isCurrent
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : plan.popular
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200'
                      : 'border border-indigo-600 text-indigo-600 hover:bg-indigo-50'
                }`}
              >
                {checkoutLoading === plan.priceId ? 'Redirecting...' : isCurrent ? 'Current Plan' : 'Subscribe'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}