import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../../utils/theme';
import mobileApi from '../../services/api';
import { useTranslation } from '../../utils/i18n';

const VITAL_TYPES = (t) => [
  { key: 'heart_rate', label: t('heart_rate') || 'Heart Rate', unit: 'bpm', emoji: '❤️' },
  { key: 'bp_systolic', label: t('bp_systolic') || 'BP Systolic', unit: 'mmHg', emoji: '🩸' },
  { key: 'bp_diastolic', label: t('bp_diastolic') || 'BP Diastolic', unit: 'mmHg', emoji: '🩸' },
  { key: 'spo2', label: t('spo2') || 'SpO2', unit: '%', emoji: '🫁' },
  { key: 'glucose', label: t('glucose') || 'Glucose', unit: 'mg/dL', emoji: '🍬' },
  { key: 'temperature', label: t('temperature') || 'Temperature', unit: '°F', emoji: '🌡️' },
];

export default function VitalsScreen() {
  const { t } = useTranslation();
  const [vitals, setVitals] = useState([]);
  const [selectedType, setSelectedType] = useState('heart_rate');
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(true);
  const c = Colors.dark;
  const types = VITAL_TYPES(t);

  const fetchVitals = () => {
    setLoading(true);
    mobileApi.getMyVitals(null, 10)
      .then(v => { setVitals(Array.isArray(v) ? v : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchVitals(); }, []);

  const handleRecord = async () => {
    if (!inputValue) return;
    const vType = types.find(v => v.key === selectedType);
    try {
      await mobileApi.recordVital({
        vital_type: selectedType,
        value: parseFloat(inputValue),
        unit: vType?.unit || '',
        source: 'manual',
      });
      Alert.alert('✅ ' + (t('recorded') || 'Recorded'), `${vType?.label}: ${inputValue} ${vType?.unit}`);
      setInputValue('');
      fetchVitals();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const grouped = {};
  vitals.forEach(v => {
    if (!grouped[v.vital_type]) grouped[v.vital_type] = [];
    grouped[v.vital_type].push(v);
  });

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>📈 {t('vitals')}</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary, fontSize: 18, fontWeight: '600' }]}>
          {t('vitals_desc') || 'Track and monitor your health vitals'}
        </Text>
      </View>

      {/* Input Section - Premium Card */}
      <View style={[styles.inputCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.lg]}>
        <Text style={[styles.inputTitle, { color: c.text, fontSize: 24, fontWeight: '800' }]}>{t('record_vital') || 'Record Reading'}</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll} contentContainerStyle={{ paddingBottom: 4 }}>
          {types.map(vt => (
            <TouchableOpacity key={vt.key}
              style={[styles.typeChip, {
                backgroundColor: selectedType === vt.key ? c.blue : c.background,
                borderColor: selectedType === vt.key ? c.blue : c.cardBorder,
              }]}
              onPress={() => setSelectedType(vt.key)}
            >
              <Text style={{ fontSize: 20 }}>{vt.emoji}</Text>
              <Text style={[styles.typeLabel, { color: selectedType === vt.key ? 'white' : c.textSecondary, fontWeight: '800' }]}>
                {vt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={[styles.vitalInput, { backgroundColor: c.background, color: c.text, borderColor: c.cardBorder }]}
            placeholder={`0.0 ${types.find(v => v.key === selectedType)?.unit || ''}`}
            placeholderTextColor={c.textMuted}
            keyboardType="numeric" value={inputValue}
            onChangeText={setInputValue}
          />
          <TouchableOpacity style={[styles.recordBtn, { backgroundColor: c.blue }, Shadows.md]} onPress={handleRecord}>
            <Text style={styles.recordBtnText}>{t('record') || 'LOG'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Latest Readings - Grid View */}
      <Text style={[styles.sectionTitle, { color: c.text, fontSize: 26, fontWeight: '800' }]}>{t('latest_readings') || 'Latest Vitals'}</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color={c.blue} style={{ marginTop: 20 }} />
      ) : (
        <View style={styles.vitalGrid}>
          {types.map(vt => {
            const readings = grouped[vt.key] || [];
            const latest = readings[0];
            const isAnomaly = latest?.is_anomaly;
            return (
              <View key={vt.key} style={[styles.vitalCard, {
                backgroundColor: isAnomaly ? c.red + '05' : c.surface,
                borderColor: isAnomaly ? c.red : c.cardBorder,
              }, Shadows.md]}>
                <View style={[styles.vitalIconBg, { backgroundColor: isAnomaly ? c.red + '10' : c.blue + '05' }]}>
                  <Text style={{ fontSize: 32 }}>{vt.emoji}</Text>
                </View>
                <View style={{ alignItems: 'center', marginTop: 12 }}>
                  <Text style={[styles.vitalValue, { color: isAnomaly ? c.red : c.text, fontSize: 32, fontWeight: '900' }]}>
                    {latest ? latest.value : '—'}
                  </Text>
                  <Text style={[styles.vitalUnit, { color: c.textMuted, fontSize: 14, fontWeight: '700' }]}>{vt.unit}</Text>
                  <Text style={[styles.vitalLabel, { color: c.textSecondary, fontSize: 16, fontWeight: '800', marginTop: 6 }]}>{vt.label}</Text>
                </View>
                {isAnomaly && (
                  <View style={styles.anomalyBadge}>
                    <Text style={{ color: c.red, fontWeight: '900', fontSize: 12 }}>⚠️ {t('anomaly') || 'CHECK'}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: Spacing.lg, paddingTop: 60 },
  title: { fontSize: FontSizes.title, fontWeight: '900', letterSpacing: -1 },
  subtitle: { marginTop: 4 },
  inputCard: {
    marginHorizontal: Spacing.lg, padding: 24,
    borderRadius: 32, borderWidth: 1, marginBottom: 32,
  },
  inputTitle: { marginBottom: 20 },
  typeScroll: { marginBottom: 20 },
  typeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 18, paddingVertical: 12,
    borderRadius: 16, borderWidth: 1.5,
    marginRight: 12, minHeight: 50,
  },
  typeLabel: { fontSize: 16 },
  inputRow: { flexDirection: 'row', gap: 12 },
  vitalInput: {
    flex: 1, height: 70, paddingHorizontal: 20,
    borderRadius: BorderRadius.md, borderWidth: 2, fontSize: 24, fontWeight: '800'
  },
  recordBtn: {
    paddingHorizontal: 24,
    borderRadius: BorderRadius.md, justifyContent: 'center',
    minWidth: 100, alignItems: 'center',
  },
  recordBtnText: { color: 'white', fontWeight: '900', fontSize: 18 },
  sectionTitle: { paddingHorizontal: Spacing.lg, marginBottom: 20 },
  vitalGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: Spacing.lg, gap: 16,
  },
  vitalCard: {
    width: '47.5%', padding: 20, borderRadius: 24,
    borderWidth: 1, alignItems: 'center',
  },
  vitalIconBg: { width: 64, height: 64, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  vitalValue: { },
  vitalUnit: { textTransform: 'uppercase' },
  vitalLabel: { textAlign: 'center' },
  anomalyBadge: { marginTop: 12, backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#F5365C' },
});
