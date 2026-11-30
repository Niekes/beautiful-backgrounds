import { describe, expect, it, vi } from "vite-plus/test";
import Symbol from "../src/Symbol";

describe("Symbol", () => {
    it("falls by its speed", () => {
        const symbol = new Symbol(2, 0);
        symbol.update(1000, 0.5, 10, 0.5, 30);

        expect(symbol.position(10, 30)).toEqual({ x: 20, y: 145 });
    });

    it("restarts at the top once below the canvas, at random", () => {
        const symbol = new Symbol(0, 200);
        const positions: { x: number; y: number }[] = [];

        vi.spyOn(Math, "random").mockReturnValueOnce(0.1);
        symbol.update(100, 0.5, 1, 1, 30);
        positions.push(symbol.position(1, 30));

        vi.spyOn(Math, "random").mockReturnValueOnce(0.9);
        symbol.update(100, 0.5, 1, 1, 30);
        positions.push(symbol.position(1, 30));

        expect(positions).toEqual([
            { x: 0, y: 229.5 },
            { x: 0, y: -0.5 },
        ]);
    });
});
