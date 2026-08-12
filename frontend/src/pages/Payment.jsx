import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Header from '../components/Header';

const Payment = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [loading, setLoading] = useState(false);

  if (!state || !state.slot) {
    navigate('/');
    return null;
  }

  const { slot, station, bookingData, total } = state;
  const token = localStorage.getItem('token');

  const handlePayment = async () => {
    setLoading(true);
    try {
      // 1. Create the booking
      let entryDT = new Date(`${bookingData.entry_date}T${bookingData.entry_time}`);
      
      const resBook = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          vehicle_id: bookingData.vehicle_id,
          slot_id: slot.slot_id,
          entry_time: entryDT.toISOString(),
          booking_date: bookingData.entry_date
        })
      });
      
      const bookData = await resBook.json();
      if (!resBook.ok) throw new Error(bookData.error || 'Failed to book slot');

      // 2. Complete payment (Checkout)
      const resPay = await fetch(`http://localhost:5000/api/bookings/${bookData.booking_id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ payment_method: 'Card' })
      });

      if (!resPay.ok) throw new Error('Payment failed');

      navigate(`/confirmation/${bookData.booking_id}`, { state: { booking: bookData, slot, station, total, bookingData } });
    } catch (err) {
      alert(err.message);
    }
    setLoading(false);
  };

  const serviceFee = 0.75;
  const tax = total * 0.08;
  const finalTotal = total + serviceFee + tax;

  return (
    <div className="animate-fade-in">
      <Header />
      <div className="app-body" style={{paddingTop: '26px'}}>
        <div className="breadcrumb-back" onClick={() => navigate(-1)}>← Back</div>
        <div className="pay-layout">
          
          <div className="card" style={{padding: '24px'}}>
            <div className="section-title">Payment method</div>
            <div className="method-tabs">
              <div className="method-tab active">💳 Card</div>
              <div className="method-tab">📱 UPI</div>
              <div className="method-tab">👛 Wallet</div>
            </div>
            <div className="grid-2">
              <div className="field" style={{gridColumn: '1/3'}}><label>Card holder name</label><input placeholder="Jordan Lee" /></div>
              <div className="field" style={{gridColumn: '1/3'}}><label>Card number</label><input placeholder="1234 5678 9012 3456" /></div>
              <div className="field"><label>Expiry</label><input placeholder="MM/YY" /></div>
              <div className="field"><label>CVV</label><input placeholder="•••" type="password" /></div>
            </div>
            <div className="check-row" style={{marginTop: '16px'}}>
              <input type="checkbox" defaultChecked style={{marginTop: '2px', width: 'auto'}} />
              <span>Save this card for future bookings.</span>
            </div>
          </div>

          <div className="card" style={{padding: '22px'}}>
            <div className="section-title">Order summary</div>
            <div style={{display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px'}}>
              <div className="stall-badge sm available"><div className="num">{slot.slot_number}</div></div>
              <div style={{fontSize: '13px'}}>
                <div style={{fontWeight: 700}}>{station.name}</div>
                <div style={{color: 'var(--muted)'}}>{bookingData.entry_date} · {bookingData.entry_time} · {bookingData.duration} hrs</div>
              </div>
            </div>
            <div className="summary-row"><span>Subtotal</span><span>₹{total.toFixed(2)}</span></div>
            <div className="summary-row"><span>Service fee</span><span>₹{serviceFee.toFixed(2)}</span></div>
            <div className="summary-row"><span>Tax</span><span>₹{tax.toFixed(2)}</span></div>
            <div className="summary-row total"><span>Total</span><span>₹{finalTotal.toFixed(2)}</span></div>
            <button className="btn btn-primary btn-block" style={{marginTop: '16px'}} onClick={handlePayment} disabled={loading}>
              {loading ? 'Processing...' : `Pay ₹${finalTotal.toFixed(2)} & Confirm Booking`}
            </button>
            <div className="trust-note">🔒 Secured by 256-bit encryption</div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Payment;
