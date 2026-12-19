// Run after building the web and server bundles with the intended marketplace config.
// No network requests, external credentials or user data are needed.
process.env.NODE_ENV = 'production';
const assert = require('assert');
const { getExtractors } = require('../server/importer');

for (const route of ['/', '/s', '/s?pub_category=has_any%3Acosmetics', '/login', '/l/new', '/inbox/orders']) {
  const { nodeExtractor, webExtractor } = getExtractors();
  const render = nodeExtractor.requireEntrypoint().default;
  const context = {};
  const { head, body } = render(route, context, {}, {}, webExtractor.collectChunks.bind(webExtractor));
  if (route === '/l/new' || route === '/inbox/orders') {
    assert.ok(context.url && /^\/(signup|login)/.test(context.url), 'Expected sign-in for ' + route);
  } else {
    assert.ok(head && body.length > 0 && !context.url, 'Empty page or unexpected redirect for ' + route);
  }
  console.log('Rendered', route);
}
