import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import {
    BeautifulBackground,
    BbAmbientRibbon,
    BbContourFlow,
    BbDigitalGlitch,
    BbDigitalRain,
    BbDriftingOrbs,
    BbFluidMorph,
    BbGlowSwirl,
    BbGradientSlats,
    BbHexagonWave,
    BbLightShafts,
    BbLiquidLines,
    BbNeonRails,
    BbSilkWaves,
    BbSmokeRing,
    BbStarTrail,
} from "../index";
import { frame, hasIconGlyph, mount, nextFrame, unmountAll } from "./mount";

/** Whether anything but the background was drawn into the canvas. */
function drewSomething(el: { ctx: CanvasRenderingContext2D }): boolean {
    const { width, height } = el.ctx.canvas;
    const data = el.ctx.getImageData(0, 0, width, height).data;
    return data.some((value, i) => i % 4 !== 3 && value > 0);
}

/** Collects every color a frame strokes or fills with. */
function styles(
    el: { ctx: CanvasRenderingContext2D },
    run: () => void,
): Set<string> {
    const seen = new Set<string>();
    const ctx = el.ctx;
    const proto: object = Object.getPrototypeOf(ctx);
    for (const key of ["strokeStyle", "fillStyle"] as const) {
        const descriptor = Object.getOwnPropertyDescriptor(proto, key)!;
        vi.spyOn(ctx, key, "set").mockImplementation((value) => {
            if (typeof value === "string") seen.add(value);
            descriptor.set!.call(ctx, value);
        });
    }
    run();
    return seen;
}

afterEach(() => {
    unmountAll();
    vi.restoreAllMocks();
});

describe.each([
    ["bb-ambient-ribbon", BbAmbientRibbon],
    ["bb-contour-flow", BbContourFlow],
    ["bb-digital-glitch", BbDigitalGlitch],
    ["bb-digital-rain", BbDigitalRain],
    ["bb-drifting-orbs", BbDriftingOrbs],
    ["bb-fluid-morph", BbFluidMorph],
    ["bb-glow-swirl", BbGlowSwirl],
    ["bb-gradient-slats", BbGradientSlats],
    ["bb-hexagon-wave", BbHexagonWave],
    ["bb-light-shafts", BbLightShafts],
    ["bb-liquid-lines", BbLiquidLines],
    ["bb-neon-rails", BbNeonRails],
    ["bb-silk-waves", BbSilkWaves],
    ["bb-smoke-ring", BbSmokeRing],
    ["bb-star-trail", BbStarTrail],
])("<%s>", (tag, Element) => {
    it("is registered as a BeautifulBackground", () => {
        expect(customElements.get(tag)).toBe(Element);
        expect(document.createElement(tag)).toBeInstanceOf(BeautifulBackground);
    });
});

it.each(["bb-drifting-orbs", "bb-glow-swirl"])(
    "<%s> keeps animating at zero height, and draws once it has one",
    async (tag) => {
        const el = await mount(tag, {}, { width: 300, height: 0 });
        expect(() => frame(el)).not.toThrow();
        el.style.height = "200px";
        (el as unknown as { resizeCanvas(): void }).resizeCanvas();
        for (let i = 0; i < 30; i++) frame(el);
        expect(drewSomething(el)).toBe(true);
    },
);

describe("bb-ambient-ribbon", () => {
    it("draws its ribbons", async () => {
        const el = await mount<BbAmbientRibbon>("bb-ambient-ribbon", {
            "ribbon-count": "2",
            "ribbon-width": "5",
            "ribbon-line-opacity": "1",
        });
        el.ctx.clearRect(0, 0, el.width, el.height);
        frame(el);
        expect(el).toBeInstanceOf(BbAmbientRibbon);
        expect(drewSomething(el)).toBe(true);
    });

    it("turns either way, at random", async () => {
        let i = 0;
        vi.spyOn(Math, "random").mockImplementation(() => [0.2, 0.8][i++ % 2]);
        const el = await mount<BbAmbientRibbon>("bb-ambient-ribbon", {
            "ribbon-count": "1",
            "ribbon-width": "1",
        });
        frame(el);
        expect(drewSomething(el)).toBe(true);
    });

    it("applies changes to its speed, count and width", async () => {
        const el = await mount<BbAmbientRibbon>("bb-ambient-ribbon", {
            "ribbon-count": "1",
            "ribbon-width": "10",
        });
        const ribbons = (): { lines: number[][]; speed: number[] }[] =>
            (el as unknown as { ribbons: [] }).ribbons;

        el.ribbonSpeedMin = 1;
        el.ribbonSpeedMax = 1;
        await el.updateComplete;
        expect(ribbons()[0].speed.map(Math.abs)).toEqual([1, 1, 1, 1]);

        el.ribbonCount = 3;
        await el.updateComplete;
        expect(ribbons()).toHaveLength(3);

        el.ribbonWidth = 4;
        await el.updateComplete;
        expect(ribbons()[0].lines).toHaveLength(4);

        el.ribbonWidth = 8;
        await el.updateComplete;
        expect(ribbons()[0].lines).toHaveLength(4);
    });
});

