import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    if (token && user) {
      navigate(user.role !== 'USER' ? '/admin' : '/');
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      let res = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      let data = await res.json();
      
      if (!res.ok && email === 'admin@parking.com') {
        res = await fetch('http://localhost:5000/api/auth/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        data = await res.json();
      }

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user || data.admin));
        navigate(data.admin ? '/admin' : '/');
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('An error occurred');
    }
  };

  return (
    <div className="auth-wrap animate-fade-in">
      <div className="auth-brand">
        <div className="logo"><img src="/logo.svg" alt="logo" style={{width: '28px', height: '28px'}} />SmartParking</div>
        <div>
          <h1>Every open spot,<br/>synced in real time.</h1>
          <p>Search, reserve, and pay for parking across the city — no circling the block required.</p>
          <div className="badge-row">
            <div className="stall-badge"><div className="num">A-014</div><div className="sub">Available</div></div>
            <div className="stall-badge"><div className="num">B-102</div><div className="sub">Covered</div></div>
            <div className="stall-badge"><div className="num">C-07</div><div className="sub">EV</div></div>
          </div>
        </div>
        <p style={{fontSize: '12px', color: '#7488A6'}}>© 2026 SmartParking. All rights reserved.</p>
      </div>
      
      <div className="auth-form">
        <div className="head-eyebrow">Welcome back</div>
        <h2>Log in to your account</h2>
        <div className="sub-copy">Enter your details to continue to your dashboard.</div>
        
        {error && <div style={{color: 'var(--red)', marginBottom: '16px'}}>{error}</div>}
        
        <form onSubmit={handleLogin}>
          <div className="form-stack">
            <div className="field">
              <label>Email address</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="field">
              <div className="row-between">
                <label style={{marginBottom: 0}}>Password</label>
                <a className="btn-text" style={{fontSize: '12px', cursor: 'pointer'}} onClick={() => navigate('/forgot-password')}>Forgot password?</a>
              </div>
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={{marginTop: '6px'}} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-block" style={{marginTop: '6px'}}>Log In</button>
        </form>
        
        <div className="divider">or</div>
        <button className="btn btn-outline btn-block" onClick={() => navigate('/')}>Continue as Guest</button>
        
        <p style={{textAlign: 'center', fontSize: '13.5px', color: 'var(--muted)', marginTop: '22px'}}>
          New to SmartParking?{' '}
          <a className="btn-text" onClick={() => navigate('/register')} style={{cursor: 'pointer'}}>Create an account</a>
        </p>
      </div>
    </div>
  );
};

export default Login;
