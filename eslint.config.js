import js from "@eslint/js";
import tseslint from "typescript-eslint";
export default [
    { ignores: ["**/dist/**", "**/coverage/**", "**/node_modules/**"] },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ["**/*.js", "**/*.mjs", "**/*.jsx"],
        languageOptions: {
            parserOptions: { ecmaFeatures: { jsx: true } },
            globals: Object.fromEntries(["process", "console", "Buffer", "URL", "AbortSignal", "TextDecoder", "fetch"].map(name => [name, "readonly"])),
        },
    },
];
