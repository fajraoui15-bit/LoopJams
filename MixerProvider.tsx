import React, { createContext, useContext, useEffect, useReducer, useRef, useCallback } from 'react';
import type { SlotState, SoundDef, RecordingEvent } from './types';
import { audioEngine } from './audioEngine';
import { NUM_SLOTS, BONUS_COMBO, SOUNDS } from './soundData';

interface MixerState {
  slots: SlotState[];
  isPlaying: boolean;
  isRecording: boolean;
  isAutoMode: boolean;
  showBonus: boolean;
  currentStep: number;
  recordingEvents: RecordingEvent[];
  recordingStart: number | null;
  isPlayingBack: boolean;
}

type Action =
  | { type: 'ASSIGN'; slotId: number; sound: SoundDef }
  | { type: 'CLEAR'; slotId: number }
  | { type: 'MUTE'; slotId: number }
  | { type: 'UNMUTE'; slotId: number }
  | { type: 'SOLO'; slotId: number }
  | { type: 'UNSOLO' }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'START_RECORDING' }
  | { type: 'STOP_RECORDING' }
  | { type: 'TOGGLE_AUTO' }
  | { type: 'SHOW_BONUS'; show: boolean }
  | { type: 'SET_STEP'; step: number }
  | { type: 'ADD_RECORDING_EVENT'; event: RecordingEvent }
  | { type: 'RESET' };

const makeSlots = (): SlotState[] =>
  Array.from({ length: NUM_SLOTS }, (_, i) => ({ id: i, sound: null, isMuted: false, isSoloed: false }));

const initialState: MixerState = {
  slots: makeSlots(),
  isPlaying: false,
  isRecording: false,
  isAutoMode: false,
  showBonus: false,
  currentStep: 0,
  recordingEvents: [],
  recordingStart: null,
  isPlayingBack: false,
};

function checkBonus(slots: SlotState[]): boolean {
  const activeIds = slots.filter(s => s.sound).map(s => s.sound!.id);
  return BONUS_COMBO.every(id => activeIds.includes(id));
}

function reducer(state: MixerState, action: Action): MixerState {
  switch (action.type) {
    case 'ASSIGN': {
      const slots = state.slots.map(s =>
        s.id === action.slotId ? { ...s, sound: action.sound, isMuted: false, isSoloed: false } : s
      );
      return { ...state, slots, showBonus: checkBonus(slots) };
    }
    case 'CLEAR': {
      const slots = state.slots.map(s =>
        s.id === action.slotId ? { ...s, sound: null, isMuted: false, isSoloed: false } : s
      );
      return { ...state, slots, showBonus: checkBonus(slots) };
    }
    case 'MUTE':
      return {
        ...state,
        slots: state.slots.map(s => s.id === action.slotId ? { ...s, isMuted: true } : s),
      };
    case 'UNMUTE':
      return {
        ...state,
        slots: state.slots.map(s => s.id === action.slotId ? { ...s, isMuted: false } : s),
      };
    case 'SOLO':
      return {
        ...state,
        slots: state.slots.map(s => ({ ...s, isSoloed: s.id === action.slotId, isMuted: s.id !== action.slotId })),
      };
    case 'UNSOLO':
      return {
        ...state,
        slots: state.slots.map(s => ({ ...s, isSoloed: false, isMuted: false })),
      };
    case 'TOGGLE_PLAY':
      return { ...state, isPlaying: !state.isPlaying };
    case 'START_RECORDING':
      return { ...state, isRecording: true, recordingEvents: [], recordingStart: Date.now() };
    case 'STOP_RECORDING':
      return { ...state, isRecording: false };
    case 'TOGGLE_AUTO':
      return { ...state, isAutoMode: !state.isAutoMode };
    case 'SHOW_BONUS':
      return { ...state, showBonus: action.show };
    case 'SET_STEP':
      return { ...state, currentStep: action.step };
    case 'ADD_RECORDING_EVENT':
      return { ...state, recordingEvents: [...state.recordingEvents, action.event] };
    case 'RESET':
      return { ...initialState, slots: makeSlots() };
    default:
      return state;
  }
}

interface MixerContextValue {
  state: MixerState;
  assign: (slotId: number, sound: SoundDef) => void;
  clear: (slotId: number) => void;
  mute: (slotId: number) => void;
  unmute: (slotId: number) => void;
  solo: (slotId: number) => void;
  unsolo: () => void;
  togglePlay: () => void;
  startRecording: () => void;
  stopRecording: () => void;
  playbackRecording: () => void;
  toggleAuto: () => void;
  dismissBonus: () => void;
  reset: () => void;
}

const MixerContext = createContext<MixerContextValue>(null!);

