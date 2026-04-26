import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../../store';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../../utils/theme';
import mobileApi from '../../services/api';
import { useTranslation } from '../../utils/i18n';

export default function HomeScreen() {
  const { user } = useAuthStore();
  const { t, language } = useTranslation();
  const [meds, setMeds] = useState([]);
  const [vitals, setVitals] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const c = Colors.dark;

  const fetchData = async () => {
    try {
      const [m, v] = await Promise.all([
        mobileApi.getMyMedications().catch(() => []),
        mobileApi.getMyVitals(null, 1).catch(() => []),
      ]);
      setMeds(Array.isArray(m) ? m : []);
      setVitals(Array.isArray(v) ? v : []);
    } catch(e) {}
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return language === 'hi' ? 'शुप्रभात' : t('Good Morning');
    if (h < 17) return t('Good Afternoon');
    return t('Good Evening');
  };

  const quickActions = [
    { emoji: '🚨', label: t('sos'), color: c.red, route: '/emergency' },
    { emoji: '💊', label: t('meds'), color: c.blue, route: '/medications' },
    { emoji: '📷', label: t('scan_doc'), color: c.cyan, route: '/documents' },
    { emoji: '🍎', label: t('nutrition'), color: c.green, route: '/nutrition' },
    { emoji: '📝', label: t('journal'), color: c.purple, route: '/journal' },
    { emoji: '⚙️', label: t('settings'), color: c.textMuted, route: '/settings' },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.blue} />}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: c.textSecondary, fontWeight: '700' }]}>{greeting()}</Text>
          <Text style={[styles.name, { color: c.text }]}>{user?.first_name} {user?.last_name}</Text>
        </View>
        <TouchableOpacity style={[styles.avatar, { backgroundColor: c.blue }, Shadows.md]}>
          <Text style={[styles.avatarText, { fontSize: 22 }]}>{user?.first_name?.[0]}{user?.last_name?.[0]}</Text>
        </TouchableOpacity>
      </View>

      {/* SOS Button - Premium Urgent Style */}
      <TouchableOpacity
        style={[styles.sosButton, { backgroundColor: c.red, borderColor: '#FFFFFF' }, Shadows.lg]}
        onPress={() => router.push('/emergency')}
        accessibilityLabel="Emergency SOS button"
      >
        <View style={styles.sosInner}>
          <Text style={{ fontSize: 44 }}>🚨</Text>
          <View style={{ marginLeft: 16 }}>
            <Text style={[styles.sosText, { color: '#FFFFFF', fontSize: 32, fontWeight: '900' }]}>{t('emergency_button')}</Text>
            <Text style={[styles.sosSubtext, { color: '#FFFFFF', opacity: 0.9, fontSize: 16, fontWeight: '700' }]}>{t('emergency_help_me')}</Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Quick Actions Grid */}
      <Text style={[styles.sectionTitle, { color: c.text, fontSize: 26, fontWeight: '800' }]}>{t('what_would_you_like_to_do')}</Text>
      <View style={styles.actionsGrid}>
        {quickActions.map((action) => (
          <TouchableOpacity
            key={action.label}
            style={[styles.actionCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}
            onPress={() => router.push(action.route)}
          >
            <View style={[styles.actionIconBg, { backgroundColor: action.color + '15' }]}>
              <Text style={{ fontSize: 36 }}>{action.emoji}</Text>
            </View>
            <Text style={[styles.actionLabel, { color: c.text, fontSize: 16, fontWeight: '800' }]}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Today's Medications - Premium List */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: c.text, fontSize: 26, fontWeight: '800', paddingHorizontal: 0 }]}>{t('medications_title')}</Text>
        <TouchableOpacity onPress={() => router.push('/medications')}>
          <Text style={{ color: c.blue, fontWeight: '700', fontSize: 18 }}>{t('view_all') || 'View All'}</Text>
        </TouchableOpacity>
      </View>

      {meds.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.sm]}>
          <Text style={{ fontSize: 48 }}>✨</Text>
          <Text style={{ color: c.textSecondary, fontSize: 20, textAlign: 'center', fontWeight: '600', marginTop: 12 }}>
            {t('all_meds_taken')}
          </Text>
        </View>
      ) : (
        meds.slice(0, 3).map((med) => (
          <TouchableOpacity key={med.id} 
            style={[styles.medCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}
            onPress={() => router.push('/medications')}
          >
            <View style={[styles.medIconBg, { backgroundColor: c.blue + '10' }]}>
              <Text style={{ fontSize: 32 }}>💊</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.medName, { color: c.text, fontSize: 22, fontWeight: '800' }]}>{med.name}</Text>
              <Text style={[styles.medDosage, { color: c.textSecondary, fontSize: 18, fontWeight: '600' }]}>{med.dosage} · {med.form}</Text>
              <View style={styles.timeBadge}>
                <Text style={[styles.medSchedule, { color: c.blue, fontSize: 16, fontWeight: '800' }]}>
                  ⏰ {(med.scheduled_times || []).join(', ') || med.frequency}
                </Text>
              </View>
            </View>
            <Text style={{ fontSize: 24, color: c.textMuted }}>›</Text>
          </TouchableOpacity>
        ))
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: Spacing.lg, paddingTop: 60,
  },
  greeting: { fontSize: FontSizes.md, marginBottom: 4 },
  name: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#FFFFFF',
  },
  avatarText: { color: 'white', fontWeight: '900' },
  sosButton: {
    marginHorizontal: Spacing.lg, marginBottom: Spacing.xl,
    borderRadius: BorderRadius.lg, padding: 24,
    borderWidth: 4,
  },
  sosInner: { flexDirection: 'row', alignItems: 'center' },
  sosText: { letterSpacing: 1 },
  sosSubtext: { marginTop: 2 },
  sectionHeader: { 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', 
    paddingHorizontal: Spacing.lg, marginBottom: Spacing.md, marginTop: Spacing.lg 
  },
  sectionTitle: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.md },
  actionsGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: Spacing.lg,
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%', borderRadius: BorderRadius.lg,
    padding: 20, alignItems: 'center', borderWidth: 1.5,
    marginBottom: 16,
  },
  actionIconBg: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  actionLabel: { textAlign: 'center' },
  medCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    padding: 20, marginHorizontal: Spacing.lg, marginBottom: 16,
    borderRadius: BorderRadius.lg, borderWidth: 1,
  },
  medIconBg: { width: 60, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  medName: { marginBottom: 2 },
  timeBadge: { backgroundColor: 'rgba(0,97,255,0.08)', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginTop: 6 },
  emptyCard: {
    marginHorizontal: Spacing.lg, padding: 40, borderRadius: BorderRadius.lg,
    borderWidth: 2, borderStyle: 'dashed', alignItems: 'center',
  },
});