describe("bb-contour-flow", () => {
    type FlowParticle = { x: number; y: number; dx: number; dy: number };
    const particles = (el: BbContourFlow): FlowParticle[] =>
        (el as unknown as { particles: FlowParticle[] }).particles;

    it("draws its lines in shades between its line colors", async () => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "line-colors": "#ff0000, #0000ff",
            "line-opacity": "1",
        });
        const seen = styles(el, () => {
            frame(el);
            frame(el);
        });

        expect(seen).toContain("rgb(255, 0, 0)");
        expect(seen).toContain("rgb(0, 0, 255)");
        for (const color of seen) expect(color).toMatch(/^rgb\(\d+, 0, \d+\)$/);
        expect(drewSomething(el)).toBe(true);
    });

    it("draws in its default color without line colors", async () => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "line-colors": "",
        });
        const seen = styles(el, () => frame(el));

        expect([...seen]).toEqual(["rgb(137, 150, 78)"]);
    });

    it("starts over when its size or terrain changes", async () => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "particle-amount": "10",
        });
        const first = particles(el);

        el.flowSpeed = 50;
        await el.updateComplete;
        frame(el);
        expect(particles(el)).toBe(first);

        el.particleAmount = 20;
        await el.updateComplete;
        frame(el);
        expect(particles(el)).toHaveLength(20);

        for (const change of [
            () => (el.terrainSize = 500),
            () => (el.lineColors = ["#ff0000"]),
            () => (el.width = 600),
        ]) {
            const before = particles(el);
            change();
            await el.updateComplete;
            frame(el);
            expect(particles(el)).not.toBe(before);
        }
    });

    it("wraps particles around the edges", async () => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "particle-amount": "50",
        });
        const [particle] = particles(el);
        Object.assign(particle, { x: 499.9, y: 0.1, dx: 1, dy: -1 });

        for (let i = 0; i < 100; i++) frame(el);
        for (const { x, y } of particles(el)) {
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThan(500);
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThan(400);
        }
    });

    it("respawns particles somewhere new at the end of their life", async () => {
        const random = vi.spyOn(Math, "random").mockReturnValue(0.5);
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "particle-amount": "1",
            "particle-life": "1",
            "flow-speed": "0",
        });
        frame(el, 0.9);
        expect(particles(el)[0]).toMatchObject({ x: 250, y: 200 });

        random.mockReturnValue(0.1);
        frame(el, 0.2);
        expect(particles(el)[0]).toMatchObject({ x: 50, y: 40 });
    });

    it("fades its lines away until at most a trace is left", async () => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "particle-amount": "0",
            "trail-opacity": "0.005",
        });
        // As faint as a single stroke of a line.
        el.ctx.globalAlpha = 0.05;
        el.ctx.fillStyle = "#fff";
        el.ctx.fillRect(0, 0, el.width, el.height);
        el.ctx.globalAlpha = 1;

        for (let i = 0; i < 600; i++) frame(el);
        const { width, height } = el.canvas;
        const { data } = el.ctx.getImageData(0, 0, width, height);
        const left = data.filter((_, i) => i % 4 === 3);
        expect(Math.max(...left)).toBeLessThanOrEqual(4);
    });

    it("keeps its lines for good without a trail", async () => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "particle-amount": "0",
            "trail-opacity": "0",
        });
        el.ctx.fillStyle = "#fff";
        el.ctx.fillRect(0, 0, el.width, el.height);

        for (let i = 0; i < 100; i++) frame(el);
        expect(el.ctx.getImageData(1, 1, 1, 1).data[3]).toBe(255);
    });

    it.each([
        ["#ff0000, #0000ff", "linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))"],
        ["#00ff00", "rgb(0, 255, 0)"],
        ["", "rgb(0, 0, 0)"],
    ])("shows %j behind its lines", async (colors, background) => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "bg-colors": colors,
            "bg-angle": "90",
        });

        expect(el.canvas.style.background).toBe(background);
    });

    /**
     * The opacity of the lines at each height, from the lowest ground to the
     * highest, over one frame. Their colors run from red (low) to blue (high).
     */
    function lightByHeight(el: BbContourFlow, deltaTime: number): number[] {
        const light = new Map<number, number>();
        const stroke = vi.spyOn(el.ctx, "stroke").mockImplementation(() => {
            const red = parseInt(
                (el.ctx.strokeStyle as string).slice(1, 3),
                16,
            );
            light.set(255 - red, el.ctx.globalAlpha);
        });
        frame(el, deltaTime);
        stroke.mockRestore();
        return [...light].sort(([a], [b]) => a - b).map(([, alpha]) => alpha);
    }

    it("keeps every line at its line opacity without a pulse", async () => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "line-colors": "#ff0000, #0000ff",
            "line-opacity": "0.2",
            "pulse-strength": "0",
        });

        expect(new Set(lightByHeight(el, 0.1))).toEqual(new Set([0.2]));
    });

    it("sends waves of light downhill", async () => {
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "line-colors": "#ff0000, #0000ff",
            "line-opacity": "0.5",
            "pulse-strength": "1",
            "pulse-speed": "1",
        });
        const before = lightByHeight(el, 0.1);
        const after = lightByHeight(el, 0.1);

        expect(Math.max(...before)).toBeCloseTo(1, 2);
        expect(Math.min(...before)).toBeCloseTo(0, 2);
        // How far the light moved, in heights: the best match of the two.
        const mismatch = (shift: number): number =>
            after.reduce(
                (sum, alpha, i) =>
                    sum + Math.abs(alpha - (before[i + shift] ?? alpha)),
                0,
            );
        const shifts = Array.from({ length: 21 }, (_, i) => i - 10);
        const moved = shifts.reduce((a, b) =>
            mismatch(b) < mismatch(a) ? b : a,
        );
        expect(moved).toBeGreaterThan(0);
    });

    it("leaves particles standing on a flat terrain", async () => {
        vi.spyOn(Math, "random").mockReturnValue(0.5);
        const el = await mount<BbContourFlow>("bb-contour-flow", {
            "particle-amount": "1",
        });
        frame(el);

        expect(particles(el)[0]).toMatchObject({
            x: 250,
            y: 200,
            dx: 0,
            dy: 0,
        });
    });
});

describe("bb-digital-rain", () => {
    it("rains one column per font size, in its font colors", async () => {
        const el = await mount<BbDigitalRain>("bb-digital-rain", {
            "font-size": "30",
            "font-colors": "#ff0000",
        });
        const seen = styles(el, () => frame(el));

        expect(el.symbols).toHaveLength(10);
        expect(seen).toContain("#ff0000");
    });

    it("picks random colors from its hue range by default", async () => {
        const el = await mount<BbDigitalRain>("bb-digital-rain", {
            "font-color-hue-start": "10",
        });
        const seen = styles(el, () => frame(el));

        expect([...seen].some((s) => s.startsWith("hsl("))).toBe(true);
    });

    it("adds and drops columns when the width changes", async () => {
        const el = await mount<BbDigitalRain>("bb-digital-rain", {
            "font-size": "30",
        });
        el.width = 600;
        frame(el);
        expect(el.symbols).toHaveLength(20);

        el.width = 150;
        frame(el);
        expect(el.symbols).toHaveLength(5);
    });

    it("rains lucide icons when requested", async () => {
        const el = await mount<BbDigitalRain>("bb-digital-rain", {
            "font-size": "30",
            icons: "star",
            characters: "",
        });
        // lucide loads via a dynamic import; wait for it instead of sleeping.
        await vi.waitFor(() => expect(hasIconGlyph(el)).toBe(true), {
            timeout: 5000,
        });
        const stroke = vi.spyOn(el.ctx, "stroke");
        frame(el);

        expect(stroke).toHaveBeenCalled();
    });

    it("stops raining icons when they are removed", async () => {
        const el = await mount<BbDigitalRain>("bb-digital-rain", {
            icons: "star",
        });
        await vi.waitFor(() => expect(hasIconGlyph(el)).toBe(true), {
            timeout: 5000,
        });

        // Frameworks remove the attribute when a bound value goes away.
        el.removeAttribute("icons");
        await el.updateComplete;
        expect(hasIconGlyph(el)).toBe(false);
    });

    it("rains a 0 when it has no characters and no icons", async () => {
        const el = await mount<BbDigitalRain>("bb-digital-rain", {
            characters: "",
        });
        const fillText = vi.spyOn(el.ctx, "fillText");
        frame(el);

        expect(fillText.mock.calls.map(([text]) => text)).toContain("0");
    });
});

describe("bb-digital-glitch", () => {
    it("draws one cell per font size in each direction", async () => {
        const el = await mount<BbDigitalGlitch>("bb-digital-glitch", {
            "font-size": "30",
            "font-colors": "#ff0000",
        });
        frame(el);
        frame(el, 0.5);
        for (let i = 0; i < 50; i++) frame(el, 0.1);
        expect(el.columns).toBe(10);
        const seen = styles(el, () => frame(el));
        expect(seen).toContain("#ff0000");
        expect(drewSomething(el)).toBe(true);
    });

    it("adds and drops columns when the width changes", async () => {
        const el = await mount<BbDigitalGlitch>("bb-digital-glitch", {
            "font-size": "30",
        });
        el.width = 600;
        frame(el);
        expect(el.columns).toBe(20);

        el.width = 150;
        frame(el);
        expect(el.columns).toBe(5);
    });

    it("renders lucide icons when requested", async () => {
        const el = await mount<BbDigitalGlitch>("bb-digital-glitch", {
            "font-size": "30",
            icons: "star",
            characters: "",
        });
        // lucide loads via a dynamic import; wait for it instead of sleeping.
        await vi.waitFor(() => expect(hasIconGlyph(el)).toBe(true), {
            timeout: 5000,
        });
        frame(el);
        expect(hasIconGlyph(el)).toBe(true);

        el.icons = "star, ,does-not-exist";
        el.characters = "AB";
        await el.updateComplete;
        frame(el);

        el.fontSize = 20;
        await el.updateComplete;
        frame(el);
        expect(hasIconGlyph(el)).toBe(true);
        const seen = styles(el, () => frame(el));
        expect(drewSomething(el)).toBe(true);
        expect([...seen].length).toBeGreaterThan(0);
    });
});

