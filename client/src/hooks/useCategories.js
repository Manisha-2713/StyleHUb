import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

// Shared across components so the list is fetched once per page load
let cache = null;
let inflight = null;

export function invalidateCategories() {
  cache = null;
  inflight = null;
}

function load() {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = api('/categories')
      .then((d) => { cache = d.categories; return cache; })
      .finally(() => { inflight = null; });
  }
  return inflight;
}

/** Categories from the database, in the admin's sort order. */
export default function useCategories() {
  const [categories, setCategories] = useState(cache || []);
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    invalidateCategories();
    return load().then(setCategories).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    let alive = true;
    load().then((c) => { if (alive) setCategories(c); }).catch((e) => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, []);

  return { categories, error, refresh };
}
