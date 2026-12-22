import {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({immediate: true});

// The front page is App; the 3D game lives at /?3d and is loaded only when asked for,
// so the front page opens fast.
const Game3D = lazy(() => import('./game3d/Game3D.tsx'));
const want3d = new URLSearchParams(window.location.search).has('3d');

// The browser's back button may bring back an old copy of the page: read the results again
window.addEventListener('pageshow', (e) => {
  if (e.persisted) window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  want3d ? (
    <Suspense fallback={null}>
      <Game3D />
    </Suspense>
  ) : (
    <App />
  )
);