describe("bb-gradient-slats", () => {
    /** The red, green and blue of the pixel at `x`, `y` in CSS px. */
    function at(el: BbGradientSlats, x: number, y: number): number[] {
        const dpr = el.canvas.width / el.width;
        const { data } = el.ctx.getImageData(x * dpr, y * dpr, 1, 1);
        return Array.from(data).slice(0, 3);
    }

    async function slats(
        attributes: Record<string, string> = {},
    ): Promise<BbGradientSlats> {
        const el = await mount<BbGradientSlats>(
            "bb-gradient-slats",
            attributes,
        );
        frame(el, 0);
        return el;
    }

    it("shows its wash color in the middle of a slat", async () => {
        const el = await slats({
            "wash-colors": "#ff0000",
            "slat-amount": "2",
        });
        const [red, green, blue] = at(el, 75, 100);
        expect(red).toBeGreaterThan(200);
        expect(green).toBeLessThan(60);
        expect(blue).toBeLessThan(60);
    });

    /**
     * How many times the light drops from a slat's bright edge to the next
     * slat's dark one, along a line through the middle of the canvas.
     */
    function edges(el: BbGradientSlats, across: "x" | "y"): number {
        const steps = across === "x" ? el.width : el.height;
        const light = Array.from({ length: steps }, (_, i) => {
            const [r, g, b] =
                across === "x"
                    ? at(el, i, el.height / 2)
                    : at(el, el.width / 2, i);
            return r + g + b;
        });
        return light.filter((value, i) => i > 0 && value < light[i - 1] - 150)
            .length;
    }

    it("cuts the wash into slat-amount upright slats", async () => {
        const el = await slats({
            "wash-colors": "#808080",
            "slat-amount": "5",
        });
        expect(edges(el, "x")).toBe(4);
        expect(edges(el, "y")).toBe(0);
    });

    it.each(["1", "-3", "abc"])(
        "keeps at least two slats at slat-amount %s",
        async (amount) => {
            const el = await slats({
                "wash-colors": "#808080",
                "slat-amount": amount,
            });
            expect(edges(el, "x")).toBe(1);
        },
    );

    it("keeps its slats at least a pixel wide", async () => {
        const el = await slats({
            "wash-colors": "#808080",
            "slat-amount": "Infinity",
        });
        expect(drewSomething(el)).toBe(true);
    });

    it("lays its slats down at a slat-angle of 90", async () => {
        const el = await slats({
            "wash-colors": "#808080",
            "slat-amount": "5",
            "slat-angle": "90",
        });
        expect(edges(el, "x")).toBe(0);
        expect(edges(el, "y")).toBe(4);
    });

    it("redraws its slats when slat-amount changes", async () => {
        const el = await slats({
            "wash-colors": "#808080",
            "slat-amount": "5",
        });
        el.slatAmount = 3;
        frame(el, 0);
        expect(edges(el, "x")).toBe(2);
    });

    it("keeps running after shrinking to 0 px", async () => {
        const el = await slats();
        el.style.width = el.style.height = "0";
        (el as unknown as { resizeCanvas(): void }).resizeCanvas();
        expect([el.canvas.width, el.canvas.height]).toEqual([0, 0]);
        expect(() => frame(el, 0)).not.toThrow();
    });

    it("stands its slats upright at a slat-angle that is not a number", async () => {
        const el = await slats({
            "wash-colors": "#808080",
            "slat-amount": "5",
            "slat-angle": "abc",
        });
        expect(edges(el, "x")).toBe(4);
    });

    it("shows its default colors without wash colors", async () => {
        const el = await slats({ "wash-colors": "", "slat-amount": "2" });
        const [red, , blue] = at(el, 75, 100);
        expect(red + blue).toBeGreaterThan(150);
        expect(at(el, 75, 100)).not.toEqual(at(el, 225, 100));
    });

    it("shows the same wash in every slat, every other one upside down, at slat-flip", async () => {
        const flip = async (on: boolean): Promise<number[][]> => {
            const el = await slats({
                "slat-amount": "2",
                "slat-shade": "0",
                ...(on ? { "slat-flip": "" } : {}),
            });
            // A point in the first slat, and the same point in the second
            // slat turned half way round its middle.
            return [at(el, 40, 50), at(el, 260, 150)];
        };
        const [first, second] = await flip(true);
        first.forEach((v, i) =>
            expect(Math.abs(v - second[i])).toBeLessThan(3),
        );
        const [plain, other] = await flip(false);
        expect(plain).not.toEqual(other);
    });

    it("keeps the wash upright in lying slats at slat-flip", async () => {
        const el = await slats({
            "slat-amount": "2",
            "slat-angle": "90",
            "slat-shade": "0",
            "slat-flip": "",
        });
        // A point in the top slat, and the same point in the bottom one
        // turned half way round its middle.
        const [top, bottom] = [at(el, 60, 20), at(el, 240, 180)];
        top.forEach((v, i) => expect(Math.abs(v - bottom[i])).toBeLessThan(6));
        // The top slat is the whole wash squeezed to half its height, the
        // right way up, so it matches the plain wash at twice the height.
        const plain = await slats({ "slat-amount": "2", "slat-shade": "0" });
        const below = at(plain, 60, 40);
        top.forEach((v, i) => expect(Math.abs(v - below[i])).toBeLessThan(6));
    });

    it.each(["0", "-1"])("shows no shade at slat-shade %s", async (shade) => {
        const el = await slats({
            "wash-colors": "#808080",
            "slat-amount": "5",
            "slat-shade": shade,
        });
        expect(edges(el, "x")).toBe(0);
    });

    it("shades fully at a slat-shade that is not a number", async () => {
        const el = await slats({
            "wash-colors": "#808080",
            "slat-amount": "5",
            "slat-shade": "abc",
        });
        expect(edges(el, "x")).toBe(4);
    });

    it("moves its wash, unless its speed is 0", async () => {
        const wash = async (speed: string): Promise<number[]> => {
            const el = await slats({ "slat-amount": "2", speed });
            const before = at(el, 75, 100);
            frame(el, 5);
            return [...before, ...at(el, 75, 100)];
        };
        const [still, moving] = [await wash("0"), await wash("1")];
        expect(still.slice(0, 3)).toEqual(still.slice(3));
        expect(moving.slice(0, 3)).not.toEqual(moving.slice(3));
    });
});

