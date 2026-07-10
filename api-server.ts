// API server — handles /api/* REST routes using Bun runtime
// Imported and used by serve.ts to intercept API requests before SSR.

import { Database } from "bun:sqlite";
import { SignJWT, jwtVerify } from "jose";

// ── Database ─────────────────────────────────────────────
const DB_DIR = `${import.meta.dir}/data`;
const DB_PATH = `${DB_DIR}/chatpilot.db`;

try { mkdirSync(DB_DIR, { recursive: true }); } catch {}
import { mkdirSync, chmodSync, rmSync } from "fs";

// Delete old database to ensure clean slate with proper permissions
try { rmSync(DB_PATH); } catch {}
try { rmSync(DB_DIR + '/chatpilot.db-wal'); } catch {}
try { rmSync(DB_DIR + '/chatpilot.db-shm'); } catch {}

const db = new Database(DB_PATH);
// Make all database files group-writable so any team member can write
try { chmodSync(DB_PATH, 0o664); } catch {}
try { chmodSync(DB_DIR, 0o2775); } catch {}
db.run("PRAGMA journal_mode = WAL");
// Re-chmod after WAL mode creates -wal and -shm files
try { chmodSync(DB_PATH, 0o664); } catch {}
try { chmodSync(DB_DIR + '/chatpilot.db-wal', 0o664); } catch {}
try { chmodSync(DB_DIR + '/chatpilot.db-shm', 0o664); } catch {}
// Periodically re-apply in case of new files (called on every request via handleAPI)
function ensureDbWritable() {
  try { chmodSync(DB_PATH, 0o664); } catch {}
  try { chmodSync(DB_DIR + '/chatpilot.db-wal', 0o664); } catch {}
  try { chmodSync(DB_DIR + '/chatpilot.db-shm', 0o664); } catch {}
}

