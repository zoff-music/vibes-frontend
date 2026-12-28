import { render } from 'preact';
import { TizenApp } from '@/tizen/tizen-app';
import '@/tizen/tizen.css';

const root = document.getElementById('root');
if (root) {
  // Remove the packaged startup message before Preact takes over.
  root.textContent = '';
  render(<TizenApp />, root);
}
