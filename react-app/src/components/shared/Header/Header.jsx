import styles from './header.module.css';

export default function Header({ user }) {
  const handleLogin = () => {
    window.location.href = '/api/auth/steam';
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.reload();
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.titleContainer}>
        <h1>Mod Configuration Center</h1>
        <p>Configure Palworld Mods: HUD Locator and Accessory Toggler</p>
      </div>
      <div className={styles.authContainer}>
        {user ? (
          <div className={styles.userProfile}>
            <img src={user.avatar} alt="Avatar" className={styles.avatar} />
            <span className={styles.username}>{user.username}</span>
            <button className={styles.logoutBtn} onClick={handleLogout}>Logout</button>
          </div>
        ) : (
          <button className={styles.steamLoginBtn} onClick={handleLogin}>
            Login with Steam
          </button>
        )}
      </div>
    </header>
  );
}
