import Phaser from 'phaser';
import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { PlatformerScene, VirtualControlsState } from '../game/PlatformerScene';
import { GameHudState, LevelData } from '../types/level';

export interface PhaserGameHandle {
  restart: () => void;
  togglePause: () => void;
  setVirtualControl: (key: keyof VirtualControlsState, active: boolean) => void;
}

interface PhaserGameCanvasProps {
  level: LevelData;
  runKey: number;
  onHudUpdate: (hud: GameHudState) => void;
}

export const PhaserGameCanvas = forwardRef<PhaserGameHandle, PhaserGameCanvasProps>(
  function PhaserGameCanvas({ level, runKey, onHudUpdate }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const gameRef = useRef<Phaser.Game | null>(null);
    const sceneRef = useRef<PlatformerScene | null>(null);
    const hudCallbackRef = useRef(onHudUpdate);
    hudCallbackRef.current = onHudUpdate;

    useImperativeHandle(ref, () => ({
      restart: () => {
        sceneRef.current?.restartLevel();
      },
      togglePause: () => {
        sceneRef.current?.togglePause();
      },
      setVirtualControl: (key, active) => {
        sceneRef.current?.setVirtualControls({ [key]: active });
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const scene = new PlatformerScene();
      sceneRef.current = scene;

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: container,
        width: 960,
        height: 512,
        pixelArt: true,
        backgroundColor: '#1E293B',
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        physics: {
          default: 'arcade',
          arcade: {
            gravity: { x: 0, y: 1350 },
            debug: false,
          },
        },
        scene: [],
      });

      game.scene.add('PlatformerScene', scene, true, {
        level,
        onHudUpdate: (hud: GameHudState) => hudCallbackRef.current(hud),
      });

      gameRef.current = game;

      return () => {
        soundEngine.stopSauceMusic();
        game.destroy(true);
        gameRef.current = null;
        sceneRef.current = null;
      };
    }, [level, runKey]);

    return (
      <div
        ref={containerRef}
        className="w-full aspect-[15/8] bg-slate-950 rounded-lg overflow-hidden select-none"
      />
    );
  }
);
