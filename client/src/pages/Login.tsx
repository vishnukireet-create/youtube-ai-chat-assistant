import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        if (!firstName.trim() || !lastName.trim()) {
          setError('First name and last name are required.');
          setLoading(false);
          return;
        }
        await register(email, password, firstName.trim(), lastName.trim());
      }
      navigate('/chat');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          border: '1px solid #333',
          borderRadius: 12,
          padding: 32,
          background: '#1a1a1a',
        }}
      >
        <h1 style={{ marginTop: 0, marginBottom: 24 }}>
          {mode === 'login' ? 'Sign in' : 'Create Account'}
        </h1>
        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label style={{ display: 'block', marginBottom: 4, color: '#aaa' }}>
                First Name
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First Name"
                required={mode === 'register'}
                autoComplete="given-name"
                style={{
                  width: '100%',
                  padding: 10,
                  marginBottom: 16,
                  background: '#222',
                  border: '1px solid #444',
                  borderRadius: 6,
                  color: '#fff',
                }}
              />
              <label style={{ display: 'block', marginBottom: 4, color: '#aaa' }}>
                Last Name
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last Name"
                required={mode === 'register'}
                autoComplete="family-name"
                style={{
                  width: '100%',
                  padding: 10,
                  marginBottom: 16,
                  background: '#222',
                  border: '1px solid #444',
                  borderRadius: 6,
                  color: '#fff',
                }}
              />
            </>
          )}
          <label style={{ display: 'block', marginBottom: 4, color: '#aaa' }}>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            autoComplete="email"
            style={{
              width: '100%',
              padding: 10,
              marginBottom: 16,
              background: '#222',
              border: '1px solid #444',
              borderRadius: 6,
              color: '#fff',
            }}
          />
          <label style={{ display: 'block', marginBottom: 4, color: '#aaa' }}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            style={{
              width: '100%',
              padding: 10,
              marginBottom: 16,
              background: '#222',
              border: '1px solid #444',
              borderRadius: 6,
              color: '#fff',
            }}
          />
          {error && (
            <p style={{ color: '#e74c3c', marginBottom: 16, fontSize: 14 }}>{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: 12,
              background: '#c00',
              border: 'none',
              borderRadius: 6,
              color: '#fff',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create Account'}
          </button>
        </form>
        <p style={{ marginTop: 24, color: '#888', fontSize: 14 }}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: '#c00',
              cursor: 'pointer',
              padding: 0,
              textDecoration: 'underline',
            }}
          >
            {mode === 'login' ? 'Create Account' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
