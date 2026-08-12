import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { useModal } from '../components/ModalProvider';

const Vehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    vehicle_number: '',
    vehicle_type: 'Car',
    model: '',
    brand: '',
    color: '',
    photo: ''
  });
  const fileInputRef = useRef(null);
  
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useModal();
  
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const fetchVehicles = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/vehicles', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setVehicles(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!token) return navigate('/login');
    fetchVehicles();
  }, [token, navigate]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewVehicle({ ...newVehicle, photo: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/vehicles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newVehicle)
      });
      if (res.ok) {
        setNewVehicle({ vehicle_number: '', vehicle_type: 'Car', model: '', brand: '', color: '', photo: '' });
        setShowAddForm(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        fetchVehicles();
        showAlert('Success', 'Vehicle added successfully!');
      } else {
        const data = await res.json();
        showAlert('Error', data.error || 'Failed to add vehicle');
      }
    } catch (err) {
      showAlert('Error', 'Error adding vehicle');
    }
  };

  const handleDelete = (id) => {
    showConfirm('Delete Vehicle', 'Are you sure you want to remove this vehicle?', async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/vehicles/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          fetchVehicles();
          showAlert('Deleted', 'Vehicle removed.');
        } else {
          showAlert('Error', 'Failed to delete vehicle');
        }
      } catch (err) {
        showAlert('Error', 'Error deleting vehicle');
      }
    });
  };

  const getPlaceholderImage = (type) => {
    switch (type) {
      case 'Car': return '🚗';
      case 'Bike': return '🏍️';
      case 'Scooty': return '🛵';
      case 'Bicycle': return '🚲';
      case 'EV': return '🔋';
      default: return '🚙';
    }
  };

  return (
    <div style={{minHeight: '100vh', background: 'var(--bg)'}}>
      <Header />
      <div className="app-body">
        
        <div className="admin-top">
          <div>
            <h2>My Vehicles</h2>
            <div className="sub">Manage the vehicles linked to your account.</div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>+ Add Vehicle</button>
        </div>

        {vehicles.length === 0 ? (
          <div className="card" style={{padding: '40px', textAlign: 'center'}}>
            <div style={{fontSize: '40px', marginBottom: '16px'}}>🚘</div>
            <h3>No Vehicles Found</h3>
            <p className="text-muted" style={{marginBottom: '20px'}}>You haven't added any vehicles yet. Add one to speed up your booking process.</p>
            <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>Add Your First Vehicle</button>
          </div>
        ) : (
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px'}}>
            {vehicles.map(v => (
              <div key={v.vehicle_id} className="card animate-fade-in" style={{overflow: 'hidden', display: 'flex', flexDirection: 'column'}}>
                
                <div style={{height: '160px', background: 'var(--grey-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid var(--border)'}}>
                  {v.photo ? (
                    <img src={v.photo} alt={v.vehicle_number} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                  ) : (
                    <div style={{fontSize: '60px'}}>{getPlaceholderImage(v.vehicle_type)}</div>
                  )}
                </div>
                
                <div style={{padding: '20px', flex: 1, display: 'flex', flexDirection: 'column'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px'}}>
                    <div>
                      <div className="mono" style={{fontSize: '18px', fontWeight: 700, background: '#fff', border: '1.5px solid #000', padding: '4px 8px', borderRadius: '4px', display: 'inline-block'}}>
                        {v.vehicle_number}
                      </div>
                      <div style={{marginTop: '8px', fontSize: '13px', color: 'var(--slate)', fontWeight: 600}}>
                        {v.brand || 'Unknown Brand'} {v.model ? `· ${v.model}` : ''}
                      </div>
                    </div>
                    <span className="pill pill-grey">{v.vehicle_type}</span>
                  </div>

                  <div style={{display: 'flex', gap: '12px', fontSize: '13px', color: 'var(--muted)', marginBottom: '20px'}}>
                    {v.color && (
                      <div style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                        <div style={{width: '12px', height: '12px', borderRadius: '50%', background: v.color.toLowerCase(), border: '1px solid rgba(0,0,0,0.1)'}} title={v.color}></div>
                        {v.color}
                      </div>
                    )}
                  </div>

                  <div style={{marginTop: 'auto'}}>
                    <button className="btn btn-outline btn-sm btn-block" style={{color: 'var(--red)', borderColor: 'var(--red-bg)'}} onClick={() => handleDelete(v.vehicle_id)}>
                      Remove Vehicle
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

      </div>

      {showAddForm && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '440px', padding: '28px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="row-between" style={{marginBottom: '20px'}}>
              <h2 className="section-title" style={{margin: 0, fontSize: '20px'}}>Add New Vehicle</h2>
              <button className="icon-btn" onClick={() => setShowAddForm(false)} style={{background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--muted)'}}>✕</button>
            </div>
            
            <form onSubmit={handleAddVehicle}>
              
              <div style={{display: 'flex', gap: '16px'}}>
                <div className="field mb-4" style={{flex: 1}}>
                  <label>License Plate Number *</label>
                  <input required value={newVehicle.vehicle_number} onChange={e => setNewVehicle({...newVehicle, vehicle_number: e.target.value.toUpperCase()})} placeholder="e.g. MH 04 AB 1234" />
                </div>
                <div className="field mb-4" style={{flex: 1}}>
                  <label>Type *</label>
                  <select value={newVehicle.vehicle_type} onChange={e => setNewVehicle({...newVehicle, vehicle_type: e.target.value})}>
                    <option>Car</option>
                    <option>Bike</option>
                    <option>Scooty</option>
                    <option>Bicycle</option>
                    <option>EV</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <div style={{display: 'flex', gap: '16px'}}>
                <div className="field mb-4" style={{flex: 1}}>
                  <label>Brand</label>
                  <input value={newVehicle.brand} onChange={e => setNewVehicle({...newVehicle, brand: e.target.value})} placeholder="e.g. Hyundai" />
                </div>
                <div className="field mb-4" style={{flex: 1}}>
                  <label>Model</label>
                  <input value={newVehicle.model} onChange={e => setNewVehicle({...newVehicle, model: e.target.value})} placeholder="e.g. Creta" />
                </div>
              </div>

              <div className="field mb-4">
                <label>Color</label>
                <input value={newVehicle.color} onChange={e => setNewVehicle({...newVehicle, color: e.target.value})} placeholder="e.g. Red, Black, White" />
              </div>

              <div className="field mb-4">
                <label>Vehicle Photo</label>
                <input type="file" accept="image/*" onChange={handleFileChange} ref={fileInputRef} style={{padding: '8px', border: '1.5px solid var(--border)', borderRadius: '8px', width: '100%', fontSize: '14px', background: '#fff'}} />
                {newVehicle.photo && (
                  <div style={{marginTop: '10px', height: '100px', borderRadius: '8px', overflow: 'hidden', border: '1.5px solid var(--border)'}}>
                    <img src={newVehicle.photo} alt="Preview" style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '28px' }}>
                <button type="button" className="btn btn-outline" style={{flex: 1}} onClick={() => setShowAddForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{flex: 1}}>Save Vehicle</button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vehicles;
