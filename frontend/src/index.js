// src/index.js
import React from 'react';
import { createRoot } from 'react-dom/client'; // NEW for React 18
import App from './App';

import './styles/App.css';
import './styles/Dashboard.css';

// Target root element
const container = document.getElementById('root');
const root = createRoot(container); // createRoot instead of render

root.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
