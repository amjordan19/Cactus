export const toHash = (h: string) => {
  if (h === '/' || h === '/individual') return '#individual';
  if (h === '/settings') return '#prefs';
  if (h === '/proposals/new') return '#proposal-new';
  if (h.startsWith('/stocks/')) return '#stock-' + h.slice(8);
  if (h.startsWith('/news/')) return '#news-' + h.slice(6);
  if (h.startsWith('/search/')) return '#sector-' + h.slice(8);
  if (h.startsWith('/messages/')) return '#msg-' + h.slice(10);
  if (/^\/clubs\/[^/]+\/propose$/.test(h)) return '#propose-' + h.slice(7, -8);
  if (/^\/clubs\/[^/]+\/settings$/.test(h)) return '#clubset-' + h.slice(7, -9);
  if (h.startsWith('/settings/')) return '#prefs-' + h.slice(10);
  if (h.startsWith('/clubs/')) return '#club-' + h.slice(7);
  return '#' + h.slice(1);
};
