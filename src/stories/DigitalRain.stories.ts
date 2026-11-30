import { html } from "lit";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import "../components/digitalRain";

const meta: Meta = {
    title: "Backgrounds/Digital Rain",
    component: "bb-digital-rain",
    render: (args) => {
        return html`
            <bb-digital-rain
                speed=${args.speed}
                characters=${args.characters}
                icons=${args.icons}
                randomness=${args.randomness}
                font-size=${args.fontSize}
                font-color-hue-start=${args.fontColorHueStart}
                font-color-hue-end=${args.fontColorHueEnd}
                font-color-saturation-start=${args.fontColorSaturationStart}
                font-color-saturation-end=${args.fontColorSaturationEnd}
                font-color-lightness-start=${args.fontColorLightnessStart}
                font-color-lightness-end=${args.fontColorLightnessEnd}
                bg-colors=${args.bgColors}
                bg-angle=${args.bgAngle}
                trail-opacity=${args.trailOpacity}
                clean-trail=${args.cleanTrail}
                font-colors=${args.fontColors}
                style="width: 100%; height: 500px; border-radius: 15px"
            ></bb-digital-rain>
        `;
    },
    argTypes: {
        speed: { control: { type: "range", min: 0, max: 10, step: 0.1 } },
        randomness: { control: { type: "range", min: 0, max: 1, step: 0.005 } },
        fontSize: { control: { type: "range", min: 8, max: 72 } },
        fontColorHueStart: { control: { type: "range", min: 0, max: 360 } },
        fontColorHueEnd: { control: { type: "range", min: 0, max: 360 } },
        fontColorSaturationStart: {
            control: { type: "range", min: 0, max: 100 },
        },
        fontColorSaturationEnd: {
            control: { type: "range", min: 0, max: 100 },
        },
        fontColorLightnessStart: {
            control: { type: "range", min: 0, max: 100 },
        },
        fontColorLightnessEnd: { control: { type: "range", min: 0, max: 100 } },
        trailOpacity: {
            control: { type: "range", min: 0.001, max: 1, step: 0.001 },
        },
        cleanTrail: { control: "boolean" },
        fontColors: { control: "text" },
        bgColors: { control: "text" },
        bgAngle: { control: { type: "range", min: 0, max: 360, step: 1 } },
        icons: { control: "text" },
    },
    args: {
        bgColors: "#000, #000",
        bgAngle: 0,
        characters:
            'ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ13579ｦｲｸｺｿﾁﾄﾉﾌﾔﾖﾙﾚﾛﾝZ:."¦=*+-<>|ﾘçδ╘',
        icons: "",
        randomness: 0.975,
        fontSize: 24,
        fontColorHueStart: 100,
        fontColorHueEnd: 140,
        fontColorSaturationStart: 90,
        fontColorSaturationEnd: 100,
        fontColorLightnessStart: 50,
        fontColorLightnessEnd: 50,
        speed: 10,
        trailOpacity: 0.1,
        cleanTrail: true,
        fontColors: "",
    },
};

export default meta;
type Story = StoryObj;

export const ClassicMatrixRain: Story = {
    args: {
        characters: "ｱｲｳｴｵｶｷｸｹｺ",
        fontColorHueStart: 120,
        fontColorHueEnd: 140,
        fontColorSaturationStart: 80,
        fontColorSaturationEnd: 100,
        fontColorLightnessStart: 40,
        fontColorLightnessEnd: 60,
        bgColors: "#000, #005c00",
        bgAngle: 90,
        speed: 8,
        fontSize: 20,
        randomness: 0.95,
        trailOpacity: 0.08,
    },
};

export const IconRain: Story = {
    args: {
        icons: "cloud-rain, droplet, zap",
        characters: "01",
        fontColorHueStart: 190,
        fontColorHueEnd: 220,
        bgColors: "#020617, #0b1a3a",
    },
};

export const CyberpunkPink: Story = {
    args: {
        characters: "ΨΦΧΩΣΠΛΔΓΒΑ01100110ЯΞ",
        fontColorHueStart: 300,
        fontColorHueEnd: 340,
        bgColors: "#570044, #570099",
    },
};

export const PurpleRain: Story = {
    args: {
        bgColors: "#000000, #000000",
        characters: "|",
        randomness: 0.98,
        fontSize: 12,
        fontColorHueStart: 261,
        fontColorHueEnd: 289,
        fontColorSaturationStart: 87,
        speed: 5.4,
        fontColorLightnessStart: 43,
        fontColorLightnessEnd: 55,
    },
};

export const NeonBlue: Story = {
    args: {
        characters: "ABCDEF0123456789",
        fontColorHueStart: 180,
        fontColorHueEnd: 210,
        fontColorSaturationStart: 90,
        fontColorSaturationEnd: 100,
        fontColorLightnessStart: 60,
        fontColorLightnessEnd: 70,
        bgColors: "#001122, #001122",
        speed: 6,
        fontSize: 18,
        randomness: 0.9,
        trailOpacity: 0.12,
    },
};

export const OrangeFire: Story = {
    args: {
        characters: "▲◆●★",
        fontColorHueStart: 30,
        fontColorHueEnd: 45,
        fontColorSaturationStart: 80,
        fontColorSaturationEnd: 100,
        fontColorLightnessStart: 50,
        fontColorLightnessEnd: 60,
        bgColors: "#220000, #220000",
        speed: 7,
        fontSize: 22,
        randomness: 0.92,
        trailOpacity: 0.15,
    },
};

export const GhostWhite: Story = {
    args: {
        characters: "░▒▓■□▲▼",
        fontColorHueStart: 0,
        fontColorHueEnd: 0,
        fontColorSaturationStart: 0,
        fontColorSaturationEnd: 0,
        fontColorLightnessStart: 80,
        fontColorLightnessEnd: 100,
        bgColors: "#111111, #111111",
        speed: 4,
        fontSize: 16,
        randomness: 0.98,
        trailOpacity: 0.05,
    },
};

export const RainbowChaos: Story = {
    args: {
        characters: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
        fontColorHueStart: 0,
        fontColorHueEnd: 360,
        fontColorSaturationStart: 70,
        fontColorSaturationEnd: 100,
        fontColorLightnessStart: 50,
        fontColorLightnessEnd: 50,
        bgColors: "#000000, #000000",
        speed: 9,
        fontSize: 14,
        randomness: 0.99,
        trailOpacity: 0.09,
    },
};

export const MatrixRed: Story = {
    args: {
        fontColors: "#ff0000, #aa0000, #550000",
        bgColors: "#110000, #110000",
        fontSize: 18,
        speed: 12,
    },
};

export const Binary: Story = {
    args: {
        characters: "01",
        fontSize: 12,
        speed: 3,
        fontColors: "#9fd8ff",
        bgColors: "#000",
    },
};

export const Astrolabe: Story = {
    args: {
        characters: "☉☽☿♀♁♂♃♄★✦",
        fontSize: 40,
        speed: 2,
        cleanTrail: false,
        fontColors: "#e8c46a, #fff1c2",
        bgColors: "#020617, #0b1a3a",
    },
};