export function MixerProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const autoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Beat callback
  useEffect(() => {
    const unsub = audioEngine.onBeat(step => {
      dispatch({ type: 'SET_STEP', step });
    });
    return unsub;
  }, []);

  // Sync slots to engine
  useEffect(() => {
    state.slots.forEach(slot => {
      audioEngine.setSlot(slot.id, slot.sound ? slot.sound.synthType : null);
      audioEngine.setMuted(slot.id, slot.isMuted);
    });
    const soloSlot = state.slots.find(s => s.isSoloed);
    if (soloSlot) {
      audioEngine.setSolo(soloSlot.id, true, state.slots.map(s => s.id));
    }
  }, [state.slots]);

  // Play/stop
  useEffect(() => {
    if (state.isPlaying) {
      audioEngine.initialize();
      audioEngine.start();
    } else {
      audioEngine.stop();
    }
  }, [state.isPlaying]);

  // Auto mode
  useEffect(() => {
    if (!state.isAutoMode || !state.isPlaying) {
      if (autoRef.current) clearInterval(autoRef.current);
      return;
    }
    const interval = setInterval(() => {
      const s = stateRef.current;
      const activeSlots = s.slots.filter(sl => sl.sound);
      const emptySlots = s.slots.filter(sl => !sl.sound);
      const roll = Math.random();
      if (roll < 0.4 && emptySlots.length > 0) {
        const slot = emptySlots[Math.floor(Math.random() * emptySlots.length)];
        const sound = SOUNDS[Math.floor(Math.random() * SOUNDS.length)];
        assign(slot.id, sound);
      } else if (roll < 0.7 && activeSlots.length > 1) {
        const slot = activeSlots[Math.floor(Math.random() * activeSlots.length)];
        clear(slot.id);
      } else if (activeSlots.length > 0) {
        const slot = activeSlots[Math.floor(Math.random() * activeSlots.length)];
        const sound = SOUNDS[Math.floor(Math.random() * SOUNDS.length)];
        assign(slot.id, sound);
      }
    }, 4000);
    autoRef.current = interval;
    return () => clearInterval(interval);
  }, [state.isAutoMode, state.isPlaying]);

  const recordEvent = useCallback((slotId: number, action: RecordingEvent['action'], sound?: SoundDef) => {
    if (stateRef.current.isRecording && stateRef.current.recordingStart) {
      dispatch({
        type: 'ADD_RECORDING_EVENT',
        event: { time: Date.now() - stateRef.current.recordingStart, slotId, action, sound },
      });
    }
  }, []);

  const assign = useCallback((slotId: number, sound: SoundDef) => {
    dispatch({ type: 'ASSIGN', slotId, sound });
    recordEvent(slotId, 'assign', sound);
    if (!stateRef.current.isPlaying) dispatch({ type: 'TOGGLE_PLAY' });
  }, [recordEvent]);

  const clear = useCallback((slotId: number) => {
    dispatch({ type: 'CLEAR', slotId });
    recordEvent(slotId, 'clear');
  }, [recordEvent]);

  const mute = useCallback((slotId: number) => {
    dispatch({ type: 'MUTE', slotId });
    recordEvent(slotId, 'mute');
  }, [recordEvent]);

  const unmute = useCallback((slotId: number) => {
    dispatch({ type: 'UNMUTE', slotId });
    recordEvent(slotId, 'unmute');
  }, [recordEvent]);

  const solo = useCallback((slotId: number) => {
    dispatch({ type: 'SOLO', slotId });
    recordEvent(slotId, 'solo');
  }, [recordEvent]);

  const unsolo = useCallback(() => {
    dispatch({ type: 'UNSOLO' });
  }, []);

  const togglePlay = useCallback(() => {
    audioEngine.initialize();
    dispatch({ type: 'TOGGLE_PLAY' });
  }, []);

  const startRecording = useCallback(() => {
    dispatch({ type: 'START_RECORDING' });
  }, []);

  const stopRecording = useCallback(() => {
    dispatch({ type: 'STOP_RECORDING' });
  }, []);

  const playbackRecording = useCallback(() => {
    const events = stateRef.current.recordingEvents;
    if (!events.length) return;
    dispatch({ type: 'RESET' });
    setTimeout(() => dispatch({ type: 'TOGGLE_PLAY' }), 100);
    events.forEach(evt => {
      setTimeout(() => {
        if (evt.action === 'assign' && evt.sound) dispatch({ type: 'ASSIGN', slotId: evt.slotId, sound: evt.sound });
        else if (evt.action === 'clear') dispatch({ type: 'CLEAR', slotId: evt.slotId });
        else if (evt.action === 'mute') dispatch({ type: 'MUTE', slotId: evt.slotId });
        else if (evt.action === 'unmute') dispatch({ type: 'UNMUTE', slotId: evt.slotId });
        else if (evt.action === 'solo') dispatch({ type: 'SOLO', slotId: evt.slotId });
        else if (evt.action === 'unsolo') dispatch({ type: 'UNSOLO' });
      }, evt.time + 100);
    });
  }, []);

  const toggleAuto = useCallback(() => {
    dispatch({ type: 'TOGGLE_AUTO' });
  }, []);

  const dismissBonus = useCallback(() => {
    dispatch({ type: 'SHOW_BONUS', show: false });
  }, []);

  const reset = useCallback(() => {
    audioEngine.stop();
    dispatch({ type: 'RESET' });
  }, []);

  return (
    <MixerContext.Provider value={{
      state, assign, clear, mute, unmute, solo, unsolo,
      togglePlay, startRecording, stopRecording, playbackRecording,
      toggleAuto, dismissBonus, reset,
    }}>
      {children}
    </MixerContext.Provider>
  );
}

export function useMixer() {
  return useContext(MixerContext);
}