describe("bb-drifting-orbs", () => {
    async function orbs(
        attributes: Record<string, string> = {},
    ): Promise<BbDriftingOrbs> {
        const el = await mount<BbDriftingOrbs>("bb-drifting-orbs", attributes);
        // Orbs fade in from nothing, so their first frame shows nothing.
        for (let i = 0; i < 30; i++) frame(el);
        return el;
    }

    it("draws its orbs", async () => {
        expect(drewSomething(await orbs())).toBe(true);
    });

    /** How many pixels show any light. */
    function lit(el: BbDriftingOrbs): number {
        const { width, height } = el.canvas;
        const { data } = el.ctx.getImageData(0, 0, width, height);
        return data.filter((v, i) => i % 4 === 3 && v > 0).length;
    }

    it.each(["0", "-5", "abc"])(
        "draws nothing at orb-amount %s",
        async (amount) => {
            const el = await orbs({ "orb-amount": amount });
            expect(drewSomething(el)).toBe(false);
        },
    );

    it("shows its orb colors, or its default colors without them", async () => {
        const red = await orbs({ "orb-colors": "#ff0000" });
        const { data } = red.ctx.getImageData(0, 0, 300, 200);
        expect(data.some((v, i) => i % 4 === 0 && v > 0)).toBe(true);
        expect(data.some((v, i) => i % 4 === 2 && v > 0)).toBe(false);

        expect(drewSomething(await orbs({ "orb-colors": "" }))).toBe(true);
    });

    it("blurs its orbs, unless its blur is 0", async () => {
        vi.spyOn(Math, "random").mockReturnValue(0.5);
        const small = { "orb-amount": "1", "orb-size": "30" };
        const blurred = lit(await orbs({ ...small, "orb-blur": "50" }));
        const sharp = lit(await orbs({ ...small, "orb-blur": "0" }));
        const odd = lit(await orbs({ ...small, "orb-blur": "abc" }));
        expect(blurred).toBeGreaterThan(sharp * 2);
        expect(odd).toBe(sharp);
    });

    it("stands still at a speed that is not a number", async () => {
        const el = await orbs({ speed: "abc", "trail-opacity": "0" });
        const before = el.ctx.getImageData(0, 0, 300, 200).data.join();
        frame(el);
        expect(el.ctx.getImageData(0, 0, 300, 200).data.join()).toBe(before);
    });

    it.each(["orb-size", "orb-blur"])(
        "still draws at a %s that is not a number",
        async (name) => {
            expect(drewSomething(await orbs({ [name]: "abc" }))).toBe(true);
        },
    );

    it("keeps drawing after its first orbs' lives are over", async () => {
        const el = await orbs();
        for (let i = 0; i < 100; i++) frame(el, 0.1);
        expect(drewSomething(el)).toBe(true);
    });

    it("keeps its orbs when it resizes, instead of fading in again", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const el = await orbs();
        for (let i = 0; i < 60; i++) frame(el);

        el.style.width = "600px";
        window.dispatchEvent(new Event("resize"));
        vi.advanceTimersByTime(100);
        vi.useRealTimers();
        frame(el);

        // New orbs start unseen, so a rebuild would draw nothing here.
        expect(el.width).toBe(600);
        expect(drewSomething(el)).toBe(true);
    });

    it("makes new orbs when its settings change", async () => {
        const el = await orbs({ "orb-colors": "#ff0000" });
        el.orbColors = ["#0000ff"];
        await el.updateComplete;
        for (let i = 0; i < 30; i++) frame(el);
        const { data } = el.ctx.getImageData(0, 0, 300, 200);
        expect(data.some((v, i) => i % 4 === 0 && v > 0)).toBe(false);
    });
});

describe("bb-glow-swirl", () => {
    async function swirl(
        attributes: Record<string, string> = {},
    ): Promise<BbGlowSwirl> {
        const el = await mount<BbGlowSwirl>("bb-glow-swirl", attributes);
        // Sparks fade in from nothing, so their first frame shows nothing.
        for (let i = 0; i < 10; i++) frame(el);
        return el;
    }

    /** Whether anything was drawn in the rows from `top` to `bottom`, in px. */
    function drewIn(el: BbGlowSwirl, top: number, bottom: number): boolean {
        const dpr = el.canvas.width / el.width;
        const { data } = el.ctx.getImageData(
            0,
            top * dpr,
            el.canvas.width,
            (bottom - top) * dpr,
        );
        return data.some((value, i) => i % 4 === 3 && value > 0);
    }

    it("draws its sparks", async () => {
        expect(drewSomething(await swirl())).toBe(true);
    });

    it.each(["0", "-5", "abc"])(
        "draws nothing at particle-amount %s",
        async (amount) => {
            const el = await swirl({ "particle-amount": amount });
            expect(drewSomething(el)).toBe(false);
        },
    );

    it("starts its sparks in a band through the middle", async () => {
        const el = await swirl({ spread: "0", glow: "0" });
        // Ten frames move a spark at most about 21 px.
        expect(drewIn(el, 80, 120)).toBe(true);
        expect(drewIn(el, 0, 70)).toBe(false);
        expect(drewIn(el, 130, 200)).toBe(false);
    });

    it("stands still at a speed that is not a number", async () => {
        const el = await swirl({ speed: "abc", "trail-opacity": "0" });
        const before = el.ctx.getImageData(0, 0, 300, 200).data.join();
        frame(el);
        expect(el.ctx.getImageData(0, 0, 300, 200).data.join()).toBe(before);
    });

    it.each(["spread", "particle-size", "turns"])(
        "still swirls at a %s that is not a number",
        async (name) => {
            const el = await swirl({ [name]: "abc", glow: "0" });
            const before = el.ctx.getImageData(0, 0, 300, 200).data.join();
            for (let i = 0; i < 10; i++) frame(el);
            expect(drewSomething(el)).toBe(true);
            expect(el.ctx.getImageData(0, 0, 300, 200).data.join()).not.toBe(
                before,
            );
        },
    );

    it("keeps drawing after its first sparks' lives are over", async () => {
        const el = await swirl();
        for (let i = 0; i < 100; i++) frame(el, 0.1);
        expect(drewSomething(el)).toBe(true);
    });

    it("shows its swirl colors, or its default colors without them", async () => {
        const red = await swirl({ "swirl-colors": "#ff0000", glow: "0" });
        const { data } = red.ctx.getImageData(
            0,
            0,
            red.canvas.width,
            red.canvas.height,
        );
        const drawn = data.filter((_, i) => i % 4 === 3).some((a) => a > 0);
        expect(drawn).toBe(true);
        expect(data.some((v, i) => i % 4 === 2 && v > 0)).toBe(false);

        expect(drewSomething(await swirl({ "swirl-colors": "" }))).toBe(true);
    });

    it("glows around its sparks, unless its glow is 0", async () => {
        /** How many pixels show any light. */
        const lit = async (glow: string): Promise<number> => {
            const el = await swirl({ glow });
            const { data } = el.ctx.getImageData(0, 0, 300, 200);
            return data.filter((v, i) => i % 4 === 3 && v > 0).length;
        };
        vi.spyOn(Math, "random").mockReturnValue(0.5);
        const [glowing, plain, odd] = [
            await lit("8"),
            await lit("0"),
            await lit("abc"),
        ];
        expect(glowing).toBeGreaterThan(plain * 2);
        expect(odd).toBe(plain);
    });

    it("starts each frame clean, unless given a trail", async () => {
        const after = async (attributes: Record<string, string>) => {
            const el = await swirl(attributes);
            el.particleAmount = 0;
            frame(el);
            return drewSomething(el);
        };
        expect(await after({})).toBe(false);
        expect(await after({ "trail-opacity": "0.05" })).toBe(true);
    });
});

describe("bb-hexagon-wave", () => {
    it("shades its hexagons in a hue range by default", async () => {
        const el = await mount<BbHexagonWave>("bb-hexagon-wave");
        const seen = styles(el, () => frame(el));

        expect([...seen].some((s) => s.startsWith("hsl("))).toBe(true);
    });

    it("keeps the hue of its hex colors", async () => {
        const el = await mount<BbHexagonWave>("bb-hexagon-wave", {
            "hex-colors": "#ff0000",
        });
        const seen = styles(el, () => frame(el));

        expect([...seen].some((s) => s.startsWith("hsl(0, 100%"))).toBe(true);
    });

    it("rebuilds its grid when the hexagon size changes", async () => {
        const el = await mount<BbHexagonWave>("bb-hexagon-wave");
        const grid = (): unknown[] => (el as unknown as { grid: [] }).grid;
        const before = grid();

        el.waveSpeed = 2;
        await el.updateComplete;
        expect(grid()).toBe(before);

        el.hexSize = 100;
        await el.updateComplete;
        expect(grid().length).toBeLessThan(before.length);
    });
});

