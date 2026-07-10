import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";

export const Route = createFileRoute("/dashboard/_layout/widget")({ component: WidgetPage });

function WidgetPage() {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [userId, setUserId] = useState("");
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const widgetCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    fetch("/api/auth/me")
      .then(r => r.json())
      .then(data => setUserId(data.id || ""))
      .catch(() => {});
  }, []);

  const loadPreview = () => {
    if (previewLoaded || !userId) return;
    
    // Create and inject the widget script dynamically
    const script = document.createElement('script');
    script.src = `${window.location.origin}/widget.js`;
    script.setAttribute('data-business-id', userId);
    script.async = true;
    
    script.onload = () => {
      setPreviewLoaded(true);
    };
    
    document.body.appendChild(script);
    
    // Store cleanup function
    widgetCleanupRef.current = () => {
      // Remove the widget elements from the DOM
      const container = document.querySelector('.chatpilot-container');
      if (container) container.remove();
      // Remove the style element
      const styles = document.querySelectorAll('style');
      styles.forEach(s => {
        if (s.textContent?.includes('chatpilot')) s.remove();
      });
      setPreviewLoaded(false);
    };
  };

  const removePreview = () => {
    if (widgetCleanupRef.current) {
      widgetCleanupRef.current();
      widgetCleanupRef.current = null;
    }
  };

  if (!userId) return <div className="flex items-center justify-center h-64"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  const embedCode = `<script src="${origin}/widget.js" data-business-id="${userId}" async></script>`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl space-y-12 pb-20">
      {/* Embed Code Section */}
      <section>
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Chat Widget</h1>
          <p className="text-sm text-gray-500">Install the ChatPilot widget on your website to start capturing leads 24/7.</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="bg-gray-50 px-6 py-3 border-b border-gray-200 flex items-center justify-between">
            <span className="text-sm font-bold text-gray-700">Embed Code</span>
            <button onClick={copyToClipboard} className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition">
              {copied ? "Copied!" : "Copy Code"}
            </button>
          </div>
          <div className="p-6">
            <pre className="bg-gray-900 text-gray-100 rounded-lg p-4 text-sm overflow-x-auto">{embedCode}</pre>
          </div>
        </div>
      </section>

      {/* Live Preview Section */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">Live Preview</h2>
          <p className="text-sm text-gray-500">Test the widget right here. Click the chat bubble to try lead capture and AI responses.</p>
        </div>

        <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/30 p-8 shadow-sm">
          <div className="flex flex-col items-center text-center gap-4">
            {!previewLoaded ? (
              <>
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-gray-900">Preview Your Widget</h3>
                <p className="text-sm text-gray-600 max-w-md">
                  Load the widget to test the lead capture form, AI chat responses, and appointment booking — exactly as your customers will see it.
                </p>
                <button
                  onClick={loadPreview}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg hover:bg-indigo-700 transition"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  Load Widget Preview
                </button>
                <p className="text-xs text-gray-400">The widget will appear in the bottom-right corner of this page.</p>
              </>
            ) : (
              <>
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                </div>
                <h3 className="text-lg font-bold text-gray-900">Widget is Active</h3>
                <p className="text-sm text-gray-600 max-w-md">
                  Click the chat bubble in the bottom-right corner to test the full flow: lead capture → AI chat → appointment booking.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={removePreview}
                    className="rounded-lg border border-red-200 bg-white px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 transition"
                  >
                    Remove Preview
                  </button>
                  <button
                    onClick={() => {
                      removePreview();
                      // Re-inject after a brief delay
                      setTimeout(loadPreview, 500);
                    }}
                    className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 transition"
                  >
                    Reload Widget
                  </button>
                </div>
                <p className="text-xs text-gray-400">Test data (leads, conversations) will appear in your dashboard.</p>
              </>
            )}
          </div>
        </div>

        {/* Preview hint card */}
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <div className="shrink-0 mt-0.5">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <div className="text-sm text-amber-800">
              <strong>Pro tip:</strong> After testing, check your <a href="/dashboard/conversations" className="underline font-medium">Conversations</a> and <a href="/dashboard/leads" className="underline font-medium">Leads</a> pages to see the data captured by your AI.
            </div>
          </div>
        </div>
      </section>

      {/* How to Install */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">How to Install</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 font-bold">1</div>
            <h3 className="mt-4 font-bold text-gray-900">Copy Code</h3>
            <p className="mt-2 text-sm text-gray-600">Click the "Copy Code" button above to copy your unique widget snippet.</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 font-bold">2</div>
            <h3 className="mt-4 font-bold text-gray-900">Paste on Your Site</h3>
            <p className="mt-2 text-sm text-gray-600">Paste the code just before the &lt;/body&gt; tag on your website.</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 font-bold">3</div>
            <h3 className="mt-4 font-bold text-gray-900">Start Capturing Leads</h3>
            <p className="mt-2 text-sm text-gray-600">That's it! Your AI assistant is now live 24/7 on your website.</p>
          </div>
        </div>
      </section>
    </div>
  );
}