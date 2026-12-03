import { property } from "lit/decorators.js";
import type { PropertyValues } from "lit";
import { stringToArrayConverter } from "./utils/lit";
import { randomColor } from "./utils/color";
import { getRandomInt } from "./utils/number";
import { drawLucideIcon } from "./utils/lucide";
import type { IconNode } from "./utils/lucide";
import { BeautifulBackground } from "./BeautifulBackground";

export type Glyph =
    | { kind: "text"; char: string }
    | { kind: "icon"; node: IconNode };

/**
 * A background that draws glyphs (characters and lucide icons) colored from a
 * font color range, shared by the Digital Rain and Digital Glitch backgrounds.
 */
export abstract class TextBackground extends BeautifulBackground {
    abstract characters: string;

    @property({ type: String, attribute: "icons" })
    icons: string = "";

    @property({ type: Number, attribute: "font-color-hue-start" })
    fontColorHueStart: number = 60;

    @property({ type: Number, attribute: "font-color-hue-end" })
    fontColorHueEnd: number = 150;

    @property({ type: Number, attribute: "font-color-saturation-start" })
    fontColorSaturationStart: number = 90;

    @property({ type: Number, attribute: "font-color-saturation-end" })
    fontColorSaturationEnd: number = 100;

    @property({ type: Number, attribute: "font-color-lightness-start" })
    fontColorLightnessStart: number = 50;

    @property({ type: Number, attribute: "font-color-lightness-end" })
    fontColorLightnessEnd: number = 50;

    @property({
        type: Array,
        attribute: "font-colors",
        converter: stringToArrayConverter,
    })
    fontColors: string[] = [];

    private glyphPool: Glyph[] = [];
    /**
     * lucide, fetched only once icons ask for it, as it is far bigger than a
     * background: undefined until then, null while loading or if missing.
     */
    private lucide:
        | ({ icons?: Record<string, IconNode> } & Record<string, unknown>)
        | null
        | undefined = undefined;

    constructor() {
        super();
        this.fontColorHueEnd = this.fontColorHueStart + 90;
    }

    protected initialize(): void {
        this.rebuildPool();
    }

    private async loadLucide(): Promise<void> {
        try {
            this.lucide = await import("lucide");
        } catch {
            /* istanbul ignore next */
            this.lucide = null;
        }
        this.rebuildPool();
    }

    private resolveIcon(name: string): IconNode | null {
        const key = name
            .trim()
            .split(/[-_\s]+/)
            .filter((part) => part.length > 0)
            .map(
                (part) =>
                    part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
            )
            .join("");
        const candidate =
            this.lucide!.icons?.[key] ?? this.lucide![key] ?? null;
        return Array.isArray(candidate) ? (candidate as IconNode) : null;
    }

    /** Collects the glyphs to pick from; overrides must call super. */
    protected rebuildPool(): void {
        const pool: Glyph[] = [];
        for (const char of this.characters) {
            pool.push({ kind: "text", char });
        }
        // A removed attribute leaves null, which means no icons.
        const wantsIcons = (this.icons ?? "").trim().length > 0;
        if (wantsIcons && this.lucide === undefined) {
            this.lucide = null;
            void this.loadLucide();
        }
        if (this.lucide && wantsIcons) {
            for (const name of this.icons.split(/[\s,]+/)) {
                const node = this.resolveIcon(name);
                if (node) pool.push({ kind: "icon", node });
            }
        }
        if (pool.length === 0) {
            pool.push({ kind: "text", char: "0" });
        }
        this.glyphPool = pool;
    }

    protected updated(changedProperties: PropertyValues): void {
        super.updated(changedProperties);
        if (
            changedProperties.has("characters") ||
            changedProperties.has("icons")
        ) {
            this.rebuildPool();
        }
    }

    protected randomGlyph(): Glyph {
        return this.glyphPool[getRandomInt(0, this.glyphPool.length - 1)];
    }

    /** Draws a glyph centered on `cx`, `cy` in a square cell of `size`. */
    protected drawGlyph(
        glyph: Glyph,
        cx: number,
        cy: number,
        size: number,
        color: string,
    ): void {
        if (glyph.kind === "icon") {
            drawLucideIcon(this.ctx, glyph.node, cx, cy, size, color);
            return;
        }
        this.ctx.font = `${size}px monospace`;
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = color;
        this.ctx.fillText(glyph.char, cx, cy);
    }

    protected randomFontColor(): string {
        if (this.fontColors.length > 0) {
            return this.fontColors[
                Math.floor(Math.random() * this.fontColors.length)
            ];
        }
        return randomColor(
            [this.fontColorHueStart, this.fontColorHueEnd],
            [this.fontColorSaturationStart, this.fontColorSaturationEnd],
            [this.fontColorLightnessStart, this.fontColorLightnessEnd],
        );
    }
}
