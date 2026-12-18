import { defineConfig, loadEnv } from "vite";
import { groqRoute } from "./server/groq";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const key =
    command === "serve" && mode === "development" && env.AI_PROVIDER === "groq"
      ? env.GROQ_API_KEY?.trim()
      : undefined;
  const live =
    command === "serve"
      ? Boolean(key)
      : mode !== "simulation" &&
        (env.VITE_AI_ENABLED === "true" ||
          (env.VERCEL_ENV === "production" && !!env.GROQ_API_KEY));
  return {
    base: "./",
    build: { assetsInlineLimit: 80000 },
    define: { __LIVE__: JSON.stringify(live) },
    plugins: [
      {
        name: "local-score",
        configureServer(server) {
          if (key)
            server.middlewares.use(
              "/api/groq",
              groqRoute(key, env.GROQ_MODEL || undefined),
            );
        },
      },
    ],
  };
});
