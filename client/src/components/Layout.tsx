import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header
        style={{
          padding: '12px 24px',
          borderBottom: '1px solid #333',
          display: 'flex',
          alignItems: 'center',
          gap: 24,
        }}
      >
        <NavLink
          to="/chat"
          style={({ isActive }) => ({
            color: isActive ? '#fff' : '#aaa',
            textDecoration: 'none',
            fontWeight: isActive ? 600 : 400,
          })}
        >
          Chat
        </NavLink>
        <NavLink
          to="/youtube-download"
          style={({ isActive }) => ({
            color: isActive ? '#fff' : '#aaa',
            textDecoration: 'none',
            fontWeight: isActive ? 600 : 400,
          })}
        >
          YouTube Channel Download
        </NavLink>
        <span style={{ marginLeft: 'auto', color: '#888' }}>
          {user?.firstName} {user?.lastName}
        </span>
        <button
          type="button"
          onClick={logout}
          style={{
            background: 'transparent',
            border: '1px solid #555',
            color: '#ccc',
            padding: '6px 12px',
            cursor: 'pointer',
            borderRadius: 4,
          }}
        >
          Logout
        </button>
      </header>
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </main>
    </div>
  );
}
