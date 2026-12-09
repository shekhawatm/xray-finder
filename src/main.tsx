import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// tokens first (every colour and size), then the layout, then cmdk's own attributes
import './styles/tokens.css';
import './styles/ui.css';
import './styles/palette.css';
// this tool's own look, on top of the shared base
import './styles/skin.css';
import { App } from './tool/App';

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
