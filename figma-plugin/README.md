# Web to Figma Importer Plugin

1. In Figma, go to Plugins > Development > Import plugin from manifest.
2. Select `figma-plugin/manifest.json`.
3. Run the plugin named `Web to Figma Importer`.
4. Capture a page with the browser extension.
5. In the plugin UI, click `Import From Clipboard`.

The plugin imports the clipboard SVG using `figma.createNodeFromSvg(...)`.
