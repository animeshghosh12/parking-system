import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { useModal } from '../components/ModalProvider';

const Profile = () => {
  const navigate = useNavigate();
  const { showConfirm, showAlert } = useModal();
  const fileInputRef = useRef(null);

  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    gender: '',
    dob: '',
    photo: ''
  });

  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) return navigate('/login');
    fetchProfile();
    // eslint-disable-next-line
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        localStorage.setItem('user', JSON.stringify(data));
        setFormData({
          full_name: data.full_name || '',
          email: data.email || '',
          phone: data.phone || '',
          address: data.address || '',
          gender: data.gender || '',
          dob: data.dob || '',
          photo: data.photo || ''
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    showConfirm('Log Out', 'Are you sure you want to log out?', () => {
      localStorage.clear();
      navigate('/login');
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photo: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/auth/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setIsEditing(false);
        fetchProfile();
        showAlert('Success', 'Profile updated successfully!');
      } else {
        const data = await res.json();
        showAlert('Error', data.error || 'Failed to update profile');
      }
    } catch (err) {
      showAlert('Error', 'An error occurred while saving.');
    }
  };

  if (!user) return null;

  return (
    <div className="animate-fade-in" style={{minHeight: '100vh', background: 'var(--bg)', paddingBottom: '40px'}}>
      <Header />
      <div className="app-body" style={{paddingTop: '30px', maxWidth: '800px', margin: '0 auto'}}>
        <div className="breadcrumb-back" onClick={() => navigate(-1)}>← Back</div>
        
        <div className="card" style={{overflow: 'hidden'}}>
          {/* Header Banner */}
          <div style={{height: '140px', background: 'linear-gradient(135deg, var(--navy) 0%, var(--navy-2) 100%)'}}></div>
          
          <div style={{padding: '0 32px 32px', marginTop: '-60px', position: 'relative'}}>
            {/* Avatar Section */}
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px'}}>
              <div style={{position: 'relative'}}>
                <div style={{
                  width: '120px', height: '120px', borderRadius: '50%', background: '#fff',
                  border: '4px solid #fff', boxShadow: 'var(--shadow)', overflow: 'hidden',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '42px', fontWeight: 700, color: 'var(--navy)'
                }}>
                  {isEditing && formData.photo ? (
                    <img src={formData.photo} alt="Profile" style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                  ) : !isEditing && user.photo ? (
                    <img src={user.photo} alt="Profile" style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                  ) : (
                    user.full_name?.charAt(0).toUpperCase()
                  )}
                </div>
                {isEditing && (
                  <button 
                    type="button"
                    style={{
                      position: 'absolute', bottom: 0, right: 0, background: 'var(--amber)', color: 'var(--navy)',
                      border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    title="Change Photo"
                  >
                    ✎
                  </button>
                )}
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} style={{display: 'none'}} />
              </div>

              {!isEditing ? (
                <button className="btn btn-outline" onClick={() => setIsEditing(true)}>Edit Profile</button>
              ) : (
                <div style={{display: 'flex', gap: '10px'}}>
                  <button className="btn btn-outline" onClick={() => { setIsEditing(false); fetchProfile(); }}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleSave}>Save Changes</button>
                </div>
              )}
            </div>

            {/* Profile Content */}
            {!isEditing ? (
              <div>
                <h1 style={{margin: '0 0 6px 0', fontSize: '28px', color: 'var(--navy)'}}>{user.full_name}</h1>
                <div style={{color: 'var(--slate)', fontSize: '15px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px'}}>
                  <span>{user.email}</span>
                  <span style={{color: 'var(--border)'}}>|</span>
                  <span className="pill pill-grey">{user.role}</span>
                </div>

                <div className="grid-2" style={{marginTop: '32px', rowGap: '20px'}}>
                  <div>
                    <div style={{fontSize: '12px', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px'}}>Phone Number</div>
                    <div style={{fontSize: '15px', fontWeight: 500}}>{user.phone || '-'}</div>
                  </div>
                  <div>
                    <div style={{fontSize: '12px', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px'}}>Gender</div>
                    <div style={{fontSize: '15px', fontWeight: 500}}>{user.gender || '-'}</div>
                  </div>
                  <div>
                    <div style={{fontSize: '12px', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px'}}>Date of Birth</div>
                    <div style={{fontSize: '15px', fontWeight: 500}}>{user.dob || '-'}</div>
                  </div>
                  <div>
                    <div style={{fontSize: '12px', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px'}}>Member Since</div>
                    <div style={{fontSize: '15px', fontWeight: 500}}>{user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}</div>
                  </div>
                  <div style={{gridColumn: '1 / -1'}}>
                    <div style={{fontSize: '12px', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px'}}>Address</div>
                    <div style={{fontSize: '15px', fontWeight: 500}}>{user.address || '-'}</div>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSave} style={{marginTop: '20px'}}>
                <div className="grid-2" style={{gap: '16px'}}>
                  <div className="field">
                    <label>Full Name *</label>
                    <input required value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} />
                  </div>
                  <div className="field">
                    <label>Email Address *</label>
                    <input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                  </div>
                  <div className="field">
                    <label>Mobile Number</label>
                    <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                  </div>
                  <div className="field">
                    <label>Gender</label>
                    <select value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})}>
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Date of Birth</label>
                    <input type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} />
                  </div>
                  <div className="field" style={{gridColumn: '1 / -1'}}>
                    <label>Address</label>
                    <input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Full residential address" />
                  </div>
                </div>
              </form>
            )}

          </div>
          
          <div style={{background: '#f8fafc', padding: '20px 32px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end'}}>
             <button className="btn btn-outline" style={{borderColor: 'var(--red)', color: 'var(--red)'}} onClick={handleLogout}>
               Log Out
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
