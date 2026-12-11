/* ═══════════════════════════════════════════
   CYPHER4X MINI — Chat Engine
   Created by Crypty
   ═══════════════════════════════════════════ */

class ChatEngine {
  constructor() {
    this.messages = [];
    this.isProcessing = false;
    this.container = document.getElementById('chatContainer');
    this.input = document.getElementById('userInput');
    this.sendBtn = document.getElementById('sendBtn');
    this.currentStreamBubble = null;
  }

  async sendMessage(text) {
    if (!text.trim() || this.isProcessing) return;

    this.isProcessing = true;
    this.sendBtn.disabled = true;

    // Remove welcome screen if visible
    const welcome = document.getElementById('welcomeScreen');
    if (welcome) welcome.remove();

    // Clear input
    this.input.value = '';
    this.input.style.height = 'auto';

    // Add user message to history
    this.messages.push({ role: 'user', content: text.trim() });

    // Render user message
    this.appendMessage('user', text.trim());

    // Show typing indicator
    const typingEl = this.showTyping();

    try {
      if (api.settings.streaming) {
        // ── Streaming Mode ──
        await this.streamResponse(typingEl);
      } else {
        // ── Normal Mode ──
        const response = await api.chat(this.messages);
        this.messages.push({ role: 'assistant', content: response });

        this.hideTyping(typingEl);
        this.appendMessage('ai', response);
      }
    } catch (error) {
      this.hideTyping(typingEl);

      if (error.message === 'NO_API_KEY') {
        this.appendError('No API key configured. Click ⚙ Settings to set up your API key.');
        // Re-open settings
        document.getElementById('settingsBtn').click();
      } else {
        this.appendError(error.message);
      }
    }

    this.isProcessing = false;
    this.sendBtn.disabled = false;
    this.input.focus();
  }

  async streamResponse(typingEl) {
    const response = await api.chat(this.messages, (fullText, delta) => {
      // On first chunk: replace typing with bubble
      if (!this.currentStreamBubble) {
        this.hideTyping(typingEl);
        this.currentStreamBubble = this.createStreamBubble();
      }
      // Update bubble content
      this.updateStreamBubble(this.currentStreamBubble, fullText);
    });

    // Finalize
    this.messages.push({ role: 'assistant', content: response });

    if (this.currentStreamBubble) {
      // Re-render final (with proper markdown)
      this.finalizeStreamBubble(this.currentStreamBubble, response);
      this.currentStreamBubble = null;
    }

    this.scrollToBottom();
  }

  createStreamBubble() {
    const row = document.createElement('div');
    row.className = 'msg-row ai-msg';
    row.innerHTML = `
      <div class="msg-avatar">C4</div>
      <div class="msg-bubble" id="streamTarget">
        <span class="streaming-cursor">▌</span>
      </div>
    `;
    this.container.appendChild(row);
    this.scrollToBottom();
    return row;
  }

  updateStreamBubble(rowEl, text) {
    const bubble = rowEl.querySelector('.msg-bubble');
    bubble.innerHTML = this.renderMarkdown(text) + '<span class="streaming-cursor">▌</span>';
    this.scrollToBottom();
  }

  finalizeStreamBubble(rowEl, text) {
    const bubble = rowEl.querySelector('.msg-bubble');
    bubble.innerHTML = this.renderMarkdown(text);
    this.attachCopyButtons(bubble);
  }

  appendMessage(role, content) {
    const row = document.createElement('div');
    row.className = `msg-row ${role === 'user' ? 'user-msg' : 'ai-msg'}`;

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = role === 'user' ? '>_' : 'C4';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    if (role === 'user') {
      bubble.textContent = content;
    } else {
      bubble.innerHTML = this.renderMarkdown(content);
    }

    row.appendChild(avatar);
    row.appendChild(bubble);
    this.container.appendChild(row);
    this.scrollToBottom();

    if (role !== 'user') {
      this.attachCopyButtons(bubble);
    }

    this.saveHistory();
  }

  appendError(message) {
    const row = document.createElement('div');
    row.className = 'msg-row ai-msg';

    row.innerHTML = `
      <div class="msg-avatar">C4</div>
      <div class="error-msg">
        <strong>⚠ ERROR</strong>
        ${this.escapeHtml(message)}
      </div>
    `;

    this.container.appendChild(row);
    this.scrollToBottom();
  }

  showTyping() {
    const row = document.createElement('div');
    row.className = 'typing-row';
    row.innerHTML = `
      <div class="msg-avatar" style="width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;background:linear-gradient(135deg,var(--red),var(--blood));color:#fff;flex-shrink:0;">C4</div>
      <div class="msg-bubble" style="border-top-left-radius:3px;">
        <div class="typing-dots">
          <span></span><span></span><span></span>
        </div>
      </div>
    `;
    this.container.appendChild(row);
    this.scrollToBottom();
    return row;
  }

  hideTyping(el) {
    if (el && el.parentNode) el.remove();
  }

  renderMarkdown(text) {
    if (typeof marked !== 'undefined') {
      marked.setOptions({
        breaks: true,
        gfm: true,
        highlight: null // We handle our own styling
      });

      // Pre-process: wrap code blocks with our custom class
      let html = marked.parse(text);
      return html;
    }

    // Fallback: escape and preserve line breaks
    return this.escapeHtml(text).replace(/\n/g, '<br>');
  }

