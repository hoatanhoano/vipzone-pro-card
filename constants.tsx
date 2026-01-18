
import { Alignment, TextPlaceholder } from './types.ts';

export const DEFAULT_PLACEHOLDERS: TextPlaceholder[] = [
  {
    id: 'placeholder-1',
    type: 'text',
    name: 'Tên khách mời',
    defaultText: 'Nguyễn Văn A',
    x: 100,
    y: 200,
    width: 400,
    height: 100,
    fontSize: 48,
    fontFamily: 'Inter',
    color: '#F0B90B',
    textAlign: Alignment.CENTER,
    lineHeight: 1.2,
    uppercase: false,
    fontWeight: 'bold',
    fontStyle: 'normal',
    textDecoration: 'none',
    strokeEnabled: false,
    strokeColor: '#000000',
    strokeWidth: 2,
  }
];

export const AVAILABLE_FONTS = [
  'Inter',
  'Montserrat',
  'Raleway',
  'Bebas Neue',
  'Playfair Display',
  'Cormorant Garamond',
  'Lora',
  'Dancing Script',
  'Great Vibes',
  'Arial',
  'Cinzel'
];

export const COLOR_PRESETS = [
  '#F0B90B', '#F3BA2F', '#FFFFFF', '#EAECEF', '#929AA5', 
  '#474D57', '#00C087', '#F6465D', '#2E89FF', '#8D33FF',
  '#BF953F', '#B38728', '#FFD700', '#C0C0C0', '#000000'
];
