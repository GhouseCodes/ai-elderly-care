import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore, useSettingsStore } from '../store';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../utils/theme';
import { useTranslation } from '../utils/i18n';

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();
  const { highContrast, fontScale, voiceNavEnabled, language, toggleHighContrast, setFontScale, toggleVoiceNav, setLanguage } = useSettingsStore();
  const { t } = useTranslation();
  const c = Colors.dark;

  const languages = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिन्दी (Hindi)' },
    { code: 'ta', label: 'தமிழ் (Tamil)' },
    { code: 'te', label: 'తెలుగు (Telugu)' },
    { code: 'bn', label: 'বাংলা (Bengali)' },
    { code: 'mr', label: 'मराठी (Marathi)' },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: c.surface }, Shadows.sm]}>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>← {t('back')}</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>⚙️ {t('settings')}</Text>
      </View>

      {/* Accessibility Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>{t('accessibility') || 'PREFERENCES'}</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: c.text }]}>{t('high_contrast') || 'High Contrast'}</Text>
              <Text style={[styles.desc, { color: c.textSecondary }]}>{t('high_contrast_desc') || 'Stronger visual definitions'}</Text>
            </View>
            <Switch value={highContrast} onValueChange={toggleHighContrast}
              trackColor={{ false: '#DEE2E6', true: c.blue }} thumbColor="white" />
          </View>
          
          <View style={[styles.divider, { backgroundColor: c.cardBorder }]} />
          
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: c.text }]}>{t('voice_nav') || 'Voice Assistance'}</Text>
              <Text style={[styles.desc, { color: c.textSecondary }]}>{t('voice_nav_desc') || 'Voice-guided navigation'}</Text>
            </View>
            <Switch value={voiceNavEnabled} onValueChange={toggleVoiceNav}
              trackColor={{ false: '#DEE2E6', true: c.blue }} thumbColor="white" />
          </View>
        </View>
      </View>

      {/* Language Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>{t('language_selection') || 'LANGUAGE'}</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}>
          {languages.map((lang, i) => (
            <React.Fragment key={lang.code}>
              <TouchableOpacity style={styles.langItem} onPress={() => setLanguage(lang.code)}>
                <Text style={[styles.langLabel, { color: language === lang.code ? c.blue : c.text, fontWeight: language === lang.code ? '900' : '600' }]}>
                  {lang.label}
                </Text>
                {language === lang.code && <View style={[styles.check, { backgroundColor: c.blue }]}><Text style={{ color: 'white', fontWeight: '900' }}>✓</Text></View>}
              </TouchableOpacity>
              {i < languages.length - 1 && <View style={[styles.divider, { backgroundColor: c.cardBorder }]} />}
            </React.Fragment>
          ))}
        </View>
      </View>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>ACCOUNT</Text>
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: c.text }]}>Email</Text>
            <Text style={{ color: c.textSecondary, fontSize: 18, fontWeight: '600' }}>{user?.email}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: c.cardBorder }]} />
          <View style={styles.row}>
            <Text style={[styles.label, { color: c.text }]}>Member Since</Text>
            <Text style={{ color: c.textSecondary, fontSize: 18, fontWeight: '600' }}>2024</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: c.red + '10', borderColor: c.red }]}
        onPress={async () => { await logout(); router.replace('/(auth)/login'); }}
      >
        <Text style={{ color: c.red, fontSize: 22, fontWeight: '900' }}>🚪 {t('logout') || 'Log Out'}</Text>
      </TouchableOpacity>

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: Spacing.lg, paddingTop: 60 },
  backBtn: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, marginBottom: 12, minWidth: 100, alignItems: 'center' },
  title: { fontSize: FontSizes.title, fontWeight: '900', letterSpacing: -1 },
  section: { marginTop: 24 },
  sectionTitle: { fontSize: 14, fontWeight: '800', letterSpacing: 1.5, marginLeft: 32, marginBottom: 12, textTransform: 'uppercase' },
  card: { marginHorizontal: Spacing.lg, borderRadius: 24, borderWidth: 1, paddingHorizontal: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 24 },
  label: { fontSize: 20, fontWeight: '700' },
  desc: { fontSize: 16, marginTop: 4, fontWeight: '500' },
  divider: { height: 1, opacity: 0.3 },
  langItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 20 },
  langLabel: { fontSize: 20 },
  check: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  logoutBtn: {
    marginHorizontal: Spacing.lg, marginTop: 48,
    height: 70, borderRadius: 20,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
});
