// Its own file, so lucide is not yet loaded in this test's page.
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { BbDigitalRain } from "../index";
import { hasIconGlyph, mount, nextFrame, unmountAll } from "./mount";

afterEach(unmountAll);

describe("lucide", () => {
    it("is only fetched once a background is given icons", async () => {
        // Chrome keeps only 250 resource entries unless told otherwise.
        performance.setResourceTimingBufferSize(10_000);
        const el = await mount<BbDigitalRain>("bb-digital-rain");
        expect(el).toBeInstanceOf(BbDigitalRain);
        await nextFrame();

        const asked = performance.now();
        el.icons = "star";
        await vi.waitFor(() => expect(hasIconGlyph(el)).toBe(true), {
            timeout: 5000,
        });

        const fetched = performance
            .getEntriesByType("resource")
            .filter(({ name }) => /node_modules\/.*lucide/.test(name))
            .map(({ startTime }) => startTime);
        expect(fetched.length).toBeGreaterThan(0);
        expect(Math.min(...fetched)).toBeGreaterThanOrEqual(asked);
    });
});
