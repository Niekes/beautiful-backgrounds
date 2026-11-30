import { customElement, property } from "lit/decorators.js";

import { TextBackground } from "../TextBackground";
import Symbol from "../Symbol";
import { getRandomInt } from "../utils/number";

@customElement("bb-digital-rain")
export class BbDigitalRain extends TextBackground {
    @property({ type: Number, attribute: "speed" })
    speed: number = 10; // rows per second

    @property({ type: String, attribute: "characters" })
    characters: string = "ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ";

    @property({ type: Number, attribute: "randomness" })
    randomness: number = 0.975;

    @property({ type: Number, attribute: "font-size" })
    fontSize: number = 24;

    // Properties inherited from BB class
    public columns: number = 0;
    public symbols: Symbol[] = [];

    protected initialize(): void {
        super.initialize();
        this.symbols = [];
        this.createSymbols();

        // Initialize background to prevent white flash
        this.drawBackground(this.ctx);
    }

    private createSymbols(): void {
        this.columns = Math.floor(this.width / this.fontSize);

        for (let i = 0; i < this.columns; i++) {
            this.symbols[i] = this.createSymbol(i);
        }
    }

    private updateSymbols(): void {
        const currentColumns = Math.floor(this.width / this.fontSize);

        for (let i = this.symbols.length; i < currentColumns; i++) {
            this.symbols[i] = this.createSymbol(i);
        }

        if (this.symbols.length > currentColumns) {
            this.symbols.length = currentColumns;
        }
    }

    protected loop(deltaTime: number): void {
        this.updateSymbols();
        this.fadeTrail();

        const speed = this.speed * 3;
        this.symbols.forEach((symbol) => {
            const { x, y } = symbol.position(this.fontSize, speed);
            this.drawGlyph(
                this.randomGlyph(),
                x,
                y,
                this.fontSize,
                this.randomFontColor(),
            );
            symbol.update(
                this.height,
                this.randomness,
                this.fontSize,
                deltaTime,
                speed,
            );
        });
    }

    protected createSymbol(index: number): Symbol {
        return new Symbol(index, getRandomInt(0, -this.height / this.fontSize));
    }
}

declare global {
    interface HTMLElementTagNameMap {
        "bb-digital-rain": BbDigitalRain;
    }
}
