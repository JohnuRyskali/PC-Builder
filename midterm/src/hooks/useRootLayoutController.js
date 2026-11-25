import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { syncBuildToAccount } from '../store/buildSlice';

export function useRootLayoutController() {
  const dispatch = useDispatch();
  const { currentUser, logout } = useAuth();
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [updateAvailable, setUpdateAvailable] = useState(() => Boolean(window.pwaUpdateAvailable));
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [buildSyncStatus, setBuildSyncStatus] = useState({
    userId: null,
    message: '',
    error: false,
  });
  const navigate = useNavigate();

  useEffect(() => {
    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onUpdateAvailable = () => setUpdateAvailable(true);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('pwa:update-available', onUpdateAvailable);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('pwa:update-available', onUpdateAvailable);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    const userId = currentUser?.uid;

    const updateBuildSyncStatus = (message, error = false) => {
      if (!ignore) setBuildSyncStatus({ userId: userId || null, message, error });
    };

    const syncBuild = async (targetUserId) => {
      if (ignore) return;

      if (!targetUserId) {
        if (!userId) {
          updateBuildSyncStatus('Build saved on this device. Sign in to sync it across devices.');
        }
        return;
      }
      if (targetUserId !== userId) return;

      let localBuild;
      try {
        const { readLocalBuild } = await import('../services/userData');
        localBuild = readLocalBuild(targetUserId);
      } catch (error) {
        console.error('Failed to read the locally saved build:', error);
        updateBuildSyncStatus('Could not read the saved build. Check the browser storage settings.', true);
        return;
      }
      if (ignore) return;
      if (!localBuild?.pending) return;
      if (!navigator.onLine) {
        updateBuildSyncStatus('Offline: your build is saved here and will sync when connection returns.');
        return;
      }

      updateBuildSyncStatus('Syncing your build to your account...');
      try {
        await dispatch(syncBuildToAccount(targetUserId)).unwrap();
        updateBuildSyncStatus('Your build is synced with your account.');
      } catch (error) {
        console.error('Failed to sync the locally saved build:', error);
        updateBuildSyncStatus('Build remains saved on this device. Sync failed; try again when online.', true);
      }
    };

    const handleBuildUpdated = (event) => {
      syncBuild(event.detail?.userId || null);
    };
    const handleOnline = () => syncBuild(userId);
    const handleOffline = async () => {
      if (!userId) return;
      try {
        const { readLocalBuild } = await import('../services/userData');
        if (!ignore && readLocalBuild(userId)?.pending) {
          updateBuildSyncStatus('Offline: your build is saved here and will sync when connection returns.');
        }
      } catch (error) {
        console.error('Failed to read the locally saved build:', error);
      }
    };

    window.addEventListener('pwa:build-updated', handleBuildUpdated);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (userId) syncBuild(userId);

    return () => {
      ignore = true;
      window.removeEventListener('pwa:build-updated', handleBuildUpdated);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [currentUser?.uid, dispatch]);

  const handleInstall = async () => {
    if (!installPrompt) return;

    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } catch (error) {
      console.error('Failed to show the install prompt:', error);
    }
  };

  const handleUpdate = () => {
    window.dispatchEvent(new Event('pwa:activate-update'));
  };

  const handleLogout = async () => {
    try {
      setLogoutError('');
      setLoggingOut(true);
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out:', error);
      setLogoutError(error.message || 'Failed to log out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  const retryBuildSync = () => {
    if (!currentUser) return;
    window.dispatchEvent(new CustomEvent('pwa:build-updated', {
      detail: { userId: currentUser.uid },
    }));
  };

  const hasCurrentBuildSyncStatus = buildSyncStatus.userId === (currentUser?.uid || null);

  return {
    currentUser,
    logoutError,
    loggingOut,
    installPrompt,
    updateAvailable,
    isOnline,
    buildSyncMessage: hasCurrentBuildSyncStatus ? buildSyncStatus.message : '',
    buildSyncError: hasCurrentBuildSyncStatus && buildSyncStatus.error,
    handleInstall,
    handleUpdate,
    handleLogout,
    retryBuildSync,
  };
}
