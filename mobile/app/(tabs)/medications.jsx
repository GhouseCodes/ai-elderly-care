import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../../utils/theme';
import mobileApi from '../../services/api';
import { useTranslation } from '../../utils/i18n';

export default function MedicationsScreen() {
  const [meds, setMeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();
  const c = Colors.dark;

  const fetchMeds = () => {
    setLoading(true);
    mobileApi.getMyMedications()
      .then(m => { setMeds(Array.isArray(m) ? m : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchMeds(); }, []);

  const handleLog = async (med, status) => {
    try {
      await mobileApi.logMedication({
        medication_id: med.id,
        scheduled_time: new Date().toISOString(),
        status,
        confirmation_method: 'manual',
      });
      Alert.alert('✅ ' + (status === 'taken' ? t('taken') : t('skip')), `${med.name} marked as ${status}`);
      fetchMeds();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>💊 {t('meds')}</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary, fontSize: 18, fontWeight: '600' }]}>
          {meds.length} {t('active_medications')}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={c.blue} style={{ marginTop: 40 }} />
      ) : meds.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}>
          <Text style={{ fontSize: 80 }}>✨</Text>
          <Text style={[styles.emptyTitle, { color: c.text, fontSize: 26, fontWeight: '800', marginTop: 16 }]}>{t('no_meds_found')}</Text>
          <Text style={[styles.emptyText, { color: c.textSecondary, fontSize: 18, fontWeight: '500' }]}>
            {t('meds_empty_desc')}
          </Text>
        </View>
      ) : (
        meds.map(med => (
          <View key={med.id} style={[styles.medCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}>
            <View style={styles.medHeader}>
              <View style={[styles.medIconBg, { backgroundColor: c.blue + '10' }]}>
                <Text style={{ fontSize: 36 }}>💊</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.medName, { color: c.text, fontSize: 26, fontWeight: '900' }]}>{med.name}</Text>
                <Text style={[styles.medDosage, { color: c.textSecondary, fontSize: 20, fontWeight: '700' }]}>
                  {med.dosage} • {med.form}
                </Text>
              </View>
            </View>

            {med.instructions && (
              <View style={[styles.instructionBox, { backgroundColor: c.background }]}>
                <Text style={[styles.instructions, { color: c.textSecondary, fontSize: 18, fontWeight: '600' }]}>
                  📋 {med.instructions}
                </Text>
              </View>
            )}

            <View style={[styles.scheduleRow, { backgroundColor: 'rgba(0,97,255,0.06)' }]}>
              <Text style={[styles.scheduleLabel, { color: c.textSecondary, fontSize: 18, fontWeight: '700' }]}>{t('time')}:</Text>
              <Text style={[styles.scheduleValue, { color: c.blue, fontSize: 20, fontWeight: '900' }]}>
                ⏰ {(med.scheduled_times || []).join(', ') || med.frequency.replace(/_/g, ' ')}
              </Text>
            </View>

            {med.refill_remaining <= 3 && (
              <View style={[styles.refillWarn, { backgroundColor: c.red + '10', borderColor: c.red }]}>
                <Text style={{ color: c.red, fontSize: 18, fontWeight: '800' }}>
                  ⚠️ {t('low_stock')}: {med.refill_remaining} left
                </Text>
              </View>
            )}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.logBtn, { backgroundColor: c.green }]}
                onPress={() => handleLog(med, 'taken')}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 22 }}>{t('taken')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.logBtn, { backgroundColor: c.amber }]}
                onPress={() => handleLog(med, 'skipped')}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 22 }}>{t('skip')}</Text>
              </TouchableOpacity>
            </View>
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
  title: { fontSize: FontSizes.title, fontWeight: '900', letterSpacing: -1 },
  subtitle: { marginTop: 4 },
  empty: {
    margin: Spacing.lg, padding: 48, borderRadius: BorderRadius.lg,
    borderWidth: 2, borderStyle: 'dashed', alignItems: 'center',
  },
  emptyTitle: { textAlign: 'center' },
  emptyText: { textAlign: 'center', marginTop: 12 },
  medCard: {
    marginHorizontal: Spacing.lg, marginBottom: 24,
    padding: 24, borderRadius: BorderRadius.lg, borderWidth: 1,
  },
  medHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  medIconBg: { width: 70, height: 70, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  medName: { letterSpacing: -0.5 },
  medDosage: { opacity: 0.9 },
  instructionBox: { padding: 16, borderRadius: BorderRadius.md, marginBottom: 16 },
  instructions: { lineHeight: 26 },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: BorderRadius.md, marginBottom: 16 },
  scheduleLabel: { },
  scheduleValue: { },
  refillWarn: {
    padding: 16, borderRadius: BorderRadius.md, borderWidth: 1.5, marginBottom: 20,
    alignItems: 'center',
  },
  actionRow: { flexDirection: 'row', gap: 16 },
  logBtn: {
    flex: 1, height: 70, borderRadius: BorderRadius.md,
    alignItems: 'center', justifyContent: 'center',
    ...Shadows.sm,
  },
});
