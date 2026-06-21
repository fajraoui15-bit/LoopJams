import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
} from 'react-native';
import { useMixer } from './MixerContext';
import { CharacterSlot } from './CharacterSlot';
import { SoundIcon } from './SoundIcon';
import { BonusOverlay } from './BonusOverlay';
import { SOUNDS_BY_CATEGORY, CATEGORY_COLORS } from './soundData';
import type { SoundDef } from './types';

const CATEGORY_LABELS = { beats: 'Beats', effects: 'FX', melodies: 'Melodies', voices: 'Voices' } as const;
type Category = keyof typeof CATEGORY_LABELS;

export function MixerUI() {
  const { state, assign, togglePlay, startRecording, stopRecording, playbackRecording, toggleAuto, reset, unsolo } = useMixer();
  const [selectedSound, setSelectedSound] = useState<SoundDef | null>(null);
  const [activeTab, setActiveTab] = useState<Category>('beats');

  const handleSlotPress = useCallback((slotId: number) => {
    if (selectedSound) {
      assign(slotId, selectedSound);
      setSelectedSound(null);
    }
  }, [selectedSound, assign]);

  const activeSlotsCount = state.slots.filter(s => s.sound).length;
  const hasSoloedSlot = state.slots.some(s => s.isSoloed);

  return (
    <View style={styles.root}>
      {/* TOP BAR */}
      <View style={styles.topBar}>
        <View style={styles.titleArea}>
          <Text style={styles.appTitle}>🎶 BEATBOX</Text>
          <View style={styles.bpmBadge}>
            <Text style={styles.bpmText}>120 BPM</Text>
          </View>
        </View>

        <View style={styles.topControls}>
          {/* Record */}
          <Pressable
            style={[styles.topBtn, state.isRecording && styles.topBtnActive, { borderColor: '#FF4757' }]}
            onPress={() => state.isRecording ? stopRecording() : startRecording()}
          >
            <View style={[styles.recDot, state.isRecording && styles.recDotActive]} />
            <Text style={[styles.topBtnText, state.isRecording && { color: '#FF4757' }]}>
              {state.isRecording ? 'Stop Rec' : 'Record'}
            </Text>
          </Pressable>

          {/* Playback */}
          {state.recordingEvents.length > 0 && !state.isRecording && (
            <Pressable style={[styles.topBtn, { borderColor: '#2ED573' }]} onPress={playbackRecording}>
              <Text style={[styles.topBtnText, { color: '#2ED573' }]}>▶ Playback</Text>
            </Pressable>
          )}

          {/* Auto Mode */}
          <Pressable
            style={[styles.topBtn, state.isAutoMode && styles.topBtnAutoActive]}
            onPress={toggleAuto}
          >
            <Text style={[styles.topBtnText, state.isAutoMode && { color: '#FFD700' }]}>
              {state.isAutoMode ? '⚡ Auto ON' : '⚡ Auto'}
            </Text>
          </Pressable>

          {/* Unsolo if needed */}
          {hasSoloedSlot && (
            <Pressable style={[styles.topBtn, { borderColor: '#FFD700' }]} onPress={unsolo}>
              <Text style={[styles.topBtnText, { color: '#FFD700' }]}>Unsolo</Text>
            </Pressable>
          )}

          {/* Reset */}
          <Pressable style={[styles.topBtn, styles.topBtnReset]} onPress={reset}>
            <Text style={styles.topBtnText}>↺ Reset</Text>
          </Pressable>
        </View>
      </View>

      {/* STEP INDICATOR */}
      {state.isPlaying && (
        <View style={styles.stepRow}>
          {Array.from({ length: 16 }, (_, i) => (
            <View
              key={i}
              style={[
                styles.stepDot,
                i === state.currentStep && styles.stepDotActive,
                i % 4 === 0 && styles.stepDotBeat,
              ]}
            />
          ))}
        </View>
      )}

      {/* HINT */}
      {selectedSound && (
        <View style={styles.hintBanner}>
          <Text style={styles.hintText}>
            Tap a character slot to place {selectedSound.emoji} {selectedSound.label}
          </Text>
          <Pressable onPress={() => setSelectedSound(null)}>
            <Text style={styles.hintCancel}>Cancel</Text>
          </Pressable>
        </View>
      )}

      {/* MAIN STAGE */}
      <ScrollView
        horizontal
        contentContainerStyle={styles.stage}
        showsHorizontalScrollIndicator={false}
      >
        {state.slots.map(slot => (
          <Pressable
            key={slot.id}
            onPress={() => handleSlotPress(slot.id)}
          >
            <CharacterSlot
              slot={slot}
              currentStep={state.currentStep}
            />
          </Pressable>
        ))}
      </ScrollView>

      {/* PLAY/PAUSE button */}
      <View style={styles.playRow}>
        <Pressable style={[styles.playBtn, state.isPlaying && styles.playBtnActive]} onPress={togglePlay}>
          <Text style={styles.playBtnText}>
            {state.isPlaying ? '⏸ Pause' : '▶ Play'}
          </Text>
        </Pressable>
        {activeSlotsCount > 0 && (
          <Text style={styles.activeSlotsText}>{activeSlotsCount} track{activeSlotsCount !== 1 ? 's' : ''} active</Text>
        )}
        {state.isRecording && (
          <View style={styles.recIndicator}>
            <View style={styles.recPulse} />
            <Text style={styles.recText}>RECORDING</Text>
          </View>
        )}
      </View>

      {/* SOUND PANEL */}
      <View style={styles.soundPanel}>
        {/* Category tabs */}
        <View style={styles.tabs}>
          {(Object.keys(CATEGORY_LABELS) as Category[]).map(cat => (
            <Pressable
              key={cat}
              style={[styles.tab, activeTab === cat && { borderBottomColor: CATEGORY_COLORS[cat], borderBottomWidth: 2 }]}
              onPress={() => setActiveTab(cat)}
            >
              <View style={[styles.tabDot, { backgroundColor: CATEGORY_COLORS[cat] }]} />
              <Text style={[styles.tabText, activeTab === cat && { color: CATEGORY_COLORS[cat] }]}>
                {CATEGORY_LABELS[cat]}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Sound grid */}
        <ScrollView
          horizontal
          contentContainerStyle={styles.soundGrid}
          showsHorizontalScrollIndicator={false}
        >
          {SOUNDS_BY_CATEGORY[activeTab].map(sound => (
            <SoundIcon
              key={sound.id}
              sound={sound}
              isSelected={selectedSound?.id === sound.id}
              onSelect={(s) => setSelectedSound(prev => prev?.id === s.id ? null : s)}
            />
          ))}
        </ScrollView>

        <Text style={styles.panelHint}>
          {selectedSound ? `Tap any character slot above ↑` : 'Select a sound, then tap a character slot'}
        </Text>
      </View>

      {/* Bonus overlay */}
      <BonusOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#08080F',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(10,10,25,0.9)',
    // @ts-expect-error web
    backdropFilter: 'blur(20px)',
    flexWrap: 'wrap',
    gap: 8,
  },
  titleArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  appTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 3,
  },
  bpmBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  bpmText: { fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: '700', letterSpacing: 1 },
  topControls: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  topBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  topBtnActive: { backgroundColor: 'rgba(255,71,87,0.2)', borderColor: '#FF4757' },
  topBtnAutoActive: { backgroundColor: 'rgba(255,215,0,0.15)', borderColor: '#FFD700' },
  topBtnReset: { borderColor: 'rgba(255,255,255,0.1)' },
  topBtnText: { fontSize: 11, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,71,87,0.4)', borderWidth: 1, borderColor: '#FF4757' },
  recDotActive: { backgroundColor: '#FF4757' },

  stepRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  stepDotBeat: { backgroundColor: 'rgba(255,255,255,0.2)' },
  stepDotActive: { backgroundColor: '#FFD700', width: 12, height: 12, borderRadius: 6, marginTop: -2 },

  hintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,215,0,0.1)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,215,0,0.2)',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  hintText: { fontSize: 12, color: '#FFD700', fontWeight: '600' },
  hintCancel: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },

  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    minWidth: '100%',
    justifyContent: 'center',
  },

  playRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  playBtn: {
    paddingHorizontal: 36,
    paddingVertical: 12,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  playBtnActive: {
    backgroundColor: 'rgba(46,213,115,0.15)',
    borderColor: '#2ED573',
  },
  playBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', letterSpacing: 1 },
  activeSlotsText: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  recIndicator: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recPulse: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF4757' },
  recText: { fontSize: 10, color: '#FF4757', fontWeight: '700', letterSpacing: 1 },

  soundPanel: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(10,10,22,0.97)',
    // @ts-expect-error web
    backdropFilter: 'blur(20px)',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabDot: { width: 7, height: 7, borderRadius: 3.5 },
  tabText: { fontSize: 12, color: 'rgba(255,255,255,0.4)', fontWeight: '600', letterSpacing: 0.5 },
  soundGrid: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    paddingHorizontal: 20,
  },
  panelHint: {
    textAlign: 'center',
    fontSize: 11,
    color: 'rgba(255,255,255,0.25)',
    paddingBottom: 12,
    letterSpacing: 0.3,
  },
});
