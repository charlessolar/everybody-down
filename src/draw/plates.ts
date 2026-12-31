import type * as Phaser from "phaser";
import type { Ctx } from "./art/print";
/** Every picture in the game is cut once, on a canvas, and then only stamped. A new size of window cuts them again. */
export class Plates {
  private made = new Map<string, { ox: number; oy: number }>(); private turn = 0;
  constructor(private scene: Phaser.Scene) {}
  /** box in units: left, top, right, bottom round the point that stands on the ground. u: pixels for one unit. */
  cut(name: string, u: number, box: [number, number, number, number], paint: (c: Ctx, u: number) => void): string {
    const key = `${name}@${this.turn}`; // a new cut gets a new name, so that no picture holds on to the old one
    if (this.made.has(key)) return key;
    const w = Math.ceil((box[2] - box[0]) * u), h = Math.ceil((box[3] - box[1]) * u);
    const t = this.scene.textures.createCanvas(key, w, h)!;
    const c = t.getContext(); c.save(); c.translate(-box[0] * u, -box[1] * u); paint(c, u); c.restore(); t.refresh();
    this.made.set(key, { ox: -box[0] * u / w, oy: -box[1] * u / h });
    return key;
  }
  dress(image: Phaser.GameObjects.Image, key: string) {
    if (image.texture.key !== key) image.setTexture(key);
    const m = this.made.get(key)!; return image.setOrigin(m.ox, m.oy);
  }
  forget() { for (const key of this.made.keys()) this.scene.textures.remove(key); this.made.clear(); this.turn++; }
}
/** Pictures that come and go: ask for the next one, and hide what nobody asked for. */
export class Pool {
  private items: Phaser.GameObjects.Image[] = []; private n = 0;
  constructor(private scene: Phaser.Scene, private plates: Plates, private depth: number) {}
  begin() { this.n = 0; }
  put(key: string, x: number, y: number, flip = false): Phaser.GameObjects.Image {
    let i = this.items[this.n++];
    if (!i) { i = this.scene.add.image(0, 0, "__DEFAULT"); this.items.push(i); }
    this.plates.dress(i, key); if (flip) i.setOrigin(1 - i.originX, i.originY);
    return i.setPosition(x, y).setFlipX(flip).setScale(1).setAngle(0).setAlpha(1).setVisible(true).setDepth(this.depth).clearTint();
  }
  end() { for (let i = this.n; i < this.items.length; i++) this.items[i].setVisible(false); }
}
