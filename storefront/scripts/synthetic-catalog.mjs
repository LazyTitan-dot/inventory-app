// Install after the fixture's request guard. The catalog document includes the
// live server snapshot, which would bypass the test's intercepted product feed.
// Serve the unseeded entry document at the requested catalog URL instead, so
// filters, history and reloads still use the original location.
export function useSyntheticCatalog(target, origin) {
  return target.route(url => url.origin === origin && url.pathname === '/catalogo', async route => {
    const request = route.request();
    if (request.method() !== 'GET' || request.resourceType() !== 'document') return route.fallback();
    const response = await route.fetch({ url: origin + '/', maxRedirects: 0 });
    if (!response.ok()) throw Error('Unable to load the local fixture entry document');
    await route.fulfill({ response });
  });
}
