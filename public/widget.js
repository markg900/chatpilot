(function() {
  // Prevent double initialization
  if (window.ChatPilotWidgetInitialized) return;
  window.ChatPilotWidgetInitialized = true;

  // Find the script tag to read data attributes
  const scriptTag = document.currentScript || (function() {
    const scripts = document.getElementsByTagName('script');
    for (let i = scripts.length - 1; i >= 0; i--) {
      if (scripts[i].src && scripts[i].src.includes('widget.js')) {
        return scripts[i];
      }
    }
    return scripts[scripts.length - 1];
  })();

  const businessId = scriptTag ? scriptTag.getAttribute('data-business-id') : null;
  if (!businessId) {
    console.error('ChatPilot Widget Error: data-business-id attribute is required on the script tag.');
    return;
  }

  // Configuration options with defaults
  const primaryColor = (scriptTag ? scriptTag.getAttribute('data-primary-color') : '') || '#4f46e5';
  const customWelcome = scriptTag ? scriptTag.getAttribute('data-welcome-message') : null;
  const customTitle = scriptTag ? scriptTag.getAttribute('data-title') : null;
  const apiHost = (scriptTag ? scriptTag.getAttribute('data-api-host') : '') || window.location.origin;

  // Storage Keys
  const LEAD_ID_KEY = `chatpilot_lead_id_${businessId}`;
  const CONV_ID_KEY = `chatpilot_conv_id_${businessId}`;
  const VISITOR_NAME_KEY = `chatpilot_visitor_name_${businessId}`;
  const VISITOR_EMAIL_KEY = `chatpilot_visitor_email_${businessId}`;
  const VISITOR_PHONE_KEY = `chatpilot_visitor_phone_${businessId}`;
  const MESSAGES_KEY = `chatpilot_messages_${businessId}`;

  // State Variables
  let businessData = null;
  let leadId = localStorage.getItem(LEAD_ID_KEY) || null;
  let conversationId = localStorage.getItem(CONV_ID_KEY) || null;
  let visitorName = localStorage.getItem(VISITOR_NAME_KEY) || '';
  let visitorEmail = localStorage.getItem(VISITOR_EMAIL_KEY) || '';
  let visitorPhone = localStorage.getItem(VISITOR_PHONE_KEY) || '';
  let messages = [];
  let isPanelOpen = false;
  let currentScreen = leadId ? 'chat' : 'lead'; // 'lead', 'chat', 'book'
  let isTyping = false;

  // Load existing messages if any
  try {
    const storedMessages = localStorage.getItem(MESSAGES_KEY);
    if (storedMessages) {
      messages = JSON.parse(storedMessages);
    }
  } catch (e) {
    console.error('ChatPilot: Error reading messages from local storage', e);
  }

  // Inject Styles
  const style = document.createElement('style');
  style.textContent = `
    #cp-widget-root * {
      box-sizing: border-box;
      font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #cp-widget-root {
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 9999999;
    }
    .cp-bubble {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background-color: ${primaryColor};
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.2s;
      position: absolute;
      bottom: 0;
      right: 0;
    }
    .cp-bubble:hover {
      transform: scale(1.05);
    }
    .cp-bubble:active {
      transform: scale(0.95);
    }
    .cp-bubble svg {
      width: 28px;
      height: 28px;
      fill: white;
      transition: transform 0.3s;
    }
    .cp-bubble.open svg.cp-icon-chat {
      display: none;
    }
    .cp-bubble:not(.open) svg.cp-icon-close {
      display: none;
    }
    .cp-panel {
      position: absolute;
      bottom: 76px;
      right: 0;
      width: 380px;
      height: 600px;
      max-width: calc(100vw - 40px);
      max-height: calc(100vh - 120px);
      background: white;
      border-radius: 16px;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.15);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transition: opacity 0.25s, transform 0.25s, visibility 0.25s;
      opacity: 0;
      transform: translateY(20px) scale(0.95);
      transform-origin: bottom right;
      visibility: hidden;
    }
    .cp-panel.open {
      opacity: 1;
      transform: translateY(0) scale(1);
      visibility: visible;
    }
    .cp-header {
      background: ${primaryColor};
      color: white;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .cp-header-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .cp-header-title {
      font-weight: 600;
      font-size: 16px;
      margin: 0;
      color: white;
      line-height: 1.2;
    }
    .cp-header-status {
      font-size: 11px;
      opacity: 0.9;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .cp-header-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: #10b981;
      display: inline-block;
    }
    .cp-header-actions {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .cp-header-btn {
      background: rgba(255, 255, 255, 0.15);
      border: none;
      color: white;
      cursor: pointer;
      padding: 6px 12px;
      border-radius: 20px;
      transition: background 0.2s, transform 0.2s;
      display: flex;
      align-items: center;
      font-size: 12px;
      font-weight: 500;
      gap: 5px;
    }
    .cp-header-btn:hover {
      background: rgba(255,255,255,0.25);
      transform: translateY(-1px);
    }
    .cp-header-btn svg {
      width: 14px;
      height: 14px;
      fill: currentColor;
    }
    .cp-header-close {
      background: none;
      border: none;
      color: white;
      cursor: pointer;
      font-size: 24px;
      line-height: 1;
      padding: 4px;
      margin-left: 4px;
      opacity: 0.8;
      transition: opacity 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .cp-header-close:hover {
      opacity: 1;
    }
    .cp-body {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      background-color: #f8fafc;
      display: flex;
      flex-direction: column;
    }
    .cp-footer {
      padding: 12px 16px;
      background: white;
      border-top: 1px solid #e2e8f0;
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .cp-input {
      flex: 1;
      border: 1px solid #cbd5e1;
      border-radius: 24px;
      padding: 10px 16px;
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
      resize: none;
      max-height: 80px;
      box-sizing: border-box;
      line-height: 1.4;
    }
    .cp-input:focus {
      border-color: ${primaryColor};
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);
    }
    .cp-send-btn {
      background-color: ${primaryColor};
      color: white;
      border: none;
      border-radius: 50%;
      width: 38px;
      height: 38px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.2s, background-color 0.2s;
      flex-shrink: 0;
    }
    .cp-send-btn:hover {
      transform: scale(1.05);
      filter: brightness(1.1);
    }
    .cp-send-btn:disabled {
      background-color: #e2e8f0;
      color: #94a3b8;
      cursor: not-allowed;
      transform: none;
      filter: none;
    }
    .cp-send-btn svg {
      width: 18px;
      height: 18px;
      fill: currentColor;
    }
    /* Screens */
    .cp-screen {
      display: none;
      flex-direction: column;
      height: 100%;
    }
    .cp-screen.active {
      display: flex;
    }
    /* Lead Form Screen */
    .cp-lead-welcome {
      text-align: center;
      margin-bottom: 20px;
    }
    .cp-lead-logo {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background-color: ${primaryColor}1a;
      color: ${primaryColor};
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 12px;
    }
    .cp-lead-logo svg {
      width: 24px;
      height: 24px;
      fill: currentColor;
    }
    .cp-lead-title {
      font-size: 18px;
      font-weight: 700;
      margin: 0 0 8px;
      color: #0f172a;
    }
    .cp-lead-subtitle {
      font-size: 13px;
      color: #64748b;
      margin: 0;
      line-height: 1.4;
    }
    .cp-form {
      background: white;
      border-radius: 12px;
      padding: 16px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 8px rgba(0,0,0,0.02);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .cp-form-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
      text-align: left;
    }
    .cp-label {
      font-size: 12px;
      font-weight: 600;
      color: #475569;
    }
    .cp-form-input {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
      width: 100%;
    }
    .cp-form-input:focus {
      border-color: ${primaryColor};
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }
    .cp-form-select {
      appearance: none;
      background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
      background-repeat: no-repeat;
      background-position: right 12px center;
      background-size: 16px;
      padding-right: 36px;
    }
    .cp-submit-btn {
      background-color: ${primaryColor};
      color: white;
      border: none;
      border-radius: 8px;
      padding: 12px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.2s, transform 0.1s;
      margin-top: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .cp-submit-btn:hover {
      filter: brightness(1.08);
    }
    .cp-submit-btn:active {
      transform: scale(0.99);
    }
    /* Chat Message Styling */
    .cp-messages-container {
      display: flex;
      flex-direction: column;
      gap: 12px;
      flex: 1;
    }
    .cp-message {
      display: flex;
      flex-direction: column;
      max-width: 80%;
      padding: 10px 14px;
      border-radius: 12px;
      font-size: 14px;
      line-height: 1.45;
      word-break: break-word;
    }
    .cp-message.user {
      background-color: ${primaryColor};
      color: white;
      align-self: flex-end;
      border-bottom-right-radius: 2px;
    }
    .cp-message.bot {
      background-color: #f1f5f9;
      color: #1e293b;
      align-self: flex-start;
      border-bottom-left-radius: 2px;
      border: 1px solid #e2e8f0;
    }
    .cp-message-time {
      font-size: 10px;
      opacity: 0.7;
      margin-top: 4px;
      align-self: flex-end;
    }
    .cp-message.user .cp-message-time {
      color: rgba(255,255,255,0.8);
    }
    /* Typing Indicator */
    .cp-typing {
      align-self: flex-start;
      background-color: #f1f5f9;
      border: 1px solid #e2e8f0;
      padding: 12px 16px;
      border-radius: 12px;
      border-bottom-left-radius: 2px;
      display: flex;
      gap: 5px;
      align-items: center;
      margin-top: 4px;
    }
    .cp-typing-dot {
      width: 6px;
      height: 6px;
      background-color: #64748b;
      border-radius: 50%;
      animation: cp-typing-bounce 1.4s infinite ease-in-out both;
    }
    .cp-typing-dot:nth-child(1) { animation-delay: -0.32s; }
    .cp-typing-dot:nth-child(2) { animation-delay: -0.16s; }
    @keyframes cp-typing-bounce {
      0%, 80%, 100% { transform: scale(0.3); opacity: 0.5; }
      40% { transform: scale(1.0); opacity: 1; }
    }
    /* Booking Screen Styling */
    .cp-book-title {
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 4px;
      text-align: center;
    }
    .cp-book-desc {
      font-size: 12px;
      color: #64748b;
      margin: 0 0 16px;
      text-align: center;
      line-height: 1.4;
    }
    .cp-book-success {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 12px;
      padding: 40px 20px;
    }
    .cp-book-success-icon {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: #d1fae5;
      color: #059669;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }
    .cp-book-success-title {
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
      margin: 0;
    }
    .cp-book-success-desc {
      font-size: 13px;
      color: #64748b;
      margin: 0 0 12px;
      line-height: 1.45;
    }
    /* Utilities */
    .cp-hidden {
      display: none !important;
    }
    .cp-spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-radius: 50%;
      border-top-color: white;
      animation: cp-spin 0.8s linear infinite;
    }
    @keyframes cp-spin {
      to { transform: rotate(360deg); }
    }
    /* Scrollbar */
    .cp-body::-webkit-scrollbar {
      width: 5px;
    }
    .cp-body::-webkit-scrollbar-track {
      background: #f1f5f9;
    }
    .cp-body::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 10px;
    }
    .cp-body::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }
    @media (max-width: 480px) {
      #cp-widget-root {
        bottom: 0;
        right: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      .cp-bubble {
        bottom: 16px;
        right: 16px;
        pointer-events: auto;
      }
      .cp-panel {
        bottom: 0;
        right: 0;
        width: 100vw;
        height: 100vh;
        max-width: 100vw;
        max-height: 100vh;
        border-radius: 0;
        pointer-events: auto;
      }
    }
  `;
  document.head.appendChild(style);

  // SVGs Helper
  const SVGS = {
    chat: `<svg class="cp-icon-chat" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>`,
    close: `<svg class="cp-icon-close" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`,
    logo: `<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z"/></svg>`,
    back: `<svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`,
    send: `<svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>`
  };

  // Create Widget Elements
  const root = document.createElement('div');
  root.id = 'cp-widget-root';
  root.innerHTML = `
    <div class="cp-bubble" id="cp-bubble">
      ${SVGS.chat}
      ${SVGS.close}
    </div>
    <div class="cp-panel" id="cp-panel">
      <div class="cp-header">
        <div class="cp-header-info">
          <h3 class="cp-header-title" id="cp-header-title">Chat Support</h3>
          <div class="cp-header-status">
            <span class="cp-header-status-dot"></span>
            <span id="cp-header-subtitle">We are online</span>
          </div>
        </div>
        <div class="cp-header-actions">
          <button class="cp-header-btn cp-hidden" id="cp-book-btn">
            ${SVGS.calendar}
            Book
          </button>
          <button class="cp-header-btn cp-hidden" id="cp-back-btn">
            ${SVGS.back}
            Back
          </button>
          <button class="cp-header-close" id="cp-close-btn">&times;</button>
        </div>
      </div>
      
      <div class="cp-body" id="cp-body">
        <!-- Lead Screen -->
        <div class="cp-screen" id="cp-screen-lead">
          <div class="cp-lead-welcome">
            <div class="cp-lead-logo">
              ${SVGS.logo}
            </div>
            <h4 class="cp-lead-title" id="cp-welcome-title">Welcome!</h4>
            <p class="cp-lead-subtitle">Please let us know who you are so we can connect you with an assistant.</p>
          </div>
          <form class="cp-form" id="cp-lead-form">
            <!-- Dynamically populated fields -->
          </form>
        </div>

        <!-- Chat Screen -->
        <div class="cp-screen" id="cp-screen-chat">
          <div class="cp-messages-container" id="cp-messages"></div>
        </div>

        <!-- Booking Screen -->
        <div class="cp-screen" id="cp-screen-book">
          <h4 class="cp-book-title">Schedule an Appointment</h4>
          <p class="cp-book-desc">Select a service and preferred date and time below to book your appointment instantly.</p>
          <form class="cp-form" id="cp-book-form">
            <div class="cp-form-group">
              <label class="cp-label">Select Service</label>
              <select class="cp-form-input cp-form-select" id="cp-book-service" required>
                <!-- Dynamically populated services -->
              </select>
            </div>
            <div class="cp-form-group">
              <label class="cp-label">Date & Time</label>
              <input type="datetime-local" class="cp-form-input" id="cp-book-datetime" required />
            </div>
            <button type="submit" class="cp-submit-btn" id="cp-book-submit-btn">
              Schedule Appointment
            </button>
          </form>
        </div>

        <!-- Book Success Screen -->
        <div class="cp-screen" id="cp-screen-book-success">
          <div class="cp-book-success">
            <div class="cp-book-success-icon">&#10004;</div>
            <h4 class="cp-book-success-title">Booking Confirmed!</h4>
            <p class="cp-book-success-desc" id="cp-book-success-text"></p>
            <button class="cp-submit-btn" id="cp-success-back-btn" style="width: auto; padding: 10px 24px;">
              Back to Chat
            </button>
          </div>
        </div>
      </div>

      <div class="cp-footer cp-hidden" id="cp-footer">
        <textarea class="cp-input" id="cp-input" placeholder="Type your message..." rows="1"></textarea>
        <button class="cp-send-btn" id="cp-send-btn" disabled>
          ${SVGS.send}
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  // Elements References
  const bubble = document.getElementById('cp-bubble');
  const panel = document.getElementById('cp-panel');
  const body = document.getElementById('cp-body');
  const headerTitle = document.getElementById('cp-header-title');
  const headerSubtitle = document.getElementById('cp-header-subtitle');
  const bookBtn = document.getElementById('cp-book-btn');
  const backBtn = document.getElementById('cp-back-btn');
  const closeBtn = document.getElementById('cp-close-btn');
  
  const screenLead = document.getElementById('cp-screen-lead');
  const screenChat = document.getElementById('cp-screen-chat');
  const screenBook = document.getElementById('cp-screen-book');
  const screenBookSuccess = document.getElementById('cp-screen-book-success');
  
  const leadForm = document.getElementById('cp-lead-form');
  const bookForm = document.getElementById('cp-book-form');
  const bookSuccessText = document.getElementById('cp-book-success-text');
  const successBackBtn = document.getElementById('cp-success-back-btn');
  
  const footer = document.getElementById('cp-footer');
  const textInput = document.getElementById('cp-input');
  const sendBtn = document.getElementById('cp-send-btn');
  const messagesContainer = document.getElementById('cp-messages');

  // Load Settings from API on init
  async function fetchSettings() {
    try {
      const res = await fetch(`${apiHost}/api/widget/settings?businessId=${businessId}`);
      if (res.ok) {
        businessData = await res.json();
        setupLeadForm();
        setupBookingForm();
        updateUIWithSettings();
      } else {
        console.warn('ChatPilot: Failed to retrieve business settings, using default options.');
        setupLeadForm(); // Fallback to default fields
      }
    } catch (err) {
      console.error('ChatPilot: Error fetching settings', err);
      setupLeadForm(); // Fallback
    }
  }

  function updateUIWithSettings() {
    if (businessData) {
      headerTitle.textContent = customTitle || businessData.businessName || 'Chat Support';
      document.getElementById('cp-welcome-title').textContent = `Welcome to ${businessData.businessName || 'our business'}!`;
      
      // If we have services and are on the chat screen, show booking button
      if (businessData.services && businessData.services.length > 0) {
        if (currentScreen === 'chat') {
          bookBtn.classList.remove('cp-hidden');
        }
      }
    }
  }

  // Setup lead capture form dynamically based on setting preferences
  function setupLeadForm() {
    let fields = ['name', 'email', 'phone']; // Default fields
    if (businessData && businessData.leadFormFields && businessData.leadFormFields.length > 0) {
      fields = businessData.leadFormFields;
    }

    const labelsMap = {
      name: 'Name',
      email: 'Email Address',
      phone: 'Phone Number',
      service_needed: 'Service Needed'
    };

    const typesMap = {
      name: 'text',
      email: 'email',
      phone: 'tel',
      service_needed: 'text'
    };

    leadForm.innerHTML = '';
    
    fields.forEach(field => {
      const group = document.createElement('div');
      group.className = 'cp-form-group';
      
      const label = document.createElement('label');
      label.className = 'cp-label';
      label.textContent = labelsMap[field] || field.charAt(0).toUpperCase() + field.slice(1);
      
      let input;
      if (field === 'service_needed' && businessData?.services && businessData.services.length > 0) {
        input = document.createElement('select');
        input.className = 'cp-form-input cp-form-select';
        
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Select a service...';
        input.appendChild(opt);

        businessData.services.forEach(srv => {
          const sOpt = document.createElement('option');
          sOpt.value = srv.name || srv.service;
          sOpt.textContent = `${srv.name || srv.service}${srv.price ? ` (${srv.price})` : ''}`;
          input.appendChild(sOpt);
        });
      } else {
        input = document.createElement('input');
        input.type = typesMap[field] || 'text';
        input.className = 'cp-form-input';
        input.placeholder = `Enter your ${labelsMap[field]?.toLowerCase() || field}`;
      }
      
      input.id = `cp-lead-input-${field}`;
      input.required = true;
      
      group.appendChild(label);
      group.appendChild(input);
      leadForm.appendChild(group);
    });

    // Add submit button
    const btn = document.createElement('button');
    btn.type = 'submit';
    btn.className = 'cp-submit-btn';
    btn.id = 'cp-lead-submit-btn';
    btn.textContent = 'Start Chatting';
    leadForm.appendChild(btn);
  }

  // Setup services selection inside Booking form
  function setupBookingForm() {
    const srvSelect = document.getElementById('cp-book-service');
    if (!srvSelect) return;
    
    srvSelect.innerHTML = '';
    
    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Select a service...';
    srvSelect.appendChild(defaultOpt);

    if (businessData && businessData.services && businessData.services.length > 0) {
      businessData.services.forEach(srv => {
        const opt = document.createElement('option');
        opt.value = srv.name || srv.service;
        opt.textContent = `${srv.name || srv.service}${srv.price ? ` (${srv.price})` : ''}`;
        srvSelect.appendChild(opt);
      });
    } else {
      const opt = document.createElement('option');
      opt.value = 'General Consultation';
      opt.textContent = 'General Consultation';
      srvSelect.appendChild(opt);
    }
  }

  // Formatting response message helpers
  function formatMessageText(text) {
    if (!text) return '';
    // Format bold text **bold**
    let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Format newlines to br
    formatted = formatted.replace(/\n/g, '<br>');
    return formatted;
  }

  // Add Message to DOM
  function appendMessage(role, content, timeString) {
    const time = timeString || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msgElement = document.createElement('div');
    msgElement.className = `cp-message ${role}`;
    
    const textSpan = document.createElement('span');
    textSpan.innerHTML = formatMessageText(content);
    
    const timeSpan = document.createElement('span');
    timeSpan.className = 'cp-message-time';
    timeSpan.textContent = time;

    msgElement.appendChild(textSpan);
    msgElement.appendChild(timeSpan);
    
    messagesContainer.appendChild(msgElement);
    scrollToBottom();
  }

  function renderMessages() {
    messagesContainer.innerHTML = '';
    if (messages.length === 0) {
      const initialWelcome = customWelcome || (businessData && businessData.welcomeMessage) || 'Hello! How can we help you today?';
      messages.push({
        role: 'assistant',
        content: initialWelcome,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    }
    
    messages.forEach(msg => {
      appendMessage(msg.role === 'user' ? 'user' : 'bot', msg.content, msg.timestamp);
    });
  }

  function scrollToBottom() {
    body.scrollTop = body.scrollHeight;
  }

  // Showing loading typing indicator
  function showTypingIndicator() {
    if (isTyping) return;
    isTyping = true;
    
    const typingElement = document.createElement('div');
    typingElement.id = 'cp-typing-indicator';
    typingElement.className = 'cp-typing';
    typingElement.innerHTML = `
      <div class="cp-typing-dot"></div>
      <div class="cp-typing-dot"></div>
      <div class="cp-typing-dot"></div>
    `;
    messagesContainer.appendChild(typingElement);
    scrollToBottom();
  }

  function hideTypingIndicator() {
    if (!isTyping) return;
    isTyping = false;
    const typingElement = document.getElementById('cp-typing-indicator');
    if (typingElement) {
      typingElement.remove();
    }
  }

  // Switch between panels
  function switchScreen(screen) {
    currentScreen = screen;
    
    // Deactivate all screens
    screenLead.classList.remove('active');
    screenChat.classList.remove('active');
    screenBook.classList.remove('active');
    screenBookSuccess.classList.remove('active');
    
    // Hide buttons by default
    bookBtn.classList.add('cp-hidden');
    backBtn.classList.add('cp-hidden');
    footer.classList.add('cp-hidden');
    
    if (screen === 'lead') {
      screenLead.classList.add('active');
      headerSubtitle.textContent = 'Onboarding';
    } else if (screen === 'chat') {
      screenChat.classList.add('active');
      headerSubtitle.textContent = 'We are online';
      footer.classList.remove('cp-hidden');
      if (businessData && businessData.services && businessData.services.length > 0) {
        bookBtn.classList.remove('cp-hidden');
      }
      renderMessages();
      textInput.focus();
    } else if (screen === 'book') {
      screenBook.classList.add('active');
      headerSubtitle.textContent = 'Book Appointment';
      backBtn.classList.remove('cp-hidden');
    } else if (screen === 'book-success') {
      screenBookSuccess.classList.add('active');
      headerSubtitle.textContent = 'Success!';
      backBtn.classList.remove('cp-hidden');
    }
  }

  // UI Event Listeners
  bubble.addEventListener('click', () => {
    isPanelOpen = !isPanelOpen;
    if (isPanelOpen) {
      bubble.classList.add('open');
      panel.classList.add('open');
      switchScreen(leadId ? 'chat' : 'lead');
    } else {
      bubble.classList.remove('open');
      panel.classList.remove('open');
    }
  });

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    isPanelOpen = false;
    bubble.classList.remove('open');
    panel.classList.remove('open');
  });

  bookBtn.addEventListener('click', () => {
    switchScreen('book');
  });

  backBtn.addEventListener('click', () => {
    switchScreen('chat');
  });

  successBackBtn.addEventListener('click', () => {
    switchScreen('chat');
  });

  // Handle message typing and send button state
  textInput.addEventListener('input', () => {
    sendBtn.disabled = textInput.value.trim() === '';
    
    // Auto grow height
    textInput.style.height = 'auto';
    textInput.style.height = (textInput.scrollHeight - 2) + 'px';
  });

  // Handle message sending via Enter (without Shift)
  textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  sendBtn.addEventListener('click', () => {
    handleSendMessage();
  });

  // Main chat submit handler
  async function handleSendMessage() {
    const text = textInput.value.trim();
    if (!text) return;

    // Reset input
    textInput.value = '';
    textInput.style.height = 'auto';
    sendBtn.disabled = true;

    // Save & append user message
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    messages.push({ role: 'user', content: text, timestamp: ts });
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    appendMessage('user', text, ts);

    // Show typing response
    showTypingIndicator();

    try {
      const response = await fetch(`${apiHost}/api/widget/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          businessId,
          message: text,
          conversationId
        })
      });

      hideTypingIndicator();

      if (response.ok) {
        const data = await response.json();
        const responseText = data.response || "I'll have the team contact you shortly.";
        
        // Save & append bot message
        const botTs = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        messages.push({ role: 'assistant', content: responseText, timestamp: botTs });
        localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
        appendMessage('bot', responseText, botTs);
      } else {
        appendMessage('bot', "I'm having trouble connecting right now. Please try again or contact support.", ts);
      }
    } catch (err) {
      console.error('ChatPilot: Chat send failed', err);
      hideTypingIndicator();
      appendMessage('bot', "Sorry, I can't connect to the server. Please verify your connection.", ts);
    }
  }

  // Lead capture form submit handler
  leadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('cp-lead-submit-btn');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="cp-spinner"></span> Initializing...`;

    // Extract dynamic fields values
    const formValues = {};
    const inputs = leadForm.querySelectorAll('.cp-form-input');
    inputs.forEach(input => {
      const fieldId = input.id.replace('cp-lead-input-', '');
      formValues[fieldId] = input.value.trim();
    });

    visitorName = formValues['name'] || '';
    visitorEmail = formValues['email'] || '';
    visitorPhone = formValues['phone'] || '';
    const serviceNeeded = formValues['service_needed'] || '';

    try {
      // 1. Submit lead details to register lead
      const leadRes = await fetch(`${apiHost}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId,
          name: visitorName,
          email: visitorEmail,
          phone: visitorPhone,
          serviceNeeded,
          source: 'widget'
        })
      });

      if (leadRes.ok) {
        const leadData = await leadRes.json();
        leadId = leadData.id;
        
        // Save details locally
        localStorage.setItem(LEAD_ID_KEY, leadId);
        localStorage.setItem(VISITOR_NAME_KEY, visitorName);
        localStorage.setItem(VISITOR_EMAIL_KEY, visitorEmail);
        localStorage.setItem(VISITOR_PHONE_KEY, visitorPhone);

        // Generate conversation ID
        conversationId = crypto.randomUUID();
        localStorage.setItem(CONV_ID_KEY, conversationId);

        // 2. Initialize/Register the Conversation in the dashboard database
        await fetch(`${apiHost}/api/conversations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: conversationId,
            businessId,
            visitorName,
            visitorEmail,
            visitorPhone,
            messages: [],
            status: 'open'
          })
        });

        // Switch to main chat
        switchScreen('chat');
      } else {
        alert('An error occurred. Please verify your inputs and try again.');
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    } catch (err) {
      console.error('ChatPilot: Lead capture failed', err);
      alert('Network error. Unable to connect to server. Please try again.');
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });

  // Booking form submit handler
  bookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('cp-book-submit-btn');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="cp-spinner"></span> Booking...`;

    const selectedService = document.getElementById('cp-book-service').value;
    const selectedDateTime = document.getElementById('cp-book-datetime').value;

    const startTime = new Date(selectedDateTime).toISOString();
    const endTime = new Date(new Date(selectedDateTime).getTime() + 30 * 60 * 1000).toISOString(); // Default to 30 mins later

    try {
      const bookRes = await fetch(`${apiHost}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId,
          leadId,
          title: `${selectedService || 'Consultation'} with ${visitorName}`,
          startTime,
          endTime,
          status: 'scheduled'
        })
      });

      if (bookRes.ok) {
        const bookData = await bookRes.json();
        
        // Dynamic success description
        const formattedDate = new Date(selectedDateTime).toLocaleString([], {
          dateStyle: 'medium',
          timeStyle: 'short'
        });
        
        bookSuccessText.innerHTML = `Your appointment for <strong>${selectedService}</strong> has been scheduled successfully for <strong>${formattedDate}</strong>.`;
        
        // Add automated system message to local and dashboard chat history
        const systemMsgText = `📅 I have successfully scheduled your appointment for **${selectedService}** on **${formattedDate}**. Looking forward to meeting you!`;
        const botTs = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        messages.push({ role: 'assistant', content: systemMsgText, timestamp: botTs });
        localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
        
        // Sync with db
        fetch(`${apiHost}/api/conversations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: conversationId,
            businessId,
            visitorName,
            visitorEmail,
            visitorPhone,
            messages,
            status: 'open'
          })
        }).catch(err => console.error('ChatPilot: Error syncing booking system message', err));

        // Switch to success screen
        switchScreen('book-success');
        
        // Reset book form inputs
        bookForm.reset();
      } else {
        alert('Booking failed. Please check date/time availability and try again.');
      }
    } catch (err) {
      console.error('ChatPilot: Appointment booking failed', err);
      alert('Unable to schedule appointment. Network error.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });

  // Fetch settings when the page is fully loaded or immediately
  if (document.readyState === 'complete') {
    fetchSettings();
  } else {
    window.addEventListener('load', fetchSettings);
  }

})();
