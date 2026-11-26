/**
 * Digital Heroes Fabric.js Canvas Helpers & Element Operations
 * Compatible with Fabric.js v6.x (Modern modular API)
 */

import * as fabric from 'fabric';

export type CustomFabricObject<T = fabric.FabricObject> = T & {
  customId?: string;
  customName?: string;
  isLocked?: boolean;
};

/**
 * Configure default selection styling and handles on a Fabric.js canvas
 */
export function setupCanvasControls(canvas: fabric.Canvas): void {
  // Global selection appearance matching Digital Heroes boutique-industrial style
  fabric.FabricObject.prototype.transparentCorners = false;
  fabric.FabricObject.prototype.cornerColor = '#FF5A1F'; // Digital Heroes Orange
  fabric.FabricObject.prototype.cornerStrokeColor = '#171717';
  fabric.FabricObject.prototype.cornerStyle = 'rect';
  fabric.FabricObject.prototype.cornerSize = 8;
  fabric.FabricObject.prototype.borderColor = '#FF5A1F';
  fabric.FabricObject.prototype.borderDashArray = [4, 4];
  fabric.FabricObject.prototype.borderScaleFactor = 1.5;

  canvas.selectionColor = 'rgba(255, 90, 31, 0.12)';
  canvas.selectionBorderColor = '#FF5A1F';
  canvas.selectionLineWidth = 1;
}

/**
 * Adds a modern styled Textbox to the canvas.
 */
export function addTextElement(
  canvas: fabric.Canvas,
  text: string = 'Digital Heroes',
  options: {
    fontSize?: number;
    fontFamily?: string;
    fontWeight?: string | number;
    fill?: string;
    left?: number;
    top?: number;
  } = {}
): fabric.Textbox {
  const center = canvas.getCenterPoint();

  const textbox = new fabric.Textbox(text, {
    left: options.left ?? center.x - 100,
    top: options.top ?? center.y - 20,
    width: 200,
    fontSize: options.fontSize ?? 28,
    fontFamily: options.fontFamily ?? 'Inter',
    fontWeight: options.fontWeight ?? 'bold',
    fill: options.fill ?? '#171717',
    textAlign: 'center',
    cursorColor: '#FF5A1F',
  }) as CustomFabricObject<fabric.Textbox>;

  textbox.customId = `text-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
  textbox.customName = `Text: ${text.substring(0, 15)}`;

  canvas.add(textbox);
  canvas.setActiveObject(textbox);
  canvas.renderAll();
  return textbox;
}

/**
 * Adds a geometric shape to the canvas.
 */
export function addShapeElement(
  canvas: fabric.Canvas,
  shapeType: 'rect' | 'circle' | 'pill' | 'star',
  options: {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    left?: number;
    top?: number;
  } = {}
): fabric.FabricObject {
  const center = canvas.getCenterPoint();
  let shape: fabric.FabricObject;

  const defaultFill = options.fill ?? '#FF5A1F';
  const defaultStroke = options.stroke ?? '#171717';
  const defaultStrokeWidth = options.strokeWidth ?? 0;

  if (shapeType === 'circle') {
    shape = new fabric.Circle({
      left: options.left ?? center.x - 50,
      top: options.top ?? center.y - 50,
      radius: 50,
      fill: defaultFill,
      stroke: defaultStroke,
      strokeWidth: defaultStrokeWidth,
    });
    (shape as CustomFabricObject).customName = 'Circle';
  } else if (shapeType === 'pill') {
    shape = new fabric.Rect({
      left: options.left ?? center.x - 75,
      top: options.top ?? center.y - 30,
      width: 150,
      height: 60,
      rx: 30,
      ry: 30,
      fill: defaultFill,
      stroke: defaultStroke,
      strokeWidth: defaultStrokeWidth,
    });
    (shape as CustomFabricObject).customName = 'Badge Pill';
  } else {
    // Default: Rectangle
    shape = new fabric.Rect({
      left: options.left ?? center.x - 60,
      top: options.top ?? center.y - 60,
      width: 120,
      height: 120,
      rx: 4,
      ry: 4,
      fill: defaultFill,
      stroke: defaultStroke,
      strokeWidth: defaultStrokeWidth,
    });
    (shape as CustomFabricObject).customName = 'Rectangle';
  }

  (shape as CustomFabricObject).customId = `shape-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;

  canvas.add(shape);
  canvas.setActiveObject(shape);
  canvas.renderAll();
  return shape;
}

