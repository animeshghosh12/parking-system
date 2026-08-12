import React, { createContext, useState, useContext } from 'react';

const ModalContext = createContext();

export const useModal = () => useContext(ModalContext);

export const ModalProvider = ({ children }) => {
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'alert', // 'alert' | 'confirm'
    onConfirm: null,
  });

  const showAlert = (title, message, onConfirm = null) => {
    setModalState({ isOpen: true, title, message, type: 'alert', onConfirm });
  };

  const showConfirm = (title, message, onConfirm) => {
    setModalState({ isOpen: true, title, message, type: 'confirm', onConfirm });
  };

  const closeModal = () => {
    setModalState(prev => ({ ...prev, isOpen: false }));
  };

  const handleConfirm = () => {
    if (modalState.onConfirm) modalState.onConfirm();
    closeModal();
  };

  return (
    <ModalContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      
      {modalState.isOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 23, 42, 0.7)',
          backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999
        }}>
          <div className="card animate-fade-in" style={{
            width: '90%', maxWidth: '400px', padding: '24px',
            background: '#fff', borderRadius: '16px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
          }}>
            <h3 style={{margin: '0 0 12px 0', fontSize: '18px', color: 'var(--navy)'}}>{modalState.title}</h3>
            <p style={{margin: '0 0 24px 0', color: 'var(--slate)', lineHeight: '1.5', fontSize: '15px'}}>{modalState.message}</p>
            
            <div style={{display: 'flex', justifyContent: 'flex-end', gap: '12px'}}>
              {modalState.type === 'confirm' && (
                <button className="btn btn-outline" onClick={closeModal} style={{background: '#f8fafc', borderColor: '#e2e8f0', color: 'var(--slate)'}}>
                  Cancel
                </button>
              )}
              <button className="btn btn-primary" onClick={modalState.onConfirm ? handleConfirm : closeModal}>
                {modalState.type === 'confirm' ? 'Confirm' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ModalContext.Provider>
  );
};
