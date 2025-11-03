// knob-component.js
import { LitElement, html, css } from 'lit';

export class KnobComponent extends LitElement {
  static properties = {
    value: { type: Number },
    minValue: { type: Number },
    maxValue: { type: Number },
    defaultValue: { type: Number },
    degRange: { type: Number, attribute: 'deg-range' },
    step: { type: Number }
  };

  static styles = css`
    :host {
      display: block;
      width: 105px;
      height: 105px;
      cursor: pointer;
    }

    .knob-container {
      width: 100%;
      height: 100%;
      position: relative;
    }

    .circle {
      fill: #1a1a1a;
      stroke: #080516;
      stroke-width: 15px;
    }

    .slider-wrap {
      filter: url(#inset-shadow);
    }

    .slider {
      --deg: 0deg;
      --h: 270;
      transform-origin: 50% 50%;
      transform: rotate(var(--deg));
      fill: rgba(255, 255, 255, 0.5);
      cursor: grab;
      transition: all 0.1s ease-in-out;
      fill: hsl(var(--h), 60%, 55%);
    }

    .without-animate .slider {
      transition: unset;
      cursor: grabbing;
    }

    .gradate line {
      --deg: 0deg;
      --h: 135;
      --a: 0.2;
      stroke-linecap: round;
      stroke-width: 15px;
      stroke: hsla(var(--h), 60%, 55%, var(--a));
      transform: rotate(var(--deg));
      transform-origin: 50% 50%;
    }

    .gradate line.active {
      --a: 1;
      filter: url(#shadow);
    }

    input[type="range"] {
      display: none;
    }
  `;

  constructor() {
    super();
    this.value = 0;
    this.minValue = 0;
    this.maxValue = 1;
    this.defaultValue = 0;
    this.degRange = 135;
    this.step = 24;
    
    this.gradateLineElements = [];
    this.clickTimeout = null;
    this.lastUpdateTime = 0;
    this.updateThrottle = 8;
    
    this.addEventListener('click', this.handleClick);
    this.addEventListener('dblclick', this.handleDoubleClick);
    this.addEventListener('mousedown', this.handleMouseDown);
    this.addEventListener('touchstart', this.handleTouchStart);
  }

  firstUpdated() {
    this.gradateLineElements = this.shadowRoot.querySelectorAll('.gradate-line');
    this.slider = this.shadowRoot.querySelector('.slider');
    this.sliderShadow = this.shadowRoot.querySelector('.slider-shadow');
    this.inputRange = this.shadowRoot.querySelector('input[type="range"]');
    
    this.updateDisplay(this.value);
  }

  render() {
    const gradationLines = this.renderGradationLines();
    
    return html`
      <div class="knob-container">
        <svg viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="radial-gradient" cx="0.5" cy="0.5" r="0.5" gradientUnits="objectBoundingBox">
              <stop offset="0" stop-color="#202528" />
              <stop offset="0.849" stop-color="#272c2f" />
              <stop offset="0.866" stop-color="#6a6d6f" />
              <stop offset="0.87" stop-color="#202528" />
              <stop offset="0.879" stop-color="#6a6d6f" />
              <stop offset="0.908" stop-color="#202528" />
              <stop offset="1" stop-color="#6a6d6f" />
            </radialGradient>
            <filter id="shadow" filterUnits="userSpaceOnUse">
              <feOffset input="SourceAlpha" />
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feFlood result="color" />
              <feComposite operator="in" in="blur" />
              <feComposite in="SourceGraphic" />
            </filter>
            <filter id="inset-shadow">
              <feOffset input="SourceAlpha" />
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feFlood result="color" />
              <feComposite operator="out" in="SourceGraphic" in2="blur" />
              <feComposite operator="in" in="color" />
              <feComposite operator="in" in2="SourceGraphic" />
            </filter>
          </defs>
          <circle class="circle" cx="300" cy="300" r="200" />
          <g class="gradate">
            ${gradationLines}
          </g>
          <circle class="slider" cx="300" cy="130" r="10" />
          <g class="slider-wrap">
            <circle class="slider-shadow slider" cx="300" cy="130" r="10" />
          </g>
        </svg>
        <input type="range" min="-135" max="135" value="0">
      </div>
    `;
  }

