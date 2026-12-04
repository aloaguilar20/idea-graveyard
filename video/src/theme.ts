// Same tokens and type as the app (src/ui/theme.css).
import { loadFont as loadSerif } from '@remotion/google-fonts/CormorantGaramond';
import { loadFont as loadSans } from '@remotion/google-fonts/Inter';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';

export const serif = loadSerif('normal', { weights: ['500', '600'], subsets: ['latin'] }).fontFamily;
export const sans = loadSans('normal', { weights: ['400', '500', '600'], subsets: ['latin'] }).fontFamily;
export const mono = loadMono('normal', { weights: ['400'], subsets: ['latin'] }).fontFamily;

export const C = {
  void: '#07080b',
  night: '#0b0d11',
  panel: '#12151b',
  line: 'rgba(236, 230, 214, 0.14)',
  bone: '#ece6d6',
  mist: '#b4bbc4',
  candle: '#f2b04a',
  ember: '#e0715a',
  ai: '#8b7cf6',
};
