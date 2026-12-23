// The two documents share one origin in the launcher, browser and WebView.
const key = 'relay.chapterOne.complete';

export function chapterTwoOpen() {
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      if (window[store].getItem(key) === '1') return true;
    } catch {}
  }
  return false;
}

export function completeChapterOne() {
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      window[store].setItem(key, '1');
      if (window[store].getItem(key) === '1') return store;
    } catch {}
  }
  return null;
}
