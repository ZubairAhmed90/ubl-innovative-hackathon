import { api, getApiUserId, setApiUserId } from './api';
import { useAppStore } from '../store/useAppStore';

function waitForPersistHydration(timeoutMs = 2500): Promise<void> {
  if (useAppStore.getState()._hasHydrated) return Promise.resolve();

  return new Promise((resolve) => {
    const started = Date.now();
    const unsub = useAppStore.subscribe((state) => {
      if (state._hasHydrated) {
        unsub();
        resolve();
      }
    });
    const poll = setInterval(() => {
      if (
        useAppStore.getState()._hasHydrated ||
        Date.now() - started > timeoutMs
      ) {
        clearInterval(poll);
        unsub();
        useAppStore.getState().setHasHydrated(true);
        resolve();
      }
    }, 40);
  });
}

/** Optional: pull remote session when backend is enabled later. */
export async function hydrateUserSession(userId: string) {
  setApiUserId(userId);
  if (String(process.env.EXPO_PUBLIC_USE_BACKEND || '').toLowerCase() !== 'true') {
    return null;
  }
  try {
    const [session, redemptions] = await Promise.all([
      api.getSession(),
      api.getRedemptions().catch(() => []),
    ]);
    const profile = session?.profile || {};
    useAppStore.getState().hydrateSession({
      userId,
      profile: {
        name: profile.name || 'Guest',
        phone: profile.phone || '',
        monthlySpend: profile.monthlySpend,
        area: profile.area,
        searchRadiusMeters: profile.searchRadiusMeters,
        totalSaved: profile.totalSaved,
        latitude: profile.latitude,
        longitude: profile.longitude,
      },
      cards: session.cards || [],
      notifications: (session.notifications || []).map((n: any) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        createdAt: n.createdAt,
        read: !!n.read,
        screen: n.screen,
        offerId: n.offerId,
      })),
      redemptions: (Array.isArray(redemptions) ? redemptions : []).map(
        (r: any) => ({
          offerId: r.offerId,
          amountSaved: r.amountSaved,
          date: r.date || r.createdAt,
        })
      ),
    });
    return session;
  } catch {
    return null;
  }
}

/** Restore cached session from AsyncStorage after app launch. */
export async function bootstrapAppSession() {
  await waitForPersistHydration();

  const state = useAppStore.getState();
  if (state.userId && state.isAuthenticated) {
    setApiUserId(state.userId);
    // Keep device cache; only refresh from API if explicitly enabled
    await hydrateUserSession(state.userId);
    return { restored: true, userId: state.userId, source: 'cache' as const };
  }

  if (!state.isAuthenticated) {
    setApiUserId(null);
  }

  return { restored: false, userId: getApiUserId(), source: 'none' as const };
}

export async function checkApiHealth() {
  try {
    const health = await api.health();
    return !!health?.ok;
  } catch {
    return false;
  }
}
