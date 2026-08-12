import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useModal } from './ModalProvider';

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showConfirm } = useModal();
  const user = JSON.parse(localStorage.getItem('user'));

  // Get initials for avatar
  const initials = user?.full_name?.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase() || 'U';

  const handleLogout = () => {
    showConfirm('Log Out', 'Are you sure you want to log out?', () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    });
  };

  return (
    <div className="app-header">
      <div className="app-nav">
        <div className="logo" onClick={() => navigate('/home')} style={{cursor: 'pointer'}}>
          <img src="/logo.jpg" alt="logo" style={{width: '28px', height: '28px', borderRadius: '4px'}} />
          <span style={{color: 'var(--navy)'}}>Smart<b>Parking</b></span>
        </div>
        <a className={location.pathname === '/home' ? 'active' : ''} onClick={() => navigate('/home')}>Find Parking</a>
        {user && <a className={location.pathname === '/dashboard' ? 'active' : ''} onClick={() => navigate('/dashboard')}>My Bookings</a>}
        {user && <a className={location.pathname === '/vehicles' ? 'active' : ''} onClick={() => navigate('/vehicles')}>My Vehicles</a>}
      </div>
      <div className="header-actions">
        {user ? (
          <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
            <a className={location.pathname === '/profile' ? 'active' : ''} onClick={() => navigate('/profile')} style={{fontSize: '14px', fontWeight: 600, color: 'var(--slate)', cursor: 'pointer', textDecoration: 'none'}}>My Account</a>
            <div className="avatar" onClick={() => navigate('/profile')} title={user.full_name} style={{cursor: 'pointer'}}>{initials}</div>
          </div>
        ) : (
          <>
            <button className="btn btn-text btn-sm" onClick={() => navigate('/login')}>Log In</button>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/register')}>Sign Up</button>
          </>
        )}
      </div>
    </div>
  );
};

export default Header;
