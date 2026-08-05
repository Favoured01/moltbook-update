import nextConfig from "eslint-config-next";

const eslintConfig = [
  ...nextConfig,
  {
    ignores: ["src/generated/**"],
  },
  {
    rules: {
      // This app uses plain useEffect + fetch for data loading (no react-query/swr);
      // that pattern's setState-in-effect is intentional, not an anti-pattern here.
      "react-hooks/set-state-in-effect": "off",
    },
  },
];

export default eslintConfig;
