import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// order matters: the tool's own styles sit on top of the shared skin, the nav and palette on top of both
import './styles/skin.css';
import './styles/public.css';
import './styles/app.css';
import './styles/hub.css';
import './styles/palette.css';
import { App } from './tool/App';

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
