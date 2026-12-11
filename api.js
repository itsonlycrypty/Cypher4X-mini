/* ═══════════════════════════════════════════
   CYPHER4X MINI — API Communication Layer
   Created by Crypty
   ═══════════════════════════════════════════ */

class CyberAPI {
  constructor() {
    this.settings = this.loadSettings();
  }

  loadSettings() {
    try {
      const stored = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (stored) {
        return { ...CONFIG.DEFAULTS, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.warn('[Cypher4X] Failed to load settings:', e);
    }
    return { ...CONFIG.DEFAULTS };
  }

  saveSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.settings));
    return this.settings;
  }

  resetSettings() {
    this.settings = { ...CONFIG.DEFAULTS };
    localStorage.removeItem(CONFIG.STORAGE_KEY);
    return this.settings;
  }

  isConnected() {
    return !!(this.settings.apiKey && this.settings.apiUrl);
  }

  buildRequest(messages) {
    const systemMsg = { role: 'system', content: CONFIG.SYSTEM_PROMPT };
    return {
      model: this.settings.model,
      messages: [systemMsg, ...messages],
      temperature: this.settings.temperature || 1.0,
      stream: this.settings.streaming || false,
      max_tokens: 4096
    };
  }

  async chat(messages, onChunk = null) {
    if (!this.isConnected()) {
      throw new Error('NO_API_KEY');
    }

    const body = this.buildRequest(messages);

    try {
      const response = await fetch(this.settings.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.settings.apiKey}`
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        let errorMsg = `HTTP ${response.status}`;
        try {
          const errData = await response.json();
          errorMsg = errData.error?.message || errData.message || errorMsg;
        } catch (e) { /* ignore parse error */ }
        throw new Error(errorMsg);
      }

      // Non-streaming response
      if (!this.settings.streaming) {
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (!content) throw new Error('Empty response from API');
        return content;
      }

      // Streaming response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;

          const dataStr = trimmed.slice(5).trim();
          if (dataStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(dataStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullText += delta;
              if (onChunk) onChunk(fullText, delta);
            }
          } catch (e) {
            // Skip malformed chunks
          }
        }
      }

      if (!fullText) throw new Error('Empty streaming response');
      return fullText;

    } catch (error) {
      if (error.message === 'Failed to fetch') {
        throw new Error('NETWORK_ERROR — Cannot reach API. Check your URL and connection.');
      }
      throw error;
    }
  }

  // Test the API connection
  async testConnection() {
    if (!this.settings.apiKey) {
      return { ok: false, error: 'No API key set' };
    }

    try {
      const response = await fetch(this.settings.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.settings.apiKey}`
        },
        body: JSON.stringify({
          model: this.settings.model,
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 5
        })
      });

      if (response.ok) {
        return { ok: true, status: response.status };
      }

      const errData = await response.json().catch(() => null);
      return {
        ok: false,
        error: errData?.error?.message || `HTTP ${response.status}`
      };

    } catch (e) {
      return { ok: false, error: e.message };
    }
  }
}

// Global API instance
const api = new CyberAPI();