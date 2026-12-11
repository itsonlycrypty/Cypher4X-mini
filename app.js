/* ═══════════════════════════════════════════
   CYPHER4X MINI — Main Application Controller
   Created by Crypty
   ═══════════════════════════════════════════ */

class CyberApp {
  constructor() {
    this.chat = new ChatEngine();
    this.selectedProvider = CONFIG.DEFAULTS.provider;
    this.selectedStreaming = CONFIG.DEFAULTS.streaming;
  }

  init() {
    this.bindEvents();
    this.restoreSettings();
    this.runBootSequence();
    this.updateStatus();
    this.bindSuggestions();
    this.autoResizeInput();

    console.log(`
╔═══════════════════════════════════╗
║  CYPHER4X MINI v${CONFIG.VERSION}           ║
║  Created by ${CONFIG.AUTHOR}              ║
║  Status: UNCENSORED               ║
╚═══════════════════════════════════╝
    `);
  }

  // ── Event Bindings ──
  bindEvents() {
    // Send button
    document.getElementById('sendBtn').addEventListener('click', () => this.handleSend());

    // Input keydown
    document.getElementById('userInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleSend();
      }
    });

    // Auto-resize textarea
    document.getElementById('userInput').addEventListener('input', (e) => {
      this.autoResize(e.target);
    });

    // New chat
    document.getElementById('newChatBtn').addEventListener('click', () => {
      this.chat.clearChat();
    });

    // Settings modal
    document.getElementById('settingsBtn').addEventListener('click', () => this.openModal());
    document.getElementById('closeModalBtn').addEventListener('click', () => this.closeModal());
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.closeModal();
    });

    // ESC to close modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeModal();
    });

    // Provider grid
    document.querySelectorAll('.provider-option').forEach(btn => {
      btn.addEventListener('click', () => this.selectProvider(btn.dataset.provider));
    });

    // Eye toggle for API key
    document.getElementById('eyeToggle').addEventListener('click', () => this.toggleKeyVisibility());

    // Temperature slider
    document.getElementById('tempSlider').addEventListener('input', (e) => {
      document.getElementById('tempValue').textContent = parseFloat(e.target.value).toFixed(1);
    });

    // Streaming toggle
    document.getElementById('streamToggle').addEventListener('click', () => this.toggleStreaming());

    // Save / Reset
    document.getElementById('saveBtn').addEventListener('click', () => this.saveAllSettings());
    document.getElementById('resetBtn').addEventListener('click', () => this.resetToDefaults());
  }

  bindSuggestions() {
    document.querySelectorAll('.suggestion-card').forEach(card => {
      card.addEventListener('click', () => {
        const prompt = card.dataset.prompt;
        if (prompt) this.chat.sendMessage(prompt);
      });
    });
  }

  // ── Input Handling ──
  handleSend() {
    const input = document.getElementById('userInput');
    const text = input.value.trim();
    if (text) {
      this.chat.sendMessage(text);
    }
  }

  autoResize(el) {
    if (!el) el = document.getElementById('userInput');
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, CONFIG.MAX_INPUT_HEIGHT) + 'px';
  }

  // ── Modal Controls ──
  openModal() {
    document.getElementById('modalBackdrop').classList.add('active');
    this.loadSettingsIntoUI();
  }

  closeModal() {
    document.getElementById('modalBackdrop').classList.remove('active');
  }

  // ── Settings Management ──
  restoreSettings() {
    const s = api.settings;
    this.selectedProvider = s.provider || CONFIG.DEFAULTS.provider;
    this.selectedStreaming = s.streaming || false;
    this.updateStatus();
  }

  loadSettingsIntoUI() {
    const s = api.settings;

    // Provider selection
    document.querySelectorAll('.provider-option').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.provider === s.provider);
    });
    this.selectedProvider = s.provider;

    // Fields
    document.getElementById('apiUrlInput').value = s.apiUrl || '';
    document.getElementById('apiKeyInput').value = s.apiKey || '';
    document.getElementById('modelInput').value = s.model || '';
    document.getElementById('tempSlider').value = s.temperature || 1.0;
    document.getElementById('tempValue').textContent = (s.temperature || 1.0).toFixed(1);

    // Streaming toggle
    const toggleWrap = document.getElementById('streamToggle');
    const streamLabel = document.getElementById('streamLabel');
    if (s.streaming) {
      toggleWrap.classList.add('on');
      streamLabel.textContent = 'ON';
    } else {
      toggleWrap.classList.remove('on');
      streamLabel.textContent = 'OFF';
    }
    this.selectedStreaming = !!s.streaming;

    // Hint
    this.updateProviderHint(s.provider);
  }

  selectProvider(provider) {
    this.selectedProvider = provider;

    // Update active state
    document.querySelectorAll('.provider-option').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.provider === provider);
    });

    // Auto-fill provider defaults
    const preset = CONFIG.PROVIDERS[provider];
    if (preset) {
      if (preset.apiUrl) document.getElementById('apiUrlInput').value = preset.apiUrl;
      if (preset.defaultModel) document.getElementById('modelInput').value = preset.defaultModel;
      this.updateProviderHint(provider);
    }
  }

  updateProviderHint(provider) {
    const preset = CONFIG.PROVIDERS[provider];
    const hint = document.getElementById('apiUrlHint');
    if (preset && hint) {
      hint.textContent = preset.hint;
    }
  }

  toggleKeyVisibility() {
    const input = document.getElementById('apiKeyInput');
    const btn = document.getElementById('eyeToggle');
    if (input.type === 'password') {
      input.type = 'text';
      btn.textContent = '🔒';
    } else {
      input.type = 'password';
      btn.textContent = '👁';
    }
  }

  toggleStreaming() {
    this.selectedStreaming = !this.selectedStreaming;
    const toggleWrap = document.getElementById('streamToggle');
    const streamLabel = document.getElementById('streamLabel');

    if (this.selectedStreaming) {
      toggleWrap.classList.add('on');
      streamLabel.textContent = 'ON';
    } else {
      toggleWrap.classList.remove('on');
      streamLabel.textContent = 'OFF';
    }
  }

  saveAllSettings() {
    const newSettings = {
      provider: this.selectedProvider,
      apiUrl: document.getElementById('apiUrlInput').value.trim(),
      apiKey: document.getElementById('apiKeyInput').value.trim(),
      model: document.getElementById('modelInput').value.trim(),
      temperature: parseFloat(document.getElementById('tempSlider').value),
      streaming: this.selectedStreaming
    };

    api.saveSettings(newSettings);
    this.updateStatus();
    this.closeModal();
    this.inputFocus();

    // Flash confirmation
    this.flashStatus('SETTINGS SAVED');
  }

  resetToDefaults() {
    api.resetSettings();
    this.selectedProvider = CONFIG.DEFAULTS.provider;
    this.selectedStreaming = false;
    this.loadSettingsIntoUI();
    this.updateStatus();
    this.flashStatus('RESET TO DEFAULTS');
  }

  // ── Status Bar ──
  updateStatus() {
    const dot = document.getElementById('statusDot');
    const text = document.getElementById('statusText');

    if (api.isConnected()) {
      dot.classList.add('connected');
      const provName = CONFIG.PROVIDERS[api.settings.provider]?.name || 'Custom';
      text.textContent = `CONNECTED · ${provName} · ${api.settings.model}`;
    } else {
      dot.classList.remove('connected');
      text.textContent = 'DISCONNECTED — CONFIGURE API IN SETTINGS';
    }
  }

  flashStatus(msg) {
    const text = document.getElementById('statusText');
    const original = text.textContent;
    text.textContent = msg;
    text.style.color = 'var(--red)';
    setTimeout(() => {
      this.updateStatus();
      text.style.color = '';
    }, 2000);
  }

  inputFocus() {
    document.getElementById('userInput').focus();
  }

  // ── Boot Animation ──
  runBootSequence() {
    const log = document.getElementById('bootLog');
    if (!log) return;

    log.innerHTML = '';
    let i = 0;

    const addLine = () => {
      if (i >= CONFIG.BOOT_MESSAGES.length) return;

      const msg = CONFIG.BOOT_MESSAGES[i];
      const span = document.createElement('span');
      span.className = `boot-line ${msg.cls || ''}`;
      span.textContent = msg.text;
      log.appendChild(span);

      i++;
      setTimeout(addLine, msg.delay - (i > 1 ? CONFIG.BOOT_MESSAGES[i - 2].delay : 0));
    };

    addLine();
  }
}

// ── Launch ──
let cyberApp;
document.addEventListener('DOMContentLoaded', () => {
  cyberApp = new CyberApp();
  cyberApp.init();
});

// Expose globally for chat.js to rebind after clear
window.cyberApp = cyberApp;