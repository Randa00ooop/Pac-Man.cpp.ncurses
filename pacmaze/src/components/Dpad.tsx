import React from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { Direction } from '../types';

interface DpadProps {
  onPress: (dir: Direction) => void;
}

export default function Dpad({ onPress }: DpadProps) {
  return (
    <div id="virtual-dpad" className="flex flex-col items-center select-none justify-center mt-4 md:mt-6 pb-2">
      {/* Up */}
      <button
        id="dpad-up"
        onTouchStart={() => onPress(Direction.UP)}
        onMouseDown={() => onPress(Direction.UP)}
        className="w-14 h-14 flex items-center justify-center bg-green-950/75 border border-green-500/40 rounded-xl active:bg-green-700/60 active:border-green-400 focus:outline-none transition-all duration-100 shadow-lg cursor-pointer"
        aria-label="Move Up"
      >
        <ArrowUp className="w-7 h-7 text-green-300" />
      </button>

      {/* Center Row */}
      <div className="flex gap-6 my-2">
        {/* Left */}
        <button
          id="dpad-left"
          onTouchStart={() => onPress(Direction.LEFT)}
          onMouseDown={() => onPress(Direction.LEFT)}
          className="w-14 h-14 flex items-center justify-center bg-green-950/75 border border-green-500/40 rounded-xl active:bg-green-700/60 active:border-green-400 focus:outline-none transition-all duration-100 shadow-lg cursor-pointer"
          aria-label="Move Left"
        >
          <ArrowLeft className="w-7 h-7 text-green-300" />
        </button>

        {/* Dummy/Spacer */}
        <div className="w-14 h-14 bg-green-900/10 border border-green-500/5 rounded-xl flex items-center justify-center text-xs text-green-600/30">
          🐸
        </div>

        {/* Right */}
        <button
          id="dpad-right"
          onTouchStart={() => onPress(Direction.RIGHT)}
          onMouseDown={() => onPress(Direction.RIGHT)}
          className="w-14 h-14 flex items-center justify-center bg-green-950/75 border border-green-500/40 rounded-xl active:bg-green-700/60 active:border-green-400 focus:outline-none transition-all duration-100 shadow-lg cursor-pointer"
          aria-label="Move Right"
        >
          <ArrowRight className="w-7 h-7 text-green-300" />
        </button>
      </div>

      {/* Down */}
      <button
        id="dpad-down"
        onTouchStart={() => onPress(Direction.DOWN)}
        onMouseDown={() => onPress(Direction.DOWN)}
        className="w-14 h-14 flex items-center justify-center bg-green-950/75 border border-green-500/40 rounded-xl active:bg-green-700/60 active:border-green-400 focus:outline-none transition-all duration-100 shadow-lg cursor-pointer"
        aria-label="Move Down"
      >
        <ArrowDown className="w-7 h-7 text-green-300" />
      </button>
    </div>
  );
}
