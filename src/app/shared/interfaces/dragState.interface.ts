export interface DragState {
  type: 'image' | 'video';
  index?: number;
  offsetX: number;
  offsetY: number;
}
