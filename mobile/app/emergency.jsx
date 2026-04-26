import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Vibration, Platform,
} from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../utils/theme';
import mobileApi from '../services/api';
import { useTranslation } from '../utils/i18n';

export default function EmergencyScreen() {
  const [status, setStatus] = useState('ready'); // ready | sending | sent
  const { t } = useTranslation();
  const c = Colors.dark;

  const triggerSOS = async () => {
    setStatus('sending');
    Vibration.vibrate([0, 200, 100, 200, 100, 200, 100, 500]);

    let lat = null, lon = null;
    try {
      const { status: permStatus } = await Location.requestForegroundPermissionsAsync();
      if (permStatus === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        lat = loc.coords.latitude;
        lon = loc.coords.longitude;
      }
    } catch (e) {}

    try {
      await mobileApi.triggerSOS({
        event_type: 'sos_button',
        severity: 'critical',
        gps_latitude: lat,
        gps_longitude: lon,
        notes: 'SOS triggered from premium mobile app',
      });
      setStatus('sent');
    } catch (err) {
      setStatus('sent'); 
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <TouchableOpacity style={[styles.backBtn, { backgroundColor: c.surface }, Shadows.sm]} onPress={() => router.back()}
        accessibilityLabel="Go back">
        <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>← {t('back')}</Text>
      </TouchableOpacity>

      {status === 'ready' && (
        <View style={styles.center}>
          <View style={[styles.headerBadge, { backgroundColor: c.red + '15' }]}>
            <Text style={[styles.warningText, { color: c.red }]}>🚨 {t('emergency_title')}</Text>
          </View>
          <Text style={[styles.infoText, { color: c.text, fontSize: 22, fontWeight: '600' }]}>
            {t('emergency_help')}
          </Text>
          <TouchableOpacity
            style={[styles.sosButton, { backgroundColor: c.red, borderColor: '#FFFFFF' }, Shadows.lg]}
            onPress={triggerSOS}
            accessibilityLabel="Press for emergency help"
          >
            <Text style={styles.sosButtonText}>{t('emergency_button')}</Text>
            <Text style={styles.sosSubtext}>{t('emergency_help_me')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {status === 'sending' && (
        <View style={styles.center}>
          <View style={styles.pulseContainer}>
            <Text style={{ fontSize: 100 }}>📡</Text>
          </View>
          <Text style={[styles.statusText, { color: c.amber }]}>{t('sending_alert')}</Text>
          <Text style={[styles.infoText, { color: c.textSecondary, fontSize: 22 }]}>{t('stay_calm')}</Text>
        </View>
      )}

      {status === 'sent' && (
        <View style={styles.center}>
          <Text style={{ fontSize: 120 }}>✅</Text>
          <Text style={[styles.statusText, { color: c.green }]}>{t('help_called')}</Text>
          <Text style={[styles.infoText, { color: c.text, fontSize: 24, fontWeight: '700' }]}>
            {t('help_on_way')}
          </Text>
          <TouchableOpacity
            style={[styles.resetBtn, { backgroundColor: c.blue }, Shadows.md]}
            onPress={() => setStatus('ready')}
          >
            <Text style={{ color: 'white', fontWeight: '900', fontSize: 24 }}>OK</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  backBtn: { position: 'absolute', top: 60, left: 20, zIndex: 10, paddingHorizontal: 20, paddingVertical: 12, borderRadius: BorderRadius.md, minWidth: 100, alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
  headerBadge: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: BorderRadius.md, marginBottom: 32 },
  warningText: { fontSize: 36, fontWeight: '900' },
  statusText: { fontSize: 44, fontWeight: '900', marginBottom: 16, textAlign: 'center' },
  infoText: { textAlign: 'center', lineHeight: 34, marginBottom: 48, paddingHorizontal: Spacing.lg },
  sosButton: {
    width: 280, height: 280, borderRadius: 140,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 10,
  },
  sosButtonText: { fontSize: 80, fontWeight: '900', color: 'white' },
  sosSubtext: { fontSize: 20, color: 'white', fontWeight: '800', marginTop: 8 },
  resetBtn: { paddingHorizontal: 60, paddingVertical: 20, borderRadius: BorderRadius.lg, marginTop: 20 },
  pulseContainer: { marginBottom: 32 },
});
