import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Landing.css';

const Landing = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const handleAdminClick = () => {
    if (user && user.role !== 'USER') {
      navigate('/admin');
    } else {
      if (user && user.role === 'USER') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
      navigate('/login');
    }
  };

  return (
    <div className="landing-body">
      <div className="topbar">
        <div className="brand" onClick={() => navigate('/home')}>
          <img src="/logo.jpg" alt="Smart Parking logo" style={{ height: '42px', marginRight: '8px', borderRadius: '8px' }} />
          <div className="brand-word">
            <div className="name" style={{ color: 'var(--navy)' }}>Smart <b>Parking</b></div>
            <div className="tag">Park Smart, Save Time</div>
          </div>
        </div>
        <div className="top-links">
          <a onClick={() => navigate('/about')}>About</a>
          <a onClick={() => navigate('/help')}>Help</a>
          <a onClick={() => navigate('/contact')}>Contact</a>
          <a className="lang" href="#">EN</a>
        </div>
      </div>

      <div className="split">
        {/* ===================== CITIZEN ACCESS ===================== */}
        <div className="citizen">
          <img src="/logo.jpg" className="citizen-watermark" alt="" />
          
          <div className="citizen-content">
            <div className="eyebrow eyebrow-citizen">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              CITIZEN ACCESS
            </div>
            
            <h1 className="display">Find, book, and pay for parking in seconds.</h1>
            <p>Search real-time slot availability near you, reserve a spot, and manage your bookings — all from one account.</p>
            
            <button className="btn btn-citizen" onClick={() => navigate('/home')}>
              Continue as Citizen <span className="arrow">&rarr;</span>
            </button>
            
            <div className="mini-links">
              New here? <a onClick={() => navigate('/register')}>Create an account</a> &nbsp;&middot;&nbsp; Already registered? <a onClick={() => navigate('/login')}>Log in</a>
            </div>
            
            <div className="citizen-stats">
              <div>
                <div className="num">248</div>
                <div className="lbl">Slots tracked live</div>
              </div>
              <div>
                <div className="num">12k+</div>
                <div className="lbl">Bookings this month</div>
              </div>
              <div>
                <div className="num">4</div>
                <div className="lbl">Connected locations</div>
              </div>
            </div>
          </div>
        </div>

        {/* ===================== ADMINISTRATIVE ACCESS ===================== */}
        <div className="admin">
          <div className="grid-lines"></div>
          <div className="signal-arcs">
            <span></span>
            <span></span>
            <span></span>
          </div>

          <div className="admin-content">
            <div className="eyebrow eyebrow-admin">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              ADMINISTRATIVE ACCESS
            </div>
            
            <h1 className="display">Staff & management portal.</h1>
            <p className="lead">Restricted to authorized lot personnel. Choose your role to continue.</p>

            <div className="role-card manager" onClick={handleAdminClick}>
              <div className="role-icon manager">★</div>
              <div className="role-body">
                <div className="rt">Manager</div>
                <div className="rd">Oversee operations, staffing, pricing, and revenue reports.</div>
              </div>
              <div className="role-go">&rarr;</div>
            </div>

            <div className="role-card worker" onClick={handleAdminClick}>
              <div className="role-icon worker">🔧</div>
              <div className="role-body">
                <div className="rt">Worker</div>
                <div className="rd">Handle gate operations, entry/exit logging, and slot status.</div>
              </div>
              <div className="role-go">&rarr;</div>
            </div>

            <div className="admin-footnote">
              Need an account? <a href="#">Contact your site administrator.</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
