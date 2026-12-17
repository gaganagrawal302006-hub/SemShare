import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => {
  const isCloudflareBuild = mode === "cloudflare";

  return {
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [
      ...(isCloudflareBuild ? [cloudflare({ viteEnvironment: { name: "ssr" } })] : []),
      tailwindcss(),
      tanstackStart({
        server: {
          entry: "server",
        },
      }),
      ...(!isCloudflareBuild ? [nitro()] : []),
      viteReact(),
    ],
  };
});
