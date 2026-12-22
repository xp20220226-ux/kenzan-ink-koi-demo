import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "include-licenses",
      generateBundle() {
        const read = (path) =>
          readFileSync(new URL(path, import.meta.url), "utf8");
        const pads = read("./src/pads.js").split("/*")[1].split("*/")[0];
        this.emitFile({
          type: "asset",
          fileName: "licenses.txt",
          source: [
            read("./LICENSE"),
            pads,
            read("./node_modules/three/LICENSE"),
          ].join("\n\n"),
        });
      },
    },
  ],
});
