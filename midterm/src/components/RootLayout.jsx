import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useRootLayoutController } from '../hooks/useRootLayoutController';

export default function RootLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const {
    currentUser,
    logoutError,
    loggingOut,
    installPrompt,
    updateAvailable,
    isOnline,
    buildSyncMessage,
    buildSyncError,
    handleInstall,
    handleUpdate,
    handleLogout,
    retryBuildSync,
  } = useRootLayoutController();

  const closeMobileNav = () => setMobileNavOpen(false);

  const linkStyle = ({ isActive }) => ({
    color: isActive ? '#ff6b6b' : '#b0b0b0',
    fontWeight: isActive ? 'bold' : 'normal',
    textDecoration: 'none',
    transition: 'color 0.2s ease',
  });

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-brand">
          <h2 className="site-title">PC Builder SPA</h2>
          <button
            type="button"
            className="mobile-nav-toggle"
            aria-expanded={mobileNavOpen}
            aria-controls="primary-navigation"
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            {mobileNavOpen ? 'Close menu' : 'Menu'}
          </button>
        </div>

        <nav
          id="primary-navigation"
          className={`primary-navigation${mobileNavOpen ? ' is-open' : ''}`}
          aria-label="Main navigation"
        >
          <NavLink to="/" style={linkStyle} end onClick={closeMobileNav}>Home</NavLink>
          <NavLink to="items" style={linkStyle} onClick={closeMobileNav}>Catalog</NavLink>
          <NavLink to="summary" style={linkStyle} onClick={closeMobileNav}>Summary & Export</NavLink>
          <NavLink to="dashboard" style={linkStyle} onClick={closeMobileNav}>Dashboard</NavLink>
          <NavLink to="about" style={linkStyle} onClick={closeMobileNav}>About</NavLink>
        </nav>

        <nav className="account-navigation" aria-label="Account navigation">
          {installPrompt && (
            <button type="button" className="install-button" onClick={handleInstall}>
              Install App
            </button>
          )}
          {currentUser ? (
            <>
              <NavLink to="profile" style={linkStyle}>Profile</NavLink>
              <NavLink to="custom-hardware" style={linkStyle}>My Hardware</NavLink>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="logout-button"
              >
                {loggingOut ? 'Logging out...' : 'Log Out'}
              </button>
            </>
          ) : (
            <>
              <NavLink to="login" style={linkStyle}>Login</NavLink>
              <NavLink to="signup" style={linkStyle}>Sign Up</NavLink>
            </>
          )}
        </nav>
      </header>

      <div className={`connection-status ${isOnline ? 'is-online' : 'is-offline'}`} role="status">
        {isOnline ? 'Online' : 'Offline — saved public catalog remains available'}
      </div>

      {buildSyncMessage && (
        <div className={`build-sync-status${buildSyncError ? ' has-error' : ''}`} role="status">
          <span>{buildSyncMessage}</span>
          {buildSyncError && currentUser && (
            <button type="button" onClick={retryBuildSync}>
              Retry sync
            </button>
          )}
        </div>
      )}

      {updateAvailable && (
        <div className="update-notice" role="status">
          <span>A new version is ready.</span>
          <button type="button" onClick={handleUpdate}>Update now</button>
        </div>
      )}

      {logoutError && (
        <p role="alert" className="logout-error">
          {logoutError}
        </p>
      )}

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
