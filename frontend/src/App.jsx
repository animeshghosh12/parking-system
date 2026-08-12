import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Booking from './pages/Booking';
import Payment from './pages/Payment';
import Confirmation from './pages/Confirmation';
import AdminDashboard from './pages/AdminDashboard';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';
import Vehicles from './pages/Vehicles';
import { ModalProvider } from './components/ModalProvider';
import Landing from './pages/Landing';
import { About, Help, Contact } from './pages/StaticPages';
import { useLocation } from 'react-router-dom';

const GlobalWatermark = () => {
  const location = useLocation();
  const hiddenRoutes = ['/', '/about', '/help', '/contact'];
  if (hiddenRoutes.includes(location.pathname)) return null;
  return <img src="/logo.jpg" className="global-watermark" alt="" />;
};

const App = () => {
  return (
    <ModalProvider>
      <BrowserRouter>
      <GlobalWatermark />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/about" element={<About />} />
        <Route path="/help" element={<Help />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/home" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/booking/:slotId" element={<Booking />} />
        <Route path="/payment/:bookingId" element={<Payment />} />
        <Route path="/confirmation/:bookingId" element={<Confirmation />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
    </ModalProvider>
  );
};

export default App;