  renderGradationLines() {
    const lines = [];
    const Q = this.degRange / this.step;
    
    for (let i = this.degRange * -1; i <= this.degRange; i += Q) {
      const hue = i + this.degRange * 2;
      lines.push(html`
        <line 
          class="gradate-line active" 
          data-deg="${i}"
          style="--deg: ${i}deg; --h: ${hue}"
          x1="300" y1="30" x2="300" y2="70"
        ></line>
      `);
    }
    
    return lines;
  }

  handleClick(e) {
    e.preventDefault();
    clearTimeout(this.clickTimeout);
    this.clickTimeout = setTimeout(() => {
      this.setByCoords(e.clientX, e.clientY);
    }, 250);
  }

  handleDoubleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    clearTimeout(this.clickTimeout);
    
    this.dispatchEvent(new CustomEvent('start-gesture'));
    this.value = this.defaultValue;
    this.dispatchEvent(new CustomEvent('value-changed', { detail: this.value }));
    this.dispatchEvent(new CustomEvent('end-gesture'));
    
    this.updateDisplay(this.value);
  }

  handleMouseDown(e) {
    e.preventDefault();
    if (e.detail === 2) return;
    
    this.classList.add('without-animate');
    this.style.cursor = 'grabbing';
    this.dispatchEvent(new CustomEvent('start-gesture'));

    const handleMouseMove = (e) => {
      this.setByCoords(e.clientX, e.clientY);
    };
    
    const handleMouseUp = () => {
      this.classList.remove('without-animate');
      this.style.cursor = 'unset';
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      this.dispatchEvent(new CustomEvent('end-gesture'));
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }

  handleTouchStart(e) {
    e.preventDefault();
    this.classList.add('without-animate');
    this.dispatchEvent(new CustomEvent('start-gesture'));
    
    const touch = e.touches[0];
    if (touch) {
      this.setByCoords(touch.pageX, touch.pageY);
    }
    
    const handleTouchMove = (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      if (touch) {
        this.setByCoords(touch.pageX, touch.pageY);
      }
    };
    
    const handleTouchEnd = () => {
      this.classList.remove('without-animate');
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      this.dispatchEvent(new CustomEvent('end-gesture'));
    };
    
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);
  }

  setByCoords(clientX, clientY) {
    const now = performance.now();
    if (now - this.lastUpdateTime < this.updateThrottle) return;
    this.lastUpdateTime = now;

    const rect = this.getBoundingClientRect();
    const CX = rect.width / 2;
    const CY = rect.height / 2;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const r = Math.atan2(y - CY, x - CX);
    const res = Math.round((r / Math.PI) * 180) + 90;

    let value = res <= 180 ? res : res - 360;
    value = Math.max(this.degRange * -1, Math.min(this.degRange, value));

    const paramValue = this.mapRotationToValue(value);
    this.value = paramValue;
    this.dispatchEvent(new CustomEvent('value-changed', { detail: paramValue }));
    
    this.updateDisplay(paramValue);
  }

  updateDisplay(value) {
    const rotation = this.mapValueToRotation(value);
    this.setValue(rotation);
  }

  setValue(rotation) {
    this.deactiveAll();
    this.active(rotation);
    
    if (this.slider) {
      this.slider.style.setProperty('--deg', `${rotation}deg`);
      this.slider.style.setProperty('--h', `${rotation * 1 + this.degRange * 2}`);
    }
    if (this.sliderShadow) {
      this.sliderShadow.style.setProperty('--deg', `${rotation}deg`);
    }
    if (this.inputRange) {
      this.inputRange.value = rotation;
    }
  }

  deactiveAll() {
    this.gradateLineElements.forEach((l) => {
      l.classList.remove('active');
    });
  }

  active(v) {
    this.gradateLineElements.forEach((l) => {
      if (parseFloat(l.dataset.deg) <= v) {
        l.classList.add('active');
      }
    });
  }

  mapValueToRotation(inputValue) {
    const normalizedValue = (inputValue - this.minValue) / (this.maxValue - this.minValue);
    return (normalizedValue * 2 - 1) * this.degRange;
  }
  
  mapRotationToValue(rotationDegrees) {
    const normalizedRotation = rotationDegrees / this.degRange;
    return this.minValue + (normalizedRotation + 1) * 0.5 * (this.maxValue - this.minValue);
  }
}

customElements.define('knob-component', KnobComponent);