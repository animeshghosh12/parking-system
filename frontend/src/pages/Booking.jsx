import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import Header from '../components/Header';

const Booking = () => {
  const { slotId } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [vehicles, setVehicles] = useState([]);
  const [bookingType, setBookingType] = useState('Live'); // 'Live' or 'Reservation'
  const [bookingData, setBookingData] = useState({ vehicle_id: '', entry_date: new Date().toISOString().split('T')[0], entry_time: '10:00', duration: 1 });

  const token = localStorage.getItem('token');
  const slot = state?.slot;
  const station = state?.station;

  useEffect(() => {
    if (!token) return navigate('/login');
    if (!slot) return navigate('/');

    fetch('http://localhost:5000/api/vehicles', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => {
        setVehicles(data);
        if (data.length > 0) setBookingData(prev => ({ ...prev, vehicle_id: data[0].vehicle_id }));
      });
  }, [token, navigate, slot]);

  if (!slot) return null;

  const rate = slot.slot_type === 'Car' ? station.car_rate : slot.slot_type === 'Bike' ? station.bike_rate : slot.slot_type === 'Bicycle' ? station.bicycle_rate : slot.slot_type === 'Scooty' ? station.bike_rate : slot.slot_type === 'EV' ? station.ev_rate : station.other_rate;
  const initialPayment = rate; // 1 hour upfront

  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (!bookingData.vehicle_id) return alert('Please add a vehicle first in your dashboard.');
    
    setLoading(true);
    try {
      let entryDT = new Date();
      let expectedExitDT = null;

      if (bookingType === 'Reservation') {
        entryDT = new Date(`${bookingData.entry_date}T${bookingData.entry_time}`);
        expectedExitDT = new Date(entryDT.getTime() + bookingData.duration * 60 * 60 * 1000);
      }

      const resBook = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          vehicle_id: bookingData.vehicle_id,
          slot_id: slot.slot_id,
          booking_type: bookingType,
          entry_time: entryDT.toISOString(),
          expected_exit_time: expectedExitDT ? expectedExitDT.toISOString() : null,
          booking_date: bookingData.entry_date
        })
      });
      
      const bookData = await resBook.json();
      if (!resBook.ok) throw new Error(bookData.error || 'Failed to book slot');

      navigate(`/confirmation/${bookData.booking_id}`, { state: { booking: bookData, slot, station, total: initialPayment, bookingData } });
    } catch (err) {
      alert(err.message);
    }
    setLoading(false);
  };

  return (
    <div className="animate-fade-in">
      <Header />
      <div className="app-body" style={{paddingTop: '26px'}}>
        <div className="breadcrumb-back" onClick={() => navigate(-1)}>← Back to results</div>
        <div className="booking-layout">
          
          <div className="card detail-card">
            <div className="stall-badge available" style={{width: '100%', padding: '16px'}}>
              <div className="num" style={{fontSize: '26px'}}>{slot.slot_number}</div>
              <div className="sub">{station.name}</div>
            </div>
            <div className="detail-list">
              {station.type !== 'open_lot' && <div className="row"><span className="k">Floor</span><span className="v">{slot.floor_number}</span></div>}
              <div className="row"><span className="k">Type</span><span className="v">{slot.slot_type}</span></div>
              <div className="row"><span className="k">Rate</span><span className="v">₹{rate.toFixed(2)} / hour</span></div>
              <div className="row"><span className="k">Status</span><span className="pill pill-green">Available</span></div>
            </div>
          </div>

          <div className="card" style={{padding: '24px'}}>
            <div className="section-title">Booking options</div>
            <div className="tabs-row" style={{marginBottom: '20px'}}>
              <button type="button" className={`tab-btn ${bookingType === 'Live' ? 'active' : ''}`} onClick={() => setBookingType('Live')}>Book Now (Live)</button>
              <button type="button" className={`tab-btn ${bookingType === 'Reservation' ? 'active' : ''}`} onClick={() => setBookingType('Reservation')}>Reserve for Later</button>
            </div>

            <div className="grid-2">
              <div className="field">
                <label>Vehicle</label>
                <select value={bookingData.vehicle_id} onChange={e => setBookingData({...bookingData, vehicle_id: e.target.value})}>
                  {vehicles.length === 0 ? <option value="">No vehicles found</option> : vehicles.map(v => (
                    <option key={v.vehicle_id} value={v.vehicle_id}>{v.vehicle_number} ({v.model || v.vehicle_type})</option>
                  ))}
                </select>
              </div>

              {bookingType === 'Reservation' && (
                <>
                  <div className="field"><label>Entry date</label><input type="date" value={bookingData.entry_date} onChange={e => setBookingData({...bookingData, entry_date: e.target.value})} /></div>
                  <div className="field"><label>Entry time</label><input type="time" value={bookingData.entry_time} onChange={e => setBookingData({...bookingData, entry_time: e.target.value})} /></div>
                  <div className="field">
                    <label>Duration (hours)</label>
                    <div className="stepper">
                      <button onClick={() => setBookingData({...bookingData, duration: Math.max(1, bookingData.duration - 1)})}>−</button>
                      <span className="mono" style={{fontWeight: 700}}>{bookingData.duration}</span>
                      <button onClick={() => setBookingData({...bookingData, duration: bookingData.duration + 1})}>+</button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="total-box">
              <div><div className="lbl">Initial Payment (1st Hour)</div><div className="amt">₹{initialPayment.toFixed(2)}</div></div>
              <div style={{fontSize: '12px', color: '#AFC0DA', textAlign: 'right'}}>
                Remaining balance will be<br/>calculated upon exit.
              </div>
            </div>

            <div style={{display: 'flex', gap: '12px'}}>
              <button className="btn btn-outline" onClick={() => navigate(-1)}>Cancel</button>
              <button className="btn btn-primary btn-block" onClick={handleContinue} disabled={loading}>
                {loading ? 'Processing...' : 'Confirm Booking (Payment Bypassed)'}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Booking;
