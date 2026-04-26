import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../../store';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE } from '../../utils/theme';
import { useTranslation } from '../../utils/i18n';

export default function LoginScreen() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuthStore();
  const { t } = useTranslation();
  const c = Colors.dark;

  const handleSubmit = async () => {
    if (!email || !password) return Alert.alert('Error', t('fill_all_fields'));
    setLoading(true);
    try {
      if (isRegister) {
        await register({ email, password, first_name: firstName, last_name: lastName, role: 'patient' });
      } else {
        await login(email, password);
      }
      router.replace('/(tabs)/home');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoIcon}>
            <Text style={styles.logoEmoji}>💚</Text>
          </View>
          <Text style={[styles.title, { color: c.blue }]}>ElderCare AI</Text>
          <Text style={[styles.subtitle, { color: c.textSecondary, fontSize: 18 }]}>
            {isRegister ? t('create_account') : t('welcome_back')}
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {isRegister && (
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.cardBorder, flex: 1 }]}
                placeholder={t('first_name')} placeholderTextColor={c.textSecondary}
                value={firstName} onChangeText={setFirstName}
              />
              <TextInput
                style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.cardBorder, flex: 1 }]}
                placeholder={t('last_name')} placeholderTextColor={c.textSecondary}
                value={lastName} onChangeText={setLastName}
              />
            </View>
          )}

          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.cardBorder }]}
            placeholder={t('email_address')} placeholderTextColor={c.textSecondary}
            value={email} onChangeText={setEmail}
            keyboardType="email-address" autoCapitalize="none"
          />

          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.cardBorder }]}
            placeholder={t('password')} placeholderTextColor={c.textSecondary}
            value={password} onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.button, { opacity: loading ? 0.7 : 1, backgroundColor: c.blue }]}
            onPress={handleSubmit} disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? t('please_wait') : isRegister ? t('register_title') : t('login_title')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsRegister(!isRegister)}
            style={styles.switchBtn}
          >
            <Text style={{ color: c.textSecondary, fontSize: 18, textAlign: 'center' }}>
              {isRegister ? t('already_have_account') + ' ' : t('no_account') + ' '}
              <Text style={{ color: c.blue, fontWeight: '800' }}>
                {isRegister ? t('sign_in') : t('register')}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: Spacing.lg },
  logoContainer: { alignItems: 'center', marginBottom: Spacing.xl },
  logoIcon: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.md,
    shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
  },
  logoEmoji: { fontSize: 36 },
  title: { fontSize: FontSizes.title, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: FontSizes.md, marginTop: Spacing.xs },
  form: { gap: Spacing.md },
  row: { flexDirection: 'row', gap: Spacing.sm },
  input: {
    height: TAP_TARGET_SIZE + 8, paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md, borderWidth: 1,
    fontSize: FontSizes.md,
  },
  button: {
    height: TAP_TARGET_SIZE + 8, borderRadius: BorderRadius.md,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#3b82f6',
    shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  buttonText: { color: 'white', fontSize: FontSizes.md, fontWeight: '700' },
  switchBtn: { paddingVertical: Spacing.md, minHeight: TAP_TARGET_SIZE },
});
