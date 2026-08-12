import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { useModal } from '../components/ModalProvider';

const Dashboard = () => {
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('Upcoming');
  const navigate = useNavigate();
  const { showAlert } = useModal();
  
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));

  const fetchData = async () => {
    try {
      const [bookRes] = await Promise.all([
        fetch('http://localhost:5000/api/bookings', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      const data = await bookRes.json();
      if (Array.isArray(data)) {
        setBookings(data);
      } else {
        console.error('API Error:', data);
        setBookings([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!token) return navigate('/login');
    fetchData();
  }, [token, navigate]);

  const handleViewBooking = (b) => {
    const entryDate = new Date(b.entry_time);
    const exitDate = b.exit_time ? new Date(b.exit_time) : null;
    let message = `Station: ${b.Slot?.Station?.name}\nSlot: ${b.Slot?.slot_number} (Floor ${b.Slot?.floor_number})\nVehicle: ${b.Vehicle?.vehicle_number} (${b.Vehicle?.vehicle_type})\n\nEntry Time: ${entryDate.toLocaleString()}`;
    
    if (exitDate) {
      message += `\nExit Time: ${exitDate.toLocaleString()}\nTotal Amount: ₹${b.total_amount?.toFixed(2) || '0.00'}`;
    }
    
    showAlert('Booking Details', message);
  };

  const getStatusPill = (status) => {
    if (status === 'Upcoming') return <span className="pill pill-amber">Upcoming</span>;
    if (status === 'Active') return <span className="pill pill-green">Active</span>;
    if (status === 'Completed') return <span className="pill pill-grey">Completed</span>;
    return <span className="pill pill-grey">{status}</span>;
  };

  const filteredBookings = bookings.filter(b => {
    if (activeTab === 'Upcoming') return b.status === 'Upcoming';
    if (activeTab === 'Active') return b.status === 'Active';
    if (activeTab === 'Past') return b.status === 'Completed';
    return true;
  });

  return (
    <div className="animate-fade-in">
      <Header />
      <div className="app-body">
        
        <div className="admin-top">
          <div>
            <h2>My Bookings</h2>
            <div className="sub">Manage your upcoming and past reservations.</div>
          </div>
          <div style={{display: 'flex', gap: '10px'}}>
            <button className="btn btn-primary" onClick={() => navigate('/')}>+ New Booking</button>
          </div>
        </div>

        <div className="tabs-row">
          <button className={`tab-btn ${activeTab === 'Upcoming' ? 'active' : ''}`} onClick={() => setActiveTab('Upcoming')}>Upcoming</button>
          <button className={`tab-btn ${activeTab === 'Active' ? 'active' : ''}`} onClick={() => setActiveTab('Active')}>Active</button>
          <button className={`tab-btn ${activeTab === 'Past' ? 'active' : ''}`} onClick={() => setActiveTab('Past')}>Past</button>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="text-muted" style={{padding: '20px'}}>No {activeTab.toLowerCase()} bookings found.</div>
        ) : (
          filteredBookings.map(b => (
            <div key={b.booking_id} className="card booking-row">
              <div className={`stall-badge sm ${b.status === 'Completed' ? 'occupied' : 'available'}`}>
                <div className="num">{b.Slot?.slot_number}</div>
              </div>
              <div className="info">
                <div className="t">{b.Slot?.Station?.name} — Floor {b.Slot?.floor_number}</div>
                <div className="m">
                  {new Date(b.booking_date).toLocaleDateString()} · {new Date(b.entry_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} · {b.Vehicle?.vehicle_number}
                </div>
              </div>
              {getStatusPill(b.status)}
              <div className="row-actions">
                <button className="btn btn-outline btn-sm" onClick={() => handleViewBooking(b)}>View</button>
                {b.status === 'Upcoming' && <button className="btn btn-danger btn-sm">Cancel</button>}
              </div>
            </div>
          ))
        )}

      </div>
    </div>
  );
};

export default Dashboard;