describe("bb-light-shafts", () => {
    /** The red, green and blue of the whole canvas, each summed. */
    function allLight(el: BbLightShafts): number[] {
        const { width, height } = el.canvas;
        const { data } = el.ctx.getImageData(0, 0, width, height);
        const sums = [0, 0, 0];
        data.forEach((value, i) => {
            if (i % 4 < 3) sums[i % 4] += value;
        });
        return sums;
    }

    /** The red of every pixel of the canvas. */
    function redPixels(el: BbLightShafts): number[] {
        const { width, height } = el.canvas;
        const { data } = el.ctx.getImageData(0, 0, width, height);
        return Array.from(data).filter((_, i) => i % 4 === 0);
    }

    /** The red of each column of the canvas, summed from top to bottom. */
    function redColumns(el: BbLightShafts): number[] {
        const columns = Array.from({ length: el.canvas.width }, () => 0);
        redPixels(el).forEach((red, i) => (columns[i % columns.length] += red));
        return columns;
    }

    /** Where the middle of `columns`' light is, in canvas pixels. */
    function middle(columns: number[]): number {
        const total = columns.reduce((sum, red) => sum + red, 0);
        return columns.reduce((sum, red, x) => sum + red * x, 0) / total;
    }

    /**
     * A lone red shaft on black, all of whose random choices are `random`,
     * shown where it starts.
     */
    async function lone(
        random: number,
        attributes: Record<string, string> = {},
        size?: { width: number; height: number },
    ): Promise<BbLightShafts> {
        vi.spyOn(Math, "random").mockReturnValue(random);
        const el = await mount<BbLightShafts>(
            "bb-light-shafts",
            {
                "shaft-colors": "#ff0000",
                "bg-colors": "#000",
                "shaft-amount": "1",
                ...attributes,
            },
            size,
        );
        frame(el, 0);
        return el;
    }

    it("shines in its shaft colors", async () => {
        const el = await mount<BbLightShafts>("bb-light-shafts", {
            "shaft-colors": "#ff0000",
            "bg-colors": "#000",
        });
        frame(el);

        const [red, green, blue] = allLight(el);
        expect(red).toBeGreaterThan(0);
        expect([green, blue]).toEqual([0, 0]);
    });

    it("shines in its default colors without shaft colors", async () => {
        const el = await mount<BbLightShafts>("bb-light-shafts", {
            "shaft-colors": "",
            "bg-colors": "#000",
        });
        frame(el);

        const [red, green, blue] = allLight(el);
        expect(blue).toBeGreaterThan(red);
        expect(blue).toBeGreaterThan(green);
    });

    it("adds its light to the background", async () => {
        const el = await mount<BbLightShafts>("bb-light-shafts", {
            "shaft-colors": "#ff0000",
            "bg-colors": "#0000ff",
        });
        frame(el);

        const { width, height } = el.canvas;
        const [red, , blue] = allLight(el);
        expect(red).toBeGreaterThan(0);
        expect(blue).toBe(255 * width * height);
    });

    it("lets nearer shafts shine brighter, look wider and drift faster", async () => {
        /** How bright and wide a lone shaft is, and how far it drifts. */
        async function look(random: number) {
            const el = await lone(random, {}, { width: 600, height: 200 });
            const before = redColumns(el);
            for (let i = 0; i < 30; i++) frame(el);
            const after = redColumns(el);
            const peak = Math.max(...after);
            return {
                brightness: Math.max(...redPixels(el)),
                width: after.filter((red) => red > peak / 2).length,
                drift: middle(after) - middle(before),
            };
        }

        const [a, b] = [await look(0.2), await look(0.8)];
        const [near, far] = a.brightness > b.brightness ? [a, b] : [b, a];
        expect(near.brightness).toBeGreaterThan(1.5 * far.brightness);
        expect(near.width).toBeGreaterThan(2 * far.width);
        expect(far.drift).toBeGreaterThan(0);
        expect(near.drift).toBeGreaterThan(2 * far.drift);
    });

    it("brings shafts that drift out on the right back in on the left", async () => {
        // Starts at the right edge.
        const el = await lone(0.999);
        const left = () => redColumns(el).slice(0, 100);
        const right = () => redColumns(el).slice(200);
        expect(Math.max(...left())).toBe(0);

        for (let i = 0; i < 15; i++) frame(el, 1);
        expect(Math.max(...left())).toBeGreaterThan(0);
        expect(Math.max(...right())).toBe(0);
    });

    /** How far a lone shaft drifts in `frames` frames, in canvas pixels. */
    async function drift(
        frames: number,
        attributes: Record<string, string> = {},
        deltaTime: number = 1 / 60,
    ): Promise<number> {
        const el = await lone(0.3, attributes);
        const before = middle(redColumns(el));
        for (let i = 0; i < frames; i++) frame(el, deltaTime);
        return middle(redColumns(el)) - before;
    }

    it("plays at its speed", async () => {
        const oneSecondAtDouble = await drift(60, { speed: "2" });
        const twoSeconds = await drift(120, { speed: "1" });
        expect(oneSecondAtDouble).toBeGreaterThan(10);
        expect(oneSecondAtDouble).toBeCloseTo(twoSeconds, 1);
    });

    it("looks the same at any frame rate", async () => {
        expect(await drift(240, {}, 1 / 120)).toBeCloseTo(await drift(120), 1);
    });

    it("tilts its shafts by its shaft angle", async () => {
        /** How many columns of the canvas a lone shaft lights. */
        const lit = async (angle: string): Promise<number> =>
            redColumns(await lone(0.3, { "shaft-angle": angle })).filter(
                (red) => red > 0,
            ).length;
        const upright = await lit("0");
        expect(upright).toBeLessThan(80);
        expect(await lit("90")).toBeGreaterThan(150);
        expect(await lit("abc")).toBe(upright);
    });

    it("stands still at speed 0", async () => {
        expect(await drift(60, { speed: "0" })).toBe(0);
    });

    it("drifts the other way at a negative speed", async () => {
        const right = await drift(60, { speed: "1" });
        expect(await drift(60, { speed: "-1" })).toBeCloseTo(-right, 1);
    });

    it("brings shafts that drift out on the left back in on the right", async () => {
        // Starts just past the left edge; it drifts 21 px a second.
        const el = await lone(0, { speed: "-1" });
        const left = () => redColumns(el).slice(0, 100);
        const right = () => redColumns(el).slice(200);
        expect(Math.max(...right())).toBe(0);

        for (let i = 0; i < 3; i++) frame(el, 1);
        expect(Math.max(...right())).toBeGreaterThan(0);
        expect(Math.max(...left())).toBe(0);
    });

    it("starts over across its new size", async () => {
        const el = await mount<BbLightShafts>("bb-light-shafts", {
            "shaft-colors": "#ff0000",
            "bg-colors": "#000",
        });
        frame(el);

        el.style.width = "900px";
        window.dispatchEvent(new Event("resize"));
        await new Promise((resolve) => setTimeout(resolve, 150));
        frame(el);
        const dpr = el.canvas.width / el.width;
        const farRight = redColumns(el).slice(600 * dpr);
        expect(Math.max(...farRight)).toBeGreaterThan(0);
    });

    it("keeps its shafts where they are when its colors change", async () => {
        const el = await lone(0.3);
        for (let i = 0; i < 30; i++) frame(el);
        const before = middle(redColumns(el));

        // White keeps the red, so the same columns light up if it stays put.
        el.shaftColors = ["#ffffff"];
        frame(el, 0);
        expect(allLight(el)[2]).toBeGreaterThan(0);
        expect(middle(redColumns(el))).toBeCloseTo(before, 0);
    });

    it("starts over with its new shaft amount and shines in new colors", async () => {
        const el = await mount<BbLightShafts>("bb-light-shafts", {
            "shaft-colors": "#ff0000",
            "bg-colors": "#000",
            "shaft-amount": "0",
        });
        frame(el);
        expect(allLight(el)).toEqual([0, 0, 0]);

        el.shaftAmount = 5;
        frame(el);
        expect(allLight(el)[0]).toBeGreaterThan(0);

        el.shaftColors = ["#0000ff"];
        frame(el);
        const [red, , blue] = allLight(el);
        expect(red).toBe(0);
        expect(blue).toBeGreaterThan(0);
    });

    /** A lone shaft's columns before and after drifting half a second. */
    async function trail(attributes: Record<string, string> = {}) {
        const el = await lone(0.3, { speed: "10", ...attributes });
        const before = redColumns(el);
        for (let i = 0; i < 30; i++) frame(el);
        return [before, redColumns(el)];
    }

    it("leaves no trail by default", async () => {
        const [before, after] = await trail();
        const lit = before.flatMap((red, x) => (red > 0 ? [after[x]] : []));
        expect(lit.length).toBeGreaterThan(0);
        expect(Math.max(...lit)).toBe(0);
    });

    it("smears its shafts sideways with a lower trail opacity", async () => {
        const sum = (columns: number[]) => columns.reduce((a, b) => a + b);
        const [, sharp] = await trail();
        const [, smeared] = await trail({ "trail-opacity": "0.05" });
        expect(sum(smeared)).toBeGreaterThan(2 * sum(sharp));
    });
});

