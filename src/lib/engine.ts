import type { PourConfig, PourState } from '../types';

let simulationInterval: number | null = null;
let currentState: PourState = {
  volume: 0,
  amount: 0,
  time: 0,
  isPouring: false,
};

let startTime: number = 0;
let onTickCallback: ((state: PourState) => void) | null = null;

export function simulatePour(
  config: PourConfig,
  onTick: (state: PourState) => void
): void {
  if (simulationInterval !== null) {
    stopPour();
  }

  const { flowLpm, pricePerL, targetL, presetL, mode } = config;
  const flowLps = flowLpm / 60; // Convert L/min to L/s
  startTime = Date.now();
  currentState = {
    volume: 0,
    amount: 0,
    time: 0,
    isPouring: true,
  };
  onTickCallback = onTick;

  simulationInterval = window.setInterval(() => {
    const elapsed = (Date.now() - startTime) / 1000; // seconds
    const volumeIncrement = flowLps * 0.1; // Update every 100ms
    const newVolume = currentState.volume + volumeIncrement;
    
    // Check if target/preset reached
    if (mode === 'target' && targetL && newVolume >= targetL) {
      const finalState: PourState = {
        volume: targetL,
        amount: targetL * pricePerL,
        time: elapsed,
        isPouring: false,
      };
      currentState = finalState;
      onTick({ ...finalState }); // Create new object for React
      stopPour();
      return;
    }
    
    if (mode === 'preset' && presetL && newVolume >= presetL) {
      const finalState: PourState = {
        volume: presetL,
        amount: presetL * pricePerL,
        time: elapsed,
        isPouring: false,
      };
      currentState = finalState;
      onTick({ ...finalState }); // Create new object for React
      stopPour();
      return;
    }
    
    // Create new state object for each update to ensure React detects changes
    const newState: PourState = {
      volume: newVolume,
      amount: newVolume * pricePerL,
      time: elapsed,
      isPouring: true,
    };
    currentState = newState;
    onTick({ ...newState }); // Create new object for React to detect changes
  }, 100); // Update every 100ms
}

export function stopPour(): void {
  if (simulationInterval !== null) {
    clearInterval(simulationInterval);
    simulationInterval = null;
    
    // Only trigger callback if it wasn't already stopped (to avoid duplicate callbacks)
    // If isPouring is already false, it means the simulation stopped naturally (target/preset reached)
    // and the callback was already called, so we don't need to call it again
    if (currentState.isPouring && onTickCallback) {
      const stoppedState: PourState = {
        ...currentState,
        isPouring: false,
      };
      currentState = stoppedState;
      onTickCallback({ ...stoppedState }); // Create new object for React
    } else {
      // Just update the state without calling callback to avoid duplicates
      currentState = {
        ...currentState,
        isPouring: false,
      };
    }
  }
}

export function getCurrentState(): PourState {
  return { ...currentState };
}

export function isPouring(): boolean {
  return simulationInterval !== null && currentState.isPouring;
}

