(function (root) {
  'use strict';
  if (root.location?.origin !== 'https://kurtmeehanpro.github.io' ||
      !['/survive-titanic/', '/survive-titanic/index.html'].includes(root.location.pathname)) return;

  const endpoint = 'https://km-analytics.kurt-meehan-pro.workers.dev/project-event';
  let predictionSent = false;
  function send(event) {
    try {
      Promise.resolve(root.fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ project: 'survive-titanic', page: 'home', event }),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        keepalive: true
      })).catch(() => {});
    } catch (_) {
      // Analytics must never interrupt the demo.
    }
  }
  root.TitanicAnalytics = Object.freeze({
    predictionUsed() {
      if (predictionSent) return;
      predictionSent = true;
      send('prediction');
    }
  });
  send('page_view');
})(globalThis);
