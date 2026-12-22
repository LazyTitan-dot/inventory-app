import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installSpanishValidation } from './lib/formValidation';
import './styles.css';
import './design-system/tokens.css';
import './design-system/components.css';
import './design-system/app-theme.css';
import './design-system/glass-header.css';
import './design-system/pulso.css';
import './design-system/pulso-navigation.css';
import './design-system/pulso-workspaces.css';
import './design-system/pulso-commerce.css';
import './pages/commerce-composer.css';

const removeValidation = installSpanishValidation();
import.meta.hot?.dispose(removeValidation);

// Retire the original app's offline worker so it cannot keep serving an old release.
if ('serviceWorker' in navigator) {
  void navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      for (const registration of registrations) void registration.unregister();
    })
    .catch(() => undefined);
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