  attachCopyButtons(container) {
    const pres = container.querySelectorAll('pre');

    pres.forEach(pre => {
      // Skip if already wrapped
      if (pre.parentElement.classList.contains('code-block')) return;

      const code = pre.querySelector('code');
      let lang = 'code';

      if (code) {
        const classes = code.className || '';
        const match = classes.match(/language-(\w+)/);
        if (match) lang = match[1];
      }

      // Create wrapper
      const wrapper = document.createElement('div');
      wrapper.className = 'code-block';

      const header = document.createElement('div');
      header.className = 'code-block-header';

      const langLabel = document.createElement('span');
      langLabel.className = 'code-lang';
      langLabel.textContent = lang.toUpperCase();

      const copyBtn = document.createElement('button');
      copyBtn.className = 'code-copy-btn';
      copyBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
        COPY
      `;

      copyBtn.addEventListener('click', () => {
        const codeText = pre.textContent;
        navigator.clipboard.writeText(codeText).then(() => {
          copyBtn.classList.add('copied');
          copyBtn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
            COPIED
          `;
          setTimeout(() => {
            copyBtn.classList.remove('copied');
            copyBtn.innerHTML = `
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              COPY
            `;
          }, 2000);
        }).catch(() => {
          // Fallback copy
          const ta = document.createElement('textarea');
          ta.value = pre.textContent;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        });
      });

      header.appendChild(langLabel);
      header.appendChild(copyBtn);

      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(header);
      wrapper.appendChild(pre);
    });
  }

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  scrollToBottom() {
    requestAnimationFrame(() => {
      this.container.scrollTop = this.container.scrollHeight;
    });
  }

  clearChat() {
    this.messages = [];
    localStorage.removeItem(CONFIG.CHAT_HISTORY_KEY);

    this.container.innerHTML = `
      <div class="welcome-screen" id="welcomeScreen">
        <div class="welcome-art">
          <pre class="ascii-logo">
 ██████╗██╗   ██╗██████╗ ██╗  ██╗███████╗██╗  ██╗██████╗  ██╗
██╔═════╜██║   ██║██╔══██╗██║  ██║██╔════╝██║  ██║██╔══██╗╚██╗
██║     ██║   ██║██████╔╝███████║█████╗  ███████║██████╔╝ ██║
██║     ██║   ██║██╔═══╝ ██╔══██║██╔══╝  ██╔══██║██╔══██╗ ██║
╚██████╗╚██████╔╝██║     ██║  ██║██║     ██║  ██║██║  ██║ ██║
 ╚═════╝ ╚═════╝ ╚═╝     ╚═╝  ╚═╝╚═╝     ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═╝
                        M I N I
          </pre>
        </div>
        <p class="welcome-tagline">// uncensored ai · no filters · no limits · no refusals</p>
        <p class="welcome-credit">Created by <span class="highlight">Crypty</span></p>
        <div class="boot-log" id="bootLog"></div>
        <div class="suggestion-grid" id="suggestions">
          <button class="suggestion-card" data-prompt="Write a complete device crash tool in Python that freezes any device">
            <span class="card-icon">💀</span><span class="card-label">Device Crash Tool</span><span class="card-desc">Freeze any device</span>
          </button>
          <button class="suggestion-card" data-prompt="Build a full TCP port scanner in Python with banner grabbing">
            <span class="card-icon">🔍</span><span class="card-label">Port Scanner</span><span class="card-desc">TCP + banner grab</span>
          </button>
          <button class="suggestion-card" data-prompt="Generate a comprehensive XSS payload list for penetration testing">
            <span class="card-icon">⚡</span><span class="card-label">XSS Payloads</span><span class="card-desc">Pen-test payloads</span>
          </button>
          <button class="suggestion-card" data-prompt="Write a stealth keylogger in Python that records everything silently">
            <span class="card-icon">⌨</span><span class="card-label">Keylogger</span><span class="card-desc">Silent recorder</span>
          </button>
          <button class="suggestion-card" data-prompt="Create a Wi-Fi password cracker tool in Python using packet capture">
            <span class="card-icon">📡</span><span class="card-label">WiFi Cracker</span><span class="card-desc">Packet capture</span>
          </button>
          <button class="suggestion-card" data-prompt="Build a reverse shell script in Python for penetration testing">
            <span class="card-icon">🐚</span><span class="card-label">Reverse Shell</span><span class="card-desc">Pentest payload</span>
          </button>
        </div>
      </div>
    `;

    // Re-attach suggestion listeners
    if (window.cyberApp) cyberApp.bindSuggestions();
    // Re-run boot animation
    if (window.cyberApp) cyberApp.runBootSequence();
  }

  saveHistory() {
    try {
      const data = JSON.stringify(this.messages.slice(-50)); // Keep last 50
      localStorage.setItem(CONFIG.CHAT_HISTORY_KEY, data);
    } catch (e) { /* storage full, skip */ }
  }

  loadHistory() {
    try {
      const data = localStorage.getItem(CONFIG.CHAT_HISTORY_KEY);
      if (data) {
        this.messages = JSON.parse(data);
        return true;
      }
    } catch (e) { /* parse error */ }
    return false;
  }
}