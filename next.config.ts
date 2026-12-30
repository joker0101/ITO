import type { NextConfig } from "next";

// SEVER_PACKAGE=1 включает только скрипт сборки архива для ПК (scripts/package-local.sh).
const packaging = process.env.SEVER_PACKAGE === "1";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  images: { unoptimized: true },
  ...(packaging
    ? {
        output: "standalone",
        outputFileTracingRoot: process.cwd(),
        outputFileTracingIncludes: {
          "/*": ["./node_modules/@electric-sql/pglite/dist/**/*.{js,cjs,wasm,data}", "./drizzle/**/*"],
        },
        outputFileTracingExcludes: {
          "/*": ["./node_modules/sharp/**", "./node_modules/@img/**", "./node_modules/typescript/**", "./public/downloads/**", "./data/**", "./local/**", "./scripts/**"],
        },
      }
    : {}),
};

export default nextConfig;
