import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Carousel } from 'react-bootstrap';
import './Home.css';

const Home = ({ userRole }) => {
  const isPatient = userRole === 'user';
  const navigate = useNavigate();

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    if (token) {
      localStorage.setItem('accessToken', token);
    }
  }, [navigate]);

  return (
    <div className="home-wrapper">
      <div className="home-container">
        <Carousel 
          fade 
          interval={isPatient ? null : 5000} 
          controls={!isPatient} 
          indicators={!isPatient}
          className="home-carousel"
        >
          {isPatient ? (
            <Carousel.Item>
              <img
                className="d-block w-100 carousel-image"
                src="/images/vacsip3.png"
                alt="Vacinaris: carteira vacinal, histórico e recomendações"
              />
            </Carousel.Item>
          ) : (
            [
              <Carousel.Item key="gestao">
                <img
                  className="d-block w-100 carousel-image"
                  src="/images/vacsip1.png"
                  alt="Sistema de Vacinação"
                />
              </Carousel.Item>,
    
              <Carousel.Item key="clinica">
                <img
                  className="d-block w-100 carousel-image"
                  src="/images/vacsip2.png"
                  alt="Controle de Estoque"
                />
              </Carousel.Item>
            ]
          )}
        </Carousel>
      </div>
    </div>
  );
};

export default Home;