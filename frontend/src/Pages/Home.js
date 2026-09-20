import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Carousel } from 'react-bootstrap';
import './Home.css';

const Home = () => {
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
          interval={5000} 
          controls={true} 
          indicators={true}
          className="home-carousel"
        >
          <Carousel.Item>
            <img
              className="d-block w-100 carousel-image"
              src="/images/vacsip1.jpg"
              alt="Sistema de Vacinação"
            />
          </Carousel.Item>
          
          <Carousel.Item>
            <img
              className="d-block w-100 carousel-image"
              src="/images/vacsip2.png"
              alt="Controle de Estoque"
            />
          </Carousel.Item>
        </Carousel>
      </div>
    </div>
  );
};

export default Home;