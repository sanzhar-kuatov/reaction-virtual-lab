// Inter: Latin + Cyrillic + Cyrillic Extended (Kazakh letters Ә Ғ Қ Ң Ө Ұ Ү Һ are in cyrillic-ext).
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/cyrillic-400.css';
import '@fontsource/inter/cyrillic-ext-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/cyrillic-500.css';
import '@fontsource/inter/cyrillic-ext-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/cyrillic-600.css';
import '@fontsource/inter/cyrillic-ext-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/cyrillic-700.css';
import '@fontsource/inter/cyrillic-ext-700.css';
import '@fontsource/inter/latin-800.css';
import '@fontsource/inter/cyrillic-800.css';
import '@fontsource/inter/cyrillic-ext-800.css';
import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initStore } from './data/store';
import { LANG, tr } from './i18n';

document.documentElement.lang = LANG;
document.title = tr("Реакцияға дейін ойлан — виртуалды зертхана");

void initStore().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
