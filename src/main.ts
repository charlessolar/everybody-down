import * as Phaser from "phaser";
import { Stage } from "./draw/stage";
import { listen } from "./keys";
import { connect } from "./link/connect";
import { frame, playing, screens } from "./screens";
import { session } from "./session";
import { tension, wire } from "./sound/wire";

new Phaser.Game({ type: Phaser.AUTO, parent: "game", backgroundColor: "#E4ECEC", scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" }, scene: [Stage], banner: false, audio: { noAudio: true } });
listen(playing);
screens();
wire();
if (new URLSearchParams(location.search).has("taketurn")) void connect();
let last = performance.now();
const loop = (at: number) => { const s = Math.min(0.1, (at - last) / 1000); last = at; session.frame(s); frame(s); tension(); requestAnimationFrame(loop); };
requestAnimationFrame(loop);
