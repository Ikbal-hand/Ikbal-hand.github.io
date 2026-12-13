import Markdoc from '@markdoc/markdoc';

export async function renderMarkdocContent(
  contentLoader: () => Promise<{ node: Parameters<typeof Markdoc.transform>[0] }>
): Promise<string> {
  const { node } = await contentLoader();
  const transformed = Markdoc.transform(node);
  return Markdoc.renderers.html(transformed);
}
