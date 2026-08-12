import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Register = () => {
  const [formData, setFormData] = useState({ full_name: '', email: '', phone: '', password: '', address: '', role: 'USER' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok) navigate('/login');
      else setError(data.message || data.error || 'Registration failed');
    } catch (err) {
      setError('An error occurred');
    }
  };

  return (
    <div className="auth-wrap animate-fade-in">
      <div className="auth-brand">
        <div className="logo"><img src="/logo.svg" alt="logo" style={{width: '28px', height: '28px'}} />SmartParking</div>
        <div>
          <h1>Set up once.<br/>Park anywhere, anytime.</h1>
          <p>Save your vehicles, keep a booking history, and skip the line at the gate.</p>
        </div>
        <p style={{fontSize: '12px', color: '#7488A6'}}>© 2026 SmartParking. All rights reserved.</p>
      </div>
      
      <div className="auth-form">
        <div className="head-eyebrow">Get started</div>
        <h2>Create your account</h2>
        <div className="sub-copy">Takes less than a minute.</div>
        
        {error && <div style={{color: 'var(--red)', marginBottom: '16px'}}>{error}</div>}
        
        <form onSubmit={handleRegister}>
          <div className="form-stack">
            <div className="field"><label>Full name</label><input type="text" name="full_name" required onChange={handleChange} placeholder="Jordan Lee" /></div>
            <div className="field"><label>Email address</label><input type="email" name="email" required onChange={handleChange} placeholder="you@example.com" /></div>
            <div className="field"><label>Phone number</label><input type="text" name="phone" required onChange={handleChange} placeholder="+1 (555) 000-0000" /></div>
            <div className="field"><label>Password</label><input type="password" name="password" required onChange={handleChange} placeholder="At least 8 characters" /></div>
          </div>
          <div className="check-row" style={{marginTop: '16px'}}>
            <input type="checkbox" onChange={(e) => setFormData({...formData, role: e.target.checked ? 'STATION_ADMIN' : 'USER'})} style={{marginTop: '2px', width: 'auto'}} />
            <span>I want to register as a Parking Station Admin</span>
          </div>
          <div className="check-row" style={{marginTop: '8px'}}>
            <input type="checkbox" required style={{marginTop: '2px', width: 'auto'}} />
            <span>I agree to the Terms of Service and Privacy Policy.</span>
          </div>
          <button type="submit" className="btn btn-primary btn-block">Create Account</button>
        </form>
        
        <p style={{textAlign: 'center', fontSize: '13.5px', color: 'var(--muted)', marginTop: '22px'}}>
          Already have an account?{' '}
          <a className="btn-text" onClick={() => navigate('/login')} style={{cursor: 'pointer'}}>Log in</a>
        </p>
      </div>
    </div>
  );
};

export default Register;
