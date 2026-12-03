import { customElement, property } from "lit/decorators.js";
import { BeautifulBackground } from "../BeautifulBackground";
import { gradient, toRgb } from "../utils/color";
import { stringToArrayConverter } from "../utils/lit";
import { getRandomFloat } from "../utils/number";

/** Crystal Parallax's own blues, from cyan to violet. */
const DEFAULT_COLORS = ["#47d1d1", "#475ed1", "#a347d1"];
/** How many colors a shaft can take from along `shaftColors`. */
const SHADES = 64;
/** A shaft's light from its top to its bottom: [where, opacity]. */
const FADE = [
    [0, 0],
    [0.2, 0.5],
    [0.5, 0.8],
    [0.8, 0.5],
    [1, 0],
];
/**
 * A shaft's width in px, how brightly it shines, and how fast it drifts in px
 * per second: nearest first, then farthest.
 */
const WIDTH = [15, 2] as const;
const LIGHT = [1, 0.3] as const;
const SPEED = [21, 4] as const;
/**
 * The shortest and tallest a shaft is, as a share of the background's height,
 * and how far down its top can lie.
 */
const HEIGHT = [0.5, 0.9] as const;
const LOWEST_TOP = 0.5;
/** How far a shaft's light blurs to either side, in px. */
const BLUR = 10;
/** The room a shaft's sprite leaves for the blur on either side, in px. */
const MARGIN = 2 * BLUR;
/**
 * The height a shaft is drawn at once, before it is stretched to its own
 * height: its light only changes from top to bottom, and smoothly.
 */
const SPRITE_HEIGHT = 64;

type Shaft = {
    /** The left edge of its blur, and its top, in px. */
    x: number;
    y: number;
    height: number;
    /** How fast it drifts to the right, in px per second. */
    speed: number;
    /** How far away it is, from 0 (nearest) to 1, and which shade it shines in. */
    depth: number;
    shade: number;
    /**
     * Its light, blurred, at 1 px per CSS px like the canvas: drawn anew
     * whenever the shaft colors change.
     */
    sprite: HTMLCanvasElement;
};

/**
 * Upright shafts of soft light drift sideways. After "Crystal Parallax" by
 * Tibix: https://codepen.io/Tibixx/pen/xmOaWe
 */
@customElement("bb-light-shafts")
export class BbLightShafts extends BeautifulBackground {
    @property({
        type: Array,
        attribute: "shaft-colors",
        converter: stringToArrayConverter,
    })
    shaftColors: string[] = DEFAULT_COLORS;

    /** How many shafts there are, however wide the background is. */
    // ponytail: a fixed count, so a narrow background crowds and a wide one
    // thins out; count per width instead if that bothers anyone.
    @property({ type: Number, attribute: "shaft-amount" })
    shaftAmount: number = 100;

    /**
     * How fast the shafts drift: 2 is twice as fast, 0 stands still, and
     * below 0 they drift the other way.
     */
    @property({ type: Number, attribute: "speed" })
    speed: number = 1;

    /** How far the shafts lean from upright, in degrees, clockwise. */
    @property({ type: Number, attribute: "shaft-angle" })
    shaftAngle: number = 0;

    // Without a trail, like Crystal Parallax, and on the canvas's own
    // background, so the light adds to it.
    trailOpacity: number = 1;
    cleanTrail: boolean = false;
    // Blurred light: extra pixels only cost time.
    protected maxPixelRatio: number = 1;

    private shafts: Shaft[] = [];
    /** The tilted area the shafts drift in, big enough to cover the canvas. */
    private field = { width: 0, height: 0, angle: 0 };
    /** The size, angle and amount the shafts were made for. */
    private builtFor: string = "";
    /** The colors the shafts shine in. */
    private tintedFor: string = "";

