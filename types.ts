export type SoundCategory = 'beats' | 'effects' | 'melodies' | 'voices';
export type SynthType =
  | 'kick' | 'snare' | 'hihat' | 'clap'
  | 'bass' | 'lead' | 'arp' | 'pad'
  | 'sweep' | 'riser'
  | 'vocal' | 'choir' | 'hum' | 'beatbox';

export interface SoundDef {
  id: string;
  label: string;
  category: SoundCategory;
  color: string;
  bgColor: string;
  emoji: string;
  synthType: SynthType;
}

export interface SlotState {
  id: number;
  sound: SoundDef | null;
  isMuted: boolean;
  isSoloed: boolean;
}

export interface RecordingEvent {
  time: number; // ms since recording start
  slotId: number;
  action: 'assign' | 'clear' | 'mute' | 'unmute' | 'solo' | 'unsolo';
  sound?: SoundDef;
}
