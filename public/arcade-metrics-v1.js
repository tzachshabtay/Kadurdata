// Project Arcade's first-party, tab-scoped audience measurements.
(() => {
  'use strict';
  const script = document.currentScript;
  const site = script?.dataset.site;
  if (!site || window.__arcadeMetricsLoaded || !window.crypto?.randomUUID ||
      navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  if (!['tzachshabtay.github.io', script.dataset.host].includes(location.hostname)) return;
  window.__arcadeMetricsLoaded = true;
  const endpoint = 'https://tzach-project-index.tshabtay.chatgpt.site/api/analytics/collect';
  const key = 'project-arcade/session/' + site;
  const idleWindow = 30 * 60 * 1000;
  let memory;
  let previousRoute;

  function sourceGroup() {
    if (!document.referrer) return 'Direct / unknown';
    let host;
    try { host = new URL(document.referrer).hostname; } catch { return 'Direct / unknown'; }
    if (host === 'tzach-project-index.tshabtay.chatgpt.site') return 'Showcase';
    if (host === location.hostname) return 'Direct / unknown';
    if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|search\.brave\.com)$/.test(host)) return 'Search';
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return 'YouTube';
    if (/(^|\.)github\.com$/.test(host)) return 'GitHub';
    if (/(^|\.)(reddit\.com|facebook\.com|instagram\.com|x\.com|t\.co|linkedin\.com|bsky\.app)$/.test(host)) return 'Social';
    return 'Other websites';
  }

  function session() {
    const now = Date.now();
    let current = memory;
    try { current = JSON.parse(sessionStorage.getItem(key)) || current; } catch {}
    if (!current || typeof current.last !== 'number' || now - current.last >= idleWindow) {
      current = {id:crypto.randomUUID(), source:sourceGroup(), last:now};
    }
    current.last = now;
    memory = current;
    try { sessionStorage.setItem(key, JSON.stringify(current)); } catch {}
    return current;
  }

  function send(type, subject, label) {
    const visit = session();
    const screen = innerWidth < 700 ? 'Small' : innerWidth < 1100 ? 'Medium' : 'Large';
    const body = JSON.stringify({type, subject, label, screen, source:visit.source, session:visit.id, event:crypto.randomUUID()});
    // The short allowlisted labels never include URL parameters, room IDs or user input.
    void fetch(endpoint, {method:'POST', body, mode:'cors', credentials:'omit', keepalive:true,
      referrerPolicy:'origin', headers:{'Content-Type':'text/plain;charset=UTF-8'}}).catch(() => {});
  }

  function route() {
    if (site === 'kadurdata' || site === 'kadurdata-insights') {
      const pages = {matches:'Matches', clubs:'Clubs', players:'Players', legionnaires:'Legionnaires', blog:'Articles'};
      const hash = location.hash.slice(1);
      return {key:Object.hasOwn(pages,hash) ? hash : 'overview', label:Object.hasOwn(pages,hash) ? pages[hash] : 'Overview'};
    }
    if (site === 'triviagym') {
      const path = location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '');
      const label = path.includes('/games/') ? 'Games' : path.includes('/categories/') ? 'Categories' : 'Home';
      return {key:path, label};
    }
    return {key:'page', label:script.dataset.page};
  }

  function pageview() {
    if (document.visibilityState === 'hidden' || document.prerendering) return;
    const page = route();
    if (!page.label || page.key === previousRoute) return;
    previousRoute = page.key;
    send('view', site, page.label);
  }
  if (site === 'triviagym' || site === 'kadurdata' || site === 'kadurdata-insights') {
    for (const name of ['pushState','replaceState']) {
      const original = history[name];
      history[name] = function (...args) {
        const result = original.apply(this, args);
        queueMicrotask(pageview);
        return result;
      };
    }
    addEventListener('popstate', pageview);
    addEventListener('hashchange', pageview);
  }
  document.addEventListener('visibilitychange', pageview);
  addEventListener('pageshow', event => { if (event.persisted) previousRoute = undefined; pageview(); });
  if (site === 'showcase') {
    const clicked = event => {
      if (!event.isTrusted || (event.type === 'auxclick' && event.button !== 1)) return;
      const link = event.target instanceof Element && event.target.closest('#collection article a[data-metric-link]');
      if (link) send('click', link.closest('article').id, link.dataset.metricLink);
    };
    document.addEventListener('click', clicked, true);
    document.addEventListener('auxclick', clicked, true);
  }
  pageview();
})();
