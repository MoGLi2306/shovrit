import './ui/styles/main.css';
import { start } from './app/app';

const root = document.querySelector<HTMLElement>('#app');
if (root) void start(root);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js');
}