describe("bb-liquid-lines", () => {
    it("colors its lines in a hue range by default", async () => {
        const el = await mount<BbLiquidLines>("bb-liquid-lines");
        const seen = styles(el, () => frame(el));

        expect([...seen].some((s) => s.startsWith("hsl("))).toBe(true);
    });

    it("keeps the hue of its line colors", async () => {
        const el = await mount<BbLiquidLines>("bb-liquid-lines", {
            "line-colors": "#0000ff",
        });
        const seen = styles(el, () => frame(el));

        expect([...seen].some((s) => s.startsWith("hsl(240, 100%"))).toBe(true);
    });
});

describe.each([
    ["bb-neon-rails", BbNeonRails],
    ["bb-star-trail", BbStarTrail],
])("%s", (tag, Element) => {
    it("shows its particles at once, as if it had been running", async () => {
        const el = await mount<InstanceType<typeof Element>>(tag, {
            "particle-amount": "200",
            // Fading in takes days, so only a head start in age shows a particle.
            "particle-lifespan-min": "1e9",
            "particle-lifespan-max": "1e9",
        });
        // A star's first move only finds its place, so it draws from the second.
        frame(el);
        frame(el);
        expect(drewSomething(el)).toBe(true);
    });

    it("keeps its particle amount, replacing particles that die", async () => {
        // The first particles start at a random age: with random at 0, age 0.
        vi.spyOn(Math, "random").mockReturnValue(0);
        const el = await mount<InstanceType<typeof Element>>(tag, {
            "particle-amount": "5",
            "particle-lifespan-min": "10",
            "particle-lifespan-max": "10",
            "particle-colors": "#ff00ff",
        });
        const particles = (): unknown[] =>
            (el as unknown as { particles: [] }).particles;
        const first = particles()[0];

        const seen = styles(el, () => frame(el, 0.005));
        expect(seen).toContain("#ff00ff");
        expect(particles()[0]).toBe(first);

        frame(el, 0.015);
        expect(particles()).toHaveLength(5);
        expect(particles()).not.toContain(first);
    });

    it("starts only its first particles at a random age", async () => {
        // Every head start is nearly the whole lifespan of 10 ms.
        vi.spyOn(Math, "random").mockReturnValue(0.99);
        const el = await mount<InstanceType<typeof Element>>(tag, {
            "particle-amount": "5",
            "particle-lifespan-min": "10",
            "particle-lifespan-max": "10",
        });
        const particles = (): unknown[] =>
            (el as unknown as { particles: [] }).particles;
        const first = [...particles()];

        frame(el, 0.001);
        const replacements = [...particles()];
        expect(replacements.some((p) => first.includes(p))).toBe(false);

        // New ones are born now, so 5 ms later they are all still alive.
        frame(el, 0.005);
        expect(particles()).toEqual(replacements);
    });

    it("picks random colors from its hue range by default", async () => {
        const el = await mount<InstanceType<typeof Element>>(tag, {
            "particle-amount": "3",
        });
        const seen = styles(el, () => frame(el));

        expect([...seen].some((s) => s.startsWith("hsl("))).toBe(true);
    });

    it("draws no streaks across the canvas when it resizes", async () => {
        // Only the resize debounce: a faked animation frame could draw first.
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const el = await mount<InstanceType<typeof Element>>(tag, {
            "particle-amount": "20",
        });
        frame(el);
        frame(el);

        el.style.width = "600px";
        window.dispatchEvent(new Event("resize"));
        vi.advanceTimersByTime(100);
        vi.useRealTimers();

        const lengths: number[] = [];
        let from = [0, 0];
        vi.spyOn(el.ctx, "moveTo").mockImplementation((x, y) => {
            from = [x, y];
        });
        vi.spyOn(el.ctx, "lineTo").mockImplementation((x, y) => {
            lengths.push(Math.hypot(x - from[0], y - from[1]));
        });
        frame(el);

        // The middle moved 150px; one frame of motion is at most 10px.
        expect(lengths).toHaveLength(20);
        expect(Math.max(...lengths)).toBeLessThan(50);
    });
});

