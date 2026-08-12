import React from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import Header from '../components/Header';

const Confirmation = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { bookingId } = useParams();

  if (!state || !state.slot) {
    navigate('/dashboard');
    return null;
  }

  const { slot, station, bookingData, total } = state;

  return (
    <div className="animate-fade-in">
      <Header />
      <div className="app-body">
        <div className="ticket-wrap">
          <div className="ticket">
            <div className="ticket-main">
              <div className="check-circle">✓</div>
              <h2 style={{margin: '0 0 4px', fontSize: '21px'}}>Booking confirmed</h2>
              <div style={{color: 'var(--muted)', fontSize: '13.5px', marginBottom: '18px'}}>A confirmation has been sent to your email.</div>
              
              <div className="detail-list">
                <div className="row"><span className="k">Location</span><span className="v">{station.name}</span></div>
                <div className="row"><span className="k">Slot</span><span className="v mono">{slot.slot_number}{station.type !== 'open_lot' && ` · Floor ${slot.floor_number}`}</span></div>
                <div className="row"><span className="k">Date & time</span><span className="v">{bookingData.entry_date} · {bookingData.entry_time}</span></div>
                <div className="row"><span className="k">Duration</span><span className="v">{bookingData.duration} hours</span></div>
                <div className="row"><span className="k">Amount paid</span><span className="v">₹{(total + 0.75 + (total * 0.08)).toFixed(2)}</span></div>
              </div>

              <div style={{display: 'flex', gap: '10px', marginTop: '20px'}}>
                <button className="btn btn-outline btn-sm">Download Receipt</button>
                <button className="btn btn-outline btn-sm">Add to Calendar</button>
                <button className="btn btn-outline btn-sm">Get Directions</button>
              </div>
            </div>
            
            <div className="perf">
              <div className="ticket-stub">
                <div className="qr-box"></div>
                <div style={{textAlign: 'center'}}>
                  <div style={{fontSize: '10px', color: '#8FA3C4', letterSpacing: '.06em'}}>BOOKING ID</div>
                  <div className="mono" style={{fontWeight: 700}}>SS-{bookingId}</div>
                </div>
                <button className="btn btn-primary btn-sm btn-block" onClick={() => navigate('/dashboard')}>View My Bookings</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Confirmation;
