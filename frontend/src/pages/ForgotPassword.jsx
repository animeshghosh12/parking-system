import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await fetch('http://localhost:5000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, newPassword })
      });
      const data = await res.json();
      
      if (res.ok) {
        setMessage('Password reset successfully! You can now log in.');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(data.message || 'Failed to reset password');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    }
  };

  return (
    <div className="auth-wrap animate-fade-in">
      <div className="auth-brand">
        <div className="logo"><img src="/logo.svg" alt="logo" style={{width: '28px', height: '28px'}} />SmartParking</div>
        <div>
          <h1>Get back into your account.</h1>
          <p>Reset your password to continue managing your parking stations.</p>
        </div>
      </div>
      
      <div className="auth-form">
        <div className="head-eyebrow">Account Recovery</div>
        <h2>Reset your password</h2>
        <div className="sub-copy">Enter your email and a new password.</div>
        
        {error && <div style={{color: 'var(--red)', marginBottom: '16px'}}>{error}</div>}
        {message && <div style={{color: 'var(--green)', marginBottom: '16px'}}>{message}</div>}
        
        <form onSubmit={handleReset}>
          <div className="form-stack">
            <div className="field">
              <label>Email address</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="field">
              <label>New Password</label>
              <input type="password" required value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Enter new password" minLength="8" />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-block" style={{marginTop: '6px'}}>Reset Password</button>
        </form>
        
        <div className="divider">or</div>
        <button className="btn btn-outline btn-block" onClick={() => navigate('/login')}>Back to Log In</button>
      </div>
    </div>
  );
};

export default ForgotPassword;
