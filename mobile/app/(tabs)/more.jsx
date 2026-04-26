import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../../utils/theme';
import { useTranslation } from '../../utils/i18n';
import { useAuthStore } from '../../store';

export default function MoreScreen() {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const c = Colors.dark;

  const menuItems = [
    { emoji: '📅', label: t('appointments'), route: '/appointments', color: c.amber },
    { emoji: '📝', label: t('journal'), route: '/journal', color: c.purple },
    { emoji: '🍎', label: t('nutrition'), route: '/nutrition', color: c.green },
    { emoji: '📷', label: t('scan_doc'), route: '/documents', color: c.cyan },
    { emoji: '⚙️', label: t('settings'), route: '/settings', color: c.textMuted },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>☰ {t('more')}</Text>
      </View>

      {/* Profile Card */}
      <View style={[styles.profileCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.md]}>
        <View style={[styles.avatar, { backgroundColor: c.blue }]}>
          <Text style={styles.avatarText}>{user?.first_name?.[0]}{user?.last_name?.[0]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.profileName, { color: c.text }]}>{user?.first_name} {user?.last_name}</Text>
          <Text style={{ color: c.textSecondary, fontSize: 16, fontWeight: '600' }}>Patient ID: #8829</Text>
        </View>
      </View>

      {/* Menu Grid */}
      <View style={styles.menuGrid}>
        {menuItems.map(item => (
          <TouchableOpacity key={item.label}
            style={[styles.menuItem, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.sm]}
            onPress={() => router.push(item.route)}
          >
            <View style={[styles.iconBg, { backgroundColor: item.color + '10' }]}>
              <Text style={{ fontSize: 32 }}>{item.emoji}</Text>
            </View>
            <Text style={[styles.menuLabel, { color: c.text }]}>{item.label}</Text>
            <Text style={{ color: c.textMuted, fontSize: 24, marginLeft: 'auto' }}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout Section */}
      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: c.red + '05', borderColor: c.red }]}
        onPress={async () => { await logout(); router.replace('/(auth)/login'); }}
      >
        <Text style={{ color: c.red, fontSize: 20, fontWeight: '900' }}>🚪 {t('logout') || 'Log Out'}</Text>
      </TouchableOpacity>

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: Spacing.lg, paddingTop: 60, marginBottom: 20 },
  title: { fontSize: FontSizes.title, fontWeight: '900', letterSpacing: -1 },
  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: 20,
    marginHorizontal: Spacing.lg, marginBottom: 32,
    padding: 24, borderRadius: 24, borderWidth: 1,
  },
  avatar: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: 'white', fontWeight: '900', fontSize: 24 },
  profileName: { fontSize: 24, fontWeight: '900' },
  menuGrid: { gap: 16 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    marginHorizontal: Spacing.lg, padding: 16, borderRadius: 20, borderWidth: 1,
  },
  iconBg: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  menuLabel: { fontSize: 20, fontWeight: '800' },
  logoutBtn: {
    marginHorizontal: Spacing.lg, marginTop: 40,
    height: 70, borderRadius: 20,
    borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
});
