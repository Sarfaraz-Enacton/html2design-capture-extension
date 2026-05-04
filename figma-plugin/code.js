figma.showUI(__html__, {
  width: 380,
  height: 440,
  title: 'Web to Figma Importer',
  themeColors: true
});

figma.ui.onmessage = async (message) => {
  if (!message || typeof message !== 'object') {
    return;
  }

  if (message.type === 'import-svg') {
    try {
      if (!message.svg || typeof message.svg !== 'string') {
        throw new Error('No SVG payload received from the plugin UI.');
      }

      const importedNode = figma.createNodeFromSvg(message.svg);
      importedNode.name = message.name || 'Web Capture';

      figma.currentPage.appendChild(importedNode);
      figma.currentPage.selection = [importedNode];
      figma.viewport.scrollAndZoomIntoView([importedNode]);
      figma.notify('Imported capture from clipboard.');
    } catch (error) {
      figma.notify(error instanceof Error ? error.message : 'Import failed', { error: true });
    }

    return;
  }

  if (message.type === 'close') {
    figma.closePlugin();
  }
};
