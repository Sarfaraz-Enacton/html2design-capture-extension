const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = {
  entry: {
    background: './src/background/background.ts',
    content: './src/content/content.ts',
    popup: './src/ui/popup.ts',
    options: './src/ui/options.ts',
    offscreen: './src/offscreen/offscreen.ts'
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: true,
    publicPath: '/',
    // Disable code splitting for browser extensions
    chunkFilename: '[name].js'
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: 'ts-loader',
        exclude: /node_modules/
      }
    ]
  },
  resolve: {
    extensions: ['.ts', '.js']
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        { from: 'manifest.json', to: 'manifest.json' },
        { from: 'src/ui/*.html', to: '[name][ext]' },
        { from: 'src/ui/*.css', to: '[name][ext]' },
        { from: 'src/offscreen/offscreen.html', to: 'offscreen.html' },
        { 
          from: 'icons', 
          to: 'icons',
          noErrorOnMissing: true 
        }
      ]
    })
  ],
  optimization: {
    minimize: false, // Keep readable for debugging
    // Disable code splitting for browser extensions
    splitChunks: false,
    runtimeChunk: false
  }
};
