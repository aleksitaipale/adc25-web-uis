import { html, css, LitElement } from 'lit';
import { KnobComponent } from './KnobComponent.js'
import { AmplitudeDisplay } from "./AmplitudeDisplay.js";

export function createKarplusView(parameterBindings, configuration = {}) {
    return new KarplusStrongInterface(parameterBindings, configuration);
}

class KarplusStrongInterface extends LitElement {
    constructor(parameterBindings = {}, {
        enableRealTimeControl = true } = {}) {
        super();
        this.knobs = new Map();
        this.amplitudeDisplay = null;
        this.activeSubscriptions = [];
        this.parameterBindings = parameterBindings;
        this.enableRealTimeControl = enableRealTimeControl;
        this.CANVAS_WIDTH = 210;
        this.CANVAS_HEIGHT = 105;
    }

    static styles = css`
        * {
            user-select: none;
            -webkit-user-select: none;
            box-sizing: border-box;
        }

        :host {
            width: 100%;
            height: 100%;
            font-size: 16px;
        }

        .main-panel {
            width: 100%;
            height: 100%;
            padding: 10px;
            background: linear-gradient(145deg, #2a2a2a, #1a1a1a);
            border-radius: 12px;
            box-shadow: 0 12px 48px rgba(0,0,0,0.3);
            text-transform: uppercase;
        }

        .control-section {
           display: grid;
           grid-template-columns: repeat(3, 1fr);
           justify-items: center;
        }

        .button-knob {
            display: flex;
            flex-direction: column;
            cursor: pointer;
        }

        .button-knob svg {
            display: block;
            width: 105px;
        }

        .circle {
            fill: #1a1a1a;
            stroke: #080516;
            stroke-width: 15px;
        }

        .slider-wrap {
            filter: url(#inset-shadow-impulse);
        }

        .slider {
            --deg: 0deg;
            --h: 270;
            --s: 60%;
            transform-origin: 50% 50%;
            transform: rotate(var(--deg));
            fill: rgba(255, 255, 255, 0.5);
            cursor: grab;
            transition: all 0.1s ease-in-out;
            fill: hsl(var(--h), var(--s), 55%);
        }

        .button-knob.without-animate .slider {
            transition: unset;
            cursor: grabbing;
        }

        .gradate line {
            --deg: 0deg;
            --h: 135;
            --s: 10%;
            --a: 0.2;
            stroke-linecap: round;
            stroke-width: 15px;
            stroke: hsla(var(--h), var(--s), 55%, var(--a));
            transform: rotate(var(--deg));
            transform-origin: 50% 50%;
        }

        .gradate line:hover,
        .gradate line.active {
            --a: 1;
            --s: 60%;
            filter: url(#shadow-impulse);
        }

        .title-section {
            color: #ffffff;
            font-family: 'system-ui', sans-serif;
            font-size: 1.5rem;
            text-align: center;
        }

        .control-label {
            color: #cccccc;
            text-align: center;
        }

        .amplitude-display {
            width: calc(100% - 60px);
            height: 210px;
            overflow: visible;
        }

        .amplitude-canvas {
            display: block;
            border-radius: 9px;
            image-rendering: pixelated;
        }

        @supports (image-rendering: crisp-edges) {
            .amplitude-canvas {
                image-rendering: crisp-edges;
            }
        }

        .input-range {
            clip: rect(0 0 0 0);
            clip-path: inset(50%);
            height: 1px;
            overflow: hidden;
            position: absolute;
            white-space: nowrap;
            width: 1px;
        }
    `;


    firstUpdated() {
        const knobConfigs = [
            {
                id: 'impulse-control',
                containerId: 'impulse-knob-container',
                parameterBinding: this.parameterBindings.impulseLength
            },
            {
                id: 'filter-control',
                containerId: 'filter-knob-container',
                parameterBinding: this.parameterBindings.filterFreq
            },
            {
                id: 'feedback-control',
                containerId: 'feedback-knob-container',
                parameterBinding: this.parameterBindings.feedbackAmount
            }
        ];

        knobConfigs.forEach(config => {
            if (config.parameterBinding) {
                this.createKnob(config);
            }
        });

        this.setupAmplitudeDisplay();
    }

    createKnob(config) {
        const container = this.renderRoot.getElementById(config.containerId);
        if (!container) return;

        const paramBinding = config.parameterBinding;
        
        const knobController = new KnobComponent({
            id: config.id,
            minValue: paramBinding.minValue,
            maxValue: paramBinding.maxValue,
            defaultValue: paramBinding.defaultValue,
            startGesture: paramBinding.startGesture,
            updateValue: this.enableRealTimeControl ? 
                paramBinding.updateValue : 
                this.createStatefulUpdater(paramBinding.updateValue, (value) => knobController.updateDisplay(value)),
            endGesture: paramBinding.endGesture,
            enableRealTimeControl: this.enableRealTimeControl
        });

        container.appendChild(knobController.getElement());
        this.knobs.set(config.id, knobController);

        // Set up parameter listener
        const unsubscribe = paramBinding.attachListener?.((value) => {
            knobController.updateDisplay(value);
        });

        if (unsubscribe) {
            this.activeSubscriptions.push(unsubscribe);
        }
    }

    setupAmplitudeDisplay() {
        if (!this.parameterBindings.amplitude) return;

        const amplitudeCanvas = this.renderRoot.getElementById("amplitude-canvas");
        if (!amplitudeCanvas) return;

        this.amplitudeDisplay = new AmplitudeDisplay({
            canvas: amplitudeCanvas,
            width: this.CANVAS_WIDTH,
            height: this.CANVAS_HEIGHT
        });

        // Connect to amplitude data source
        this.amplitudeDisplay.connect(this.parameterBindings.amplitude);
    }

    setupCleanup() {
        this.cleanupCallback = () => {
            this.activeSubscriptions.forEach((cleanup) => cleanup?.());
            this.activeSubscriptions.length = 0;

            this.knobs.forEach((knob) => knob.destroy());
            this.knobs.clear();
            
            // Clean up amplitude display
            if (this.amplitudeDisplay) {
                this.amplitudeDisplay.disconnect();
                this.amplitudeDisplay = null;
            }
        };
    }

    disconnectedCallback() {
        this.cleanupCallback?.();
    }

    render() {
        return html`
            <article class='main-panel'>
                <h1 class='title-section'>Karplus-Strong</h1>

                <section class="control-section">
                    <!-- Impulse Knob -->
                    <div id="impulse-knob-container" class="knob-container"></div>

                    <!-- Filter Knob -->
                    <div id="filter-knob-container" class="knob-container"></div>

                    <!-- Feedback Knob -->          
                    <div id="feedback-knob-container" class="knob-container"></div>
                </section>
                <div id="amplitude-display" class="amplitude-display">
                    <canvas id="amplitude-canvas" class="amplitude-canvas" width="${this.CANVAS_WIDTH}" height="${this.CANVAS_HEIGHT}"></canvas>
                </div>

                <footer>
                    <img height='20px' src='ui/public/dynamic_cast_logo.png'/>
                </footer>
            </article>
        `;
    }
}

customElements.define('karplus-strong-interface', KarplusStrongInterface);