/**
 * Loads and inserts an image from a URL or Data URI onto the canvas.
 */
export async function addImageElement(
  canvas: fabric.Canvas,
  url: string,
  fileName: string = 'Uploaded Artwork',
  maxBoundaryPx?: { width: number; height: number }
): Promise<fabric.FabricImage> {
  const imgElement = await fabric.FabricImage.fromURL(url, {
    crossOrigin: 'anonymous',
  });

  const center = canvas.getCenterPoint();

  // Scale down if image exceeds half the canvas dimensions
  const maxW = maxBoundaryPx ? maxBoundaryPx.width * 0.75 : canvas.width! * 0.75;
  const maxH = maxBoundaryPx ? maxBoundaryPx.height * 0.75 : canvas.height! * 0.75;

  let scale = 1.0;
  if (imgElement.width! > maxW || imgElement.height! > maxH) {
    const scaleX = maxW / imgElement.width!;
    const scaleY = maxH / imgElement.height!;
    scale = Math.min(scaleX, scaleY);
  }

  imgElement.scale(scale);
  imgElement.set({
    left: center.x - (imgElement.width! * scale) / 2,
    top: center.y - (imgElement.height! * scale) / 2,
  });

  (imgElement as CustomFabricObject).customId = `img-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
  (imgElement as CustomFabricObject).customName = fileName;

  canvas.add(imgElement);
  canvas.setActiveObject(imgElement);
  canvas.renderAll();

  return imgElement;
}

/**
 * Duplicates the currently active object(s) with an offset.
 */
export async function duplicateActiveObject(canvas: fabric.Canvas): Promise<void> {
  const activeObj = canvas.getActiveObject();
  if (!activeObj) return;

  const cloned = await activeObj.clone();
  cloned.set({
    left: (cloned.left || 0) + 15,
    top: (cloned.top || 0) + 15,
    evented: true,
  });

  (cloned as CustomFabricObject).customId = `dup-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
  if ((activeObj as CustomFabricObject).customName) {
    (cloned as CustomFabricObject).customName = `${(activeObj as CustomFabricObject).customName} (Copy)`;
  }

  canvas.add(cloned);
  canvas.setActiveObject(cloned);
  canvas.renderAll();
}

/**
 * Deletes the currently active object(s).
 */
export function deleteActiveObject(canvas: fabric.Canvas): void {
  const activeObjects = canvas.getActiveObjects();
  if (!activeObjects || activeObjects.length === 0) return;

  canvas.discardActiveObject();
  activeObjects.forEach((obj) => {
    canvas.remove(obj);
  });
  canvas.renderAll();
}

/**
 * Toggles lock state on an object (disabling movement, scaling, rotation).
 */
export function toggleObjectLock(canvas: fabric.Canvas, obj: fabric.FabricObject): boolean {
  const customObj = obj as CustomFabricObject;
  const newLockState = !customObj.isLocked;

  customObj.isLocked = newLockState;
  customObj.lockMovementX = newLockState;
  customObj.lockMovementY = newLockState;
  customObj.lockRotation = newLockState;
  customObj.lockScalingX = newLockState;
  customObj.lockScalingY = newLockState;
  customObj.hasControls = !newLockState;

  canvas.renderAll();
  return newLockState;
}

/**
 * Aligns an object relative to the print trim boundaries.
 */
export function alignObject(
  canvas: fabric.Canvas,
  obj: fabric.FabricObject,
  alignment: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom',
  trimBounds: { left: number; top: number; width: number; height: number }
): void {
  const objBoundingRect = obj.getBoundingRect();

  switch (alignment) {
    case 'left':
      obj.set('left', trimBounds.left);
      break;
    case 'center-h':
      obj.set('left', trimBounds.left + (trimBounds.width - objBoundingRect.width) / 2);
      break;
    case 'right':
      obj.set('left', trimBounds.left + trimBounds.width - objBoundingRect.width);
      break;
    case 'top':
      obj.set('top', trimBounds.top);
      break;
    case 'center-v':
      obj.set('top', trimBounds.top + (trimBounds.height - objBoundingRect.height) / 2);
      break;
    case 'bottom':
      obj.set('top', trimBounds.top + trimBounds.height - objBoundingRect.height);
      break;
  }

  obj.setCoords();
  canvas.renderAll();
}
