import { customElement, property } from "lit/decorators.js";

import { TextBackground } from "../TextBackground";
import type { Glyph } from "../TextBackground";

interface Cell {
    glyph: Glyph;
    opacity: number;
    color: string;
}

@customElement("bb-digital-glitch")
export class BbDigitalGlitch extends TextBackground {
    @property({ type: String, attribute: "characters" })
    characters: string = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

    @property({ type: Number, attribute: "randomness" })
    randomness: number = 0.98;

    @property({ type: Number, attribute: "speed" })
    speed: number = 10;

    @property({ type: Number, attribute: "font-size" })
    fontSize: number = 16;

    public columns: number = 0;
    public rows: number = 0;

    private cells: Cell[][] = [];
    private accumulator: number = 0;

    protected initialize(): void {
        super.initialize();
        this.drawBackground(this.ctx);
    }

    protected rebuildPool(): void {
        super.rebuildPool();
        this.cells = [];
    }

    private ensureGrid(): void {
        const cellSize = Math.max(1, this.fontSize);
        const cols = Math.max(1, Math.ceil(this.width / cellSize));
        const rows = Math.max(1, Math.ceil(this.height / cellSize));
        if (
            cols === this.columns &&
            rows === this.rows &&
            this.cells.length === cols
        ) {
            return;
        }
        this.columns = cols;
        this.rows = rows;
        this.cells = Array.from({ length: cols }, () =>
            Array.from({ length: rows }, () => this.createCell()),
        );
    }

    private createCell(): Cell {
        return {
            glyph: this.randomGlyph(),
            opacity: 0.1 + Math.random() * 0.9,
            color: this.randomFontColor(),
        };
    }

    private tickCell(cell: Cell): void {
        if (Math.random() > this.randomness) {
            cell.glyph = this.randomGlyph();
            cell.opacity = 0.1 + Math.random() * 0.9;
            cell.color = this.randomFontColor();
        } else {
            cell.opacity *= 0.95;
            if (cell.opacity < 0.1) cell.opacity = 0.1;
        }
    }

    protected loop(deltaTime: number): void {
        this.ensureGrid();
        this.runTicks(deltaTime);
        this.renderGrid();
    }

    private runTicks(deltaTime: number): void {
        this.accumulator += deltaTime;
        const interval = 1 / Math.max(0.1, this.speed);
        let ticks = 0;
        while (this.accumulator >= interval && ticks < 5) {
            this.accumulator -= interval;
            ticks += 1;
        }
        if (ticks === 0) return;
        for (let col = 0; col < this.columns; col++) {
            for (let row = 0; row < this.rows; row++) {
                for (let t = 0; t < ticks; t++) {
                    this.tickCell(this.cells[col][row]);
                }
            }
        }
    }

    private renderGrid(): void {
        this.drawBackground(this.ctx);
        const cellSize = this.fontSize;

        for (let col = 0; col < this.columns; col++) {
            for (let row = 0; row < this.rows; row++) {
                const cell = this.cells[col][row];
                this.ctx.globalAlpha = cell.opacity;
                this.drawGlyph(
                    cell.glyph,
                    (col + 0.5) * cellSize,
                    (row + 0.5) * cellSize,
                    cellSize,
                    cell.color,
                );
            }
        }
        this.ctx.globalAlpha = 1.0;
    }
}

declare global {
    interface HTMLElementTagNameMap {
        "bb-digital-glitch": BbDigitalGlitch;
    }
}
