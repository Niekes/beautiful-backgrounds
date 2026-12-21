import type { StorybookConfig } from "@storybook/web-components-vite";

const config: StorybookConfig = {
    stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
    addons: ["@storybook/addon-docs"],
    framework: "@storybook/web-components-vite",
    // Umami in the manager only: the preview iframe would count each visit twice.
    managerHead: (head) => `${head}
<script defer src="https://umami.niekes.com/script.js" data-website-id="a7f4cc2c-487e-48a2-89d9-9df546453c23" data-domains="bb.niekes.com"></script>`,
};
export default config;
