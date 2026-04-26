import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../utils/theme';
import { useTranslation } from '../utils/i18n';
import mobileApi from '../services/api';

export default function DocumentsScreen() {
  const c = Colors.dark;
  const { t } = useTranslation();
  const [isScanning, setIsScanning] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const docs = await mobileApi.getMyDocuments();
      setHistory(Array.isArray(docs) ? docs : []);
    } catch (e) {}
  };

  const handleScan = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera access is required to scan documents.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      uploadAndProcess(result.assets[0]);
    }
  };

  const handleUpload = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      uploadAndProcess(result.assets[0]);
    }
  };

  const uploadAndProcess = async (asset) => {
    setIsScanning(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        name: 'document.jpg',
        type: 'image/jpeg',
      });

      const res = await mobileApi.analyzeDocument(formData);
      
      const meds = res.extracted_data?.medicines || [];
      const medList = meds.map(m => `• ${m.name} (${m.dosage})`).join('\n');
      
      Alert.alert(
        t('scan_complete') || 'AI Analysis Complete',
        `Doctor: ${res.extracted_data?.doctor_name || 'Detected'}\n\nMedicines Found:\n${medList || 'None detected'}`,
        [{ text: 'OK', onPress: () => fetchHistory() }]
      );
    } catch (err) {
      Alert.alert('AI Error', 'The AI service is temporarily busy. Please try again or check your connection.');
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: c.surface }, Shadows.sm]}>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>← {t('back')}</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>📷 {t('scan_doc')}</Text>
        <Text style={{ color: c.textSecondary, fontSize: 18, marginTop: 8, fontWeight: '600' }}>
          Real AI analysis for prescriptions
        </Text>
      </View>

      <View style={[styles.scanCard, { backgroundColor: c.surface, borderColor: c.blue }, Shadows.lg]}>
        <View style={[styles.iconBg, { backgroundColor: c.blue + '10' }]}>
          <Text style={{ fontSize: 60 }}>📄</Text>
        </View>
        <Text style={{ color: c.text, fontSize: 26, fontWeight: '900', marginTop: 20 }}>
          {t('scan_a_document')}
        </Text>
        <TouchableOpacity 
          style={[styles.mainBtn, { backgroundColor: c.blue }]} 
          onPress={handleScan}
          disabled={isScanning}
        >
          {isScanning ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.btnText}>📸 {t('open_camera')}</Text>
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={[styles.secondaryCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.sm]} 
        onPress={handleUpload}
        disabled={isScanning}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Text style={{ fontSize: 32 }}>🖼️</Text>
          <Text style={{ color: c.text, fontSize: 20, fontWeight: '800' }}>{t('choose_file')}</Text>
        </View>
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, { color: c.text }]}>{t('recent_scans') || 'Recent Scans'}</Text>
      
      {history.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.cardBorder }]}>
          <Text style={{ color: c.textMuted, fontSize: 18, textAlign: 'center', fontWeight: '500' }}>
            No scans yet.
          </Text>
        </View>
      ) : (
        history.map(doc => (
          <View key={doc.id} style={[styles.historyCard, { backgroundColor: c.surface, borderColor: c.cardBorder }, Shadows.sm]}>
            <View style={styles.historyHeader}>
              <Text style={{ fontSize: 24 }}>📄</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontWeight: '900', fontSize: 18 }}>{doc.original_filename}</Text>
                <Text style={{ color: c.textMuted, fontSize: 14 }}>{new Date(doc.uploaded_at).toLocaleDateString()}</Text>
              </View>
            </View>
            <View style={styles.historyMeds}>
              {(doc.extracted_data?.medicines || []).map((m, idx) => (
                <Text key={idx} style={{ color: c.blue, fontWeight: '700' }}>💊 {m.name} - {m.dosage}</Text>
              ))}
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
  backBtn: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, marginBottom: 12, minWidth: 100, alignItems: 'center' },
  title: { fontSize: FontSizes.title, fontWeight: '900', letterSpacing: -1 },
  scanCard: {
    marginHorizontal: Spacing.lg, marginBottom: 24, padding: 32,
    borderRadius: 32, borderWidth: 2, borderStyle: 'dashed',
    alignItems: 'center',
  },
  iconBg: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center' },
  mainBtn: {
    width: '100%', height: 70, borderRadius: BorderRadius.md,
    marginTop: 32, justifyContent: 'center', alignItems: 'center',
    ...Shadows.md,
  },
  btnText: { color: 'white', fontWeight: '900', fontSize: 22 },
  secondaryCard: { marginHorizontal: Spacing.lg, padding: 20, borderRadius: 24, borderWidth: 1, marginBottom: 32 },
  sectionTitle: { fontSize: 24, fontWeight: '800', paddingHorizontal: Spacing.lg, marginBottom: 16 },
  historyCard: { marginHorizontal: Spacing.lg, padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 16 },
  historyHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyMeds: { marginTop: 12, gap: 4 },
  emptyCard: {
    marginHorizontal: Spacing.lg, padding: 40, borderRadius: 24,
    borderWidth: 1, borderStyle: 'dotted', alignItems: 'center',
  },
});
