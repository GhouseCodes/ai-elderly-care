import { Tabs } from 'expo-router';
import { View, Text, Platform } from 'react-native';
import { Colors, FontSizes, TAP_TARGET_SIZE, Shadows } from '../../utils/theme';
import { useTranslation } from '../../utils/i18n';

function TabIcon({ labelKey, emoji, focused }) {
  const { t } = useTranslation();
  const c = Colors.dark;
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: 70 }}>
      <View style={[
        { width: 48, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginBottom: 2 },
        focused && { backgroundColor: c.blue + '15' }
      ]}>
        <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.6 }}>{emoji}</Text>
      </View>
      <Text 
        numberOfLines={1}
        style={{
          fontSize: 11, fontWeight: focused ? '900' : '700',
          color: focused ? c.blue : c.textSecondary,
          textAlign: 'center',
        }}
      >
        {t(labelKey)}
      </Text>
    </View>
  );
}

export default function TabLayout() {
  const c = Colors.dark;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E9ECEF',
          borderTopWidth: 1.5,
          height: Platform.OS === 'ios' ? 100 : 80,
          paddingBottom: Platform.OS === 'ios' ? 32 : 12,
          paddingTop: 8,
          ...Shadows.lg,
        },
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="home" options={{
        tabBarIcon: ({ focused }) => <TabIcon labelKey="home" emoji="🏠" focused={focused} />,
        tabBarAccessibilityLabel: 'Home',
      }} />
      <Tabs.Screen name="medications" options={{
        tabBarIcon: ({ focused }) => <TabIcon labelKey="meds" emoji="💊" focused={focused} />,
        tabBarAccessibilityLabel: 'Medications',
      }} />
      <Tabs.Screen name="vitals" options={{
        tabBarIcon: ({ focused }) => <TabIcon labelKey="vitals" emoji="❤️" focused={focused} />,
        tabBarAccessibilityLabel: 'Vitals',
      }} />
      <Tabs.Screen name="chat" options={{
        tabBarIcon: ({ focused }) => <TabIcon labelKey="chat" emoji="🤖" focused={focused} />,
        tabBarAccessibilityLabel: 'Chat',
      }} />
      <Tabs.Screen name="more" options={{
        tabBarIcon: ({ focused }) => <TabIcon labelKey="more" emoji="☰" focused={focused} />,
        tabBarAccessibilityLabel: 'More',
      }} />
    </Tabs>
  );
}
