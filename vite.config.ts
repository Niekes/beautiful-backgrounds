import { readdirSync, readFileSync } from "node:fs";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "vite-plus/test/browser-playwright";
import { defineConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";
import type { PackUserConfig } from "vite-plus/pack";

// The canvas, custom elements and layout need a real browser, so every test
// project runs in a headless Chromium. Vitest names the instances in place,
// so each project gets its own copy.
function browser() {
    return {
        enabled: true,
        headless: true,
        provider: playwright({}),
        instances: [{ browser: "chromium" as const }],
    };
}

// The whole package keeps its old file names; every other entry and its
// types are named after the entry.
function entryFileName(chunk: { name?: string }, format: string): string {
    if (chunk.name === "index") return format === "umd" ? "bb.js" : "bb.es.js";
    return chunk.name?.endsWith(".d") ? "[name].ts" : "[name].js";
}

// Every background on its own, named after its tag without "bb-", so an app
// can import only the ones it uses: beautiful-backgrounds/light-shafts.
const components = `${import.meta.dirname}/src/components`;
const backgrounds = Object.fromEntries(
    readdirSync(components)
        .filter((file) => file.endsWith(".ts"))
        .flatMap((file) => {
            const tag = readFileSync(`${components}/${file}`, "utf8").match(
                /@customElement\("bb-([^"]+)"\)/,
            );
            return tag
                ? [[`backgrounds/${tag[1]}`, `src/components/${file}`]]
                : [];
        }),
);

// Shared by both builds below.
const library = {
    outDir: "build",
    sourcemap: true,
    minify: true,
    platform: "browser",
    // Lit is bundled into both builds, so a <script> tag or a plain CDN
    // import works without an import map. The types still import it.
    deps: {
        alwaysBundle: [/^lit(-html|-element)?(\/|$)/, /^@lit\//],
        onlyBundle: false,
        dts: { alwaysBundle: [] },
    },
    outputOptions: (options, format) => {
        options.entryFileNames = (chunk) =>
            entryFileName(chunk, String(format));
        return options;
    },
} satisfies PackUserConfig;

const config: UserConfig = {
    fmt: {
        tabWidth: 4,
        printWidth: 80,
        trailingComma: "all",
        ignorePatterns: [
            "build/**",
            "coverage/**",
            "storybook-static/**",
            // Written by `npm run badges` in CI.
            ".github/badges/**",
        ],
    },
    lint: {
        ignorePatterns: ["build/**", "coverage/**", "storybook-static/**"],
        jsPlugins: [
            { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
        ],
        rules: { "vite-plus/prefer-vite-plus-imports": "error" },
        options: { typeAware: true, typeCheck: true },
    },

    // Library build configuration (tsdown via `vp pack`). ESM splits into
    // shared chunks, so each background can be imported on its own; UMD
    // cannot split, so it stays one file for a <script> tag.
    pack: [
        {
            ...library,
            entry: { index: "index.ts", ...backgrounds },
            format: "esm",
            dts: { generator: "oxc" },
        },
        { ...library, entry: ["index.ts"], format: "umd", globalName: "bb" },
    ],

    // Pre-bundle Lit up front, so the first test run does not reload.
    optimizeDeps: { include: ["lit", "lit/decorators.js"] },

    // Test configuration
    test: {
        // The CI runners draw on the canvas about 15 times slower than a
        // laptop, so a test that runs a few hundred frames needs longer there.
        testTimeout: 60_000,
        coverage: {
            provider: "v8",
            // json-summary feeds the coverage badge, json feeds fallow.
            reporter: ["text", "html", "json-summary", "json"],
            include: ["src/**/*.ts", "index.ts"],
            exclude: ["src/stories/**", "**/*.d.ts"],
            thresholds: {
                statements: 100,
                branches: 100,
                functions: 100,
                lines: 100,
            },
        },
        projects: [
            {
                extends: true,
                test: {
                    name: "unit",
                    include: ["tests/**/*.test.ts"],
                    browser: browser(),
                },
            },
            {
                extends: true,
                // Runs every story as a smoke test.
                plugins: [
                    storybookTest({
                        configDir: `${import.meta.dirname}/.storybook`,
                    }),
                ],
                test: {
                    name: "storybook",
                    browser: browser(),
                    setupFiles: [".storybook/vitest.setup.ts"],
                },
            },
        ],
    },
};

export default defineConfig(config) as UserConfig;
