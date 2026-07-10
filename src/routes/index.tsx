import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { readFile } from "node:fs/promises";

const getBusinessName = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const cfg = JSON.parse(await readFile("site.json", "utf8")) as {
      businessName?: string;
    };
    return cfg.businessName?.trim() ?? "ChatPilot";
  } catch {
    return "ChatPilot";
  }
});

export const Route = createFileRoute("/")({
  loader: () => getBusinessName(),
  component: Home,
});

function Home() {
  const businessName = Route.useLoaderData();

  return (
    <div className="flex min-h-screen flex-col font-sans text-gray-900 selection:bg-indigo-100 selection:text-indigo-700">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-lg shadow-indigo-200">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z" />
              </svg>
            </div>
            <span className="text-xl font-bold tracking-tight">{businessName}</span>
          </div>
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm font-medium text-gray-600 hover:text-indigo-600">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-gray-600 hover:text-indigo-600">How it Works</a>
            <a href="#pricing" className="text-sm font-medium text-gray-600 hover:text-indigo-600">Pricing</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link to="/auth/login" className="text-sm font-medium text-gray-600 hover:text-indigo-600">
              Log in
            </Link>
            <Link
              to="/auth/signup"
              className="hidden rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-indigo-700 hover:shadow-lg sm:block"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-white pt-20 pb-32">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_40%_at_50%_50%,rgba(79,70,229,0.05)_0%,rgba(255,255,255,0)_100%)]"></div>
          <div className="container mx-auto px-6 text-center">
            <div className="mb-6 inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
              <span className="mr-2 flex h-2 w-2 rounded-full bg-indigo-600"></span>
              24/7 Customer Support for Small Business
            </div>
            <h1 className="mx-auto max-w-4xl text-5xl font-extrabold tracking-tight text-gray-900 sm:text-7xl">
              Turn your website into a <span className="text-indigo-600">24/7 lead machine.</span>
            </h1>
            <p className="mx-auto mt-8 max-w-2xl text-xl leading-relaxed text-gray-600">
              ChatPilot uses AI to answer customer questions, capture leads, and book appointments automatically — so you never miss a customer again.
            </p>
            <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                to="/auth/signup"
                className="w-full rounded-full bg-indigo-600 px-8 py-4 text-lg font-bold text-white shadow-xl shadow-indigo-200 transition hover:bg-indigo-700 hover:shadow-2xl sm:w-auto"
              >
                Start Free Trial
              </Link>
              <a
                href="#features"
                className="w-full rounded-full border border-gray-200 bg-white px-8 py-4 text-lg font-semibold text-gray-700 transition hover:bg-gray-50 sm:w-auto"
              >
                See Features
              </a>
            </div>
            <div className="mt-20">
               <div className="mx-auto max-w-5xl rounded-2xl border border-gray-200 bg-gray-50 p-2 shadow-2xl">
                  <div className="aspect-video w-full rounded-xl bg-white shadow-inner flex items-center justify-center overflow-hidden">
                    {/* Placeholder for Product UI / Image */}
                    <div className="flex flex-col items-center gap-4 text-gray-300">
                       <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
                       <span className="text-sm font-medium">Dashboard Preview</span>
                    </div>
                  </div>
               </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="bg-gray-50 py-24">
          <div className="container mx-auto px-6">
            <div className="mb-16 text-center">
              <h2 className="text-base font-semibold uppercase tracking-wider text-indigo-600">Features</h2>
              <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Everything you need to automate support</p>
            </div>
            <div className="grid gap-12 md:grid-cols-3">
              {/* Feature 1 */}
              <div className="flex flex-col items-start p-8 bg-white rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                </div>
                <h3 className="mb-3 text-xl font-bold">24/7 AI Chatbot</h3>
                <p className="text-gray-600 leading-relaxed">
                  Your AI knows your business inside out. It answers FAQs, provides info, and handles basic troubleshooting instantly.
                </p>
              </div>
              {/* Feature 2 */}
              <div className="flex flex-col items-start p-8 bg-white rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </div>
                <h3 className="mb-3 text-xl font-bold">Lead Capture</h3>
                <p className="text-gray-600 leading-relaxed">
                  Collect names, emails, and phone numbers from visitors even when you're asleep. Leads are saved directly to your dashboard.
                </p>
              </div>
              {/* Feature 3 */}
              <div className="flex flex-col items-start p-8 bg-white rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
                </div>
                <h3 className="mb-3 text-xl font-bold">Smart Appointments</h3>
                <p className="text-gray-600 leading-relaxed">
                  The AI can schedule appointments based on your availability. Sync with your calendar and let the bot do the booking.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it Works Section */}
        <section id="how-it-works" className="py-24 bg-white">
          <div className="container mx-auto px-6">
             <div className="mb-16 text-center">
              <h2 className="text-base font-semibold uppercase tracking-wider text-indigo-600">How it Works</h2>
              <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Set up in less than 5 minutes</p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
               <div className="text-center">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white text-2xl font-bold">1</div>
                  <h3 className="mb-3 text-xl font-bold">Add Company Info</h3>
                  <p className="text-gray-600">Upload your FAQs, services, and company details to train your AI.</p>
               </div>
               <div className="text-center">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white text-2xl font-bold">2</div>
                  <h3 className="mb-3 text-xl font-bold">Embed the Widget</h3>
                  <p className="text-gray-600">Copy and paste a single line of code onto your website.</p>
               </div>
               <div className="text-center">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white text-2xl font-bold">3</div>
                  <h3 className="mb-3 text-xl font-bold">Automate Growth</h3>
                  <p className="text-gray-600">Sit back as your AI handles support and books new clients 24/7.</p>
               </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="bg-gray-50 py-24">
          <div className="container mx-auto px-6">
            <div className="mb-16 text-center">
              <h2 className="text-base font-semibold uppercase tracking-wider text-indigo-600">Pricing</h2>
              <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Simple, transparent pricing</p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {/* Starter */}
              <div className="flex flex-col rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900">Starter</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">$29</span>
                  <span className="text-sm font-semibold text-gray-500">/mo</span>
                </div>
                <p className="mt-4 text-gray-600">Perfect for small local businesses.</p>
                <ul className="mt-8 space-y-4 text-sm text-gray-600 flex-grow">
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Up to 500 conversations/mo
                  </li>
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    AI Chat Widget
                  </li>
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Lead Capture
                  </li>
                </ul>
                <Link to="/auth/signup" className="mt-8 rounded-full border border-indigo-600 bg-white py-3 text-center text-sm font-bold text-indigo-600 transition hover:bg-indigo-50">
                  Get Started
                </Link>
              </div>
              {/* Pro */}
              <div className="relative flex flex-col rounded-3xl border-2 border-indigo-600 bg-white p-8 shadow-xl">
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-4 py-1 text-xs font-bold text-white uppercase tracking-wider">Most Popular</div>
                <h3 className="text-lg font-semibold text-gray-900">Pro</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">$79</span>
                  <span className="text-sm font-semibold text-gray-500">/mo</span>
                </div>
                <p className="mt-4 text-gray-600">For growing service businesses.</p>
                <ul className="mt-8 space-y-4 text-sm text-gray-600 flex-grow">
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Up to 2,000 conversations/mo
                  </li>
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Appointment Booking
                  </li>
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Calendar Integration
                  </li>
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Custom Branding
                  </li>
                </ul>
                <Link to="/auth/signup" className="mt-8 rounded-full bg-indigo-600 py-3 text-center text-sm font-bold text-white shadow-lg transition hover:bg-indigo-700 shadow-indigo-200">
                  Try Pro Free
                </Link>
              </div>
              {/* Business */}
              <div className="flex flex-col rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900">Business</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">$149</span>
                  <span className="text-sm font-semibold text-gray-500">/mo</span>
                </div>
                <p className="mt-4 text-gray-600">Advanced features for power users.</p>
                <ul className="mt-8 space-y-4 text-sm text-gray-600 flex-grow">
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Unlimited conversations
                  </li>
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Priority AI Support
                  </li>
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Team Collaboration
                  </li>
                  <li className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-indigo-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    API Access
                  </li>
                </ul>
                <Link to="/auth/signup" className="mt-8 rounded-full border border-indigo-600 bg-white py-3 text-center text-sm font-bold text-indigo-600 transition hover:bg-indigo-50">
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="bg-indigo-600 py-24">
          <div className="container mx-auto px-6 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Ready to automate your business?</h2>
            <p className="mx-auto mt-6 max-w-2xl text-xl text-indigo-100">
              Join hundreds of small businesses already using {businessName} to grow their revenue.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                to="/auth/signup"
                className="w-full rounded-full bg-white px-8 py-4 text-lg font-bold text-indigo-600 shadow-xl transition hover:bg-indigo-50 sm:w-auto"
              >
                Start Your Free Trial
              </Link>
              <p className="text-sm font-medium text-indigo-200">No credit card required.</p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white py-12">
      <div className="container mx-auto px-6">
        <div className="grid gap-12 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-indigo-600 text-white">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z" />
                </svg>
              </div>
              <span className="text-lg font-bold">ChatPilot</span>
            </div>
            <p className="mt-4 text-sm text-gray-500 leading-relaxed">
              Automating customer support for small businesses with the power of AI.
            </p>
          </div>
          <div>
            <h4 className="mb-6 text-sm font-bold uppercase tracking-wider text-gray-900">Product</h4>
            <ul className="space-y-4 text-sm text-gray-600">
              <li><a href="#features" className="hover:text-indigo-600">Features</a></li>
              <li><a href="#pricing" className="hover:text-indigo-600">Pricing</a></li>
              <li><a href="#" className="hover:text-indigo-600">Widget Customization</a></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-6 text-sm font-bold uppercase tracking-wider text-gray-900">Company</h4>
            <ul className="space-y-4 text-sm text-gray-600">
              <li><a href="#" className="hover:text-indigo-600">About</a></li>
              <li><a href="#" className="hover:text-indigo-600">Blog</a></li>
              <li><a href="#" className="hover:text-indigo-600">Careers</a></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-6 text-sm font-bold uppercase tracking-wider text-gray-900">Legal</h4>
            <ul className="space-y-4 text-sm text-gray-600">
              <li><a href="#" className="hover:text-indigo-600">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-indigo-600">Terms of Service</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-gray-100 pt-8 text-center text-sm text-gray-400">
          © {new Date().getFullYear()} ChatPilot. All rights reserved. Built with{" "}
          <a href="https://cto.new" className="underline hover:text-gray-600">
            cto.new
          </a>
        </div>
      </div>
    </footer>
  );
}
