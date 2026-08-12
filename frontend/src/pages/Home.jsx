import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { useModal } from '../components/ModalProvider';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in leaflet with webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

const Home = () => {
  const [query, setQuery] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const navigate = useNavigate();
  const { showAlert } = useModal();

  const [userLocation, setUserLocation] = useState(null);
  const [routingStation, setRoutingStation] = useState(null);
  const [routePositions, setRoutePositions] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]); // Default India
  const [mapZoom, setMapZoom] = useState(5);

  const searchStations = async (lat = null, lng = null) => {
    setLoading(true);
    try {
      let finalLat = lat || (userLocation ? userLocation.lat : null);
      let finalLng = lng || (userLocation ? userLocation.lng : null);

      // Geocode query if no lat/lng provided
      if (query && (!finalLat || !finalLng)) {
        try {
          const resGeo = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
          const geoData = await resGeo.json();
          if (geoData && geoData.length > 0) {
            finalLat = geoData[0].lat;
            finalLng = geoData[0].lon;
            setMapCenter([parseFloat(finalLat), parseFloat(finalLng)]);
            setMapZoom(12);
          }
        } catch (e) {
          console.error("Geocoding failed", e);
        }
      }

      let url = `http://localhost:5000/api/stations?q=${encodeURIComponent(query)}&vehicleType=${encodeURIComponent(vehicleType)}`;
      if (finalLat && finalLng) url += `&lat=${finalLat}&lng=${finalLng}`;
      
      const res = await fetch(url);
      const data = await res.json();
      setStations(data);
      setSelectedStation(null); // Reset selection on new search
      
      if (data.length > 0 && !lat && !lng) {
        if (data[0].lat && data[0].lng) {
          setMapCenter([data[0].lat, data[0].lng]);
          setMapZoom(12);
        }
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setUserLocation(loc);
          setMapCenter([loc.lat, loc.lng]);
          setMapZoom(12);
          searchStations(loc.lat, loc.lng);
        },
        () => {
          searchStations();
        }
      );
    } else {
      searchStations();
    }
  }, []);

  useEffect(() => {
    if (userLocation) {
      searchStations(userLocation.lat, userLocation.lng);
    } else {
      searchStations();
    }
  }, [vehicleType]);

  const handleLocate = async (station) => {
    setRoutingStation(station);
    setRouteInfo(null);
    if (userLocation && station.lat && station.lng) {
      try {
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${userLocation.lng},${userLocation.lat};${station.lng},${station.lat}?overview=full&geometries=geojson`);
        const data = await res.json();
        if (data.routes && data.routes.length > 0) {
          const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
          setRoutePositions(coords);
          setRouteInfo({
            distance: (data.routes[0].distance / 1000).toFixed(1), // in km
            duration: Math.round(data.routes[0].duration / 60) // in minutes
          });
        } else {
          setRoutePositions([[userLocation.lat, userLocation.lng], [station.lat, station.lng]]);
        }
      } catch (err) {
        console.error("Routing failed", err);
        setRoutePositions([[userLocation.lat, userLocation.lng], [station.lat, station.lng]]);
      }
    }
  };

  const handleFindNearMe = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation is not supported by your browser');
      return;
    }
    setLocationStatus('Locating...');
    navigator.geolocation.getCurrentPosition((position) => {
      setLocationStatus('Found! Searching nearby...');
      const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
      setUserLocation(loc);
      setMapCenter([loc.lat, loc.lng]);
      searchStations(loc.lat, loc.lng);
      setTimeout(() => setLocationStatus(''), 3000);
    }, () => {
      setLocationStatus('Unable to retrieve your location');
    });
  };

  const loadSlots = async (stationId) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/slots?station_id=${stationId}&slot_type=${vehicleType}`);
      const data = await res.json();
      setSlots(data);
    } catch(err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleSelectStation = (station) => {
    setSelectedStation(station);
    loadSlots(station.station_id);
  };

  const formatTime = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  };

  return (
    <div className="animate-fade-in">
      <Header />
      <div className="app-body">
        <div className="search-hero">
          <h1>Find a spot, right now.</h1>
          <p>Real-time availability across every connected lot.</p>
          <div className="search-bar">
            <div className="field">
              <label>Location</label>
              <input placeholder="Downtown, Airport..." value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchStations()} />
            </div>
            <div className="field">
              <label>Vehicle type</label>
              <select value={vehicleType} onChange={e => setVehicleType(e.target.value)}>
                <option>Car</option><option>Bicycle</option><option>Bike</option><option>Scooty</option><option>EV</option><option>Other</option>
              </select>
            </div>
            <div style={{display: 'flex', gap: '10px', alignItems: 'flex-end', paddingBottom: '2px'}}>
              <button className="btn btn-primary" onClick={() => searchStations()}>Search</button>
              <button className="btn btn-outline" onClick={handleFindNearMe} style={{background: 'var(--slate)', color: 'var(--navy)'}}>📍 Find Near Me</button>
            </div>
          </div>
          {locationStatus && <div style={{marginTop: '10px', color: 'var(--amber)', fontSize: '14px', fontWeight: 600}}>{locationStatus}</div>}
        </div>

        <div className="chips">
          <div className="chip active">All</div>
          <div className="chip" onClick={() => navigate('/dashboard')}>My Bookings</div>
        </div>

        <div className="results-layout">
          {!selectedStation ? (
            <div>
              <h2 style={{marginBottom: '20px'}}>Available Stations</h2>
              {loading ? <div className="text-muted" style={{padding: '20px'}}>Loading stations...</div> : (
                stations.length === 0 ? <div className="text-muted" style={{padding: '20px'}}>No stations found. Try another location.</div> : (
                  <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                    {stations.map(station => {
                      const avail = station._count?.Slots || 0;
                      return (
                        <div key={station.station_id} className="card slot-card" style={{cursor: 'pointer', padding: '20px'}}>
                          <div className="slot-info" onClick={() => handleSelectStation(station)}>
                            <div className="title" style={{fontSize: '18px'}}>{station.name}</div>
                            <div className="meta" style={{marginTop: '8px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap'}}>
                              {station.distance ? <span>🛣 {(station.distance).toFixed(1)} km · 📍 {station.city}</span> : <span>📍 {station.city}</span>}
                              <div style={{display: 'flex', gap: '8px', alignItems: 'center'}}>
                                {avail > 0 ? <span className="pill pill-green">Available</span> : <span className="pill pill-grey">Full</span>}
                                {userLocation && (
                                  <button className="btn btn-outline btn-sm" style={{borderColor: 'var(--green)', color: 'var(--green)', padding: '2px 8px', fontSize: '10px'}} onClick={(e) => { e.stopPropagation(); handleLocate(station); }}>
                                    🧭 Locate
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                          <button className="btn btn-outline btn-sm" onClick={() => handleSelectStation(station)}>View Slots</button>
                        </div>
                      )
                    })}
                  </div>
                )
              )}
            </div>
          ) : (
            <div>
              <div style={{display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px'}}>
                <button className="btn btn-outline btn-sm" onClick={() => setSelectedStation(null)}>← Back to Stations</button>
                <h2 style={{margin: 0}}>{selectedStation.name} - Slots</h2>
              </div>
              
              {loading ? <div className="text-muted">Loading slots...</div> : (
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '16px'}}>
                  {slots.length === 0 ? <div className="text-muted">No {vehicleType} slots found here.</div> : (
                    slots.map(slot => {
                      const activeBooking = slot.Bookings?.[0];
                      let timeInfo = '';
                      if (activeBooking) {
                        timeInfo = `From: ${formatTime(activeBooking.entry_time)}`;
                        if (activeBooking.expected_exit_time) timeInfo += `\nTo: ${formatTime(activeBooking.expected_exit_time)}`;
                      }

                      return (
                        <div key={slot.slot_id} className="card" 
                             style={{
                               padding: '16px', textAlign: 'center', cursor: slot.status === 'Available' ? 'pointer' : 'default',
                               border: slot.status === 'Available' ? '2px solid var(--green)' : slot.status === 'Reserved' ? '2px solid var(--amber)' : '2px solid var(--red)',
                               background: slot.status === 'Available' ? 'rgba(74, 222, 128, 0.05)' : slot.status === 'Reserved' ? 'rgba(251, 191, 36, 0.05)' : 'rgba(239, 68, 68, 0.05)'
                             }}
                             onClick={() => slot.status === 'Available' && navigate(`/booking/${slot.slot_id}`, { state: { slot, station: selectedStation } })}
                             title={timeInfo}
                        >
                          <div style={{fontSize: '24px', fontWeight: 700, marginBottom: '8px'}}>{slot.slot_number}</div>
                          <div className={`pill ${slot.status === 'Available' ? 'pill-green' : slot.status === 'Reserved' ? 'pill-amber' : 'pill-red'}`} style={{display: 'inline-block', fontSize: '11px'}}>
                            {slot.status}
                          </div>
                          {timeInfo && <div style={{fontSize: '10px', color: 'var(--muted)', marginTop: '8px', whiteSpace: 'pre-line'}}>{timeInfo}</div>}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}
          <div className="map-box" style={{position: 'relative', overflow: 'hidden', padding: 0, borderRadius: '12px', border: '1px solid var(--border)'}}>
            <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapUpdater center={mapCenter} zoom={mapZoom} />
              
              {userLocation && (
                <Marker position={[userLocation.lat, userLocation.lng]}>
                  <Popup><strong>You are here</strong></Popup>
                </Marker>
              )}
              
              {userLocation && routePositions && (
                <Polyline positions={routePositions} color="var(--green)" weight={5} opacity={0.8} />
              )}
              
              {routeInfo && (
                <div style={{
                  position: 'absolute', top: '10px', right: '10px', zIndex: 1000,
                  background: 'white', padding: '10px 16px', borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)', border: '1px solid var(--border)',
                  display: 'flex', flexDirection: 'column', gap: '4px'
                }}>
                  <div style={{fontSize: '12px', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase'}}>Shortest Route</div>
                  <div style={{fontSize: '16px', fontWeight: 700, color: 'var(--navy)'}}>
                    🚗 {routeInfo.distance} km
                  </div>
                  <div style={{fontSize: '13px', color: 'var(--slate)'}}>
                    ⏱️ Approx {routeInfo.duration} mins
                  </div>
                </div>
              )}
              
              {stations.map(st => {
                if (!st.lat || !st.lng) return null;
                const greenCircleIcon = L.divIcon({
                  html: `<div style="background-color: var(--green); width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 5px rgba(0,0,0,0.3);"></div>`,
                  className: 'custom-leaflet-icon',
                  iconSize: [20, 20],
                  iconAnchor: [10, 10]
                });
                return (
                  <Marker key={st.station_id} position={[st.lat, st.lng]} icon={greenCircleIcon} eventHandlers={{ click: () => handleSelectStation(st) }}>
                    <Tooltip permanent direction="right" offset={[10, 0]} className="station-tooltip" opacity={1}>
                      {st.name}
                    </Tooltip>
                    <Popup>
                      <strong>{st.name}</strong><br/>
                      {st.distance ? `${st.distance.toFixed(1)} km · ` : ''}{st.city}
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
