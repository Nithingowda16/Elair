import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ApiClientError,
  clearUserDbDataApi,
  fetchForecastApi,
  fetchLatestPlanApi,
  fetchLatestSnapshotApi,
  fetchMeApi,
  generateDailyPlanApi,
  loginApi,
  logoutApi,
  registerApi,
  saveUserPreferencesApi,
  updateAccountApi,
} from '../services/api';
import type {
  AuthUser,
  DailyPlanResponse,
  EnvironmentalData,
  LocationSelection,
  UserProfile,
} from '../types';

export const DEFAULT_PROFILE: UserProfile = {
  ageGroup: 'Adult',
  activities: ['Office', 'Walking'],
  transport: 'Metro',
  outdoorExposure: 'Medium',
  preferredTimes: ['Morning (8–11 AM)', 'Evening (6–9 PM)'],
};

export const DEFAULT_LOCATION: LocationSelection = {
  label: 'Bengaluru, India',
  q: 'Bengaluru',
};

interface AirAwareContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  location: LocationSelection | null;
  profile: UserProfile;
  envData: EnvironmentalData | null;
  planData: DailyPlanResponse | null;
  weatherLoading: boolean;
  weatherError: ApiClientError | null;
  planLoading: boolean;
  planError: ApiClientError | null;
  tempUnit: 'C' | 'F';
  setTempUnit: (unit: 'C' | 'F') => void;
  login: (payload: { email: string; password: string }) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    defaultCity?: string;
    location?: LocationSelection;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  selectLocation: (loc: LocationSelection) => Promise<EnvironmentalData | null>;
  updateProfile: (profile: UserProfile) => Promise<void>;
  updateAccount: (payload: {
    name?: string;
    email?: string;
    phone?: string | null;
    avatarUrl?: string | null;
  }) => Promise<AuthUser>;
  refreshWeather: () => Promise<EnvironmentalData | null>;
  generatePlan: (opts?: { forceRefresh?: boolean; locationOverride?: LocationSelection; profileOverride?: UserProfile }) => Promise<DailyPlanResponse | null>;
  clearAllData: () => Promise<void>;
}

const AirAwareContext = createContext<AirAwareContextValue | undefined>(undefined);