describe("bb-smoke-ring", () => {
    /** A pixel on the ring of a 300 x 200 canvas, whose radius is 40 px. */
    const RING_X = 150 + 37;

    /** The red, green and blue of the canvas at (x, y), in CSS px. */
    function light(el: BbSmokeRing, x: number, y: number): number[] {
        const dpr = el.canvas.width / el.width;
        const { data } = el.ctx.getImageData(x * dpr, y * dpr, 1, 1);
        return Array.from(data).slice(0, 3);
    }

    /** The red, green and blue of the whole canvas, summed. */
    function allLight(el: BbSmokeRing): number {
        const { width, height } = el.canvas;
        const { data } = el.ctx.getImageData(0, 0, width, height);
        return data.reduce((sum, value, i) => sum + (i % 4 < 3 ? value : 0));
    }

    /** All the light on a black background after `frames` frames. */
    async function lightAfter(
        frames: number,
        attributes: Record<string, string> = {},
        deltaTime: number = 1 / 60,
    ): Promise<number> {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "bg-colors": "#000",
            ...attributes,
        });
        for (let i = 0; i < frames; i++) frame(el, deltaTime);
        return allLight(el);
    }

    it("shines in its ring color around the middle", async () => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "ring-colors": "#ff0000",
            "bg-colors": "#000",
        });
        for (let i = 0; i < 10; i++) frame(el);

        const [red, green, blue] = light(el, RING_X, 100);
        expect(red).toBeGreaterThan(50);
        expect([green, blue]).toEqual([0, 0]);
        expect(light(el, 150, 100)).toEqual([0, 0, 0]);
        expect(light(el, 5, 5)).toEqual([0, 0, 0]);
    });

    it("adds its light to the background", async () => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "ring-colors": "#ff0000",
            "bg-colors": "#0000ff",
        });
        for (let i = 0; i < 10; i++) frame(el);

        const [red, green, blue] = light(el, RING_X, 100);
        expect(red).toBeGreaterThan(50);
        expect([green, blue]).toEqual([0, 255]);
    });

    it("shines around the middle of a canvas bigger than its buffer", async () => {
        // 800 x 400 is more than the buffer holds, so the smoke is stretched:
        // the ring's radius is 80 px.
        const el = await mount<BbSmokeRing>(
            "bb-smoke-ring",
            { "ring-colors": "#ff0000", "bg-colors": "#000" },
            { width: 800, height: 400 },
        );
        for (let i = 0; i < 10; i++) frame(el);

        expect(light(el, 400 + 75, 200)[0]).toBeGreaterThan(50);
        expect(light(el, 400, 200)).toEqual([0, 0, 0]);
    });

    it("turns the way its smoke drifts", async () => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "ring-colors": "#ffffff",
            "bg-colors": "#000",
            "trail-opacity": "0.05",
        });
        /** The direction from the middle to the middle of all light. */
        function direction(): number {
            const { width, height } = el.canvas;
            const { data } = el.ctx.getImageData(0, 0, width, height);
            let [x, y] = [0, 0];
            for (let i = 0; i < data.length; i += 4) {
                const pixel = i / 4;
                x += data[i] * ((pixel % width) - width / 2);
                y += data[i] * (Math.floor(pixel / width) - height / 2);
            }
            return Math.atan2(y, x);
        }

        for (let i = 0; i < 180; i++) frame(el);
        const before = direction();
        for (let i = 0; i < 360; i++) frame(el);
        const turn = direction() - before;
        const turned = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
        expect(turned).toBeGreaterThan(0.2);
    });

    it("runs through its ring colors", async () => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "ring-colors": "#ff0000, #0000ff",
            "bg-colors": "#000",
        });
        frame(el, 0.01);
        const [red, , blue] = light(el, RING_X, 100);
        expect(red).toBeGreaterThan(0);
        expect(blue).toBe(0);

        for (let i = 0; i < 100; i++) frame(el, 0.1);
        expect(light(el, RING_X, 100)[2]).toBeGreaterThan(0);
    });

    it("shines in its default colors without ring colors", async () => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "ring-colors": "",
            "bg-colors": "#000",
        });
        for (let i = 0; i < 10; i++) frame(el);

        expect(Math.max(...light(el, RING_X, 100))).toBeGreaterThan(50);
    });

    it("lets its smoke drift out beyond the ring", async () => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "ring-colors": "#0000ff",
            "bg-colors": "#000",
        });
        frame(el);
        expect(light(el, 150 + 56, 100)).toEqual([0, 0, 0]);

        for (let i = 0; i < 180; i++) frame(el);
        expect(light(el, 150 + 56, 100)[2]).toBeGreaterThan(10);
    });

    it("pushes its smoke left by its green and down by its red", async () => {
        /**
         * Which way the smoke leans after two seconds: left (+) or right (-),
         * and up (+) or down (-), 50 px either side of the middle.
         */
        async function lean(color: string): Promise<number[]> {
            const el = await mount<BbSmokeRing>("bb-smoke-ring", {
                "ring-colors": color,
                "bg-colors": "#000",
            });
            for (let i = 0; i < 120; i++) frame(el);
            const sum = (x: number, y: number): number =>
                light(el, x, y).reduce((a, b) => a + b, 0);
            // Pixels 100 and 199 lie equally far from the middle, at 150.
            return [
                sum(100, 100) - sum(199, 100),
                sum(150, 50) - sum(150, 149),
            ];
        }

        // Yellow is red with green, and green with red.
        const [redSideways] = await lean("#ff0000");
        const [, greenUpDown] = await lean("#00ff00");
        const [yellowSideways, yellowUpDown] = await lean("#ffff00");
        expect(yellowSideways).toBeGreaterThan(redSideways);
        expect(yellowUpDown).toBeLessThan(greenUpDown);
    });

    it("fades its smoke faster with a higher trail opacity", async () => {
        const fast = await lightAfter(120, { "trail-opacity": "0.05" });
        const slow = await lightAfter(120, { "trail-opacity": "0.002" });
        expect(fast).toBeLessThan(0.5 * slow);
    });

    it("looks the same at any frame rate", async () => {
        const at60 = await lightAfter(120);
        const at120 = await lightAfter(240, {}, 1 / 120);
        // Not exactly: every step blurs the smoke a little.
        expect(at120).toBeGreaterThan(0.8 * at60);
        expect(at120).toBeLessThan(1.2 * at60);
    });

    it("plays at its speed", async () => {
        const oneSecondAtDouble = await lightAfter(60, { speed: "2" });
        const twoSeconds = await lightAfter(120, { speed: "1" });
        expect(oneSecondAtDouble).toBeGreaterThan(0.8 * twoSeconds);
        expect(oneSecondAtDouble).toBeLessThan(1.2 * twoSeconds);
    });

    it("softens its light into the pixels around it", async () => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "bg-colors": "#000",
            "ring-colors": "#ffffff",
            "ring-wobble": "0",
            // Only the light of the last frame, without any smoke.
            "trail-opacity": "1",
        });
        frame(el, 1 / 15);

        // Pixel 190 lies just outside the ring's radius of 40 px, where the
        // ring itself gives off no light; pixel 189 lies just inside.
        expect(light(el, 189, 100)[0]).toBeGreaterThan(0);
        expect(light(el, 190, 100)[0]).toBeGreaterThan(0);
        expect(light(el, 192, 100)[0]).toBe(0);
    });

    it("swells its ring into waves", async () => {
        /** The spread of the ring's light around a circle near its edge. */
        async function unevenness(ringWobble: string): Promise<number> {
            const el = await mount<BbSmokeRing>("bb-smoke-ring", {
                "bg-colors": "#000",
                "ring-colors": "#ffffff",
                "ring-wobble": ringWobble,
                // Only the light of the last frame, without any smoke.
                "trail-opacity": "1",
            });
            for (let i = 0; i < 60; i++) frame(el);
            const around = Array.from({ length: 28 }, (_, k) => {
                const angle = (k / 28) * 2 * Math.PI;
                const x = Math.round(150 + 37 * Math.cos(angle));
                const y = Math.round(100 + 37 * Math.sin(angle));
                return light(el, x, y)[0];
            });
            return Math.max(...around) - Math.min(...around);
        }

        expect(await unevenness("0.1")).toBeGreaterThan(
            2 * (await unevenness("0")),
        );
    });

    it("shows no ring at size 0, and the ring again at a size", async () => {
        // An odd size puts a pixel right in the middle of the ring.
        const el = await mount<BbSmokeRing>(
            "bb-smoke-ring",
            { "ring-colors": "#ff0000", "bg-colors": "#000", "ring-size": "0" },
            { width: 301, height: 201 },
        );
        for (let i = 0; i < 60; i++) frame(el);
        expect(drewSomething(el)).toBe(false);

        el.ringSize = 0.2;
        for (let i = 0; i < 10; i++) frame(el);
        expect(light(el, RING_X, 100)[0]).toBeGreaterThan(50);
    });

    it("starts over in the middle of its new size", async () => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "bg-colors": "#000",
            "ring-colors": "#ffffff",
        });
        for (let i = 0; i < 10; i++) frame(el);

        el.style.width = "600px";
        window.dispatchEvent(new Event("resize"));
        await new Promise((resolve) => setTimeout(resolve, 150));
        for (let i = 0; i < 10; i++) frame(el);
        expect(light(el, 300 + 37, 100)[0]).toBeGreaterThan(50);
    });

    it.each([0, -1])("stands still at speed %d", async (speed) => {
        const el = await mount<BbSmokeRing>("bb-smoke-ring", {
            "bg-colors": "#000",
        });
        for (let i = 0; i < 30; i++) frame(el);
        el.speed = speed;
        const before = allLight(el);

        for (let i = 0; i < 30; i++) frame(el);
        expect(before).toBeGreaterThan(0);
        expect(allLight(el)).toBe(before);
    });

    it.each([
        ["2", "1"],
        ["-1", "0"],
    ])("treats a trail opacity of %s as %s", async (outside, inside) => {
        expect(await lightAfter(60, { "trail-opacity": outside })).toBe(
            await lightAfter(60, { "trail-opacity": inside }),
        );
    });

    it("moves on by no more than a moment after a long pause", async () => {
        async function smoke(pause: number): Promise<number> {
            const el = await mount<BbSmokeRing>("bb-smoke-ring", {
                "bg-colors": "#000",
            });
            for (let i = 0; i < 30; i++) frame(el);
            frame(el, pause);
            return allLight(el);
        }

        expect(await smoke(0.5)).toBe(await smoke(1));
    });
});

