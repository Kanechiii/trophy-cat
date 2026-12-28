import * as Phaser from 'phaser';
import { slices } from '../art/slices';

type Draw = (renderer: Phaser.Renderer.Canvas.CanvasRenderer, panel: Phaser.GameObjects.NineSlice, camera: Phaser.Cameras.Scene2D.Camera, parent?: Phaser.GameObjects.Components.TransformMatrix) => void;

const draw: Draw = (renderer, panel, camera, parent) => {
  // Phaser sends clicks only to what is on this list.
  (camera as unknown as { addToRenderList(shown: Phaser.GameObjects.GameObject): void }).addToRenderList(panel);
  const { currentContext: context } = renderer;
  if (!Phaser.Renderer.Canvas.SetTransform(renderer, context, panel, camera, parent)) return;
  const { frame, width, height } = panel;
  const edges = { left: panel.leftWidth, right: panel.rightWidth, top: panel.topHeight, bottom: panel.bottomHeight };
  for (const { from, to } of slices(frame, panel, edges)) {
    context.drawImage(frame.source.image as CanvasImageSource, frame.cutX + from.x, frame.cutY + from.y, from.width, from.height, to.x - width * panel.originX, to.y - height * panel.originY, to.width, to.height);
  }
  context.restore();
};

/**
 * A browser without WebGL, for example with its hardware acceleration turned off, gets Phaser's simpler renderer.
 * That one leaves panels out, so every menu lost its boxes, and its buttons did nothing. This draws them there too.
 */
export function drawPanelsWithoutWebGL() {
  Object.assign(Phaser.GameObjects.NineSlice.prototype, { renderCanvas: draw });
}
