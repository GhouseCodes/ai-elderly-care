import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { Colors, Spacing, FontSizes, BorderRadius, TAP_TARGET_SIZE, Shadows } from '../../utils/theme';
import mobileApi from '../../services/api';
import { useTranslation } from '../../utils/i18n';

export default function ChatScreen() {
  const { t } = useTranslation();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: t('chat_greeting') || 'Hello! I am your AI health companion. How are you feeling today?' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const scrollRef = useRef();
  const c = Colors.dark;

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await mobileApi.chat({
        message: userMsg,
        session_type: 'general',
        conversation_id: conversationId,
      });
      setConversationId(res.conversation_id);
      setMessages(prev => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: t('chat_error') || 'I am sorry, I am having trouble connecting right now.' }]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    t('prompt_status') || 'Check my status',
    t('prompt_memory') || 'Remember something',
    t('prompt_puzzle') || 'Brain Game',
    t('prompt_story') || 'Tell a story',
  ];

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={[styles.aiAvatar, { backgroundColor: c.blue }, Shadows.md]}>
            <Text style={{ fontSize: 32 }}>🤖</Text>
          </View>
          <View>
            <Text style={[styles.title, { color: c.text, fontSize: 24, fontWeight: '900' }]}>{t('ai_companion_title') || 'AI Companion'}</Text>
            <Text style={[styles.subtitle, { color: c.green, fontWeight: '800' }]}>● Online</Text>
          </View>
        </View>
      </View>

      {/* Messages */}
      <ScrollView 
        ref={scrollRef}
        style={styles.messageList} 
        contentContainerStyle={styles.messageContent}
        showsVerticalScrollIndicator={false}>

        {messages.map((msg, i) => (
          <View key={i} style={[
            styles.messageWrapper,
            msg.role === 'user' ? styles.userWrapper : styles.assistantWrapper
          ]}>
            <View style={[
              styles.messageBubble,
              msg.role === 'user' ? styles.userBubble : styles.assistantBubble,
              { backgroundColor: msg.role === 'user' ? c.blue : c.surface },
              Shadows.sm
            ]}>
              <Text style={[
                styles.messageText, 
                { color: msg.role === 'user' ? 'white' : c.text, fontSize: 20, fontWeight: '500' }
              ]}>
                {msg.content}
              </Text>
            </View>
          </View>
        ))}

        {loading && (
          <View style={[styles.messageWrapper, styles.assistantWrapper]}>
            <View style={[styles.messageBubble, styles.assistantBubble, { backgroundColor: c.surface }, Shadows.sm]}>
              <ActivityIndicator size="small" color={c.blue} />
              <Text style={{ color: c.textMuted, marginLeft: 12, fontSize: 18, fontWeight: '600' }}>{t('chat_thinking') || 'Thinking...'}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input Area */}
      <View style={[styles.inputArea, { backgroundColor: c.surface }, Shadows.lg]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.promptScroll} contentContainerStyle={{ paddingHorizontal: 4 }}>
          {quickPrompts.map(prompt => (
            <TouchableOpacity key={prompt}
              style={[styles.promptChip, { backgroundColor: c.background, borderColor: c.cardBorder }]}
              onPress={() => { setInput(prompt); }}
            >
              <Text style={{ color: c.blue, fontSize: 16, fontWeight: '800' }}>{prompt}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={[styles.chatInput, { backgroundColor: c.background, color: c.text, borderColor: c.cardBorder }]}
            placeholder={t('type_message') || "Type to talk..."} placeholderTextColor={c.textMuted}
            value={input} onChangeText={setInput}
            multiline maxLength={500}
          />
          <TouchableOpacity style={[styles.sendBtn, { backgroundColor: c.blue, opacity: input.trim() ? 1 : 0.6 }]}
            onPress={sendMessage} disabled={!input.trim() || loading}>
            <Text style={{ color: 'white', fontSize: 24, fontWeight: '900' }}>↑</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: Spacing.lg, paddingTop: 60, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: '#E9ECEF' },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  aiAvatar: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  title: { letterSpacing: -0.5 },
  subtitle: { fontSize: 14, marginTop: 2 },
  messageList: { flex: 1 },
  messageContent: { padding: 20, paddingBottom: 40 },
  messageWrapper: { marginBottom: 20, maxWidth: '85%' },
  userWrapper: { alignSelf: 'flex-end' },
  assistantWrapper: { alignSelf: 'flex-start' },
  messageBubble: {
    paddingHorizontal: 20, paddingVertical: 14,
    borderRadius: 24,
    flexDirection: 'row', alignItems: 'center',
  },
  userBubble: { borderBottomRightRadius: 4 },
  assistantBubble: { borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#E9ECEF' },
  messageText: { lineHeight: 28 },
  inputArea: {
    padding: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
  },
  promptScroll: { marginBottom: 16 },
  promptChip: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 20, borderWidth: 1.5, marginRight: 12,
    justifyContent: 'center',
  },
  inputRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-end' },
  chatInput: {
    flex: 1, paddingHorizontal: 20, paddingVertical: 12,
    borderRadius: 24, borderWidth: 1.5,
    fontSize: 18, fontWeight: '600', maxHeight: 120, minHeight: 60,
  },
  sendBtn: {
    width: 60, height: 60,
    borderRadius: 30,
    justifyContent: 'center', alignItems: 'center',
  },
});
