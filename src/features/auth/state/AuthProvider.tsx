import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  AuthApiError,
  changePassword as changePasswordRequest,
  getCurrentUser,
  refreshTokens,
  signIn as signInRequest,
  signOut as signOutRequest,
} from '../api/authApi';
import {
  clearTokens,
  loadTokens,
  saveTokens,
} from '../storage/sessionStorage';
import type { AuthSession, Membership } from '../types';

type AuthContextValue = {
  isLoading: boolean;
  session: AuthSession | null;
  activeMembership: Membership | null;
  authError: AuthApiError | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  refreshCurrentUser: () => Promise<AuthSession['user']>;
  selectMembership: (membershipId: string) => void;
  retrySessionRestore: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function toAuthApiError(error: unknown): AuthApiError {
  if (error instanceof AuthApiError) {
    return error;
  }
  return new AuthApiError(
    'Une erreur inattendue empêche de poursuivre.',
    'UNEXPECTED_ERROR',
  );
}

async function clearStoredSession(): Promise<AuthApiError | null> {
  try {
    await clearTokens();
    return null;
  } catch {
    return new AuthApiError(
      'Impossible d’effacer la session sécurisée de cet appareil.',
      'SESSION_STORAGE_CLEAR_FAILED',
    );
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeMembershipId, setActiveMembershipId] = useState<string | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<AuthApiError | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [refreshAttempt, setRefreshAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      setIsLoading(true);
      setAuthError(null);
      try {
        const storedTokens = await loadTokens();
        if (!storedTokens) {
          if (active) {
            setSession(null);
            setActiveMembershipId(null);
          }
          return;
        }

        const refreshedTokens = await refreshTokens(storedTokens.refreshToken);
        await saveTokens(refreshedTokens);
        const user = await getCurrentUser(refreshedTokens.accessToken);

        if (active) {
          setSession({ ...refreshedTokens, user });
          setActiveMembershipId(user.memberships[0]?.id ?? null);
        }
      } catch (error) {
        const authError = toAuthApiError(error);
        if (authError.status === 401 || authError.status === 403) {
          const storageError = await clearStoredSession();
          if (active) {
            setSession(null);
            setActiveMembershipId(null);
            setAuthError(storageError ?? authError);
          }
        } else if (active) {
          setAuthError(authError);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, [restoreAttempt]);

  useEffect(() => {
    if (!session) {
      return;
    }

    const refreshDelay =
      refreshAttempt > 0
        ? 30_000
        : Math.max(5_000, session.expiresIn * 1_000 - 60_000);
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const tokens = await refreshTokens(session.refreshToken);
          await saveTokens(tokens);
          setSession((current) =>
            current ? { ...current, ...tokens } : current,
          );
          setRefreshAttempt(0);
          setAuthError(null);
        } catch (error) {
          const nextError = toAuthApiError(error);
          if (nextError.status === 401 || nextError.status === 403) {
            const storageError = await clearStoredSession();
            setSession(null);
            setActiveMembershipId(null);
            setAuthError(
              storageError ??
                new AuthApiError(
                  'Votre session a expiré. Veuillez vous reconnecter.',
                  'SESSION_EXPIRED',
                  nextError.status,
                ),
            );
            return;
          }
          setAuthError(nextError);
          setRefreshAttempt((attempt) => attempt + 1);
        }
      })();
    }, refreshDelay);

    return () => clearTimeout(timer);
  }, [session, refreshAttempt]);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    const result = await signInRequest(email, password);
    await saveTokens(result);
    setSession({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn,
      user: result.user,
    });
    setRefreshAttempt(0);
    setActiveMembershipId(result.user.memberships[0]?.id ?? null);
  }, []);

  const signOut = useCallback(async () => {
    const currentSession = session;
    let remoteError: AuthApiError | null = null;
    if (currentSession) {
      try {
        await signOutRequest(
          currentSession.accessToken,
          currentSession.refreshToken,
        );
      } catch (error) {
        remoteError = toAuthApiError(error);
      }
    }

    const storageError = await clearStoredSession();
    setSession(null);
    setActiveMembershipId(null);
    setAuthError(null);
    if (storageError) {
      throw storageError;
    }
    if (remoteError) {
      throw remoteError;
    }
  }, [session]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!session) {
        throw new AuthApiError(
          'Votre session a expiré. Veuillez vous reconnecter.',
          'SESSION_EXPIRED',
          401,
        );
      }
      await changePasswordRequest(
        session.accessToken,
        currentPassword,
        newPassword,
      );
      await signOut();
    },
    [session, signOut],
  );

  const selectMembership = useCallback(
    (membershipId: string) => {
      if (!session?.user.memberships.some((item) => item.id === membershipId)) {
        throw new AuthApiError(
          'Cet établissement ne fait pas partie de votre compte.',
          'MEMBERSHIP_NOT_FOUND',
        );
      }
      setActiveMembershipId(membershipId);
    },
    [session],
  );

  const refreshCurrentUser = useCallback(async () => {
    if (!session) {
      throw new AuthApiError(
        'Votre session a expiré. Veuillez vous reconnecter.',
        'SESSION_EXPIRED',
        401,
      );
    }
    const user = await getCurrentUser(session.accessToken);
    setSession((current) => (current ? { ...current, user } : current));
    return user;
  }, [session]);

  const retrySessionRestore = useCallback(() => {
    setRestoreAttempt((attempt) => attempt + 1);
  }, []);

  const activeMembership =
    session?.user.memberships.find(
      (membership) => membership.id === activeMembershipId,
    ) ??
    session?.user.memberships[0] ??
    null;

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      session,
      activeMembership,
      authError,
      signIn,
      signOut,
      changePassword,
      refreshCurrentUser,
      selectMembership,
      retrySessionRestore,
    }),
    [
      isLoading,
      session,
      activeMembership,
      authError,
      signIn,
      signOut,
      changePassword,
      refreshCurrentUser,
      selectMembership,
      retrySessionRestore,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider.');
  }
  return value;
}
