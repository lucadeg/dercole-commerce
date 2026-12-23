import React from 'react';
import ReactDOM from 'react-dom/client';
import { App, initialLanguage } from './App';
import { LANGUAGES, loadLocale } from './i18n/languages';
import './styles/app.css';
import '../../assets/mobile.css';

const root=document.getElementById('root')!;
const code=initialLanguage();
const meta=LANGUAGES.find(l=>l.code===code)!;
document.documentElement.lang=code;
document.documentElement.dir=meta.dir;
loadLocale(code).then(()=>{
  ReactDOM.createRoot(root).render(<React.StrictMode><App/></React.StrictMode>);
}).catch(()=>{
  root.setAttribute('role','alert');
  root.textContent='D’Ercole — '+meta.native;
});
