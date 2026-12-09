import { useState } from 'react';
import type { AuthApi } from '../auth/useAuth.js';

export function AuthScreen({ auth }: { auth: AuthApi }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  async function submit() {
    try {
      if (mode === 'login') await auth.login(email, password);
      else await auth.register(email, password, name);
    } catch { /* ошибка уже в auth.error */ }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 360, margin: '80px auto', padding: 24 }}>
      <h1 style={{ margin: 0 }}>Antiyoy</h1>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => setMode('login')} style={tabStyle(mode === 'login')}>Вход</button>
        <button onClick={() => setMode('register')} style={tabStyle(mode === 'register')}>Регистрация</button>
      </div>
      {mode === 'register' && (
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя" style={inputStyle} />
      )}
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" style={inputStyle} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль (мин. 6)" style={inputStyle} />
      <button onClick={submit} disabled={auth.loading} style={btnStyle}>
        {auth.loading ? '…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
      </button>
      {auth.error && <p style={{ color: '#f44336' }}>⚠ {auth.error}</p>}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: '10px 14px', borderRadius: 8, border: '1px solid #2a313a',
  background: '#131820', color: '#e6edf3', fontSize: 16,
};
const btnStyle: React.CSSProperties = {
  padding: '10px 20px', borderRadius: 8, border: '1px solid #2a313a',
  background: '#1f6feb', color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: 15,
};
const tabStyle = (active: boolean): React.CSSProperties => ({
  flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #2a313a',
  background: active ? '#1f6feb' : 'transparent', color: active ? '#fff' : '#9aa4b2',
  cursor: 'pointer', fontWeight: 600,
});