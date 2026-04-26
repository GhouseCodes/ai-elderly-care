import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../utils/theme';
import mobileApi from '../services/api';
import { useTranslation } from '../utils/i18n';

const MEAL_TYPES = [
  { key: 'breakfast', emoji: '🌅', label: 'Breakfast' },
  { key: 'lunch', emoji: '☀️', label: 'Lunch' },
  { key: 'dinner', emoji: '🌙', label: 'Dinner' },
  { key: 'snack', emoji: '🍪', label: 'Snack' },
];

export default function NutritionScreen() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState([]);
  const [mealType, setMealType] = useState('breakfast');
  const [calories, setCalories] = useState('');
  const [water, setWater] = useState('');
  const c = Colors.dark;

  const fetchData = async () => {
    try {
      const n = await mobileApi.getMyNutrition();
      setLogs(Array.isArray(n) ? n : []);
    } catch (e) {}
  };

  useEffect(() => { fetchData(); }, []);

  const handleLog = async () => {
    try {
      await mobileApi.logNutrition({
        meal_type: mealType,
        estimated_calories: calories ? parseFloat(calories) : null,
        water_intake_ml: water ? parseFloat(water) : 0,
      });
      Alert.alert(t('scan_complete'), t('nutrition_entry_saved') || 'Entry saved successfully!');
      setCalories(''); setWater('');
      fetchData();
    } catch (err) { Alert.alert(t('error') || 'Error', err.message); }
  };

  const todayCalories = logs.reduce((sum, l) => sum + (l.estimated_calories || 0), 0);
  const todayWater = logs.reduce((sum, l) => sum + (l.water_intake_ml || 0), 0);

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: c.surface }]}>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>← {t('back')}</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>🍎 {t('nutrition')}</Text>
      </View>

      {/* Today's Summary */}
      <View style={{ flexDirection: 'row', paddingHorizontal: Spacing.lg, gap: Spacing.md, marginBottom: Spacing.lg }}>
        <View style={[styles.summaryCard, { backgroundColor: c.surface, borderColor: c.amber }, Shadows.md]}>
          <Text style={{ fontSize: 32 }}>🔥</Text>
          <Text style={{ color: c.amber, fontSize: 28, fontWeight: '900', marginTop: 4 }}>{Math.round(todayCalories)}</Text>
          <Text style={{ color: c.textSecondary, fontSize: 16, fontWeight: '600' }}>Calories</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: c.surface, borderColor: c.blue }, Shadows.md]}>
          <Text style={{ fontSize: 32 }}>💧</Text>
          <Text style={{ color: c.blue, fontSize: 28, fontWeight: '900', marginTop: 4 }}>{Math.round(todayWater)}</Text>
          <Text style={{ color: c.textSecondary, fontSize: 16, fontWeight: '600' }}>ml Water</Text>
        </View>
      </View>

      {/* Log Entry */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.lg]}>
        <Text style={[styles.cardTitle, { color: c.text, fontSize: 24, fontWeight: '800' }]}>Log a Meal</Text>
        <View style={styles.mealRow}>
          {MEAL_TYPES.map(mt => (
            <TouchableOpacity key={mt.key}
              style={[styles.mealBtn, {
                backgroundColor: mealType === mt.key ? 'rgba(0,97,255,0.08)' : c.background,
                borderColor: mealType === mt.key ? c.blue : c.cardBorder,
                borderWidth: mealType === mt.key ? 2 : 1,
              }]}
              onPress={() => setMealType(mt.key)}
              accessibilityLabel={mt.label}
            >
              <Text style={{ fontSize: 24 }}>{mt.emoji}</Text>
              <Text style={{ color: mealType === mt.key ? c.blue : c.textSecondary, fontSize: 12, fontWeight: '700', marginTop: 4 }}>{mt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Calories</Text>
          <TextInput style={[styles.input, { backgroundColor: c.background, color: c.text, borderColor: c.cardBorder }]}
            placeholder="e.g. 450" placeholderTextColor={c.textMuted}
            keyboardType="numeric" value={calories} onChangeText={setCalories} />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Water (ml)</Text>
          <TextInput style={[styles.input, { backgroundColor: c.background, color: c.text, borderColor: c.cardBorder }]}
            placeholder="e.g. 250" placeholderTextColor={c.textMuted}
            keyboardType="numeric" value={water} onChangeText={setWater} />
        </View>

        <TouchableOpacity style={[styles.submitBtn, { backgroundColor: c.green }]} onPress={handleLog}>
          <Text style={{ color: 'white', fontWeight: '900', fontSize: 20 }}>LOG ENTRY</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Logs */}
      <Text style={[styles.sectionTitle, { color: c.text, fontSize: 24, fontWeight: '800' }]}>Recent Logs</Text>
      {logs.length === 0 ? (
        <Text style={{ textAlign: 'center', color: c.textMuted, fontSize: 18, marginTop: 20 }}>No logs for today.</Text>
      ) : (
        logs.slice(0, 10).map(log => (
          <View key={log.id} style={[styles.logCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.sm]}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: c.background, justifyContent: 'center', alignItems: 'center' }}>
              <Text style={{ fontSize: 30 }}>{MEAL_TYPES.find(m => m.key === log.meal_type)?.emoji || '🍽️'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 20, fontWeight: '800', textTransform: 'capitalize' }}>{log.meal_type}</Text>
              <Text style={{ color: c.textSecondary, fontSize: 16, fontWeight: '600' }}>
                {log.estimated_calories ? `${log.estimated_calories} cal` : ''} {log.water_intake_ml ? `· ${log.water_intake_ml}ml water` : ''}
              </Text>
            </View>
            <Text style={{ color: c.textMuted, fontSize: 14, fontWeight: '700' }}>{new Date(log.logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
          </View>
        ))
      )}
      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: Spacing.lg, paddingTop: 60 },
  backBtn: { alignSelf: 'flex-start', padding: 10, borderRadius: 12, marginBottom: 10, minWidth: 100, alignItems: 'center' },
  title: { fontSize: FontSizes.title, fontWeight: '900', marginTop: Spacing.sm },
  summaryCard: { flex: 1, padding: Spacing.md, borderRadius: BorderRadius.lg, borderWidth: 1.5, alignItems: 'center' },
  card: { marginHorizontal: Spacing.lg, marginBottom: Spacing.xl, padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1 },
  cardTitle: { marginBottom: Spacing.lg },
  mealRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.lg },
  mealBtn: { alignItems: 'center', padding: Spacing.sm, borderRadius: BorderRadius.md, borderWidth: 1, width: '23%', height: 70, justifyContent: 'center' },
  inputContainer: { marginBottom: Spacing.md },
  inputLabel: { fontSize: 16, fontWeight: '700', color: '#495057', marginBottom: 6, marginLeft: 4 },
  input: { height: 60, paddingHorizontal: Spacing.md, borderRadius: BorderRadius.md, borderWidth: 1.5, fontSize: 18, fontWeight: '600' },
  submitBtn: { paddingVertical: Spacing.md, borderRadius: BorderRadius.md, alignItems: 'center', minHeight: 65, justifyContent: 'center', marginTop: Spacing.sm },
  sectionTitle: { paddingHorizontal: Spacing.lg, marginTop: Spacing.sm, marginBottom: Spacing.md },
  logCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginHorizontal: Spacing.lg, marginBottom: Spacing.md, padding: Spacing.md, borderRadius: BorderRadius.lg, borderWidth: 1, minHeight: 80 },
});
