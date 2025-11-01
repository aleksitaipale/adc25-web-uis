import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';

export default {
  input: 'index.js',
  output: {
    file: 'dist/index.js',
    format: 'esm',      // can be cjs, esm, or iife
  },
  plugins: [resolve(), commonjs()],
};