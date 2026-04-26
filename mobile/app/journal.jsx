import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../utils/theme';
import mobileApi from '../services/api';
import { useTranslation } from '../utils/i18n';

const MOODS = (t) => [
  { key: 'happy', emoji: '😊', label: t('mood_happy') || 'Happy' },
  { key: 'neutral', emoji: '😐', label: t('mood_neutral') || 'Okay' },
  { key: 'sad', emoji: '😢', label: t('mood_sad') || 'Sad' },
  { key: 'anxious', emoji: '😰', label: t('mood_anxious') || 'Anxious' },
  { key: 'pain', emoji: '😣', label: t('mood_pain') || 'In Pain' },
];

export default function JournalScreen() {
  const { t } = useTranslation();
  const [entries, setEntries] = useState([]);
  const [text, setText] = useState('');
  const [mood, setMood] = useState('');
  const [loading, setLoading] = useState(true);
  const c = Colors.dark;
  const moods = MOODS(t);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const e = await mobileApi.getMyJournal();
      setEntries(Array.isArray(e) ? e : []);
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => { fetchEntries(); }, []);

  const handleSubmit = async () => {
    if (!text.trim() && !mood) return;
    try {
      await mobileApi.createJournal({
        cleaned_text: text,
        mood,
        mood_score: moods.findIndex(m => m.key === mood) >= 0 ? (5 - moods.findIndex(m => m.key === mood)) : null,
      });
      Alert.alert('✅ ' + (t('scan_complete') || 'Saved'), t('journal_entry_saved') || 'Your reflections have been recorded.');
      setText('');
      setMood('');
      fetchEntries();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: c.surface }, Shadows.sm]}>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>← {t('back')}</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>📝 {t('journal')}</Text>
      </View>

      {/* New Entry Card */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.lg]}>
        <Text style={[styles.cardTitle, { color: c.text, fontSize: 24, fontWeight: '800' }]}>{t('how_are_you_feeling') || 'How are you today?'}</Text>
        
        <View style={styles.moodRow}>
          {moods.map(m => (
            <TouchableOpacity key={m.key}
              style={[styles.moodBtn, {
                backgroundColor: mood === m.key ? c.blue : c.background,
                borderColor: mood === m.key ? c.blue : c.cardBorder,
                borderWidth: mood === m.key ? 2 : 1,
              }, Shadows.sm]}
              onPress={() => setMood(m.key)}
            >
              <Text style={{ fontSize: 32 }}>{m.emoji}</Text>
              <Text style={{ color: mood === m.key ? 'white' : c.textSecondary, fontSize: 11, fontWeight: '800', marginTop: 4 }}>{m.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={[styles.textInput, { backgroundColor: c.background, color: c.text, borderColor: c.cardBorder }]}
          placeholder={t('journal_placeholder') || "Write about your day, any symptoms, or how you're feeling..."}
          placeholderTextColor={c.textMuted}
          multiline numberOfLines={5} value={text} onChangeText={setText}
        />

        <TouchableOpacity style={[styles.submitBtn, { backgroundColor: c.blue }, Shadows.md]} onPress={handleSubmit}>
          <Text style={styles.submitText}>{t('save_entry') || 'SAVE ENTRY'}</Text>
        </TouchableOpacity>
      </View>

      {/* Recent History */}
      <Text style={[styles.sectionTitle, { color: c.text, fontSize: 26, fontWeight: '800' }]}>{t('recent_entries') || 'Your Reflections'}</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color={c.blue} style={{ marginTop: 20 }} />
      ) : entries.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.cardBorder }]}>
          <Text style={{ fontSize: 60 }}>✨</Text>
          <Text style={{ color: c.textMuted, fontSize: 18, textAlign: 'center', marginTop: 12, fontWeight: '600' }}>No journal entries yet.</Text>
        </View>
      ) : (
        entries.slice(0, 10).map(entry => (
          <View key={entry.id} style={[styles.entryCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}>
            <View style={styles.entryHeader}>
              <View style={[styles.moodCircle, { backgroundColor: c.background }]}>
                <Text style={{ fontSize: 36 }}>{moods.find(m => m.key === entry.mood)?.emoji || '📝'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.textMuted, fontSize: 14, fontWeight: '800' }}>
                  {new Date(entry.created_at).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
                </Text>
                <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: '700' }}>
                  {new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>

            {entry.cleaned_text && (
              <Text style={{ color: c.text, fontSize: 18, fontWeight: '500', lineHeight: 26, marginTop: 16 }}>
                {entry.cleaned_text}
              </Text>
            )}

            {entry.ai_summary && (
              <View style={[styles.aiSummary, { backgroundColor: c.cyan + '08', borderColor: c.cyan }]}>
                <Text style={{ color: c.cyan, fontWeight: '900', fontSize: 14, letterSpacing: 1 }}>✨ AI INSIGHT</Text>
                <Text style={{ color: c.textSecondary, fontSize: 16, marginTop: 6, lineHeight: 22, fontWeight: '600' }}>{entry.ai_summary}</Text>
              </View>
            )}
          </View>
        ))
      )}
      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: Spacing.lg, paddingTop: 60 },
  backBtn: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, marginBottom: 12, minWidth: 100, alignItems: 'center' },
  title: { fontSize: FontSizes.title, fontWeight: '900', letterSpacing: -1 },
  card: { marginHorizontal: Spacing.lg, marginBottom: 32, padding: 24, borderRadius: 32, borderWidth: 1 },
  cardTitle: { marginBottom: 20 },
  moodRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  moodBtn: { alignItems: 'center', padding: 8, borderRadius: 16, borderWidth: 1, width: '18%', height: 75, justifyContent: 'center' },
  textInput: { minHeight: 140, padding: 20, borderRadius: BorderRadius.md, borderWidth: 1.5, fontSize: 18, fontWeight: '500', textAlignVertical: 'top' },
  submitBtn: { paddingVertical: 18, borderRadius: BorderRadius.md, alignItems: 'center', marginTop: 20, minHeight: 65, justifyContent: 'center' },
  submitText: { color: 'white', fontWeight: '900', fontSize: 20, letterSpacing: 1 },
  sectionTitle: { paddingHorizontal: Spacing.lg, marginBottom: 16 },
  entryCard: { marginHorizontal: Spacing.lg, marginBottom: 20, padding: 24, borderRadius: 24, borderWidth: 1 },
  entryHeader: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  moodCircle: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#E9ECEF' },
  aiSummary: { marginTop: 20, padding: 16, borderRadius: BorderRadius.md, borderWidth: 1, borderStyle: 'dashed' },
  emptyCard: { marginHorizontal: Spacing.lg, padding: 40, borderRadius: 24, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center' },
});
