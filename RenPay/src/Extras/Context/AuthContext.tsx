import React, {
  createContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
  useContext,
  useRef,
} from 'react';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { IOS_CLIENT_ID, WEB_CLIENT_ID } from '../Constants/keys';
import {
  getUserMMKv,
  setUserMMKv,
  clearUserStorage,
} from '../LocalStorage/UserStorage';

import API, { setOnLogout } from '../API/api';
import { deleteToken, getToken, saveToken } from '../LocalStorage/keyStore';
import { createMMKV } from 'react-native-mmkv';
import { useNotification } from '../Hook/useNotification';

const storage = createMMKV();
const HAS_LAUNCHED_KEY = 'has_launched_before';

interface AuthContextType {
  googleAuthentication: () => Promise<any>;
  getMe: () => Promise<void>;
  logout: () => Promise<void>;
  setAuthenticated: (value: boolean) => void;
  set_mpin: (value: string) => Promise<any>;
  authenticated: boolean;
  user: any;
  verifyPin: (value: string) => Promise<any>;
  loading: boolean;
  pinLoading: boolean;
  signUpLoading: boolean;
  FetchAccountDetails: () => Promise<any>;
  accountDetails: any;
  findUser: (email: string) => Promise<any>;
  FetchTransactions: (filter: string | null) => Promise<any>;
}

GoogleSignin.configure({
  webClientId: WEB_CLIENT_ID,
  scopes: ['https://www.googleapis.com/auth/drive.readonly'],
  forceCodeForRefreshToken: false,
  iosClientId: IOS_CLIENT_ID,
});

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

