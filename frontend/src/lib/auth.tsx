import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  getMe,
  getToken,
  loginAccount,
  logoutAccount,
  registerAccount,
  setToken,
  updateMe,
  type ProfileUpdate,
  type User,
} from "@/lib/api";

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  update: (body: ProfileUpdate) => Promise<{ user: User; points_awarded: number | null }>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

/** Keeps track of the signed-in user for the whole site. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await getMe());
    } catch (e) {
      // token expired or invalid -> forget it (but keep it if the backend is just offline)
      if (e instanceof Error && "status" in e && (e as { status: number }).status === 401)
        setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onStorage = (e: StorageEvent) => e.key === "eco-conscious:token" && void refresh();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      refresh,
      login: async (email, password) => {
        const r = await loginAccount(email, password);
        setToken(r.token);
        setUser(r.user);
        return r.user;
      },
      register: async (name, email, password) => {
        const r = await registerAccount(name, email, password);
        setToken(r.token);
        setUser(r.user);
        return r.user;
      },
      logout: async () => {
        try {
          await logoutAccount();
        } catch {
          /* offline – still sign out locally */
        }
        setToken(null);
        setUser(null);
      },
      update: async (body) => {
        const r = await updateMe(body);
        setUser(r.user);
        return r;
      },
    }),
    [user, loading, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
