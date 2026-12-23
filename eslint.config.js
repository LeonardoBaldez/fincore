import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  { ignores: ["dist", "coverage", "src/generated"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["public/**/*.js"],
    languageOptions: {
      globals: Object.fromEntries(
        [
          "clearTimeout",
          "document",
          "fetch",
          "FormData",
          "location",
          "setTimeout",
          "window",
          "URLSearchParams",
        ].map((name) => [name, "readonly"]),
      ),
    },
  },
  prettier,
);