export const AuthContextProvider = ({ children }: { children: ReactNode }) => {
  const [authenticated, setAuthenticated] = useState<boolean>(true);
  const [user, setUser] = useState<any>(() => getUserMMKv());
  const [loading, setLoading] = useState<boolean>(true);
  const [pinLoading, setPinLoading] = useState<boolean>(false);
  const [signUpLoading, setSignUpLoading] = useState<boolean>(false);
  const [accountDetails, setAccountDetails] = useState<any>();
  const fid = useNotification();

  const syncedPairRef = useRef<string | null>(null);
  const userId = user?.id;

  console.log('Imported in Auth Context', fid);
  const logout = useCallback(async () => {
    try {
      const tokens = await getToken();
      if (tokens?.refreshToken) {
        await API.post('auth/logout', {
          refreshToken: tokens.refreshToken,
        }).catch(() => {});
      }
    } catch (e) {
      console.log('Server logout failed or network offline', e);
    } finally {
      syncedPairRef.current = null;
      await deleteToken();
      clearUserStorage();
      setUser(null);
      setAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    setOnLogout(logout);
  }, [logout]);

  const getMe = useCallback(async () => {
    try {
      // 1. Check if this is a fresh app installation
      const hasLaunched = storage.getBoolean(HAS_LAUNCHED_KEY);

      if (!hasLaunched) {
        // Clear lingering Keychain tokens from previous installations
        await deleteToken();
        clearUserStorage();
        storage.set(HAS_LAUNCHED_KEY, true);
        setUser(null);
        setAuthenticated(false);
        setLoading(false);
        return;
      }

      const cachedUser = getUserMMKv();
      if (cachedUser) {
        setUser(cachedUser);
        console.log(cachedUser);
      }

      const tokens = await getToken();
      if (!tokens?.accessToken) {
        setUser(null);
        setUserMMKv(null);
        setAuthenticated(false);
        setLoading(false);
        return;
      }

      const res = await API.get('auth/me');
      if (res.status === 200 && res.data?.data) {
        const liveUserData = res.data.data;
        setUserMMKv(liveUserData);
        setUser(liveUserData);
      }
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 404) {
        await logout();
      } else if (!error.response) {
        console.log('App offline: using cached MMKV session data.');
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (!userId || !fid) return;

    const pairKey = `${userId}:${fid}`;

    if (syncedPairRef.current === pairKey) return;

    syncedPairRef.current = pairKey;

    API.post('/account/notification/register-fid', { f_id: fid })
      .then(res => {
        console.log('Res in FID:', res.data);
      })
      .catch(error => {
        // Allow retry on next effect run if the request failed
        if (syncedPairRef.current === pairKey) {
          syncedPairRef.current = null;
        }
        console.log(
          'Error registering FID:',
          error?.response?.data ?? error?.message,
        );
      });
  }, [userId, fid]);

  const FetchAccountDetails = useCallback(async () => {
    try {
      const res = await API.get('account');
      if (res.data?.success) {
        setAccountDetails(res.data.data);
      }
      return res;
    } catch (error: any) {
      if (!error?.response) {
        console.log(
          'App offline: skipping account fetch; keeping in-memory state.',
        );
        return {
          data: { success: false, offline: true },
        };
      }
      console.log(error);
    }
  }, []);

  useEffect(() => {
    getMe();
  }, [getMe]);

  // useEffect(() => {
  //   FetchAccountDetails();
  // }, [FetchAccountDetails]);

  const googleAuthentication = async () => {
    try {
      setSignUpLoading(true);
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;

      if (!idToken) {
        throw new Error('Google Sign-In failed: No ID Token returned');
      }

      const res = await API.post('auth/google-oauth', { token: idToken });

      if (res.data?.accessToken && res.data?.refreshToken) {
        const { accessToken, refreshToken, data: userData } = res.data;
        await saveToken(accessToken, refreshToken);
        setUserMMKv(userData);
        setUser(userData);
        return res;
      } else {
        throw new Error('Authentication failed on server');
      }
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      throw error;
    } finally {
      setSignUpLoading(false);
    }
  };

  const set_mpin = async (mpin: string) => {
    try {
      setPinLoading(true);
      const res = await API.post('auth/set-mpin', { mpin });
      if (res.data.success) {
        setUser(res.data.data);
        setUserMMKv(res.data.data);
        setAuthenticated(true);
        const tokens: any = await getToken();
        await saveToken(res.data.accessToken, tokens?.refreshToken);
      }
      return res;
    } catch (error) {
      console.error('Error setting MPIN:', error);
      throw error;
    } finally {
      setPinLoading(false);
    }
  };

  const verifyPin = async (mpin: string) => {
    try {
      setPinLoading(true);
      const res = await API.post('auth/verify-mpin', { mpin });
      if (res.data.success) {
        const tokens: any = await getToken();
        await saveToken(res.data.accessToken, tokens?.refreshToken);
        setAuthenticated(true);
      }
      return res;
    } catch (error: any) {
      console.log('Verify PIN error:', error);
      throw error;
    } finally {
      setPinLoading(false);
    }
  };

  // const FetchAccountDetails = async () => {
  //   try {
  //     const res = await API.get('account');
  //     console.log('Query Fired');
  //     if (res.data?.success) {
  //       setAccountDetails(res.data.data);
  //       console.log(res.data);
  //     }
  //     return res;
  //   } catch (error: any) {
  //     if (!error?.response) {
  //       console.log(
  //         'App offline: skipping account fetch; keeping in-memory state.',
  //       );
  //       return {
  //         data: { success: false, offline: true, data: accountDetails },
  //       };
  //     }
  //     console.log(error);
  //   }
  // };

  const findUser = async (email: string) => {
    try {
      const trimmed = email.trim();
      if (!trimmed) {
        return { success: true, status: 200, message: '', data: [] };
      }
      const res = await API.get('/account/search', {
        params: { email: trimmed },
      });

      return {
        success: res?.data?.success ?? true,
        status: res?.status ?? 200,
        message: res?.data?.message || '',
        data: Array.isArray(res?.data?.data) ? res.data.data : [],
      };
    } catch (error: any) {
      const status = error?.response?.status;
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to search users';

      // Log expected 400/401 with console.log so LogBox doesn't treat it as a crash
      console.log('findUser failed:', status, message);

      return {
        success: false,
        status,
        message,
        data: [],
      };
    }
  };

  const FetchTransactions = async (fil: string | null) => {
    try {
      const res = await API.get('/account/transaction', {
        params: { filter: fil },
      });
      console.log(res.data.data);
      return res.data;
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        googleAuthentication,
        getMe,
        logout,
        set_mpin,
        authenticated,
        setAuthenticated,
        user,
        loading,
        pinLoading,
        signUpLoading,
        verifyPin,
        FetchAccountDetails,
        accountDetails,
        findUser,
        FetchTransactions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthContextProvider');
  }
  return context;
};

export default useAuth;
