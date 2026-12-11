/* ═══════════════════════════════════════════
   CYPHER4X MINI — Matrix Rain Effect
   Created by Crypty
   ═══════════════════════════════════════════ */

class MatrixRain {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    this.chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF<>{}[]|/\\!@#$%^&*';
    this.fontSize = 14;
    this.drops = [];
    this.animationId = null;

    this.resize();
    this.initDrops();
    this.animate();

    window.addEventListener('resize', () => {
      this.resize();
      this.initDrops();
    });
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.columns = Math.floor(this.canvas.width / this.fontSize);
  }

  initDrops() {
    this.drops = [];
    for (let i = 0; i < this.columns; i++) {
      this.drops[i] = Math.floor(Math.random() * -100);
    }
  }

  animate() {
    this.ctx.fillStyle = 'rgba(5, 0, 2, 0.04)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = 0; i < this.drops.length; i++) {
      const char = this.chars[Math.floor(Math.random() * this.chars.length)];

      // Fade trail effect
      const y = this.drops[i] * this.fontSize;

      // Head character — brighter
      if (y > 0 && y < this.canvas.height) {
        this.ctx.fillStyle = 'rgba(255, 10, 43, 0.9)';
        this.ctx.shadowBlur = 8;
        this.ctx.shadowColor = '#ff0a2b';
      } else {
        this.ctx.fillStyle = 'rgba(255, 10, 43, 0.4)';
        this.ctx.shadowBlur = 0;
      }

      this.ctx.font = `${this.fontSize}px 'Share Tech Mono', monospace`;
      this.ctx.fillText(char, i * this.fontSize, y);

      // Reset drop randomly
      if (y > this.canvas.height && Math.random() > 0.975) {
        this.drops[i] = 0;
      }

      this.drops[i]++;
    }

    this.animationId = requestAnimationFrame(() => {
      setTimeout(() => this.animate(), 45);
    });
  }

  destroy() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
  }
}

// Initialize matrix rain when DOM is ready
let matrixEffect = null;
document.addEventListener('DOMContentLoaded', () => {
  matrixEffect = new MatrixRain('matrixRain');
});