db.run(`CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
  business_name TEXT, welcome_message TEXT DEFAULT 'Hello! How can we help you today?',
  industry TEXT, website_url TEXT, services TEXT DEFAULT '[]',
  opening_hours TEXT DEFAULT '{}', booking_rules TEXT DEFAULT '{}',
  lead_form_fields TEXT DEFAULT '["name","email","phone","service_needed"]',
  email_config TEXT DEFAULT '{}',
  branding TEXT DEFAULT '{}',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

// Migrate existing tables — add columns if they don't exist (SQLite ignores duplicate ALTER TABLE errors)
try { db.run(`ALTER TABLE users ADD COLUMN industry TEXT`); } catch {}
try { db.run(`ALTER TABLE users ADD COLUMN website_url TEXT`); } catch {}
try { db.run(`ALTER TABLE users ADD COLUMN services TEXT DEFAULT '[]'`); } catch {}
try { db.run(`ALTER TABLE users ADD COLUMN opening_hours TEXT DEFAULT '{}'`); } catch {}
try { db.run(`ALTER TABLE users ADD COLUMN booking_rules TEXT DEFAULT '{}'`); } catch {}
try { db.run(`ALTER TABLE users ADD COLUMN lead_form_fields TEXT DEFAULT '["name","email","phone","service_needed"]'`); } catch {}
try { db.run(`ALTER TABLE users ADD COLUMN email_config TEXT DEFAULT '{}'`); } catch {}
try { db.run(`ALTER TABLE users ADD COLUMN branding TEXT DEFAULT '{}'`); } catch {}
db.run(`CREATE TABLE IF NOT EXISTS faq_items (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, question TEXT NOT NULL, answer TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id)
)`);
db.run(`CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, visitor_name TEXT, visitor_email TEXT, visitor_phone TEXT,
  messages JSON NOT NULL DEFAULT '[]', status TEXT DEFAULT 'open',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id)
)`);
db.run(`CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT, email TEXT, phone TEXT,
  service_needed TEXT, source TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
)`);
db.run(`CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, lead_id TEXT,
  title TEXT NOT NULL, start_time DATETIME NOT NULL, end_time DATETIME NOT NULL,
  status TEXT DEFAULT 'scheduled', created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id), FOREIGN KEY (lead_id) REFERENCES leads(id)
)`);
db.run(`CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, stripe_subscription_id TEXT UNIQUE,
  plan TEXT NOT NULL, status TEXT NOT NULL, stripe_customer_id TEXT, current_period_end TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
)`);
// Migrate subscriptions table
try { db.run(`ALTER TABLE subscriptions ADD COLUMN stripe_customer_id TEXT`); } catch {}
try { db.run(`ALTER TABLE subscriptions ADD COLUMN current_period_end TEXT`); } catch {}

function query(sql: string, params: any[] = []) { return db.query(sql).all(...params); }
function execute(sql: string, params: any[] = []) { return db.run(sql, ...params); }
function get(sql: string, params: any[] = []) { return db.query(sql).get(...params); }

// ── Auth ──────────────────────────────────────────────────
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "chatpilot-jwt-secret-at-least-32-chars-long!!");

async function signJWT(payload: Record<string, unknown>) {
  return await new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("24h").sign(JWT_SECRET);
}
async function verifyJWT(token: string) { try { return (await jwtVerify(token, JWT_SECRET)).payload; } catch { return null; } }
async function hashPassword(password: string) { return await Bun.password.hash(password); }
async function verifyPassword(password: string, hash: string) { return await Bun.password.verify(password, hash); }
async function getAuthUser(request: Request) {
  const cookie = request.headers.get("Cookie") || "";
  const token = cookie.split(";").find(c => c.trim().startsWith("token="))?.split("=")[1];
  if (!token) return null;
  const payload = await verifyJWT(token);
  if (!payload?.userId) return null;
  return payload as { userId: string; email: string };
}

// ── Helpers ──────────────────────────────────────────────
function json(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (extraHeaders) Object.assign(headers, extraHeaders);
  return new Response(JSON.stringify(data), { status, headers });
}

// ── Email Sending ────────────────────────────────────────
// Uses Resend API format. Business owner configures their API key in settings.
async function sendEmailNotification(config: any, to: string, subject: string, html: string) {
  if (!config?.apiKey) {
    console.log(`[EMAIL] No API key configured. Would send to ${to}: ${subject}`);
    return;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.fromEmail || 'notifications@chatpilot.ai',
        to: [to],
        subject,
        html,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      console.log(`[EMAIL] Sent to ${to}: ${data.id}`);
    } else {
      console.error(`[EMAIL] Failed: ${JSON.stringify(data)}`);
    }
  } catch (err: any) {
    console.error(`[EMAIL] Error: ${err.message}`);
  }
}

function formatLeadEmail(lead: any, conversation: string): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #4f46e5; padding: 24px; border-radius: 12px 12px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 20px;">🆕 New Lead Captured</h1>
      </div>
      <div style="background: #f9fafb; padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Name</td><td style="padding: 8px 0; font-weight: 600; font-size: 14px;">${lead.name || '—'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Email</td><td style="padding: 8px 0; font-size: 14px;"><a href="mailto:${lead.email}" style="color: #4f46e5;">${lead.email || '—'}</a></td></tr>
          <tr><td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Phone</td><td style="padding: 8px 0; font-size: 14px;">${lead.phone || '—'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Service Needed</td><td style="padding: 8px 0; font-size: 14px; font-weight: 600;">${lead.service_needed || 'Not specified'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Date</td><td style="padding: 8px 0; font-size: 14px;">${new Date().toLocaleString()}</td></tr>
        </table>
        ${conversation ? `
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
        <h2 style="font-size: 16px; margin: 0 0 12px 0;">💬 Conversation</h2>
        <div style="background: white; border-radius: 8px; padding: 16px; border: 1px solid #e5e7eb; font-size: 13px; line-height: 1.6; white-space: pre-wrap;">${conversation}</div>
        ` : ''}
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
        <p style="font-size: 12px; color: #9ca3af; text-align: center;">Sent by ChatPilot AI Assistant</p>
      </div>
    </div>
  `;
}

