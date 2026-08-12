import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useModal } from '../components/ModalProvider';
import indiaData from '../data/indiaStates.json';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in leaflet with webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const AdminDashboard = () => {
  const user = JSON.parse(localStorage.getItem('user'));
  const [activeTab, setActiveTab] = useState(user?.role === 'WORKER' ? 'manual' : 'dashboard');
  const [stats, setStats] = useState({ total_slots: 0, occupied_slots: 0, available_slots: 0, today_revenue: 0, active_bookings: 0 });
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stations, setStations] = useState([]);
  const [dbUsers, setDbUsers] = useState([]);
  const [dbVehicles, setDbVehicles] = useState([]);
  const [globalStationFilter, setGlobalStationFilter] = useState('');
  const [dbActiveTab, setDbActiveTab] = useState('users');
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useModal();

  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token || user?.role === 'USER') {
      navigate('/login');
      return;
    }
    fetchData();
  }, [token, navigate]);


  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportSearchQuery, setReportSearchQuery] = useState('');
  const [receiptToPrint, setReceiptToPrint] = useState(null);
  const [manualBooking, setManualBooking] = useState({ guest_name: '', guest_phone: '', guest_vehicle_number: '', guest_vehicle_type: 'Car', slot_id: '', booking_type: 'Live', expected_exit_time: '', booking_date: new Date().toISOString().split('T')[0] });
  const [selectedManualSlot, setSelectedManualSlot] = useState(null);

  const handleManualBooking = async (e) => {
    e.preventDefault();
    if (!selectedManualSlot) {
      showAlert('Warning', 'Please select a slot from the grid first');
      return;
    }
    const payload = { ...manualBooking, slot_id: selectedManualSlot.slot_id };
    try {
      const res = await fetch('http://localhost:5000/api/admin/bookings/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showAlert('Success', 'Manual booking successful!');
        setManualBooking({ guest_name: '', guest_phone: '', guest_vehicle_number: '', guest_vehicle_type: 'Car', slot_id: '', booking_type: 'Live', expected_exit_time: '', booking_date: new Date().toISOString().split('T')[0] });
        setSelectedManualSlot(null);
        fetchData();
        setActiveTab('dashboard'); // Redirect to dashboard to see it
      } else {
        const data = await res.json();
        showAlert('Error', data.error || 'Booking failed');
      }
    } catch(err) { console.error(err); }
  };

  const fetchData = async () => {
    try {
      const fetches = [
        fetch('http://localhost:5000/api/admin/slots', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:5000/api/stations/my-stations', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:5000/api/admin/bookings', { headers: { 'Authorization': `Bearer ${token}` } })
      ];
      
      if (user?.role === 'SUPER_ADMIN') {
        fetches.push(fetch('http://localhost:5000/api/admin/users', { headers: { 'Authorization': `Bearer ${token}` } }));
        fetches.push(fetch('http://localhost:5000/api/admin/vehicles', { headers: { 'Authorization': `Bearer ${token}` } }));
      }

      const results = await Promise.all(fetches);
      
      if (results[0].ok) setSlots(await results[0].json());
      if (results[1].ok) setStations(await results[1].json());
      if (results[2].ok) setBookings(await results[2].json());
      
      if (user?.role === 'SUPER_ADMIN') {
        if (results[3] && results[3].ok) setDbUsers(await results[3].json());
        if (results[4] && results[4].ok) setDbVehicles(await results[4].json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredStations = globalStationFilter ? stations.filter(s => s.station_id === parseInt(globalStationFilter)) : stations;
  const filteredSlots = globalStationFilter ? slots.filter(s => s.station_id === parseInt(globalStationFilter)) : slots;
  const filteredBookings = globalStationFilter ? bookings.filter(b => b.Slot?.station_id === parseInt(globalStationFilter)) : bookings;

  const dynamicStats = {
    total_slots: filteredSlots.length,
    occupied_slots: filteredSlots.filter(s => s.status === 'Occupied').length,
    active_bookings: filteredBookings.filter(b => b.status === 'Active').length,
    today_revenue: filteredBookings.filter(b => b.status === 'Active').length * 25.50
  };

  const renderTop = (title, subtitle) => (
    <div className="admin-top" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
      <div><h2>{title}</h2><div className="sub">{subtitle}</div></div>
      {stations.length > 0 && (
        <select className="field" style={{padding: '9px 12px', border: '1.5px solid var(--border)', borderRadius: '8px', minWidth: '220px'}} value={globalStationFilter} onChange={e => setGlobalStationFilter(e.target.value)}>
          {user?.role === 'SUPER_ADMIN' && <option value="">All Stations</option>}
          {stations.map(st => <option key={st.station_id} value={st.station_id}>{st.name}</option>)}
        </select>
      )}
    </div>
  );

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const renderDashboard = () => (
    <>
      {renderTop('Dashboard', `Live overview for ${user?.role === 'SUPER_ADMIN' ? 'All Stations' : 'My Stations'}`)}
      
      <div className="kpi-grid">
        <div className="card kpi-card"><div className="lbl">Total Slots</div><div className="val">{dynamicStats.total_slots}</div><div className="delta" style={{color:'var(--muted)'}}>Across selected stations</div></div>
        <div className="card kpi-card"><div className="lbl">Occupied Now</div><div className="val">{dynamicStats.occupied_slots}</div><div className="delta" style={{color:'var(--red)'}}>▲ {dynamicStats.total_slots > 0 ? Math.round((dynamicStats.occupied_slots/dynamicStats.total_slots)*100) : 0}% occupancy</div></div>
        <div className="card kpi-card"><div className="lbl">Today's Revenue</div><div className="val">₹{dynamicStats.today_revenue?.toFixed(2) || '0.00'}</div><div className="delta" style={{color:'var(--green)'}}>▲ 12% vs yesterday</div></div>
        <div className="card kpi-card"><div className="lbl">Active Bookings</div><div className="val">{dynamicStats.active_bookings || 0}</div><div className="delta" style={{color:'var(--muted)'}}>Currently active</div></div>
      </div>

      <div className="two-col">
        <div className="card" style={{padding: '20px'}}>
          <div className="section-title">Occupancy snapshot</div>
          <div className="legend">
            <div className="item"><span className="sw" style={{background: 'var(--green)'}}></span>Available</div>
            <div className="item"><span className="sw" style={{background: 'var(--red)'}}></span>Occupied</div>
            <div className="item"><span className="sw" style={{background: 'var(--amber-dark)'}}></span>Reserved</div>
          </div>
          <div className="slot-grid">
            {filteredSlots.slice(0, 30).map((s, i) => (
              <div key={s.slot_id} className={`stall-badge sm ${s.status === 'Available' ? 'available' : s.status === 'Reserved' ? 'reserved' : 'occupied'}`}>
                <div className="num">{s.slot_number.replace(/[^0-9]/g, '').substring(0,2) || (i+1)}</div>
              </div>
            ))}
          </div>
          <button className="btn btn-text" onClick={() => setActiveTab('slots')} style={{marginTop: '14px', paddingLeft: 0}}>View all slots →</button>
        </div>

        <div className="card" style={{padding: '20px'}}>
          <div className="section-title">Recent bookings</div>
          <table className="admin-table">
            <thead>
              <tr><th>Slot</th><th>User</th><th>Status</th></tr>
            </thead>
            <tbody>
              {filteredBookings.slice(0,5).map(b => (
                <tr key={b.booking_id}>
                  <td className="mono">{b.Slot?.slot_number}</td>
                  <td>{b.User?.full_name?.split(' ')[0] || 'User'}</td>
                  <td><span className={`pill ${b.status === 'Active' ? 'pill-green' : b.status === 'Upcoming' ? 'pill-amber' : 'pill-grey'}`}>{b.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const [newStation, setNewStation] = useState({ 
    name: '', location: '', city: '', type: 'building', capacity: 100, opening_time: '00:00', closing_time: '23:59', 
    bicycle_rate: 10, bike_rate: 20, car_rate: 50, ev_rate: 60, other_rate: 40,
    owner_name: '', father_name: '', aadhar_no: '', mobile_no: '',
    state: '', district: '', police_station: '', post_office: '', village_ward: '', landmark: ''
  });

  const handleAddStation = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/stations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newStation)
      });
      if (res.ok) {
        showAlert('Success', 'Station Created!');
        setNewStation({ 
          name: '', location: '', city: '', type: 'building', capacity: 100, opening_time: '00:00', closing_time: '23:59', 
          bicycle_rate: 10, bike_rate: 20, car_rate: 50, ev_rate: 60, other_rate: 40,
          owner_name: '', father_name: '', aadhar_no: '', mobile_no: '',
          state: '', district: '', police_station: '', post_office: '', village_ward: '', landmark: ''
        });
        setGlobalStationFilter('');
        fetchData();
      } else {
        const data = await res.json();
        showAlert('Error', data.error || 'Failed to create station');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const renderStations = () => (
    <>
      {renderTop('Manage Stations', 'Configure your parking lots and rates')}
      <div className="card" style={{padding: '20px', marginBottom: '24px'}}>
        <div className="section-title">Add New Station</div>
        <form onSubmit={handleAddStation}>
          <div className="section-title" style={{fontSize: '13px', marginTop: '10px'}}>Owner Details</div>
          <div className="grid-2" style={{marginBottom: '16px'}}>
            <div className="field"><label>Owner Name</label><input required value={newStation.owner_name} onChange={e=>setNewStation({...newStation, owner_name:e.target.value})} placeholder="Owner Full Name" /></div>
            <div className="field"><label>Father's Name</label><input required value={newStation.father_name} onChange={e=>setNewStation({...newStation, father_name:e.target.value})} /></div>
            <div className="field"><label>Aadhar Number</label><input required value={newStation.aadhar_no} onChange={e=>setNewStation({...newStation, aadhar_no:e.target.value})} placeholder="12-digit Aadhar" /></div>
            <div className="field"><label>Mobile Number</label><input required value={newStation.mobile_no} onChange={e=>setNewStation({...newStation, mobile_no:e.target.value})} /></div>
          </div>

          <div className="section-title" style={{fontSize: '13px'}}>Station Setup</div>
          <div className="grid-2" style={{marginBottom: '16px'}}>
            <div className="field"><label>Station Name</label><input required value={newStation.name} onChange={e=>setNewStation({...newStation, name:e.target.value})} placeholder="e.g. Central Railway Parking" /></div>
            <div className="field"><label>Type</label><select value={newStation.type} onChange={e=>setNewStation({...newStation, type:e.target.value})}><option value="building">Building (Multi-floor)</option><option value="open_lot">Open Lot / Ground Level</option></select></div>
            <div className="field"><label>Capacity</label><input type="number" required value={newStation.capacity} onChange={e=>setNewStation({...newStation, capacity:e.target.value})} /></div>
          </div>

          <div className="section-title" style={{fontSize: '13px'}}>Full Location Details</div>
          <div className="grid-2" style={{marginBottom: '16px'}}>
            <div className="field">
              <label>State</label>
              <select required value={newStation.state} onChange={e => setNewStation({...newStation, state: e.target.value, district: ''})}>
                <option value="">Select State</option>
                {indiaData.states.map(s => <option key={s.state} value={s.state}>{s.state}</option>)}
              </select>
            </div>
            <div className="field">
              <label>District</label>
              <select required value={newStation.district} onChange={e => setNewStation({...newStation, district: e.target.value})} disabled={!newStation.state}>
                <option value="">Select District</option>
                {newStation.state && indiaData.states.find(s => s.state === newStation.state)?.districts.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="field"><label>City</label><input required value={newStation.city} onChange={e=>setNewStation({...newStation, city:e.target.value})} /></div>
            <div className="field"><label>Police Station</label><input required value={newStation.police_station} onChange={e=>setNewStation({...newStation, police_station:e.target.value})} /></div>
            <div className="field"><label>Post Office</label><input required value={newStation.post_office} onChange={e=>setNewStation({...newStation, post_office:e.target.value})} /></div>
            <div className="field"><label>Village / Ward</label><input required value={newStation.village_ward} onChange={e=>setNewStation({...newStation, village_ward:e.target.value})} /></div>
            <div className="field"><label>Nearest Landmark</label><input required value={newStation.landmark} onChange={e=>setNewStation({...newStation, landmark:e.target.value})} /></div>
            <div className="field"><label>Full Address</label><input required value={newStation.location} onChange={e=>setNewStation({...newStation, location:e.target.value})} /></div>
          </div>

          <div className="section-title" style={{fontSize: '13px'}}>Photos & Payment</div>
          <div className="grid-2" style={{marginBottom: '16px'}}>
            <div className="field"><label>Parking Photos (Max 3)</label><input type="file" multiple accept="image/*" /></div>
            <div className="field"><label>Registration Fee</label><div style={{padding: '10px', background: '#f8fafc', borderRadius: '6px', border: '1px solid var(--border)', fontWeight: 600, color: 'var(--green)'}}>₹100 (Payment Bypassed)</div></div>
          </div>

          <div className="section-title" style={{fontSize: '13px'}}>Pricing (₹ per hour)</div>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px', marginBottom: '24px'}}>
            <div className="field"><label>Bicycle</label><input type="number" required value={newStation.bicycle_rate} onChange={e=>setNewStation({...newStation, bicycle_rate:e.target.value})} /></div>
            <div className="field"><label>Bike/Scooty</label><input type="number" required value={newStation.bike_rate} onChange={e=>setNewStation({...newStation, bike_rate:e.target.value})} /></div>
            <div className="field"><label>Car</label><input type="number" required value={newStation.car_rate} onChange={e=>setNewStation({...newStation, car_rate:e.target.value})} /></div>
            <div className="field"><label>EV</label><input type="number" required value={newStation.ev_rate} onChange={e=>setNewStation({...newStation, ev_rate:e.target.value})} /></div>
            <div className="field"><label>Other</label><input type="number" required value={newStation.other_rate} onChange={e=>setNewStation({...newStation, other_rate:e.target.value})} /></div>
          </div>
          <button type="submit" className="btn btn-primary">Create Station</button>
        </form>
      </div>

      <div className="section-title">My Stations</div>
      <table className="admin-table">
        <thead><tr><th>Name</th><th>City</th><th>Type</th><th>Capacity</th><th>Action</th></tr></thead>
        <tbody>
          {filteredStations.map(st => (
            <tr key={st.station_id}>
              <td>{st.name}</td>
              <td>{st.city}</td>
              <td>{st.type === 'building' ? 'Building' : 'Open Lot'}</td>
              <td>{st.capacity}</td>
              <td>
                <button className="btn btn-outline" style={{padding: '4px 10px', fontSize: '12px', color: 'var(--red)', borderColor: 'rgba(217,59,59,.3)'}} onClick={() => handleDeleteStation(st.station_id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );

  const [newSlot, setNewSlot] = useState({ station_id: '', slot_number: '', floor_number: 1, slot_type: 'Car' });

  const handleAddSlot = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/admin/slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newSlot)
      });
      if (res.ok) {
        showAlert('Success', 'Slot added');
        setNewSlot({...newSlot, slot_number: ''});
        fetchData();
      } else showAlert('Error', 'Failed to add slot');
    } catch (err) {
      console.error(err);
    }
  };

  const [editingSlot, setEditingSlot] = useState(null);
  const [selectedVehicleType, setSelectedVehicleType] = useState(null);

  const handleUpdateSlot = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/slots/${editingSlot.slot_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editingSlot)
      });
      if (res.ok) {
        setEditingSlot(null);
        fetchData();
      }
    } catch(err) { console.error(err); }
  };

  const handleDeleteSlot = async () => {
    showConfirm('Delete Slot', 'Are you sure you want to delete this slot?', async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/slots/${editingSlot.slot_id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setEditingSlot(null);
          fetchData();
          showAlert('Success', 'Slot deleted successfully');
        } else {
          const data = await res.json();
          showAlert('Error', data.error || 'Failed to delete slot');
        }
      } catch(err) { console.error(err); }
    });
  };

  const handleDeleteStation = async (id) => {
    showConfirm('Delete Station', 'Are you sure you want to permanently delete this station and all its slots?', async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/stations/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          showAlert('Success', 'Station deleted');
          fetchData();
        } else {
          const data = await res.json();
          showAlert('Error', data.error || 'Failed to delete');
        }
      } catch(err) { console.error(err); }
    });
  };

  const handleDeleteBooking = async (id) => {
    showConfirm('Delete Booking', 'Are you sure you want to permanently delete this booking?', async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/admin/bookings/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          showAlert('Success', 'Booking deleted');
          fetchData();
        } else {
          const data = await res.json();
          showAlert('Error', data.error || 'Failed to delete');
        }
      } catch(err) { console.error(err); }
    });
  };

  const handleDeleteUser = async (id) => {
    showConfirm('Delete User', 'Are you sure you want to permanently delete this user and all associated data?', async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/admin/users/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          showAlert('Success', 'User deleted');
          fetchData();
        } else {
          const data = await res.json();
          showAlert('Error', data.error || 'Failed to delete user');
        }
      } catch(err) { console.error(err); }
    });
  };

  const handleDeleteVehicle = async (id) => {
    showConfirm('Delete Vehicle', 'Are you sure you want to permanently delete this vehicle?', async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/admin/vehicles/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          showAlert('Success', 'Vehicle deleted');
          fetchData();
        } else {
          const data = await res.json();
          showAlert('Error', data.error || 'Failed to delete vehicle');
        }
      } catch(err) { console.error(err); }
    });
  };

  const renderSlots = () => {
    const selectedStation = filteredStations.find(st => st.station_id === parseInt(newSlot.station_id)) || filteredStations[0];
    const isBuilding = selectedStation ? selectedStation.type === 'building' : true;

    const vehicleTypes = [...new Set(filteredSlots.map(s => s.slot_type))];
    const vehicleStats = vehicleTypes.map(type => {
      const typeSlots = filteredSlots.filter(s => s.slot_type === type);
      return {
        type,
        total: typeSlots.length,
        available: typeSlots.filter(s => s.status === 'Available').length,
        occupied: typeSlots.filter(s => s.status === 'Occupied').length,
        reserved: typeSlots.filter(s => s.status === 'Reserved').length
      };
    });

    const slotsToDisplay = selectedVehicleType ? filteredSlots.filter(s => s.slot_type === selectedVehicleType) : [];

    return (
    <>
      {renderTop('Manage Parking Slots', `${dynamicStats.total_slots} slots available`)}
      
      <div className="card" style={{padding: '20px', marginBottom: '24px'}}>
        <div className="section-title">Add New Slot</div>
        {stations.length === 0 ? (
          <div className="text-muted">You must create a station first before adding slots.</div>
        ) : (
          <form onSubmit={handleAddSlot} style={{display: 'flex', gap: '10px', alignItems: 'flex-end'}}>
            <div className="field" style={{flex: 1.5, marginBottom: 0}}>
              <label>Station</label>
              <select style={{padding: '9px 12px', border: '1.5px solid var(--border)', borderRadius: '8px', width: '100%'}} value={newSlot.station_id} onChange={e => setNewSlot({...newSlot, station_id: e.target.value})} required>
                <option value="">Select Station...</option>
                {stations.map(st => <option key={st.station_id} value={st.station_id}>{st.name}</option>)}
              </select>
            </div>
            <div className="field" style={{flex: 1, marginBottom: 0}}>
              <label>Slot Number (e.g. A-01)</label>
              <input style={{padding: '9px 12px', border: '1.5px solid var(--border)', borderRadius: '8px', width: '100%'}} placeholder="e.g. A-01" required value={newSlot.slot_number} onChange={e => setNewSlot({...newSlot, slot_number: e.target.value})} />
            </div>
            {isBuilding && (
              <div className="field" style={{flex: 0.5, marginBottom: 0}}>
                <label>Floor</label>
                <input style={{padding: '9px 12px', border: '1.5px solid var(--border)', borderRadius: '8px', width: '100%'}} type="number" placeholder="1" value={newSlot.floor_number} onChange={e => setNewSlot({...newSlot, floor_number: parseInt(e.target.value)})} />
              </div>
            )}
            <div className="field" style={{flex: 1, marginBottom: 0}}>
              <label>Vehicle Type</label>
              <select style={{padding: '9px 12px', border: '1.5px solid var(--border)', borderRadius: '8px', width: '100%'}} value={newSlot.slot_type} onChange={e => setNewSlot({...newSlot, slot_type: e.target.value})}>
                <option>Car</option><option>Bike</option><option>Scooty</option><option>Bicycle</option><option>EV</option><option>Other</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{height: '39.5px', padding: '0 20px'}}>Add Slot</button>
          </form>
        )}
      </div>
      
      <div className="card" style={{padding: '20px'}}>
        <div className="section-title">Parking Slots {selectedStation && `for ${selectedStation.name}`}</div>
        
        {!selectedVehicleType ? (
          <>
            {filteredSlots.length === 0 && <p className="text-muted">No slots added yet.</p>}
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px'}}>
              {vehicleStats.map(stat => (
                <div key={stat.type} className="card" style={{padding: '16px', cursor: 'pointer', border: '1.5px solid var(--border)', transition: 'all 0.2s'}} onClick={() => setSelectedVehicleType(stat.type)}>
                  <h3 style={{marginTop: 0, marginBottom: '12px'}}>{stat.type} Slots</h3>
                  <div style={{display: 'flex', gap: '16px', fontSize: '14px'}}>
                    <div><strong>Total:</strong> {stat.total}</div>
                    <div style={{color: 'var(--green)'}}><strong>Avail:</strong> {stat.available}</div>
                    <div style={{color: 'var(--red)'}}><strong>Occ:</strong> {stat.occupied}</div>
                    <div style={{color: 'var(--amber-dark)'}}><strong>Res:</strong> {stat.reserved}</div>
                  </div>
                  <div style={{color: 'var(--primary)', fontSize: '13px', marginTop: '14px', fontWeight: 600}}>View Slots →</div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="row-between" style={{marginBottom: '16px'}}>
              <h3 style={{margin: 0}}>{selectedVehicleType} Slots</h3>
              <button className="btn btn-outline btn-sm" onClick={() => setSelectedVehicleType(null)}>← Back to Categories</button>
            </div>
            
            <div className="slot-grid" style={{marginBottom: '14px', gridTemplateColumns: 'repeat(15, 1fr)'}}>
              {slotsToDisplay.map((s, i) => (
                <div key={s.slot_id} className={`stall-badge sm ${s.status === 'Available' ? 'available' : s.status === 'Reserved' ? 'reserved' : 'occupied'}`} title={`${s.slot_number} - ${s.status} (Click to edit)`} onClick={() => setEditingSlot(s)} style={{cursor: 'pointer', opacity: editingSlot?.slot_id === s.slot_id ? 0.5 : 1}}>
                  <div className="num">{s.slot_number.replace(/[^0-9]/g, '').substring(0,2) || (i+1)}</div>
                </div>
              ))}
            </div>

        {editingSlot && (
          <div style={{marginTop: '20px', padding: '16px', background: 'var(--grey-bg)', borderRadius: '8px', border: '1px solid var(--border)'}}>
            <div className="row-between" style={{marginBottom: '10px'}}>
              <h4 style={{margin: 0}}>Editing Slot: {editingSlot.slot_number}</h4>
              <button className="icon-btn" onClick={() => setEditingSlot(null)}>✕</button>
            </div>
            <div style={{display: 'flex', gap: '10px', alignItems: 'flex-end'}}>
               <div className="field" style={{flex: 1, marginBottom: 0}}>
                 <label>Slot Number</label>
                 <input className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={editingSlot.slot_number} onChange={e => setEditingSlot({...editingSlot, slot_number: e.target.value})} />
               </div>
               <div className="field" style={{flex: 1, marginBottom: 0}}>
                 <label>Status</label>
                 <select className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={editingSlot.status} onChange={e => setEditingSlot({...editingSlot, status: e.target.value})}>
                   <option>Available</option><option>Occupied</option><option>Reserved</option>
                 </select>
               </div>
               <div className="field" style={{flex: 1, marginBottom: 0}}>
                 <label>Type</label>
                 <select className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={editingSlot.slot_type} onChange={e => setEditingSlot({...editingSlot, slot_type: e.target.value})}>
                   <option>Car</option><option>Bike</option><option>Scooty</option><option>Bicycle</option><option>EV</option><option>Other</option>
                 </select>
               </div>
               <button className="btn btn-primary" style={{height: '38px', padding: '0 20px'}} onClick={handleUpdateSlot}>Save</button>
               <button className="btn btn-outline" style={{height: '38px', padding: '0 20px', color: 'var(--red)', borderColor: 'rgba(217,59,59,.3)'}} onClick={handleDeleteSlot}>Delete</button>
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </>
    );
  };

  const renderManualBooking = () => {
    const typeSlots = filteredSlots.filter(s => s.slot_type === manualBooking.guest_vehicle_type);
    
    return (
      <>
        {renderTop('Manual Booking', 'Walk-in customer assignment')}
        
        <div className="card" style={{padding: '24px', marginBottom: '24px'}}>
          <div className="section-title">Select Vehicle Type & Slot</div>
          <div style={{display: 'flex', gap: '16px', marginBottom: '20px'}}>
            {['Car', 'Bike', 'Scooty', 'Bicycle', 'EV', 'Other'].map(type => (
              <button 
                key={type}
                className={`btn ${manualBooking.guest_vehicle_type === type ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setManualBooking({...manualBooking, guest_vehicle_type: type});
                  setSelectedManualSlot(null);
                }}
              >{type}</button>
            ))}
          </div>

          <div className="slot-grid" style={{marginBottom: '20px'}}>
            {typeSlots.length === 0 && <div className="text-muted">No {manualBooking.guest_vehicle_type} slots available in selected station.</div>}
            {typeSlots.map((s, i) => (
              <div 
                key={s.slot_id} 
                className={`stall-badge sm ${s.status === 'Available' ? 'available' : s.status === 'Reserved' ? 'reserved' : 'occupied'}`} 
                title={`${s.slot_number} - ${s.status}`} 
                onClick={() => {
                  if(s.status === 'Available') setSelectedManualSlot(s);
                  else showAlert('Info', `Slot is ${s.status}`);
                }}
                style={{cursor: s.status === 'Available' ? 'pointer' : 'not-allowed', opacity: selectedManualSlot?.slot_id === s.slot_id ? 0.5 : 1}}
              >
                <div className="num">{s.slot_number.replace(/[^0-9]/g, '').substring(0,2) || (i+1)}</div>
              </div>
            ))}
          </div>
        </div>

        {selectedManualSlot && (
        <div className="card" style={{padding: '24px', maxWidth: '600px'}}>
          <div className="section-title">Booking Details for Slot {selectedManualSlot.slot_number}</div>
          <form onSubmit={handleManualBooking}>
            <div className="grid-2">
              <div className="field mb-4"><label>Guest Name</label><input required className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={manualBooking.guest_name} onChange={e => setManualBooking({...manualBooking, guest_name: e.target.value})} placeholder="John Doe" /></div>
              <div className="field mb-4"><label>Phone Number</label><input required className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={manualBooking.guest_phone} onChange={e => setManualBooking({...manualBooking, guest_phone: e.target.value})} placeholder="9876543210" /></div>
            </div>
            <div className="grid-2">
              <div className="field mb-4"><label>Vehicle Number</label><input required className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={manualBooking.guest_vehicle_number} onChange={e => setManualBooking({...manualBooking, guest_vehicle_number: e.target.value})} placeholder="MH 12 AB 1234" /></div>
              <div className="field mb-4">
                <label>Booking Type</label>
                <select className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={manualBooking.booking_type} onChange={e => setManualBooking({...manualBooking, booking_type: e.target.value})}>
                  <option value="Live">Normal (Live)</option>
                  <option value="Reservation">Reserved (Future)</option>
                </select>
              </div>
            </div>
            {manualBooking.booking_type === 'Reservation' && (
              <div className="grid-2">
                <div className="field mb-4"><label>Date</label><input type="date" required className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={manualBooking.booking_date} onChange={e => setManualBooking({...manualBooking, booking_date: e.target.value})} /></div>
                <div className="field mb-4"><label>Expected Exit Time</label><input type="time" required className="field" style={{padding: '9px', width: '100%', borderRadius: '6px', border: '1px solid var(--border)'}} value={manualBooking.expected_exit_time} onChange={e => setManualBooking({...manualBooking, expected_exit_time: e.target.value})} /></div>
              </div>
            )}
            <button type="submit" className="btn btn-primary btn-block" style={{marginTop: '10px'}}>
              Confirm Manual Booking
            </button>
          </form>
        </div>
        )}
      </>
    );
  };

  const handlePrintReceipt = (booking) => {
    setReceiptToPrint(booking);
    setTimeout(() => {
      window.print();
      setReceiptToPrint(null);
    }, 100);
  };

  const handleProcessExit = async (bookingId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/bookings/${bookingId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to process exit');
      
      fetchData();
      
      showAlert(
        'Exit Processed',
        `Exit processed successfully!\nTotal Amount: ₹${data.total_amount.toFixed(2)}\nDue Amount: ₹${data.due_amount.toFixed(2)}`,
        () => handlePrintReceipt(data)
      );
    } catch (err) {
      showAlert('Error', err.message);
    }
  };

  const renderBilling = () => {
    const activeBookingsList = filteredBookings.filter(b => b.status === 'Active' || b.status === 'Reserved');
    
    return (
      <>
        {renderTop('Exit & Billing', 'Process vehicle exits and collect remaining payments')}
        <div className="card" style={{padding: '0'}}>
          <div style={{overflowX: 'auto'}}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Slot No.</th>
                  <th>Vehicle No.</th>
                  <th>Type</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Entry Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {activeBookingsList.length === 0 ? (
                  <tr><td colSpan="8" className="text-muted" style={{textAlign: 'center', padding: '30px'}}>No active vehicles to process.</td></tr>
                ) : (
                  activeBookingsList.map(b => (
                    <tr key={b.booking_id}>
                      <td className="mono">{b.Slot?.slot_number}</td>
                      <td className="mono">{b.Vehicle?.vehicle_number || b.guest_vehicle_number}</td>
                      <td>{b.Vehicle?.vehicle_type || b.guest_vehicle_type}</td>
                      <td style={{fontWeight: 600}}>{b.User?.full_name || b.guest_name || 'Walk-in'}</td>
                      <td className="mono">{b.User?.phone || b.guest_phone || '-'}</td>
                      <td>{new Date(b.entry_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                      <td><span className={`pill ${b.status === 'Active' ? 'pill-green' : 'pill-amber'}`}>{b.status}</span></td>
                      <td>
                        <div style={{display: 'flex', gap: '8px'}}>
                          <button className="btn btn-primary btn-sm" onClick={() => handleProcessExit(b.booking_id)}>
                            Process Exit
                          </button>
                          <button className="btn btn-outline btn-sm" style={{color: 'var(--red)', borderColor: 'rgba(217,59,59,.3)'}} onClick={() => handleDeleteBooking(b.booking_id)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  };

  const renderReports = () => {
    const dailyBookings = filteredBookings.filter(b => b.booking_date.startsWith(reportDate));
    
    // Group by vehicle type
    const vehicleTypes = ['Car', 'Bike', 'Scooty', 'Bicycle', 'EV', 'Other'];
    const chartData = vehicleTypes.map(type => ({
      name: type,
      bookings: dailyBookings.filter(b => 
        (b.Vehicle?.vehicle_type || b.guest_vehicle_type || '').toLowerCase() === type.toLowerCase()
      ).length
    })).filter(d => d.bookings > 0);

    const totalDailyBookings = dailyBookings.length;
    const occupancyRate = dynamicStats.total_slots > 0 ? Math.round((dynamicStats.occupied_slots / dynamicStats.total_slots) * 100) : 0;

    return (
      <div id="printable-report">
        {renderTop('Reports & Analytics', 'Overview of daily performance')}
        
        <div className="card" style={{padding: '20px', marginBottom: '24px'}}>
          <div className="row-between" style={{marginBottom: '20px'}}>
            <div style={{display: 'flex', gap: '16px', alignItems: 'center'}}>
              <label style={{fontWeight: 600}}>Select Date:</label>
              <input type="date" className="field" style={{padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)'}} value={reportDate} onChange={e => setReportDate(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={() => window.print()}>Download PDF / Print</button>
          </div>

          <div className="grid-2" style={{gap: '24px'}}>
            <div style={{border: '1px solid var(--border)', borderRadius: '12px', padding: '20px'}}>
              <h3 style={{marginTop: 0, marginBottom: '20px', fontSize: '15px'}}>Bookings by Vehicle Type</h3>
              {chartData.length > 0 ? (
                <div style={{width: '100%', height: '220px'}}>
                  <ResponsiveContainer>
                    <BarChart data={chartData} margin={{top: 10, right: 10, left: -20, bottom: 0}}>
                      <XAxis dataKey="name" tick={{fontSize: 12, fill: 'var(--muted)'}} axisLine={false} tickLine={false} />
                      <YAxis tick={{fontSize: 12, fill: 'var(--muted)'}} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{fill: 'var(--grey-bg)'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow)'}} />
                      <Bar dataKey="bookings" radius={[4, 4, 0, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill="var(--navy)" />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-muted" style={{height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>No bookings for this date.</div>
              )}
            </div>

            <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
              <div className="card" style={{background: 'var(--navy)', color: '#fff', padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
                <div style={{fontSize: '14px', color: '#B9C6DC', margin: '0 0 8px 0', fontWeight: 600}}>Total Daily Bookings</div>
                <div style={{fontSize: '42px', fontWeight: 700, margin: 0, fontFamily: "'IBM Plex Mono', monospace"}}>{totalDailyBookings}</div>
              </div>
              <div className="card" style={{border: '1.5px solid var(--border)', padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
                <div style={{fontSize: '14px', color: 'var(--muted)', margin: '0 0 8px 0', fontWeight: 600}}>Current Occupancy Rate</div>
                <div style={{fontSize: '42px', fontWeight: 700, margin: 0, color: 'var(--slate)', fontFamily: "'IBM Plex Mono', monospace"}}>{occupancyRate}%</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderReceipts = () => {
    const dailyBookings = filteredBookings.filter(b => b.booking_date.startsWith(reportDate));
    const searchLower = reportSearchQuery.toLowerCase();
    const filteredDailyBookings = dailyBookings.filter(b => {
      if (!searchLower) return true;
      const name = (b.User?.full_name || b.guest_name || '').toLowerCase();
      const phone = (b.User?.phone || b.guest_phone || '').toLowerCase();
      const vno = (b.Vehicle?.vehicle_number || b.guest_vehicle_number || '').toLowerCase();
      const vtype = (b.Vehicle?.vehicle_type || b.guest_vehicle_type || '').toLowerCase();
      return name.includes(searchLower) || phone.includes(searchLower) || vno.includes(searchLower) || vtype.includes(searchLower);
    });

    return (
      <div className="animate-fade-in">
        {renderTop('Receipts & Logs', 'Search, view, and print booking receipts')}
        <div className="card" style={{padding: '0'}}>
          <div style={{padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div style={{display: 'flex', gap: '16px', alignItems: 'center'}}>
              <label style={{fontWeight: 600}}>Date:</label>
              <input type="date" className="field" style={{padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)'}} value={reportDate} onChange={e => setReportDate(e.target.value)} />
            </div>
            <input type="text" className="field" style={{padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)', width: '250px'}} placeholder="Search name, phone, vehicle..." value={reportSearchQuery} onChange={e => setReportSearchQuery(e.target.value)} />
          </div>
          <div style={{overflowX: 'auto'}}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Entry Time</th>
                  <th>Exit Time</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Vehicle No.</th>
                  <th>Type</th>
                  <th>Slot No.</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredDailyBookings.length === 0 ? (
                  <tr><td colSpan="9" className="text-muted" style={{textAlign: 'center', padding: '30px'}}>No bookings found.</td></tr>
                ) : (
                  filteredDailyBookings.map(b => (
                    <tr key={b.booking_id}>
                      <td>{new Date(b.entry_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                      <td>{b.exit_time ? new Date(b.exit_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : <span style={{color:'var(--green)', fontSize:'12px', fontWeight:600}}>Active</span>}</td>
                      <td style={{fontWeight: 600}}>{b.User?.full_name || b.guest_name || 'Walk-in'}</td>
                      <td className="mono">{b.User?.phone || b.guest_phone || '-'}</td>
                      <td className="mono">{b.Vehicle?.vehicle_number || b.guest_vehicle_number}</td>
                      <td>{b.Vehicle?.vehicle_type || b.guest_vehicle_type}</td>
                      <td className="mono">{b.Slot?.slot_number}</td>
                      <td>{b.is_manual ? <span className="pill pill-amber" style={{fontSize: '10px', padding: '4px 8px'}}>Manual</span> : <span className="pill pill-grey" style={{fontSize: '10px', padding: '4px 8px'}}>App</span>}</td>
                      <td>
                        <div style={{display: 'flex', gap: '8px'}}>
                          <button className="btn btn-outline btn-sm" onClick={() => handlePrintReceipt(b)}>Print</button>
                          <button className="btn btn-outline btn-sm" style={{color: 'var(--red)', borderColor: 'rgba(217,59,59,.3)'}} onClick={() => handleDeleteBooking(b.booking_id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderDatabaseManager = () => {
    return (
      <div className="animate-fade-in">
        {renderTop('Database Manager', 'Directly manage all database tables')}
        
        <div style={{display: 'flex', gap: '10px', marginBottom: '20px'}}>
          {['users', 'vehicles', 'stations', 'slots', 'bookings'].map(tab => (
            <button key={tab} className={`btn ${dbActiveTab === tab ? 'btn-primary' : 'btn-outline'}`} onClick={() => setDbActiveTab(tab)} style={{textTransform: 'capitalize'}}>
              {tab}
            </button>
          ))}
        </div>

        <div className="card" style={{padding: 0}}>
          <div style={{overflowX: 'auto'}}>
            <table className="admin-table">
              {dbActiveTab === 'users' && (
                <>
                  <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Phone</th><th>Action</th></tr></thead>
                  <tbody>
                    {dbUsers.map(u => (
                      <tr key={u.user_id}>
                        <td className="mono">{u.user_id}</td>
                        <td style={{fontWeight: 600}}>{u.full_name}</td>
                        <td>{u.email}</td>
                        <td><span className="pill pill-grey">{u.role}</span></td>
                        <td className="mono">{u.phone}</td>
                        <td><button className="btn btn-outline btn-sm" style={{color: 'var(--red)'}} onClick={() => handleDeleteUser(u.user_id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
              {dbActiveTab === 'vehicles' && (
                <>
                  <thead><tr><th>ID</th><th>User</th><th>Number</th><th>Type</th><th>Model</th><th>Action</th></tr></thead>
                  <tbody>
                    {dbVehicles.map(v => (
                      <tr key={v.vehicle_id}>
                        <td className="mono">{v.vehicle_id}</td>
                        <td>{v.User?.full_name || '-'}</td>
                        <td className="mono">{v.vehicle_number}</td>
                        <td>{v.vehicle_type}</td>
                        <td>{v.brand} {v.model}</td>
                        <td><button className="btn btn-outline btn-sm" style={{color: 'var(--red)'}} onClick={() => handleDeleteVehicle(v.vehicle_id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
              {dbActiveTab === 'stations' && (
                <>
                  <thead><tr><th>ID</th><th>Admin ID</th><th>Name</th><th>City</th><th>Type</th><th>Capacity</th><th>Action</th></tr></thead>
                  <tbody>
                    {stations.map(st => (
                      <tr key={st.station_id}>
                        <td className="mono">{st.station_id}</td>
                        <td className="mono">{st.admin_id}</td>
                        <td style={{fontWeight: 600}}>{st.name}</td>
                        <td>{st.city}</td>
                        <td>{st.type}</td>
                        <td>{st.capacity}</td>
                        <td><button className="btn btn-outline btn-sm" style={{color: 'var(--red)'}} onClick={() => handleDeleteStation(st.station_id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
              {dbActiveTab === 'slots' && (
                <>
                  <thead><tr><th>ID</th><th>Station ID</th><th>Slot No.</th><th>Type</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {slots.map(s => (
                      <tr key={s.slot_id}>
                        <td className="mono">{s.slot_id}</td>
                        <td className="mono">{s.station_id}</td>
                        <td className="mono" style={{fontWeight: 600}}>{s.slot_number}</td>
                        <td>{s.slot_type}</td>
                        <td><span className={`pill ${s.status === 'Available' ? 'pill-grey' : 'pill-amber'}`}>{s.status}</span></td>
                        <td><button className="btn btn-outline btn-sm" style={{color: 'var(--red)'}} onClick={() => { setEditingSlot(s); handleDeleteSlot(); }}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
              {dbActiveTab === 'bookings' && (
                <>
                  <thead><tr><th>ID</th><th>Slot ID</th><th>Vehicle</th><th>Name</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {bookings.map(b => (
                      <tr key={b.booking_id}>
                        <td className="mono">{b.booking_id}</td>
                        <td className="mono">{b.slot_id}</td>
                        <td className="mono">{b.Vehicle?.vehicle_number || b.guest_vehicle_number}</td>
                        <td style={{fontWeight: 600}}>{b.User?.full_name || b.guest_name || 'Walk-in'}</td>
                        <td><span className={`pill ${b.status === 'Active' ? 'pill-green' : 'pill-grey'}`}>{b.status}</span></td>
                        <td><button className="btn btn-outline btn-sm" style={{color: 'var(--red)'}} onClick={() => handleDeleteBooking(b.booking_id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
            </table>
          </div>
        </div>
      </div>
    );
  };
  const renderSystemStatus = () => {
    if (stations.length === 0) return <div style={{padding: '20px'}}>No stations found.</div>;
    const activeStation = globalStationFilter ? stations.find(s => s.station_id === parseInt(globalStationFilter)) : stations[0];
    if (!activeStation) return <div style={{padding: '20px'}}>Station not found.</div>;

    const defaultSchedule = {
      Monday: { open: '00:00', close: '23:59' },
      Tuesday: { open: '00:00', close: '23:59' },
      Wednesday: { open: '00:00', close: '23:59' },
      Thursday: { open: '00:00', close: '23:59' },
      Friday: { open: '00:00', close: '23:59' },
      Saturday: { open: '00:00', close: '23:59' },
      Sunday: { open: '00:00', close: '23:59' },
    };

    let schedule = defaultSchedule;
    if (activeStation.weekly_schedule) {
      try {
        schedule = JSON.parse(activeStation.weekly_schedule);
      } catch(e) {}
    }

    const toggleOpenStatus = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/stations/${activeStation.station_id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ is_open: !activeStation.is_open })
        });
        if (res.ok) {
          showAlert('Success', `Station is now ${!activeStation.is_open ? 'OPEN' : 'CLOSED'}`);
          fetchData();
        }
      } catch(err) { console.error(err); }
    };

    const updateSchedule = async (day, type, value) => {
      const newSchedule = { ...schedule, [day]: { ...schedule[day], [type]: value } };
      try {
        const res = await fetch(`http://localhost:5000/api/stations/${activeStation.station_id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ weekly_schedule: JSON.stringify(newSchedule) })
        });
        if (res.ok) {
          fetchData();
        }
      } catch(err) { console.error(err); }
    };
    const toggleMapVisibility = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/stations/${activeStation.station_id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ show_on_map: !activeStation.show_on_map })
        });
        if (res.ok) {
          showAlert('Success', `Station is now ${!activeStation.show_on_map ? 'VISIBLE' : 'HIDDEN'} on the public map`);
          fetchData();
        }
      } catch(err) { console.error(err); }
    };

    return (
      <div className="section animate-fade-in" style={{padding: '30px'}}>
        {renderTop('System Status & Automation', 'Manage availability and automated schedules')}

        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px'}}>
          <div className="card" style={{padding: '24px'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <h3 style={{margin: 0}}>Live Station Location</h3>
              <button 
                onClick={toggleMapVisibility}
                className={`btn ${activeStation.show_on_map ? 'btn-green' : 'btn-outline'}`}
                style={{fontSize: '12px', padding: '6px 12px', borderRadius: '20px'}}
              >
                {activeStation.show_on_map ? '👀 Visible on Map' : '🙈 Hidden from Map'}
              </button>
            </div>
            
            <div style={{height: '300px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border)', marginBottom: '24px'}}>
              {(activeStation.lat && activeStation.lng) ? (
                <MapContainer key={activeStation.station_id} center={[activeStation.lat, activeStation.lng]} zoom={15} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[activeStation.lat, activeStation.lng]}>
                    <Popup><strong>{activeStation.name}</strong></Popup>
                  </Marker>
                </MapContainer>
              ) : (
                <div style={{height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', color: 'var(--muted)'}}>No coordinates set for this station.</div>
              )}
            </div>
            
            <h3 style={{marginTop: 0, marginBottom: '20px'}}>Manual Override</h3>
            <div style={{display: 'flex', gap: '16px', alignItems: 'center', padding: '20px', background: activeStation.is_open ? 'rgba(74, 222, 128, 0.1)' : 'rgba(239, 68, 68, 0.1)', borderRadius: '12px', border: `1px solid ${activeStation.is_open ? 'var(--green)' : 'var(--red)'}`}}>
              <div style={{flex: 1}}>
                <div style={{fontSize: '18px', fontWeight: 600, color: activeStation.is_open ? 'var(--green)' : 'var(--red)'}}>
                  Currently {activeStation.is_open ? 'OPEN' : 'CLOSED'}
                </div>
                <div style={{fontSize: '13px', color: 'var(--muted)', marginTop: '4px'}}>
                  Use this toggle to forcefully open or close the station, ignoring the automated schedule.
                </div>
              </div>
              <button 
                onClick={toggleOpenStatus}
                className={`btn ${activeStation.is_open ? 'btn-red' : 'btn-green'}`} 
                style={{padding: '16px 32px', fontSize: '18px', borderRadius: '100px'}}
              >
                {activeStation.is_open ? 'Force Close' : 'Force Open'}
              </button>
            </div>
          </div>

          <div className="card" style={{padding: '24px'}}>
            <h3 style={{marginTop: 0, marginBottom: '8px'}}>Automated Schedule</h3>
            <div style={{fontSize: '13px', color: 'var(--muted)', marginBottom: '24px'}}>Set the opening and closing times for each day of the week. Changes save automatically.</div>
            
            <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
              {Object.keys(defaultSchedule).map(day => (
                <div key={day} style={{display: 'flex', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--border)'}}>
                  <div style={{width: '120px', fontWeight: 600}}>{day}</div>
                  <div style={{display: 'flex', alignItems: 'center', gap: '12px', flex: 1}}>
                    <div style={{flex: 1}}>
                      <label style={{fontSize: '11px', color: 'var(--muted)', display: 'block', marginBottom: '4px'}}>Open Time</label>
                      <input type="time" className="input" value={schedule[day]?.open || '00:00'} onChange={e => updateSchedule(day, 'open', e.target.value)} />
                    </div>
                    <div style={{flex: 1}}>
                      <label style={{fontSize: '11px', color: 'var(--muted)', display: 'block', marginBottom: '4px'}}>Close Time</label>
                      <input type="time" className="input" value={schedule[day]?.close || '23:59'} onChange={e => updateSchedule(day, 'close', e.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="admin-shell animate-fade-in">
      <div className="admin-side">
        <div className="logo"><img src="/logo.svg" alt="logo" style={{width: '28px', height: '28px'}} />SmartParking</div>
        <div className="admin-nav">
          {/* MANAGER TABS */}
          {user?.role !== 'WORKER' && (
            <>
              <a className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setActiveTab('dashboard')}>▦ Dashboard</a>
              <a className={activeTab === 'status' ? 'active' : ''} onClick={() => setActiveTab('status')}>🟢 System Status</a>
              <a className={activeTab === 'stations' ? 'active' : ''} onClick={() => setActiveTab('stations')}>🏢 My Stations</a>
              <a className={activeTab === 'reports' ? 'active' : ''} onClick={() => setActiveTab('reports')}>📊 Reports</a>
            </>
          )}

          {/* WORKER TABS */}
          {user?.role === 'WORKER' && (
            <>
              <a className={activeTab === 'manual' ? 'active' : ''} onClick={() => setActiveTab('manual')}>✍ Manual Booking</a>
              <a className={activeTab === 'slots' ? 'active' : ''} onClick={() => setActiveTab('slots')}>▥ Manage Slots</a>
              <a className={activeTab === 'billing' ? 'active' : ''} onClick={() => setActiveTab('billing')}>⏱️ Exit & Billing</a>
              <a className={activeTab === 'receipts' ? 'active' : ''} onClick={() => setActiveTab('receipts')}>🧾 Receipts</a>
            </>
          )}

          {user?.role === 'SUPER_ADMIN' && (
            <a className={activeTab === 'database' ? 'active' : ''} onClick={() => setActiveTab('database')}>🗄️ Database Manager</a>
          )}
        </div>
        <div className="admin-profile">
          <div className="avatar" style={{background: 'var(--amber)', color: 'var(--navy)'}}>{user?.role === 'SUPER_ADMIN' ? 'SA' : user?.role === 'WORKER' ? 'WK' : 'AD'}</div>
          <div><div className="name">{user?.full_name}</div><div className="role">{user?.role === 'SUPER_ADMIN' ? 'Head Admin' : user?.role === 'WORKER' ? 'Lot Worker' : 'Station Head'}</div></div>
        </div>
        <button className="btn btn-outline btn-sm btn-block" style={{borderColor: 'rgba(255,255,255,.25)', color: '#fff', marginTop: '10px'}} onClick={logout}>Log Out</button>
      </div>
      
      <div className="admin-main">

        {!receiptToPrint ? (
          <div style={{ height: 'calc(100vh - 70px)', overflowY: 'auto' }}>
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'status' && renderSystemStatus()}
            {activeTab === 'manual' && renderManualBooking()}
            {activeTab === 'stations' && renderStations()}
            {activeTab === 'slots' && renderSlots()}
            {activeTab === 'billing' && renderBilling()}
            {activeTab === 'reports' && renderReports()}
            {activeTab === 'receipts' && renderReceipts()} 
            {activeTab === 'database' && renderDatabaseManager()}
          </div>
        ) : (
          (() => {
            const exitDate = receiptToPrint.exit_time ? new Date(receiptToPrint.exit_time) : null;
            const entryDate = new Date(receiptToPrint.entry_time);
            const durationHours = exitDate ? Math.ceil((exitDate - entryDate) / (1000 * 60 * 60)) : null;
      
            return (
              <div id="printable-receipt" style={{padding: '40px', maxWidth: '400px', margin: '0 auto', background: '#fff', color: '#000', border: '1px solid #eee'}}>
                <div style={{textAlign: 'center', marginBottom: '20px', borderBottom: '2px dashed #ccc', paddingBottom: '20px'}}>
                  <h2 style={{margin: '0 0 5px 0'}}>{receiptToPrint.Slot?.Station?.name || 'SmartParking'}</h2>
                  <div style={{fontSize: '13px', color: '#666'}}>Booking Receipt</div>
                </div>
                <div style={{marginBottom: '20px', fontSize: '14px', lineHeight: '1.6'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Date:</span> <strong>{entryDate.toLocaleDateString()}</strong></div>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Entry Time:</span> <strong>{entryDate.toLocaleTimeString()}</strong></div>
                  {exitDate && (
                    <>
                      <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Exit Time:</span> <strong>{exitDate.toLocaleTimeString()}</strong></div>
                      <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Duration:</span> <strong>{durationHours} hour(s)</strong></div>
                    </>
                  )}
                  <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Slot:</span> <strong>{receiptToPrint.Slot?.slot_number}</strong></div>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Status:</span> <strong>{receiptToPrint.status}</strong></div>
                </div>
                <div style={{marginBottom: '20px', fontSize: '14px', lineHeight: '1.6', borderTop: '1px solid #eee', paddingTop: '10px'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Name:</span> <strong>{receiptToPrint.User?.full_name || receiptToPrint.guest_name || 'Walk-in'}</strong></div>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Phone:</span> <strong>{receiptToPrint.User?.phone || receiptToPrint.guest_phone || '-'}</strong></div>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Vehicle:</span> <strong>{receiptToPrint.Vehicle?.vehicle_number || receiptToPrint.guest_vehicle_number}</strong></div>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}><span>Type:</span> <strong>{receiptToPrint.Vehicle?.vehicle_type || receiptToPrint.guest_vehicle_type}</strong></div>
                </div>
                {exitDate && (
                  <div style={{marginBottom: '20px', fontSize: '16px', lineHeight: '1.6', borderTop: '2px solid #000', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold'}}>
                    <span>Total Amount:</span> <span>₹{(receiptToPrint.total_amount || 0).toFixed(2)}</span>
                  </div>
                )}
                <div style={{textAlign: 'center', marginTop: '30px', fontSize: '12px', color: '#666'}}>
                  Thank you for parking with us! <br/> Have a safe journey.
                </div>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
