import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/dm-sans';
import './styles/global.css';
import App from './App';
import { startEngine } from './lib/auction';
import { unlockAudio } from './lib/sound';

unlockAudio();
startEngine();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
