export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  depth: number; // 0 (far) to 10 (close). Affects parallax magnitude.
}

export interface ToolSettings {
  tool: 'brush' | 'eraser';
  color: string;
  size: number;
}

export interface RenderSettings {
  parallaxEnabled: boolean;
  parallaxStrength: number; // Max pixel offset
  dofEnabled: boolean;
  focusDepth: number; // The depth value that is perfectly sharp
  blurStrength: number; // How much blur applies per unit of distance
}

export interface Point {
  x: number;
  y: number;
}
