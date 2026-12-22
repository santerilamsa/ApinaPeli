import {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({immediate: true});

// The 3D version (work in progress) lives at /?3d and is loaded only when asked for,
// so the 2D game's first load stays as small as before.
const Game3D = lazy(() => import('./game3d/Game3D.tsx'));
const want3d = new URLSearchParams(window.location.search).has('3d');

createRoot(document.getElementById('root')!).render(
  want3d ? (
    <Suspense fallback={null}>
      <Game3D />
    </Suspense>
  ) : (
    <App />
  )
);
