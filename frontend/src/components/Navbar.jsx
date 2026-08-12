import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CarFront, LogOut, User } from 'lucide-react';

const Navbar = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <nav style={{
      background: 'rgba(15, 23, 42, 0.8)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid rgba(255,255,255,0.1)',
      padding: '16px 24px',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      <div className="container flex items-center justify-between" style={{ padding: 0 }}>
        <Link to="/" className="flex items-center gap-2" style={{ color: 'white', textDecoration: 'none', fontSize: '1.25rem', fontWeight: 700 }}>
          <CarFront size={28} color="#3b82f6" />
          <span>SmartPark</span>
        </Link>
        <div className="flex items-center gap-4">
          {!token ? (
            <>
              <Link to="/login" className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '0.9rem' }}>Login</Link>
              <Link to="/register" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem' }}>Register</Link>
            </>
          ) : (
            <>
              <Link to={user?.role === 'admin' ? '/admin' : '/dashboard'} className="flex items-center gap-2" style={{ color: 'white', textDecoration: 'none', fontWeight: 500 }}>
                <User size={20} />
                <span>{user?.full_name || 'Dashboard'}</span>
              </Link>
              <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '0.9rem', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}>
                <LogOut size={16} style={{ marginRight: '6px' }} />
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
