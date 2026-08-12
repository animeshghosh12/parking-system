import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Landing.css'; // Reuse landing CSS for theme

const PageWrapper = ({ title, children }) => {
  const navigate = useNavigate();
  return (
    <div className="landing-body" style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <div className="citizen" style={{ position: 'absolute', inset: 0, zIndex: 0, padding: 0 }}>
        <img src="/logo.jpg" className="citizen-watermark" alt="" />
      </div>
      
      <div className="topbar" style={{ position: 'relative', borderBottom: '1px solid rgba(11,42,78,0.08)', zIndex: 10 }}>
        <div className="brand" onClick={() => navigate('/')}>
          <img src="/logo.jpg" alt="Smart Parking logo" style={{ height: '42px', marginRight: '8px', borderRadius: '8px' }} />
          <div className="brand-word">
            <div className="name" style={{ color: 'var(--navy)' }}>Smart <b>Parking</b></div>
            <div className="tag">Park Smart, Save Time</div>
          </div>
        </div>
        <div className="top-links">
          <a onClick={() => navigate('/about')} style={{color: 'var(--navy)'}}>About</a>
          <a onClick={() => navigate('/help')} style={{color: 'var(--navy)'}}>Help</a>
          <a onClick={() => navigate('/contact')} style={{color: 'var(--navy)'}}>Contact</a>
          <a className="lang" href="#" style={{color: 'var(--navy)', borderColor: 'rgba(11,42,78,0.22)'}}>EN</a>
        </div>
      </div>
      
      <div style={{ position: 'relative', zIndex: 1, padding: '60px 42px', flex: 1, color: '#4C5C6E', maxWidth: '800px', margin: '0 auto', width: '100%', overflowY: 'auto', paddingTop: '120px' }}>
        <h1 className="display" style={{ color: 'var(--navy)', fontSize: '36px', marginBottom: '24px' }}>{title}</h1>
        {children}
      </div>
    </div>
  );
};

export const About = () => (
  <PageWrapper title="About Smart Parking">
    <p style={{ fontSize: '16px', lineHeight: 1.6, marginBottom: '20px' }}>
      Smart Parking is a revolutionary platform designed to alleviate the stress and time consumption associated with finding parking in urban areas. Our system connects drivers with real-time slot availability, allowing for seamless booking, management, and payment.
    </p>
    <p style={{ fontSize: '16px', lineHeight: 1.6, marginBottom: '20px' }}>
      Whether you are a citizen looking for a quick spot near your destination, or an administrator managing multiple parking stations, Smart Parking provides the tools you need to Park Smart and Save Time.
    </p>
  </PageWrapper>
);

export const Help = () => (
  <PageWrapper title="Help & Support">
    <div style={{ marginBottom: '30px' }}>
      <h3 style={{ color: 'var(--navy)', marginBottom: '10px' }}>How do I book a spot?</h3>
      <p style={{ fontSize: '15px', lineHeight: 1.6, color: '#4C5C6E' }}>Simply click "Continue as Citizen", search for your destination on the map, select an available parking station, and click the "Book" button for your desired slot.</p>
    </div>
    <div style={{ marginBottom: '30px' }}>
      <h3 style={{ color: 'var(--navy)', marginBottom: '10px' }}>How is the distance calculated?</h3>
      <p style={{ fontSize: '15px', lineHeight: 1.6, color: '#4C5C6E' }}>Our system calculates the real-time road distance and routing using open-source routing machine (OSRM) to ensure accurate travel times.</p>
    </div>
    <div style={{ marginBottom: '30px' }}>
      <h3 style={{ color: 'var(--navy)', marginBottom: '10px' }}>Can I cancel a booking?</h3>
      <p style={{ fontSize: '15px', lineHeight: 1.6, color: '#4C5C6E' }}>Yes, you can manage and cancel your active bookings from your dashboard prior to the scheduled entry time.</p>
    </div>
  </PageWrapper>
);

export const Contact = () => (
  <PageWrapper title="Contact Us">
    <p style={{ fontSize: '16px', lineHeight: 1.6, marginBottom: '30px' }}>
      Have a question or need assistance? Reach out to our support team and we'll get back to you as soon as possible.
    </p>
    <form style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} onSubmit={(e) => { e.preventDefault(); alert('Message sent!'); }}>
      <div>
        <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 600, color: 'var(--navy)' }}>Name</label>
        <input type="text" required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid rgba(11,42,78,0.2)', background: 'rgba(255,255,255,0.6)', color: 'var(--text)' }} />
      </div>
      <div>
        <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 600, color: 'var(--navy)' }}>Email</label>
        <input type="email" required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid rgba(11,42,78,0.2)', background: 'rgba(255,255,255,0.6)', color: 'var(--text)' }} />
      </div>
      <div>
        <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 600, color: 'var(--navy)' }}>Message</label>
        <textarea required rows="5" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid rgba(11,42,78,0.2)', background: 'rgba(255,255,255,0.6)', color: 'var(--text)' }}></textarea>
      </div>
      <button type="submit" className="btn btn-citizen" style={{ alignSelf: 'flex-start' }}>Send Message</button>
    </form>
  </PageWrapper>
);
