import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { iniciarTema } from './temas.js';
import './temas.css';
import './estilos.css';

iniciarTema();
createRoot(document.getElementById('raiz')).render(<App />);