describe("bb-silk-waves", () => {
    /** The whole canvas as red, green and blue channels. */
    function data(el: BbSilkWaves): number[] {
        const { width, height } = el.canvas;
        return Array.from(el.ctx.getImageData(0, 0, width, height).data);
    }

    /** How much the two canvases differ, at most. */
    function maxDiff(one: number[], other: number[]): number {
        return one.reduce(
            (diff, value, i) => Math.max(diff, Math.abs(value - other[i])),
            0,
        );
    }

    /** The topmost row whose pixel is more blue than red: the silk's crest. */
    function topSeaY(el: BbSilkWaves): number {
        const { width, height } = el.canvas;
        const { data: pixels } = el.ctx.getImageData(0, 0, width, height);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * 4;
                if (pixels[i + 2] > pixels[i]) return y;
            }
        }
        return height;
    }

    /** Every color the bottom half shows. */
    function colors(el: BbSilkWaves): Set<number> {
        const { width, height } = el.canvas;
        const { data: pixels } = el.ctx.getImageData(0, 0, width, height);
        const seen = new Set<number>();
        for (let y = height / 2; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * 4;
                seen.add(
                    pixels[i] * 2 ** 16 +
                        pixels[i + 1] * 2 ** 8 +
                        pixels[i + 2],
                );
            }
        }
        return seen;
    }

    async function sea(
        attributes: Record<string, string> = {},
        frames: number = 1,
        deltaTime: number = 1 / 60,
    ): Promise<BbSilkWaves> {
        const el = await mount<BbSilkWaves>("bb-silk-waves", attributes);
        for (let i = 0; i < frames; i++) frame(el, deltaTime);
        return el;
    }

    it("draws its silk in shades of its color", async () => {
        const el = await sea({ "silk-color": "#ff0000", "bg-colors": "#000" });
        const seen = colors(el);
        expect(seen.size).toBeGreaterThan(5);
        for (const color of seen) {
            const [red, green, blue] = [
                Math.floor(color / 2 ** 16),
                Math.floor(color / 2 ** 8) % 2 ** 8,
                color % 2 ** 8,
            ];
            expect(red).toBeGreaterThan(green);
            expect(green).toBe(blue);
        }
        expect(drewSomething(el)).toBe(true);
    });

    it("shines in its default color without a silk-color", async () => {
        const el = await sea({ "silk-color": "", "bg-colors": "#000" });
        const dpr = el.canvas.width / el.width;
        const { data: pixel } = el.ctx.getImageData(150 * dpr, 190 * dpr, 1, 1);
        expect(pixel[2]).toBeGreaterThan(pixel[1]);
        expect(pixel[1]).toBeGreaterThan(pixel[0]);
        expect(drewSomething(el)).toBe(true);
    });

    it("fades into its background at the horizon", async () => {
        const el = await sea({ "bg-colors": "#ff0000" });
        const dpr = el.canvas.width / el.width;
        const at = (x: number, y: number): number[] =>
            Array.from(el.ctx.getImageData(x * dpr, y * dpr, 1, 1).data).slice(
                0,
                3,
            );
        expect(at(150, 2)).toEqual([255, 0, 0]);
        expect(at(150, 190)[2]).toBeGreaterThan(100);
    });

    it("rises higher with a bigger swell", async () => {
        const topSeaYAt = async (swell: string): Promise<number> =>
            topSeaY(
                await sea({
                    "silk-color": "#0000ff",
                    "bg-colors": "#ff0000",
                    swell,
                }),
            );
        expect(await topSeaYAt("0.6")).toBeLessThan(
            (await topSeaYAt("0.02")) - 10,
        );
    });

    it("lies larger the nearer it reaches", async () => {
        const topSeaYAt = async (reach: string): Promise<number> =>
            topSeaY(
                await sea({
                    "silk-color": "#0000ff",
                    "bg-colors": "#ff0000",
                    reach,
                }),
            );
        expect(await topSeaYAt("0.15")).toBeLessThan(
            (await topSeaYAt("4")) - 10,
        );
    });

    it("shines brighter at a higher sheen", async () => {
        const spread = (el: BbSilkWaves): number => {
            let diff = 0;
            const seen = colors(el);
            for (const a of seen) {
                for (const b of seen) {
                    const [ra, ga, ba] = [
                        Math.floor(a / 2 ** 16),
                        Math.floor(a / 2 ** 8) % 2 ** 8,
                        a % 2 ** 8,
                    ];
                    const [rb, gb, bb] = [
                        Math.floor(b / 2 ** 16),
                        Math.floor(b / 2 ** 8) % 2 ** 8,
                        b % 2 ** 8,
                    ];
                    diff = Math.max(
                        diff,
                        Math.abs(ra - rb),
                        Math.abs(ga - gb),
                        Math.abs(ba - bb),
                    );
                }
            }
            return diff;
        };
        // A matte silk keeps its color's own lightness everywhere, give or
        // take the canvas's gradient dithering.
        expect(spread(await sea({ sheen: "0" }))).toBeLessThanOrEqual(6);
        expect(spread(await sea({ sheen: "0.73" }))).toBeGreaterThan(20);
        // A sheen of 1 caps its crest lightness at 95%.
        expect(
            spread(await sea({ "silk-color": "#ffb36b", sheen: "1" })),
        ).toBeGreaterThan(20);
    });

    it("plays at its speed", async () => {
        const oneSecondAtDouble = data(await sea({ speed: "2" }, 60));
        const twoSeconds = data(await sea({ speed: "1" }, 120));
        expect(maxDiff(oneSecondAtDouble, twoSeconds)).toBeLessThanOrEqual(3);
    });

    it("looks the same at any frame rate", async () => {
        const at60 = data(await sea({}, 60));
        const at120 = data(await sea({}, 120, 1 / 120));
        expect(maxDiff(at60, at120)).toBeLessThanOrEqual(3);
    });

    it.each([0, -1])("stands still at speed %d", async (speed) => {
        const el = await sea({ speed: `${speed}` }, 30);
        const before = data(el);
        expect(before.some((value, i) => i % 4 !== 3 && value > 0)).toBe(true);
        for (let i = 0; i < 30; i++) frame(el);
        expect(data(el)).toEqual(before);
    });

    it("stands still at a speed it cannot read", async () => {
        expect(data(await sea({ speed: "abc" }))).toEqual(
            data(await sea({ speed: "abc" }, 30)),
        );
    });

    it("treats a swell it cannot read as none", async () => {
        expect(data(await sea({ swell: "abc" }))).toEqual(
            data(await sea({ swell: "0" })),
        );
    });

    it("treats a sheen it cannot read as none", async () => {
        expect(data(await sea({ sheen: "abc" }))).toEqual(
            data(await sea({ sheen: "0" })),
        );
    });

    it.each(["abc", "0"])(
        "reaches as far as its default at %s",
        async (reach) => {
            expect(data(await sea({ reach }))).toEqual(
                data(await sea({ reach: "0.65" })),
            );
        },
    );

    it("draws once it gets a size, after starting hidden at 0x0", async () => {
        const el = await mount<BbSilkWaves>(
            "bb-silk-waves",
            { "bg-colors": "#000" },
            { width: 0, height: 0 },
        );
        await nextFrame();

        el.style.width = "300px";
        el.style.height = "200px";
        window.dispatchEvent(new Event("resize"));
        await new Promise((resolve) => setTimeout(resolve, 150));
        // The element's own animation loop, not a frame run by hand.
        await nextFrame();
        expect(drewSomething(el)).toBe(true);
    });
});

describe("bb-star-trail", () => {
    it("orbits up to the canvas width when particle-radius-max is 0", async () => {
        vi.spyOn(Math, "random").mockReturnValue(0.999999);
        const el = await mount<BbStarTrail>("bb-star-trail", {
            "particle-amount": "1",
            "particle-radius-max": "0",
        });

        expect(el.particleRadiusMax).toBe(300);
    });
});
