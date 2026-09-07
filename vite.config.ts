import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";

export default defineConfig({
  base: "/DigitalImageProcessing.md/",
  plugins: [solid({ start: true, ssr: true })],
});
