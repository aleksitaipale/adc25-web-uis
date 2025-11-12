import { html, css, LitElement } from 'lit';
import { KnobComponent } from './KnobComponent.js'
import { AmplitudeDisplay } from "./AmplitudeDisplay.js";

export function createKarplusView(parameterBindings, configuration = {}) {
    return new KarplusStrongInterface(parameterBindings, configuration);
}

class KarplusStrongInterface extends LitElement {
    CANVAS_WIDTH = 210;
    CANVAS_HEIGHT = 70;

    constructor(parameterBindings = {}, { enableRealTimeControl = true } = {}) {
        super();
        this.parameterBindings = parameterBindings;
        this.enableRealTimeControl = enableRealTimeControl;

        this.knobs = new Map();
        this.amplitudeDisplay = null;
        this.activeSubscriptions = [];
    }

    static styles = css`

        @font-face {
            font-family: "CHAOS16";
            src: url("ui/public/CHAOS16.otf") format("opentype"),
        }

        @font-face {
            font-family: "Work Sans";
            src: url("ui/public/WorkSans-VariableFont_wght.ttf");
        }
        .control-section {
            width: 100%;
            display: flex;
            justify-content: space-evenly;
            font-weight: 500;
            font-family: "Work Sans";
            color: #851E22;
        }

        .control-label {
            color: #851E22;
            text-align: center;
         
        }


        .title-section {
            margin: 0;
            color: black;
            margin-bottom: 2rem;
            text-align: center;
        }


        .title-section h1{
            font-family: "CHAOS16";
            text-align: center;
            color: #851E22;
            font-size: 4rem;
            margin-bottom: -1rem;
        }

        .title-section span {
            font-family: "Work Sans";
            display: block;
            font-weight: 500;
            font-size: 0.75rem;
            color: #851E22;
        }
        .footer {
            text-align: center;
        }


        .main-panel {
            display: flex;
            flex-direction: column;
            justify-content: space-evenly;

            padding: 0.75rem;
            border-radius: 0.75rem;
            text-transform: uppercase;
        }

        :host {
            width: 100%;
            height: 100%;
            color-scheme: light dark;

            /* font-family: "system-ui"; */
            font-size: 16px !important;
        }

        .main-panel {
            width: 100%; height: 100%;
        }
        * {
            box-sizing: border-box;
        }

        .main-panel {
            
      background: #F2994A;  /* fallback for old browsers */
      background: -webkit-linear-gradient(to right, #F2C94C, #F2994A);  /* Chrome 10-25, Safari 5.1-6 */
      background: linear-gradient(to right, #F2C94C, #F2994A); /* W3C, IE 10+/ Edge, Firefox 16+, Chrome 26+, Opera 12+, Safari 7+ */

}
        /* write code above this line */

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
            fill: #851E22;
            stroke: #851E22;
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
            /* fill: hsl(var(--h), var(--s), 55%); */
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
            stroke: #af282f45;
            transform: rotate(var(--deg));
            transform-origin: 50% 50%;
        }

        .gradate line:hover,
        .gradate line.active {
            --a: 1;
            --s: 60%;
            stroke: #851E22;
            filter: url(#shadow-impulse);
        }

        .amplitude-display {
            height: 210px;
            overflow: visible;
            text-align: center;
            margin-top: 2rem;

            
    
        }

        .amplitude-canvas {
            
            image-rendering: pixelated;
border-radius: 9px;
background: #e19645;
box-shadow:  7px 7px 14px #d68f42,
             -7px -7px 14px #ec9e48;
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

    disconnectedCallback() {
        this.activeSubscriptions.forEach((cleanup) => cleanup?.());
        this.activeSubscriptions = [];

        this.knobs.forEach((knob) => knob.destroy());
        this.knobs.clear();

        // Clean up amplitude display
        this.amplitudeDisplay?.disconnect();
        this.amplitudeDisplay = null;
    }

    render() {
        return html`
                <article class='main-panel'>
                    
                    <div class="title-section">
                    <h1>KARPPI</h1><span>A KARPLUS-STRONG SYNTH</span>
                    </div>
                    
                    <section class='control-section'>
                        <div class='knob-container' id='impulse-knob-container'></div>
                        <div class='knob-container' id='filter-knob-container'></div>
                        <div class='knob-container' id='feedback-knob-container'></div>
                    </section>

                    <section class="amplitude-display">
                        <canvas id="amplitude-canvas" class="amplitude-canvas" width="${this.CANVAS_WIDTH}" height="${this.CANVAS_HEIGHT}"></canvas>
                    </section>

                    <footer class='footer'>
                        <picture>
                            <source srcset="ui/public/dynamic_cast_logo_red.png" media="(prefers-color-scheme: light)"/>
                            <source srcset="ui/public/dynamic_cast_logo_dark.png" media="(prefers-color-scheme: dark)"/>
                            <img height="70" src="ui/public/dynamic_cast_logo_dark.png" alt="dynamic cast logo"/>
                        </picture>
                    </footer>
                    </article>

                    
            `;
    }
}

customElements.define('karplus-strong-interface', KarplusStrongInterface);