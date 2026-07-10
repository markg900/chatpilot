import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/dashboard/_layout/settings")({ component: SettingsPage });

function SettingsPage() {
  const [settings, setSettings] = useState<any>(null);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [businessName, setBusinessName] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");

  // Services
  const [services, setServices] = useState<{ name: string; description: string; price: string }[]>([]);

  // Opening hours
  const [openingHours, setOpeningHours] = useState<Record<string, { open: string; close: string; closed: boolean }>>({});

  // Lead form fields
  const [leadFormFields, setLeadFormFields] = useState<string[]>(["name", "email", "phone", "service_needed"]);

  // Email settings
  const [emailApiKey, setEmailApiKey] = useState("");
  const [emailFrom, setEmailFrom] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);
  const [mainSaved, setMainSaved] = useState(false);
  const [servicesSaved, setServicesSaved] = useState(false);
  const [hoursSaved, setHoursSaved] = useState(false);

  const daysOfWeek = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

  useEffect(() => {
    Promise.all([
      fetch("/api/business/settings").then(r => r.json()),
      fetch("/api/business/faq").then(r => r.json()),
    ]).then(([s, f]) => {
      setSettings(s);
      setFaqs(f);
      setBusinessName(s?.business_name || "");
      setWelcomeMessage(s?.welcome_message || "");
      setEmailApiKey(s?.email_config?.apiKey || "");
      setEmailFrom(s?.email_config?.fromEmail || "");

      // Load services
      if (s?.services && Array.isArray(s.services)) {
        setServices(s.services);
      } else {
        setServices([]);
      }

      // Load opening hours
      if (s?.opening_hours && typeof s.opening_hours === 'object') {
        setOpeningHours(s.opening_hours);
      } else {
        const defaults: Record<string, { open: string; close: string; closed: boolean }> = {};
        daysOfWeek.forEach(day => {
          defaults[day] = day === "saturday" || day === "sunday"
            ? { open: "09:00", close: "17:00", closed: true }
            : { open: "09:00", close: "17:00", closed: false };
        });
        setOpeningHours(defaults);
      }

      // Load lead form fields
      if (s?.lead_form_fields && Array.isArray(s.lead_form_fields)) {
        setLeadFormFields(s.lead_form_fields);
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!settings) return <div className="p-8 text-gray-500">Could not load settings.</div>;

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/business/settings", {
      method: "PUT",
      body: JSON.stringify({ businessName, welcomeMessage }),
    });
    setMainSaved(true);
    setTimeout(() => setMainSaved(false), 3000);
  };

  const saveServices = async () => {
    const res = await fetch("/api/business/settings", {
      method: "PUT",
      body: JSON.stringify({ services }),
    });
    if (res.ok) { setServicesSaved(true); setTimeout(() => setServicesSaved(false), 3000); }
  };

  const saveHours = async () => {
    const res = await fetch("/api/business/settings", {
      method: "PUT",
      body: JSON.stringify({ openingHours }),
    });
    if (res.ok) { setHoursSaved(true); setTimeout(() => setHoursSaved(false), 3000); }
  };

  const saveEmailConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/business/settings", {
      method: "PUT",
      body: JSON.stringify({
        emailConfig: { apiKey: emailApiKey, fromEmail: emailFrom }
      }),
    });
    if (res.ok) {
      setEmailSaved(true);
      setTimeout(() => setEmailSaved(false), 3000);
    }
  };

  const addFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ || !newA) return;
    const res = await fetch("/api/business/faq", {
      method: "POST",
      body: JSON.stringify({ question: newQ, answer: newA }),
    });
    if (res.ok) { setNewQ(""); setNewA(""); window.location.reload(); }
  };

  const deleteFaq = async (id: string) => {
    await fetch(`/api/business/faq/${id}`, { method: "DELETE" });
    window.location.reload();
  };

  const addService = () => {
    setServices([...services, { name: "", description: "", price: "" }]);
  };

  const removeService = (idx: number) => {
    setServices(services.filter((_, i) => i !== idx));
  };

  const updateService = (idx: number, field: string, value: string) => {
    const updated = [...services];
    (updated[idx] as any)[field] = value;
    setServices(updated);
  };

  const allLeadFields = [
    { id: "name", label: "Name" },
    { id: "email", label: "Email" },
    { id: "phone", label: "Phone" },
    { id: "service_needed", label: "Service Needed" },
    { id: "company", label: "Company" },
    { id: "message", label: "Message" },
  ];

  const toggleLeadField = (fieldId: string) => {
    if (leadFormFields.includes(fieldId)) {
      setLeadFormFields(leadFormFields.filter(f => f !== fieldId));
    } else {
      setLeadFormFields([...leadFormFields, fieldId]);
    }
  };

  return (
    <div className="max-w-4xl space-y-12 pb-20">
      {/* Business Settings */}
      <section>
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500">Manage your business profile, services, hours, and AI knowledge base.</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <form onSubmit={saveSettings} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
              <input type="text" value={businessName} onChange={e => setBusinessName(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Welcome Message</label>
              <textarea value={welcomeMessage} onChange={e => setWelcomeMessage(e.target.value)} rows={3} className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
              <p className="mt-1 text-xs text-gray-500">This is what the AI says first when someone opens the chat widget.</p>
            </div>
            <div className="flex items-center gap-3">
              <button type="submit" className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition">Save Settings</button>
              {mainSaved && <span className="text-sm font-medium text-emerald-600">✓ Saved</span>}
            </div>
          </form>
        </div>
      </section>

      {/* Services & Pricing */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">Services & Pricing</h2>
          <p className="text-sm text-gray-500">Your AI uses this to answer questions about what you offer and how much it costs.</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="space-y-4">
            {services.length === 0 && (
              <p className="text-sm text-gray-400 italic">No services added yet. Click "Add Service" below.</p>
            )}
            {services.map((svc, idx) => (
              <div key={idx} className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-100 bg-gray-50 p-4">
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Service Name</label>
                  <input type="text" value={svc.name} onChange={e => updateService(idx, "name", e.target.value)}
                    placeholder="e.g. Teeth Cleaning" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500" />
                </div>
                <div className="flex-[2] min-w-[200px]">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                  <input type="text" value={svc.description} onChange={e => updateService(idx, "description", e.target.value)}
                    placeholder="e.g. Professional cleaning with fluoride treatment" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500" />
                </div>
                <div className="w-24">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Price</label>
                  <input type="text" value={svc.price} onChange={e => updateService(idx, "price", e.target.value)}
                    placeholder="$150" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500" />
                </div>
                <button onClick={() => removeService(idx)} className="rounded-lg px-3 py-2 text-sm text-red-500 hover:bg-red-50 transition">Remove</button>
              </div>
            ))}
            <div className="flex items-center gap-3">
              <button onClick={addService} className="rounded-lg border border-indigo-300 px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 transition">+ Add Service</button>
              <button onClick={saveServices} className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition">Save Services</button>
              {servicesSaved && <span className="text-sm font-medium text-emerald-600">✓ Saved</span>}
            </div>
          </div>
        </div>
      </section>

      {/* Opening Hours */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">Opening Hours</h2>
          <p className="text-sm text-gray-500">Set when your business is open. The AI will tell customers your hours.</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="space-y-3">
            {daysOfWeek.map(day => {
              const info = openingHours[day] || { open: "09:00", close: "17:00", closed: false };
              return (
                <div key={day} className="flex flex-wrap items-center gap-4 py-2 border-b border-gray-100 last:border-0">
                  <label className="w-28 text-sm font-medium text-gray-700 capitalize">{day}</label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={!info.closed} onChange={() => {
                      const updated = { ...openingHours };
                      if (!updated[day]) updated[day] = { open: "09:00", close: "17:00", closed: false };
                      updated[day] = { ...updated[day], closed: !updated[day]?.closed };
                      setOpeningHours(updated);
                    }} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                    Open
                  </label>
                  {!info.closed && (
                    <>
                      <input type="time" value={info.open || "09:00"} onChange={e => {
                        const updated = { ...openingHours };
                        if (!updated[day]) updated[day] = { open: "09:00", close: "17:00", closed: false };
                        updated[day] = { ...updated[day], open: e.target.value };
                        setOpeningHours(updated);
                      }} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm" />
                      <span className="text-gray-400">to</span>
                      <input type="time" value={info.close || "17:00"} onChange={e => {
                        const updated = { ...openingHours };
                        if (!updated[day]) updated[day] = { open: "09:00", close: "17:00", closed: false };
                        updated[day] = { ...updated[day], close: e.target.value };
                        setOpeningHours(updated);
                      }} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm" />
                    </>
                  )}
                  {info.closed && <span className="text-sm text-gray-400 italic">Closed</span>}
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-3 mt-6">
            <button onClick={saveHours} className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition">Save Hours</button>
            {hoursSaved && <span className="text-sm font-medium text-emerald-600">✓ Saved</span>}
          </div>
        </div>
      </section>

      {/* Lead Form Fields */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">Lead Capture Form</h2>
          <p className="text-sm text-gray-500">Choose what info the widget asks visitors for before they can chat.</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="space-y-3">
            {allLeadFields.map(field => (
              <label key={field.id} className="flex items-center gap-3 text-sm">
                <input type="checkbox" checked={leadFormFields.includes(field.id)}
                  onChange={() => toggleLeadField(field.id)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                {field.label}
              </label>
            ))}
          </div>
          <button onClick={async () => {
            const res = await fetch("/api/business/settings", {
              method: "PUT",
              body: JSON.stringify({ leadFormFields }),
            });
            if (res.ok) { setMainSaved(true); setTimeout(() => setMainSaved(false), 3000); }
          }} className="mt-6 rounded-lg bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition">
            Save Form Fields
          </button>
        </div>
      </section>

      {/* Email Notifications */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">Email Notifications</h2>
          <p className="text-sm text-gray-500">
            Get notified by email when a new lead is captured. Uses{' '}
            <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline">Resend</a> API.
            <a href="https://resend.com/signup" target="_blank" rel="noopener noreferrer" className="ml-2 text-indigo-600 underline font-medium">Get a free API key →</a>
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <form onSubmit={saveEmailConfig} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Resend API Key</label>
              <input type="password" value={emailApiKey} onChange={e => setEmailApiKey(e.target.value)}
                placeholder="re_..." className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm font-mono" />
              <p className="mt-1 text-xs text-gray-500">Your API key is stored securely and used only to send lead notifications.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Email <span className="text-gray-400">(optional)</span></label>
              <input type="email" value={emailFrom} onChange={e => setEmailFrom(e.target.value)}
                placeholder="notifications@yourdomain.com" className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
              <p className="mt-1 text-xs text-gray-500">Must be a verified sender in your Resend account. Defaults to notifications@chatpilot.ai.</p>
            </div>
            <div className="flex items-center gap-4">
              <button type="submit" className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition">Save Email Settings</button>
              {emailSaved && <span className="text-sm font-medium text-emerald-600">✓ Saved</span>}
              {!emailApiKey && (
                <span className="text-sm text-amber-600 flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  Notifications disabled
                </span>
              )}
            </div>
          </form>
          <div className="mt-6 rounded-lg bg-gray-50 border border-gray-200 p-4">
            <h4 className="text-sm font-bold text-gray-700 mb-2">What gets sent</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              When a visitor fills out the lead capture form on your widget, you'll receive an email with:
              their name, email, phone number, service needed, and the full conversation history.
              Emails are sent to your registered email address ({settings.email}).
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Knowledge Base */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">FAQ Knowledge Base</h2>
          <p className="text-sm text-gray-500">FAQs train your AI to answer customer questions automatically. Add common questions customers ask.</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <form onSubmit={addFaq} className="space-y-4 mb-8">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
              <input type="text" value={newQ} onChange={e => setNewQ(e.target.value)} placeholder="e.g. What are your hours?" className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-indigo-500 sm:text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Answer</label>
              <textarea value={newA} onChange={e => setNewA(e.target.value)} rows={2} placeholder="e.g. We are open Mon-Fri 9-5..." className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-indigo-500 sm:text-sm" />
            </div>
            <button type="submit" className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition">Add FAQ</button>
          </form>
          <div className="space-y-3">
            {faqs.length === 0 ? <p className="text-gray-500 text-sm italic">No FAQs added yet. Add your first one above.</p> : faqs.map((faq: any) => (
              <div key={faq.id} className="flex items-start justify-between gap-4 rounded-lg border border-gray-100 bg-gray-50 p-4">
                <div className="flex-1">
                  <p className="font-medium text-gray-900 text-sm">Q: {faq.question}</p>
                  <p className="text-sm text-gray-600 mt-1">A: {faq.answer}</p>
                </div>
                <button onClick={() => deleteFaq(faq.id)} className="shrink-0 text-red-500 hover:text-red-700 text-sm font-medium">Delete</button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}