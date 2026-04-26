import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE } from '../utils/theme';
import { useTranslation } from '../utils/i18n';
import mobileApi from '../services/api';

export default function AppointmentsScreen() {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ doctor_name: '', doctor_specialty: '', location: '', scheduled_at: '', duration_minutes: 30 });
  const c = Colors.dark;

  useEffect(() => {
    mobileApi.getMyAppointments().then(a => setAppointments(Array.isArray(a) ? a : [])).catch(() => {});
  }, []);

  const handleAdd = async () => {
    if (!form.doctor_name || !form.scheduled_at) return Alert.alert('Error', t('fill_required_fields'));
    try {
      await mobileApi.createAppointment({ ...form, scheduled_at: new Date(form.scheduled_at).toISOString() });
      Alert.alert('✅ Added', t('appointment_scheduled'));
      setShowAdd(false);
      setForm({ doctor_name: '', doctor_specialty: '', location: '', scheduled_at: '', duration_minutes: 30 });
      const a = await mobileApi.getMyAppointments();
      setAppointments(Array.isArray(a) ? a : []);
    } catch (err) { Alert.alert('Error', err.message); }
  };

  const getPreVisit = async (id) => {
    try {
      const res = await mobileApi.getPreVisitSummary(id);
      Alert.alert('📋 ' + t('what_to_tell_doctor'), res.pre_visit_summary || t('summary_generating'));
    } catch (err) { Alert.alert('Error', err.message); }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{ minHeight: TAP_TARGET_SIZE, justifyContent: 'center' }}>
          <Text style={{ color: c.blue, fontSize: FontSizes.md }}>← {t('back')}</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[styles.title, { color: c.text }]}>📅 {t('appointments')}</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(!showAdd)}>
            <Text style={{ color: 'white', fontWeight: '700', fontSize: FontSizes.md }}>+ {t('add')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {showAdd && (
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
          <TextInput style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.cardBorder }]}
            placeholder="Doctor Name" placeholderTextColor={c.textMuted}
            value={form.doctor_name} onChangeText={v => setForm(p => ({...p, doctor_name: v}))} />
          <TextInput style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.cardBorder }]}
            placeholder="Specialty" placeholderTextColor={c.textMuted}
            value={form.doctor_specialty} onChangeText={v => setForm(p => ({...p, doctor_specialty: v}))} />
          <TextInput style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.cardBorder }]}
            placeholder="Location" placeholderTextColor={c.textMuted}
            value={form.location} onChangeText={v => setForm(p => ({...p, location: v}))} />
          <TextInput style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.cardBorder }]}
            placeholder="Date & Time (YYYY-MM-DD HH:MM)" placeholderTextColor={c.textMuted}
            value={form.scheduled_at} onChangeText={v => setForm(p => ({...p, scheduled_at: v}))} />
          <TouchableOpacity style={styles.submitBtn} onPress={handleAdd}>
            <Text style={{ color: 'white', fontWeight: '700', fontSize: FontSizes.md }}>Schedule Appointment</Text>
          </TouchableOpacity>
        </View>
      )}

      {appointments.length === 0 ? (
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.cardBorder, alignItems: 'center', padding: Spacing.xl }]}>
          <Text style={{ fontSize: 48 }}>📅</Text>
          <Text style={{ color: c.textMuted, fontSize: FontSizes.md, marginTop: Spacing.md }}>No appointments scheduled</Text>
        </View>
      ) : (
        appointments.map(appt => (
          <View key={appt.id} style={[styles.card, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: c.text, fontSize: FontSizes.lg, fontWeight: '700' }}>{appt.doctor_name}</Text>
                <Text style={{ color: c.textSecondary, fontSize: FontSizes.sm }}>{appt.doctor_specialty || ''}</Text>
              </View>
              <View style={[styles.statusBadge, {
                backgroundColor: appt.status === 'upcoming' ? 'rgba(59,130,246,0.15)' : 'rgba(16,185,129,0.15)',
              }]}>
                <Text style={{ color: appt.status === 'upcoming' ? c.blue : c.green, fontSize: FontSizes.xs, fontWeight: '600' }}>
                  {appt.status}
                </Text>
              </View>
            </View>
            <View style={{ marginTop: Spacing.sm, gap: 4 }}>
              <Text style={{ color: c.textMuted, fontSize: FontSizes.sm }}>📍 {appt.location || 'No location'}</Text>
              <Text style={{ color: c.textMuted, fontSize: FontSizes.sm }}>🕐 {new Date(appt.scheduled_at).toLocaleString()}</Text>
              <Text style={{ color: c.textMuted, fontSize: FontSizes.sm }}>⏱ {appt.duration_minutes} minutes</Text>
            </View>
            {appt.status === 'upcoming' && (
              <TouchableOpacity
                style={[styles.aiBtn, { backgroundColor: 'rgba(6,182,212,0.1)', borderColor: 'rgba(6,182,212,0.3)' }]}
                onPress={() => getPreVisit(appt.id)}
                accessibilityLabel="Get pre-visit AI summary"
              >
                <Text style={{ color: '#06b6d4', fontWeight: '600', fontSize: FontSizes.md }}>
                  ✨ What to Tell Your Doctor
                </Text>
              </TouchableOpacity>
            )}
            {appt.pre_visit_summary && (
              <View style={{ marginTop: Spacing.sm, padding: Spacing.sm, backgroundColor: 'rgba(6,182,212,0.05)', borderRadius: BorderRadius.sm }}>
                <Text style={{ color: c.textSecondary, fontSize: FontSizes.sm }}>{appt.pre_visit_summary}</Text>
              </View>
            )}
          </View>
        ))
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: Spacing.lg, paddingTop: 60 },
  title: { fontSize: FontSizes.title, fontWeight: '800', marginTop: Spacing.sm },
  addBtn: { backgroundColor: '#3b82f6', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: BorderRadius.md, minHeight: TAP_TARGET_SIZE, justifyContent: 'center' },
  card: { marginHorizontal: Spacing.lg, marginBottom: Spacing.md, padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1 },
  input: { height: TAP_TARGET_SIZE + 4, paddingHorizontal: Spacing.md, borderRadius: BorderRadius.md, borderWidth: 1, fontSize: FontSizes.md, marginBottom: Spacing.sm },
  submitBtn: { backgroundColor: '#3b82f6', paddingVertical: Spacing.md, borderRadius: BorderRadius.md, alignItems: 'center', minHeight: TAP_TARGET_SIZE },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  aiBtn: { marginTop: Spacing.md, padding: Spacing.md, borderRadius: BorderRadius.md, borderWidth: 1, alignItems: 'center', minHeight: TAP_TARGET_SIZE },
});
