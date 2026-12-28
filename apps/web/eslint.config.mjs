import coreWebVitals from 'eslint-config-next/core-web-vitals';

// eslint-config-next v16 ships a native flat config — no FlatCompat conversion needed.
const eslintConfig = [
  ...coreWebVitals,
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'],
  },
];

export default eslintConfig;
