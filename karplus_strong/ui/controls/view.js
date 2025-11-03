import { html, css, LitElement } from 'lit';
import { KnobComponent } from "./KnobComponent.js";
import { AmplitudeDisplay } from "./AmplitudeDisplay.js";

export function createKarplusView(parameterBindings, configuration = {}) {
    return new KarplusStrongInterface(parameterBindings, configuration);
}

class KarplusStrongInterface extends LitElement {
    constructor(parameterBindings = {}, {
        enableRealTimeControl = true } = {}) {
        super();
        this.amplitudeDisplay = null;
        this.activeSubscriptions = [];
        this.parameterBindings = parameterBindings;
        this.enableRealTimeControl = enableRealTimeControl;
    }

    static styles = css`
        * {
            user-select: none;
            -webkit-user-select: none;
            box-sizing: border-box;
        }

        .karplus-main-panel {
            width: 570px;
            height: 570px;
            background: linear-gradient(145deg, #2a2a2a, #1a1a1a);
            border-radius: 12px;
            box-shadow: 0 12px 48px rgba(0,0,0,0.3);
            position: relative;
            overflow: visible;
        }

        .control-section {
            position: absolute;
            top: 75px;
            left: 45px;
            right: 45px;
        }

        .knob-container {
            position: absolute;
            top: 30px;
            width: 105px;
            height: 105px;
        }

        .volume-button-knob {
            position: relative;
            width: 105px;
            height: 105px;
            cursor: pointer;
        }

        .volume-button-knob svg {
            display: block;
            width: 100%;
            height: 100%;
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

        .volume-button-knob.without-animate .slider {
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
            position: absolute;
            top: 23px;
            left: 50%;
            transform: translateX(-50%);
            color: #ffffff;
            font-family: 'Arial', sans-serif;
            font-size: 21px;
            font-weight: bold;
            text-align: center;
        }

        .control-label {
            position: absolute;
            top: 150px;
            color: #cccccc;
            font-family: 'Arial', sans-serif;
            font-size: 17px;
            text-align: center;
            width: 105px;
        }

        .brand-footer {
            position: absolute;
            bottom: 3px;
            left: 50%;
            transform: translateX(-50%);
            width: 150px;
            height: 30px;
            opacity: 0.6;
        }

        .amplitude-display {
            position: absolute;
            top: 225px;
            left: 30px;
            right: 30px;
            width: calc(100% - 60px);
            height: 210px;
            overflow: visible;
        }

        .amplitude-canvas {
            width: 100%;
            height: 100%;
            display: block;
            border-radius: 9px;
            image-rendering: pixelated;
            image-rendering: -moz-crisp-edges;
            image-rendering: crisp-edges;
        }
    `;

    handleKnobEvent(knobId, eventType, value) {
        const binding = this.parameterBindings[knobId];
        if (!binding) return;

        switch (eventType) {
            case 'start-gesture':
                binding.startGesture?.();
                break;
            case 'value-changed':
                binding.updateValue?.(value);
                break;
            case 'end-gesture':
                binding.endGesture?.();
                break;
        }
    }


    setupCleanup() {
        this.cleanupCallback = () => {
            this.activeSubscriptions.forEach((cleanup) => cleanup?.());
            this.activeSubscriptions.length = 0;
        };
    }

    disconnectedCallback() {
        this.cleanupCallback?.();
    }

    render() {
        return html`
            <article class='main-panel'>
                <h1 class='title-section'>KARPLUS-STRONG</h1>

                <section class="control-section">
                <!-- Impulse Knob -->
                    <div class="knob-container" style="left: 23px;">
                        <knob-component
                            id="impulseLength"
                            .value=${this.parameterBindings.impulseLength?.defaultValue || 0}
                            .minValue=${this.parameterBindings.impulseLength?.minValue || 0}
                            .maxValue=${this.parameterBindings.impulseLength?.maxValue || 1}
                            .defaultValue=${this.parameterBindings.impulseLength?.defaultValue || 0}
                            @start-gesture=${() => this.handleKnobEvent('impulseLength', 'start-gesture')}
                            @value-changed=${(e) => this.handleKnobEvent('impulseLength', 'value-changed', e.detail)}
                            @end-gesture=${() => this.handleKnobEvent('impulseLength', 'end-gesture')}
                        ></knob-component>
                        <h2 class="control-label">IMPULSE</h2> 
                    </div>


                    <div class="knob-container" style="left: 188px;">
                        <knob-component
                            id="filterFreq"
                            .value=${this.parameterBindings.filterFreq?.defaultValue || 0}
                            .minValue=${this.parameterBindings.filterFreq?.minValue || 0}
                            .maxValue=${this.parameterBindings.filterFreq?.maxValue || 1}
                            .defaultValue=${this.parameterBindings.filterFreq?.defaultValue || 0}
                            @start-gesture=${() => this.handleKnobEvent('filterFreq', 'start-gesture')}
                            @value-changed=${(e) => this.handleKnobEvent('filterFreq', 'value-changed', e.detail)}
                            @end-gesture=${() => this.handleKnobEvent('filterFreq', 'end-gesture')}
                        >
                        </knob-component>
                        <h2 class="control-label">FILTER</h2>
                    </div>

                    <!-- Filter Knob -->          
                    <div id="feedback-knob-container" class="knob-container" style="left: 353px;">
                       <knob-component
                            id="feedbackAmount"
                            .value=${this.parameterBindings.feedbackAmount?.defaultValue || 0}
                            .minValue=${this.parameterBindings.feedbackAmount?.minValue || 0}
                            .maxValue=${this.parameterBindings.feedbackAmount?.maxValue || 1}
                            .defaultValue=${this.parameterBindings.feedbackAmount?.defaultValue || 0}
                            @start-gesture=${() => this.handleKnobEvent('feedbackAmount', 'start-gesture')}
                            @value-changed=${(e) => this.handleKnobEvent('feedbackAmount', 'value-changed', e.detail)}
                            @end-gesture=${() => this.handleKnobEvent('feedbackAmount', 'end-gesture')}
                        >
                        </knob-component>
                        <h2 class="control-label">FEEDBACK</h2>
                    </div>

                
                    <div id="amplitude-display" class="amplitude-display">
                        <canvas id="amplitude-canvas" class="amplitude-canvas" width="840" height="420" style="width: 420px; height: 210px;"></canvas>
                    </div>
                </section>

                <footer>
                    <img height='20px' src='ui/public/dynamic_cast_logo.png'/>
                </footer>
            </article>
        `;
    }
}

customElements.define('karplus-strong-interface', KarplusStrongInterface);