    protected initialize(): void {
        const angle = ((this.shaftAngle || 0) * Math.PI) / 180;
        const cos = Math.abs(Math.cos(angle));
        const sin = Math.abs(Math.sin(angle));
        this.field = {
            width: this.width * cos + this.height * sin,
            height: this.width * sin + this.height * cos,
            angle,
        };
        this.shafts = Array.from({ length: this.shaftAmount }, () =>
            this.shaft(),
        );
        this.builtFor = this.layout();
        this.tint();
    }

    protected loop(deltaTime: number): void {
        // A new size, angle or amount start the shafts over; new colors only
        // tint them anew, so the colors can glide while the shafts drift on.
        if (this.builtFor !== this.layout()) this.initialize();
        else if (this.tintedFor !== this.shaftColors.join(",")) this.tint();

        const ctx = this.ctx;
        const step = deltaTime * (this.speed || 0);
        const { field } = this;
        this.fadeTrail();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        // The field's middle on the canvas's middle, turned by its angle.
        ctx.translate(this.width / 2, this.height / 2);
        ctx.rotate(field.angle);
        ctx.translate(-field.width / 2, -field.height / 2);
        for (const shaft of this.shafts) {
            // Past one edge, it comes back in from the other.
            const span = field.width + shaft.sprite.width;
            const moved = shaft.x + shaft.speed * step + shaft.sprite.width;
            shaft.x = (((moved % span) + span) % span) - shaft.sprite.width;
            ctx.drawImage(
                shaft.sprite,
                shaft.x,
                shaft.y,
                shaft.sprite.width,
                shaft.height,
            );
        }
        ctx.restore();
    }

    private layout(): string {
        const { width, height, shaftAngle, shaftAmount } = this;
        return `${width} ${height} ${shaftAngle} ${shaftAmount}`;
    }

    /** Paints every shaft's light in its shade of the shaft colors. */
    private tint(): void {
        const colors =
            this.shaftColors.length > 0 ? this.shaftColors : DEFAULT_COLORS;
        const shades = gradient(colors, SHADES);
        for (const shaft of this.shafts) paint(shaft, shades[shaft.shade]);
        this.tintedFor = this.shaftColors.join(",");
    }

    /** A new, unpainted shaft somewhere on the field, at a random depth. */
    private shaft(): Shaft {
        const depth = Math.random();
        const sprite = document.createElement("canvas");
        sprite.width = Math.ceil(byDepth(WIDTH, depth) + 2 * MARGIN);
        sprite.height = SPRITE_HEIGHT;

        return {
            x: getRandomFloat(-sprite.width, this.field.width),
            y: getRandomFloat(0, LOWEST_TOP * this.field.height),
            height: this.field.height * getRandomFloat(...HEIGHT),
            speed: byDepth(SPEED, depth),
            depth,
            shade: Math.floor(Math.random() * SHADES),
            sprite,
        };
    }
}

/** Paints `shaft`'s light in `color` onto its sprite, over what was there. */
function paint({ sprite, depth }: Shaft, color: string): void {
    const ctx = sprite.getContext("2d")!;
    const [r, g, b] = toRgb(color);
    const fade = ctx.createLinearGradient(0, 0, 0, SPRITE_HEIGHT);
    for (const [at, opacity] of FADE) {
        const alpha = opacity * byDepth(LIGHT, depth);
        fade.addColorStop(at, `rgba(${r}, ${g}, ${b}, ${alpha})`);
    }
    ctx.clearRect(0, 0, sprite.width, sprite.height);
    ctx.fillStyle = fade;
    ctx.shadowBlur = BLUR;
    ctx.shadowColor = color;
    ctx.fillRect(MARGIN, 0, byDepth(WIDTH, depth), SPRITE_HEIGHT);
}

/** Between the nearest and the farthest value, at `depth` from 0 to 1. */
function byDepth(
    [near, far]: readonly [number, number],
    depth: number,
): number {
    return near + (far - near) * depth;
}

declare global {
    interface HTMLElementTagNameMap {
        "bb-light-shafts": BbLightShafts;
    }
}
