import React from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { FaSyringe } from 'react-icons/fa';
import './GoogleLoginComponent.css';

const GoogleLoginComponent = ({ onSuccess, onFailure }) => {
  return (
    <div className="login-screen">
      <div className="login-content">
        {/* Logo e Nome do Sistema */}
        <div className="login-header">
          <div className="logo-wrapper">
            <FaSyringe className="logo-icon" />
          </div>
          <h1 className="system-name">Vacinaris</h1>
          <p className="system-subtitle">Sistema de Gerenciamento Vacinal</p>
        </div>

        {/* Área de Login */}
        <div className="login-section">
          <h2 className="welcome-text">Bem-vindo(a)!</h2>
          <p className="login-instruction">Utilize sua conta Google para continuar</p>
          
          <div className="google-button-wrapper">
            <GoogleLogin
              onSuccess={onSuccess}
              onError={onFailure}
              shape="pill"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="login-footer">
          <p>© 2026 Vacinaris - Todos os direitos reservados</p>
        </div>
      </div>
    </div>
  );
};

export default GoogleLoginComponent;