export function AirAwareProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [tempUnit, setTempUnitState] = useState<'C' | 'F'>('C');
  const [location, setLocation] = useState<LocationSelection | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  const [envData, setEnvData] = useState<EnvironmentalData | null>(null);
  const [planData, setPlanData] = useState<DailyPlanResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<ApiClientError | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<ApiClientError | null>(null);

  const loadWeatherFor = useCallback(async (loc: LocationSelection): Promise<EnvironmentalData | null> => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const data = await fetchForecastApi(loc);
      setEnvData(data);
      return data;
    } catch (err) {
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError("We couldn't retrieve the latest environmental data. Please try again.");
      setWeatherError(apiErr);
      return null;
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const hydrateAuthenticatedUser = useCallback(
    async (authUser: AuthUser) => {
      setUser(authUser);
      setTempUnitState(authUser.tempUnit === 'F' ? 'F' : 'C');
      const activeLoc = authUser.savedLocation || null;
      const activeProfile = authUser.profile || DEFAULT_PROFILE;
      setLocation(activeLoc);
      setProfile(activeProfile);
      setPlanError(null);

      try {
        const [snapRes, planRes] = await Promise.all([
          fetchLatestSnapshotApi(),
          fetchLatestPlanApi(),
        ]);
        if (snapRes.snapshot) setEnvData(snapRes.snapshot);
        if (planRes.planData) setPlanData(planRes.planData);
      } catch {
        // Ignore if none stored yet
      }

      if (activeLoc) {
        void loadWeatherFor(activeLoc);
      }
    },
    [loadWeatherFor]
  );

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const res = await loginApi(payload);
      await hydrateAuthenticatedUser(res.user);
      return res.user;
    },
    [hydrateAuthenticatedUser]
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      defaultCity?: string;
      location?: LocationSelection;
    }) => {
      const res = await registerApi(payload);
      await hydrateAuthenticatedUser(res.user);
      return res.user;
    },
    [hydrateAuthenticatedUser]
  );

  const logout = useCallback(async () => {
    await logoutApi();
    setUser(null);
    setLocation(null);
    setEnvData(null);
    setPlanData(null);
    setPlanError(null);
    setWeatherError(null);
    setProfile(DEFAULT_PROFILE);
  }, []);

  const setTempUnit = useCallback(
    (unit: 'C' | 'F') => {
      setTempUnitState(unit);
      if (user) {
        void saveUserPreferencesApi({ tempUnit: unit }).catch(() => {});
      }
    },
    [user]
  );

  const selectLocation = useCallback(
    async (loc: LocationSelection) => {
      setLocation(loc);
      setPlanData(null);
      setPlanError(null);
      if (user) {
        void saveUserPreferencesApi({ location: loc }).catch(() => {});
      }
      return loadWeatherFor(loc);
    },
    [loadWeatherFor, user]
  );

  const updateProfile = useCallback(
    async (nextProfile: UserProfile) => {
      setProfile(nextProfile);
      setPlanData(null);
      setPlanError(null);
      if (user) {
        await saveUserPreferencesApi({ profile: nextProfile }).catch(() => {});
      }
    },
    [user]
  );

  const updateAccount = useCallback(
    async (payload: {
      name?: string;
      email?: string;
      phone?: string | null;
      avatarUrl?: string | null;
    }) => {
      const res = await updateAccountApi(payload);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const refreshWeather = useCallback(async () => {
    if (!location) return null;
    return loadWeatherFor(location);
  }, [location, loadWeatherFor]);

  const generatePlan = useCallback(
    async (opts?: { forceRefresh?: boolean; locationOverride?: LocationSelection; profileOverride?: UserProfile }) => {
      const targetLoc = opts?.locationOverride || location;
      if (!targetLoc) return null;
      const targetProfile = opts?.profileOverride || profile;

      setPlanLoading(true);
      setPlanError(null);
      try {
        const res = await generateDailyPlanApi(targetLoc, targetProfile, Boolean(opts?.forceRefresh));
        setPlanData(res);
        return res;
      } catch (err) {
        const apiErr =
          err instanceof ApiClientError
            ? err
            : new ApiClientError('We could not generate your AI daily plan right now. Please try again.');
        setPlanError(apiErr);
        return null;
      } finally {
        setPlanLoading(false);
      }
    },
    [location, profile]
  );

  const clearAllData = useCallback(async () => {
    const res = await clearUserDbDataApi();
    setUser(res.user);
    setLocation(null);
    setEnvData(null);
    setPlanData(null);
    setProfile(res.user.profile || DEFAULT_PROFILE);
    setWeatherError(null);
    setPlanError(null);
  }, []);

  // Verify existing Neon DB session cookie on mount
  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      try {
        const res = await fetchMeApi();
        if (mounted) {
          await hydrateAuthenticatedUser(res.user);
        }
      } catch {
        // Not signed in
      } finally {
        if (mounted) setAuthLoading(false);
      }
    }

    void restoreSession();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AirAwareContext.Provider
      value={{
        user,
        authLoading,
        location,
        profile,
        envData,
        planData,
        weatherLoading,
        weatherError,
        planLoading,
        planError,
        tempUnit,
        setTempUnit,
        login,
        register,
        logout,
        selectLocation,
        updateProfile,
        updateAccount,
        refreshWeather,
        generatePlan,
        clearAllData,
      }}
    >
      {children}
    </AirAwareContext.Provider>
  );
}

export function useAirAware() {
  const ctx = useContext(AirAwareContext);
  if (!ctx) {
    throw new Error('useAirAware must be used within AirAwareProvider');
  }
  return ctx;
}
