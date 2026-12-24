import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles/global.css';
import App from './App';
import * as auction from './lib/auction';
import { startEngine } from './lib/auction';
import { unlockAudio } from './lib/sound';

unlockAudio();
startEngine();
// Dev only: lets the browser tests drive the demo (place a bid, end an auction). Not in the build.
if (import.meta.env.DEV) (window as unknown as { __ato: typeof auction }).__ato = auction;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