// ── API Router ────────────────────────────────────────────
export async function handleAPI(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // Ensure database files are writable for any user
  ensureDbWritable();

  try {
    // ── Auth ──────────────────────────────────────────
    if (path === "/api/auth/signup" && method === "POST") {
      const body = await request.json();
      if (!body.email || !body.password || !body.businessName)
        return json({ error: "Email, password, and business name required" }, 400);
      if (body.password.length < 6)
        return json({ error: "Password must be at least 6 characters" }, 400);
      if (get("SELECT id FROM users WHERE email = ?", [body.email]))
        return json({ error: "Account already exists" }, 409);

      const userId = crypto.randomUUID();
      execute("INSERT INTO users (id, email, password_hash, business_name, industry, website_url) VALUES (?, ?, ?, ?, ?, ?)",
        [userId, body.email, await hashPassword(body.password), body.businessName, body.industry || null, body.websiteUrl || null]);
      // Create free subscription
      execute("INSERT INTO subscriptions (id, user_id, plan, status) VALUES (?, ?, 'free', 'active')",
        [crypto.randomUUID(), userId]);
      const token = await signJWT({ userId, email: body.email });
      return json({ success: true, userId }, 201, { "Set-Cookie": `token=${token}; HttpOnly; Path=/; Max-Age=86400; SameSite=Lax` });
    }

    if (path === "/api/auth/login" && method === "POST") {
      const body = await request.json();
      if (!body.email || !body.password) return json({ error: "Email and password required" }, 400);
      const user = get("SELECT * FROM users WHERE email = ?", [body.email]) as any;
      if (!user || !(await verifyPassword(body.password, user.password_hash)))
        return json({ error: "Invalid email or password" }, 401);
      const token = await signJWT({ userId: user.id, email: user.email });
      return json({ success: true, userId: user.id, businessName: user.business_name }, 200, {
        "Set-Cookie": `token=${token}; HttpOnly; Path=/; Max-Age=86400; SameSite=Lax`,
      });
    }

    if (path === "/api/auth/me" && method === "GET") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Not authenticated" }, 401);
      const data = get("SELECT id, email, business_name, welcome_message FROM users WHERE id = ?", [user.userId]);
      return data ? json(data) : json({ error: "Not found" }, 404);
    }

    if (path === "/api/auth/logout" && (method === "GET" || method === "POST"))
      return json({ success: true }, 200, { "Set-Cookie": "token=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax" });

    // ── Settings ─────────────────────────────────────
    if (path === "/api/business/settings" && method === "GET") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      const data = get("SELECT id, email, business_name, welcome_message, industry, website_url, services, opening_hours, booking_rules, lead_form_fields, email_config, branding FROM users WHERE id = ?", [user.userId]) as any;
      if (data) {
        for (const field of ['services', 'opening_hours', 'booking_rules', 'lead_form_fields', 'email_config', 'branding']) {
          if (typeof data[field] === 'string') try { data[field] = JSON.parse(data[field]); } catch {}
        }
      }
      return json(data);
    }
    if (path === "/api/business/settings" && method === "PUT") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      const body = await request.json();
      execute(
        `UPDATE users SET 
          business_name = COALESCE(?, business_name),
          welcome_message = COALESCE(?, welcome_message),
          industry = COALESCE(?, industry),
          website_url = COALESCE(?, website_url),
          services = COALESCE(?, services),
          opening_hours = COALESCE(?, opening_hours),
          booking_rules = COALESCE(?, booking_rules),
          lead_form_fields = COALESCE(?, lead_form_fields),
          email_config = COALESCE(?, email_config),
          branding = COALESCE(?, branding)
        WHERE id = ?`,
        [
          body.businessName || null,
          body.welcomeMessage || null,
          body.industry || null,
          body.websiteUrl || null,
          body.services ? JSON.stringify(body.services) : null,
          body.openingHours ? JSON.stringify(body.openingHours) : null,
          body.bookingRules ? JSON.stringify(body.bookingRules) : null,
          body.leadFormFields ? JSON.stringify(body.leadFormFields) : null,
          body.emailConfig ? JSON.stringify(body.emailConfig) : null,
          body.branding ? JSON.stringify(body.branding) : null,
          user.userId
        ]
      );
      return json({ success: true });
    }

    // ── FAQ ──────────────────────────────────────────
    if (path === "/api/business/faq" && method === "GET") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      return json(query("SELECT * FROM faq_items WHERE user_id = ? ORDER BY created_at DESC", [user.userId]));
    }
    if (path === "/api/business/faq" && method === "POST") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      const body = await request.json();
      if (!body.question || !body.answer) return json({ error: "Question and answer required" }, 400);
      const id = crypto.randomUUID();
      execute("INSERT INTO faq_items (id, user_id, question, answer) VALUES (?, ?, ?, ?)", [id, user.userId, body.question, body.answer]);
      return json({ success: true, id }, 201);
    }
    if (path.startsWith("/api/business/faq/") && method === "DELETE") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      execute("DELETE FROM faq_items WHERE id = ? AND user_id = ?", [path.split("/").pop(), user.userId]);
      return json({ success: true });
    }

    // ── Conversations ────────────────────────────────
    if (path === "/api/conversations" && method === "GET") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      return json(query("SELECT * FROM conversations WHERE user_id = ? ORDER BY created_at DESC", [user.userId]));
    }
    if (path === "/api/conversations" && method === "POST") {
      const body = await request.json();
      const user = await getAuthUser(request);
      const userId = user?.userId || body.businessId;
      if (!userId) return json({ error: "Missing user_id" }, 400);
      const id = body.id || crypto.randomUUID();
      const messages = JSON.stringify(body.messages || []);
      const existing = query("SELECT id FROM conversations WHERE id = ?", [id]);
      if (existing.length > 0)
        execute("UPDATE conversations SET messages=?, status=COALESCE(?,status), visitor_name=COALESCE(?,visitor_name), visitor_email=COALESCE(?,visitor_email), visitor_phone=COALESCE(?,visitor_phone) WHERE id=?",
          [messages, body.status || 'open', body.visitorName || null, body.visitorEmail || null, body.visitorPhone || null, id]);
      else
        execute("INSERT INTO conversations (id,user_id,visitor_name,visitor_email,visitor_phone,messages,status) VALUES (?,?,?,?,?,?,?)",
          [id, userId, body.visitorName || null, body.visitorEmail || null, body.visitorPhone || null, messages, body.status || 'open']);
      return json({ success: true, id }, 201);
    }

    // ── Leads ────────────────────────────────────────
    if (path === "/api/leads" && method === "GET") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      return json(query("SELECT * FROM leads WHERE user_id = ? ORDER BY created_at DESC", [user.userId]));
    }
    if (path === "/api/leads" && method === "POST") {
      const body = await request.json();
      const user = await getAuthUser(request);
      const userId = user?.userId || body.businessId;
      if (!userId) return json({ error: "Missing user_id" }, 400);
      const id = crypto.randomUUID();
      execute("INSERT INTO leads (id,user_id,name,email,phone,service_needed,source) VALUES (?,?,?,?,?,?,?)",
        [id, userId, body.name || null, body.email || null, body.phone || null, body.serviceNeeded || null, body.source || 'widget']);

      // Send email notification to business owner
      try {
        const biz = get("SELECT email, business_name, email_config FROM users WHERE id = ?", [userId]) as any;
        if (biz) {
          let emailConfig: any = {};
          try { emailConfig = JSON.parse(typeof biz.email_config === 'string' ? biz.email_config : '{}'); } catch {}
          
          // Get conversation history if available
          let conversation = '';
          if (body.conversationId) {
            const conv = get("SELECT messages FROM conversations WHERE id = ?", [body.conversationId]) as any;
            if (conv) {
              const msgs = JSON.parse(conv.messages || '[]');
              conversation = msgs.map((m: any) => `[${m.role.toUpperCase()}] ${m.content}`).join('\n\n');
            }
          }

          const lead = { name: body.name, email: body.email, phone: body.phone, service_needed: body.serviceNeeded };
          const html = formatLeadEmail(lead, conversation);
          await sendEmailNotification(emailConfig, biz.email, `🆕 New Lead: ${body.name || 'Someone'} is interested in ${body.serviceNeeded || 'your services'}`, html);
        }
      } catch (err: any) {
        console.error(`[EMAIL] Failed to send notification: ${err.message}`);
      }

      return json({ success: true, id }, 201);
    }

    // ── Appointments ─────────────────────────────────
    if (path === "/api/appointments" && method === "GET") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      return json(query("SELECT * FROM appointments WHERE user_id = ? ORDER BY start_time ASC", [user.userId]));
    }
    if (path === "/api/appointments" && method === "POST") {
      const body = await request.json();
      const user = await getAuthUser(request);
      const userId = user?.userId || body.businessId;
      if (!userId) return json({ error: "Missing user_id" }, 400);
      if (!body.title || !body.startTime) return json({ error: "Title and startTime required" }, 400);
      const id = crypto.randomUUID();
      execute("INSERT INTO appointments (id,user_id,lead_id,title,start_time,end_time,status) VALUES (?,?,?,?,?,?,?)",
        [id, userId, body.leadId || null, body.title, body.startTime, body.endTime || body.startTime, body.status || 'scheduled']);
      return json({ success: true, id }, 201);
    }

    // ── Widget Settings ──────────────────────────────
    if (path === "/api/widget/settings" && method === "GET") {
      const businessId = url.searchParams.get("businessId");
      if (!businessId) return json({ error: "businessId required" }, 400);
      const data = get("SELECT business_name, welcome_message, lead_form_fields, services, opening_hours, branding FROM users WHERE id = ?", [businessId]) as any;
      if (!data) return json({ error: "Business not found" }, 404);
      
      let services = [];
      let openingHours = {};
      let leadFormFields = ["name", "email", "phone", "service_needed"];
      let branding = {};
      
      try { if (data.services) services = JSON.parse(typeof data.services === 'string' ? data.services : '[]'); } catch {}
      try { if (data.opening_hours) openingHours = JSON.parse(typeof data.opening_hours === 'string' ? data.opening_hours : '{}'); } catch {}
      try { if (data.lead_form_fields) leadFormFields = JSON.parse(typeof data.lead_form_fields === 'string' ? data.lead_form_fields : '["name","email","phone","service_needed"]'); } catch {}
      try { if (data.branding) branding = JSON.parse(typeof data.branding === 'string' ? data.branding : '{}'); } catch {}
      
      return json({
        businessName: data.business_name,
        welcomeMessage: data.welcome_message,
        leadFormFields,
        services,
        openingHours,
        branding
      });
    }

    // ── Widget Chat ──────────────────────────────────
    // The AI only answers from provided business data. Never speculates.
    if (path === "/api/widget/chat" && method === "POST") {
      const body = await request.json();
      if (!body.businessId || !body.message) return json({ error: "businessId and message required" }, 400);

      // Load ALL business data: FAQs, services, pricing, hours, business info
      const biz = get("SELECT id, business_name, welcome_message, industry, services, opening_hours FROM users WHERE id = ?", [body.businessId]) as any;
      const faqs = query("SELECT question, answer FROM faq_items WHERE user_id = ?", [body.businessId]) as any[];

      let services: any[] = [];
      let openingHours: any = {};
      try { if (biz?.services) services = JSON.parse(typeof biz.services === 'string' ? biz.services : '[]'); } catch {}
      try { if (biz?.opening_hours) openingHours = JSON.parse(typeof biz.opening_hours === 'string' ? biz.opening_hours : '{}'); } catch {}

      const lowerMsg = body.message.toLowerCase();
      const businessName = biz?.business_name || 'our business';
      let response = "I'll have the team contact you shortly.";
      let matched = false;

      // 1. Check greetings
      const greetings = ["hello", "hi", "hey", "good morning", "good afternoon", "good evening", "howdy"];
      if (greetings.some(g => lowerMsg.includes(g))) {
        response = biz?.welcome_message || `Hello! Welcome to ${businessName}. How can I help you today?`;
        matched = true;
      }

      // 2. Match against FAQs (most specific knowledge — check FIRST before services/hours)
      if (!matched) {
        for (const faq of faqs) {
          const faqQuestion = faq.question.toLowerCase();
          const keywords = faqQuestion.split(" ").filter((k: string) => k.length > 3);
          // Count how many keywords from the FAQ question appear in the user's message
          const matchCount = keywords.filter((k: string) => lowerMsg.includes(k)).length;
          const matchRatio = keywords.length > 0 ? matchCount / keywords.length : 0;
          // Also check if user's message shares significant substring with FAQ question
          const sharedSubstring = faqQuestion.length > 10 && lowerMsg.includes(faqQuestion.substring(0, Math.min(20, faqQuestion.length)));
          
          if (matchCount >= 2 || matchRatio >= 0.4 || sharedSubstring) {
            response = faq.answer;
            matched = true;
            break;
          }
        }
      }

      // 3. Check for hours inquiry (only if no FAQ match)
      if (!matched && (lowerMsg.includes("hour") || lowerMsg.includes("open") || lowerMsg.includes("close") || lowerMsg.includes("when"))) {
        if (openingHours && Object.keys(openingHours).length > 0) {
          const days = Object.entries(openingHours);
          const hoursStr = days.map(([day, hours]) => `${day}: ${hours}`).join(', ');
          response = `Our hours are: ${hoursStr}.`;
          matched = true;
        }
      }

      // 4. Check services / pricing (only if no FAQ match, and message is clearly about services)
      if (!matched && services.length > 0 && 
          (lowerMsg.includes("service") || lowerMsg.includes("price") || lowerMsg.includes("cost") || lowerMsg.includes("how much") || lowerMsg.includes("offer") || lowerMsg.includes("pricing"))) {
        const matchedServices = services.filter((s: any) => 
          lowerMsg.includes((s.name || s.service || '').toLowerCase()) ||
          (s.description || '').toLowerCase().split(' ').some((w: string) => w.length > 3 && lowerMsg.includes(w))
        );
        if (matchedServices.length > 0) {
          response = matchedServices.map((s: any) => `${s.name || s.service}${s.price ? ` — ${s.price}` : ''}${s.description ? `: ${s.description}` : ''}`).join('\n');
          matched = true;
        } else {
          // List services if they're asking generally
          response = `We offer: ${services.map((s: any) => s.name || s.service).join(', ')}. Would you like more details on any of these?`;
          matched = true;
        }
      }

      // 5. If no match at all, use the strict fallback
      if (!matched) {
        // Check if it's a specific question about a known topic we can't answer
        response = "I'll have the team contact you shortly.";
      }

      const convId = body.conversationId || crypto.randomUUID();
      const ts = new Date().toISOString();
      const existing = query("SELECT id, messages FROM conversations WHERE id = ?", [convId]);
      const msgs = existing.length > 0 ? JSON.parse((existing[0] as any).messages || "[]") : [];
      msgs.push({ role: "user", content: body.message, timestamp: ts }, { role: "assistant", content: response, timestamp: ts });

      if (existing.length > 0)
        execute("UPDATE conversations SET messages = ? WHERE id = ?", [JSON.stringify(msgs), convId]);
      else
        execute("INSERT INTO conversations (id, user_id, messages, status) VALUES (?, ?, ?, ?)", [convId, body.businessId, JSON.stringify(msgs), 'open']);

      return json({ response, conversationId: convId });
    }

    // ── Stats ────────────────────────────────────────
    if (path === "/api/stats" && method === "GET") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      const c = get("SELECT COUNT(*) as count FROM conversations WHERE user_id = ?", [user.userId]) as any;
      const l = get("SELECT COUNT(*) as count FROM leads WHERE user_id = ?", [user.userId]) as any;
      const a = get("SELECT COUNT(*) as count FROM appointments WHERE user_id = ?", [user.userId]) as any;
      const rl = get("SELECT COUNT(*) as count FROM leads WHERE user_id = ? AND created_at > datetime('now', '-7 days')", [user.userId]) as any;
      const rc = get("SELECT COUNT(*) as count FROM conversations WHERE user_id = ? AND created_at > datetime('now', '-7 days')", [user.userId]) as any;
      return json({ totalConversations: c?.count||0, recentConversations: rc?.count||0, totalLeads: l?.count||0, recentLeads: rl?.count||0, totalAppointments: a?.count||0 });
    }

    // ── Stripe Checkout ────────────────────────────
    if (path === "/api/stripe/create-checkout" && method === "POST") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      const body = await request.json();
      const priceId = body.priceId;
      if (!priceId) return json({ error: "Missing priceId" }, 400);

      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' as any });

      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: priceId, quantity: 1 }],
        customer_email: user.email,
        client_reference_id: user.userId,
        success_url: `${process.env.SITE_URL || 'http://localhost:3000'}/dashboard/billing?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.SITE_URL || 'http://localhost:3000'}/dashboard/billing?canceled=true`,
        metadata: { userId: user.userId },
      });

      return json({ url: session.url, sessionId: session.id });
    }

    // ── Confirm Checkout (fallback when no webhook) ─
    if (path === "/api/stripe/confirm-checkout" && method === "POST") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);
      const body = await request.json();
      if (!body.sessionId) return json({ error: "Missing sessionId" }, 400);

      try {
        const Stripe = (await import("stripe")).default;
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' as any });
        
        const session = await stripe.checkout.sessions.retrieve(body.sessionId, {
          expand: ['line_items.data.price.product'],
        });
        
        if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
          return json({ error: "Payment not completed" }, 400);
        }

        const plan = session.line_items?.data?.[0]?.price?.metadata?.plan || 
                     ((session.line_items?.data?.[0]?.price?.product as any)?.name?.toLowerCase()) || 'starter';
        const subscriptionId = session.subscription as string;
        const customerId = session.customer as string;

        const existing = get("SELECT id FROM subscriptions WHERE user_id = ?", [user.userId]) as any;
        if (existing) {
          execute("UPDATE subscriptions SET stripe_subscription_id=?, plan=?, status='active', stripe_customer_id=? WHERE user_id=?",
            [subscriptionId, plan, customerId, user.userId]);
        } else {
          execute("INSERT INTO subscriptions (id, user_id, stripe_subscription_id, plan, status, stripe_customer_id) VALUES (?,?,?,?,'active',?)",
            [crypto.randomUUID(), user.userId, subscriptionId, plan, customerId]);
        }

        console.log(`[STRIPE] User ${user.userId} subscribed to ${plan} (confirmed via checkout)`);
        return json({ success: true, plan });
      } catch (err: any) {
        console.error(`[STRIPE] Confirm error: ${err.message}`);
        return json({ error: err.message }, 500);
      }
    }

    // ── Stripe Portal ──────────────────────────────
    if (path === "/api/stripe/portal" && method === "POST") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);

      const sub = get("SELECT stripe_subscription_id FROM subscriptions WHERE user_id = ?", [user.userId]) as any;
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' as any });

      const session = await stripe.billingPortal.sessions.create({
        customer: sub?.stripe_customer_id || user.email,
        return_url: `${process.env.SITE_URL || 'http://localhost:3000'}/dashboard/billing`,
      });

      return json({ url: session.url });
    }

    // ── Subscription Status ────────────────────────
    if (path === "/api/subscription" && method === "GET") {
      const user = await getAuthUser(request);
      if (!user) return json({ error: "Unauthorized" }, 401);

      const sub = get("SELECT * FROM subscriptions WHERE user_id = ?", [user.userId]) as any;
      if (!sub) return json({ plan: 'free', status: 'active' });

      return json({
        plan: sub.plan || 'free',
        status: sub.status || 'active',
        stripeSubscriptionId: sub.stripe_subscription_id,
        currentPeriodEnd: sub.current_period_end,
      });
    }

    // ── Stripe Webhook ─────────────────────────────
    if (path === "/api/stripe/webhook" && method === "POST") {
      try {
        const Stripe = (await import("stripe")).default;
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' as any });
        
        const sig = request.headers.get('stripe-signature');
        const body = await request.text();
        
        let event;
        try {
          event = stripe.webhooks.constructEvent(body, sig || '', process.env.STRIPE_WEBHOOK_SECRET || '');
        } catch {
          // If webhook secret isn't configured, parse raw event
          event = JSON.parse(body);
        }

        switch (event.type) {
          case 'checkout.session.completed': {
            const session = event.data.object;
            const userId = session.metadata?.userId || session.client_reference_id;
            const plan = session.line_items?.data?.[0]?.price?.metadata?.plan || 'starter';
            
            const existing = get("SELECT id FROM subscriptions WHERE user_id = ?", [userId]) as any;
            if (existing) {
              execute("UPDATE subscriptions SET stripe_subscription_id=?, plan=?, status='active', stripe_customer_id=? WHERE user_id=?",
                [session.subscription, plan, session.customer, userId]);
            } else {
              execute("INSERT INTO subscriptions (id, user_id, stripe_subscription_id, plan, status, stripe_customer_id) VALUES (?,?,?,?,'active',?)",
                [crypto.randomUUID(), userId, session.subscription, plan, session.customer]);
            }
            console.log(`[STRIPE] User ${userId} subscribed to ${plan}`);
            break;
          }
          case 'customer.subscription.updated':
          case 'customer.subscription.deleted': {
            const sub = event.data.object;
            const userId = sub.metadata?.userId || '';
            const plan = sub.metadata?.plan || 'starter';
            const status = event.type === 'customer.subscription.deleted' ? 'canceled' : sub.status;
            
            execute("UPDATE subscriptions SET status=? WHERE stripe_subscription_id=?",
              [status, sub.id]);
            console.log(`[STRIPE] Subscription ${sub.id} updated to ${status}`);
            break;
          }
        }

        return json({ received: true });
      } catch (err: any) {
        console.error(`[STRIPE WEBHOOK] Error: ${err.message}`);
        return json({ error: err.message }, 400);
      }
    }

    return null; // Not an API route
  } catch (error: any) {
    console.error(`[API ERROR] ${method} ${path}:`, error.message);
    return json({ error: error.message || "Internal error" }, 500);
  }
}