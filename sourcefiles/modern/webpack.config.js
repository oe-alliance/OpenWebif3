const path = require('path');
const TerserPlugin = require('terser-webpack-plugin');

const paths = {
  public: '/modern/js/',
  plugin: '../../plugin/',
};

const config = {
  entry: {
    owif: './entry-app',
    admin: './admin-app',
    responsive: './responsive-app',
    autotimers: './autotimers-app',
    bouqueteditor: './bqe-app',
    epgr: './epgr-app',
  },
  output: {
    path: path.resolve(__dirname, `${paths['plugin']}public${paths['public']}`),
    publicPath: paths['public'],
    filename: '[name]-app.js',
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.m?js$/,
        use: 'babel-loader',
        exclude: [
          /[\\/]node_modules[\\/]/,
        ],
      },
    ],
  },
  optimization: {
    emitOnErrors: true,
    // required: multiple entries load together on one page (main.tmpl loads owif+admin+
    // responsive), each with a webpack-compiled ES module graph (unlike old modern, where
    // admin.js/responsive.js were untouched pass-through assets, never sharing a runtime).
    // Without a single shared runtime, each entry's separate module registry races over the
    // same vendors-app.js chunk and top-level code silently fails to finish executing.
    runtimeChunk: 'single',
    // ascii_only is required: without it, Terser's production output rewrites literal
    // \uXXXX unicode escapes (e.g. tom-select's @orchidjs/unicode-variants accent-folding
    // regex, source: '[̀-ͯ...]') into raw multi-byte characters - verified this
    // corrupts the character class ordering, producing "Invalid regular expression: Range
    // out of order in character class" at runtime (only in the minified build, not in dev
    // mode). Forcing ascii_only keeps everything as plain-ASCII escape sequences.
    minimizer: [
      new TerserPlugin({
        terserOptions: {
          output: { ascii_only: true },
        },
      }),
    ],
    splitChunks: {
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all',
        },
      },
    },
  },
};

module.exports = (env, argv) => {
  if (argv.mode === 'development') {
    config.output.filename = '[name]-app.js';
    config.output.clean = false;
  }

  return config;
};
