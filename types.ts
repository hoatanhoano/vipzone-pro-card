
export enum Alignment {
  LEFT = 'left',
  CENTER = 'center',
  RIGHT = 'right'
}

export enum FrameShape {
  SQUARE = 'square',
  CIRCLE = 'circle'
}

export interface TextPlaceholder {
  id: string;
  type: 'text';
  name: string;
  defaultText: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  color: string;
  textAlign: Alignment;
  lineHeight: number;
  uppercase: boolean;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textDecoration: 'none' | 'underline';
  strokeEnabled: boolean;
  strokeColor: string;
  strokeWidth: number;
}

export interface ImagePlaceholder {
  id: string;
  type: 'image';
  name: string;
  defaultImage: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: FrameShape;
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
}

export type Placeholder = TextPlaceholder | ImagePlaceholder;

export interface GuestData {
  id: string;
  [key: string]: string; // Lưu text hoặc base64 image string
}

export interface AppState {
  designName: string;
  templateImage: string | null;
  templateDimensions: { width: number; height: number };
  placeholders: Placeholder[];
  guests: GuestData[];
  selectedPlaceholderId: string | null;
  isGenerating: boolean;
  progress: number;
  zoom: number;
}
