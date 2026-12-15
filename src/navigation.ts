import { useEffect, useState } from 'react';

export type RouteName = 'home' | 'activity' | 'transaction' | 'analytics' | 'accounts' | 'account' | 'noura'
  | 'plan' | 'profile' | 'insights' | 'products' | 'product';
type Params = Record<string, string | undefined>;

export function href(view: RouteName, params: Params = {}) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value) query.set(name, value);
  }
  return `#/${view}${query.size ? `?${query}` : ''}`;
}

export function useLocation() {
  const [location, setLocation] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setLocation(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const [path, query = ''] = location.slice(2).split('?');
  return { location, path, query };
}
