import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, fonts, spacing } from '@/constants/theme';
import { useProfile } from '@/hooks/useProfile';
import { useAppState } from '@/context/AppStateContext';
import { supabase } from '@/lib/supabase';
import { track } from '@/lib/sync';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';
import { ChoiceChip } from '@/components/onboarding/ChoiceChip';
import { OnboardingProgress } from '@/components/onboarding/OnboardingProgress';
import { StepShell } from '@/components/onboarding/StepShell';

// ── Option data ─────────────────────────────────────────────────────────────
const OTHER = 'Other';
const GENDERS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];
const SKIN_TYPES = [
  { label: 'Oily', value: 'oily', emoji: '💧' },
  { label: 'Dry', value: 'dry', emoji: '🌵' },
  { label: 'Combination', value: 'combination', emoji: '🌗' },
  { label: 'Normal', value: 'normal', emoji: '🙂' },
  { label: 'Sensitive', value: 'sensitive', emoji: '🌸' },
  { label: 'Not sure', value: 'unsure', emoji: '🤔' },
  { label: 'Other', value: 'other', emoji: '✏️' },
];
const CONCERNS = [
  'Acne', 'Pigmentation', 'Dryness', 'Aging', 'Dullness',
  'Pores', 'Sensitivity', 'Uneven tone', 'Blackheads', 'Redness', OTHER,
];
const GOALS = [
  'Clear, calm skin', 'Even skin tone', 'Fade dark spots', 'Anti-ageing',
  'Deep hydration', 'Control oil', 'Healthy glow', 'Minimise pores', OTHER,
];
const SENSITIVITIES = [
  'Fragrance', 'Retinol', 'Vitamin C', 'AHAs / BHAs', 'Essential oils', 'Niacinamide',
];
const NONE_SENSITIVITY = 'None that I know of';

const TOTAL_STEPS = 6;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Phase = 'welcome' | 'auth' | 'steps' | 'done';
type Data = {
  name: string;
  dob?: string; // ISO yyyy-mm-dd
  gender?: string;
  skinType?: string;
  skinTypeOther: string;
  concerns: string[];
  concernsOther: string;
  goals: string[];
  goalsOther: string;
  sensitivities: string[];
};

// Local-date ISO (never toISOString — avoids IST day shift).
function isoFromDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function formatDob(s: string): string {
  return parseISO(s).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}
// Replace the "Other" marker with the typed value (dropped if blank).
function withOther(list: string[], otherText: string): string[] {
  if (!list.includes(OTHER)) return list;
  const rest = list.filter((x) => x !== OTHER);
  const t = otherText.trim();
  return t ? [...rest, t] : rest;
}

export default function Onboarding() {
  const router = useRouter();
  const { save } = useProfile();
  const { setUserName } = useAppState();

  const [view, setView] = useState<Phase>('welcome');
  const [step, setStep] = useState(0); // 0..5
  const [data, setData] = useState<Data>({
    name: '',
    skinTypeOther: '',
    concerns: [],
    concernsOther: '',
    goals: [],
    goalsOther: '',
    sensitivities: [],
  });

  // Resume: if a session already exists (signed up but quit mid-questions),
  // skip welcome/auth and continue straight at the questions.
  useEffect(() => {
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setView((v) => (v === 'welcome' ? 'steps' : v));
    });
  }, []);

  const toggle = (key: 'concerns' | 'goals', value: string) =>
    setData((d) => ({
      ...d,
      [key]: d[key].includes(value) ? d[key].filter((x) => x !== value) : [...d[key], value],
    }));

  const toggleSensitivity = (value: string) =>
    setData((d) => {
      if (value === NONE_SENSITIVITY) return { ...d, sensitivities: [NONE_SENSITIVITY] };
      const without = d.sensitivities.filter((x) => x !== NONE_SENSITIVITY);
      return {
        ...d,
        sensitivities: without.includes(value)
          ? without.filter((x) => x !== value)
          : [...without, value],
      };
    });

  const goBack = () => {
    fireHaptic('selection');
    if (view === 'steps') {
      if (step > 0) setStep((s) => s - 1);
      else setView('auth');
    } else if (view === 'auth') {
      setView('welcome');
    }
  };

  const advance = () => {
    if (step < TOTAL_STEPS - 1) {
      fireHaptic('selection');
      setStep((s) => s + 1);
    } else {
      setView('done');
    }
  };

  const finish = async () => {
    fireHaptic('success');
    const skinType =
      data.skinType === 'other' ? data.skinTypeOther.trim() || OTHER : data.skinType;
    const concerns = withOther(data.concerns, data.concernsOther);
    const goals = withOther(data.goals, data.goalsOther);

    // 1) Local cache (offline-first) — always succeeds, drives the UI immediately.
    await save({ name: data.name.trim(), dob: data.dob, gender: data.gender, skinType, concerns, goals, sensitivities: data.sensitivities });
    setUserName(data.name.trim());
    await AsyncStorage.setItem('onboarding_complete', 'true');

    // 2) Cloud sync — best-effort; never block entering the app on the network.
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (auth.user) {
        const now = new Date().toISOString();
        await supabase.from('profiles').upsert({
          id: auth.user.id,
          email: auth.user.email,
          name: data.name.trim(),
          dob: data.dob ?? null,
          gender: data.gender ?? null,
          skin_type: skinType ?? null,
          concerns,
          goals,
          sensitivities: data.sensitivities,
          analytics_consent: true,
          consent_at: now,
          onboarded_at: now,
        });
      }
    } catch {
      // ignored — the local cache re-syncs on next launch (Phase 2)
    }

    track('onboarding_completed', {
      skinType: skinType ?? null,
      concernCount: concerns.length,
      goalCount: goals.length,
      sensitivityCount: data.sensitivities.length,
      hasDob: !!data.dob,
    });

    router.replace('/shelf' as Href);
  };

  if (view === 'welcome') return <Welcome onStart={() => { fireHaptic('medium'); setView('auth'); }} />;
  if (view === 'auth')
    return (
      <Auth
        onBack={goBack}
        onDone={(email) => {
          AsyncStorage.setItem('mock_auth_email', email).catch(() => {});
          setStep(0);
          setView('steps');
        }}
      />
    );
  if (view === 'done') return <Done name={data.name.trim()} onFinish={finish} />;

  return (
    <Steps
      step={step}
      data={data}
      setData={setData}
      toggle={toggle}
      toggleSensitivity={toggleSensitivity}
      onBack={goBack}
      onAdvance={advance}
    />
  );
}

// ── Welcome ───────────────────────────────────────────────────────────────
function Welcome({ onStart }: { onStart: () => void }) {
  const insets = useSafeAreaInsets();
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1.03, { duration: 1400 }), -1, true);
  }, [pulse]);

  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const FEATURES = [
    { icon: 'check-circle', text: 'Track your AM & PM routine, build streaks' },
    { icon: 'sun', text: 'UV-aware sunscreen reminders, daily' },
    { icon: 'heart', text: 'Picks tuned to your skin — not everyone’s' },
  ] as const;

  return (
    <View style={[welcome.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 20 }]}>
      <FloatingBlob color={colors.accentGreen} size={220} top={-40} left={-60} delay={0} />
      <FloatingBlob color={colors.accentYellow} size={170} top={120} right={-50} delay={600} />
      <FloatingBlob color={colors.accentGreen} size={130} bottom={180} left={-40} delay={1100} />

      <View style={welcome.center}>
        <Animated.Text entering={FadeInDown.duration(600)} style={welcome.brand}>
          deconstruct.
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(140).duration(600)} style={welcome.tagline}>
          Your skin’s daily companion — clinical care, made into a habit.
        </Animated.Text>

        <View style={welcome.features}>
          {FEATURES.map((f, i) => (
            <Animated.View
              key={f.text}
              entering={FadeInDown.delay(320 + i * 120).duration(500)}
              style={welcome.featureRow}
            >
              <View style={welcome.featureIcon}>
                <Feather name={f.icon} size={15} color={colors.textPrimary} />
              </View>
              <Text style={welcome.featureText}>{f.text}</Text>
            </Animated.View>
          ))}
        </View>
      </View>

      <Animated.View entering={FadeIn.delay(820).duration(500)} style={welcome.footer}>
        <Animated.View style={pulseStyle}>
          <PressableScale haptic="none" style={welcome.cta} onPress={onStart}>
            <Text style={welcome.ctaText}>Get started</Text>
            <Feather name="arrow-right" size={18} color={colors.background} />
          </PressableScale>
        </Animated.View>
        <Text style={welcome.fine}>Takes less than a minute</Text>
      </Animated.View>
    </View>
  );
}

function FloatingBlob({
  color, size, top, bottom, left, right, delay,
}: {
  color: string; size: number; top?: number; bottom?: number; left?: number; right?: number; delay: number;
}) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(delay, withRepeat(withTiming(18, { duration: 2600 }), -1, true));
  }, [y, delay]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute', top, bottom, left, right,
          width: size, height: size, borderRadius: size / 2,
          backgroundColor: color, opacity: 0.16,
        },
        style,
      ]}
    />
  );
}

// ── Auth (mock) ─────────────────────────────────────────────────────────────
function Auth({ onBack, onDone }: { onBack: () => void; onDone: (email: string) => void }) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!EMAIL_RE.test(email.trim())) { setError('Enter a valid email address.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setError(null);
    setBusy(true);
    fireHaptic('medium');
    const creds = { email: email.trim().toLowerCase(), password };
    try {
      const { error: authErr } =
        mode === 'signup'
          ? await supabase.auth.signUp(creds)
          : await supabase.auth.signInWithPassword(creds);
      if (authErr) {
        setBusy(false);
        setError(authErr.message);
        return;
      }
      setBusy(false);
      fireHaptic('success');
      onDone(creds.email);
    } catch {
      setBusy(false);
      setError('Network error — check your connection and try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={auth.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[auth.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable hitSlop={12} onPress={onBack} style={auth.back}>
          <Feather name="chevron-left" size={26} color={colors.textPrimary} />
        </Pressable>

        <Animated.View entering={FadeInDown.duration(450)}>
          <Text style={auth.title}>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</Text>
          <Text style={auth.subtitle}>
            {mode === 'signup'
              ? 'So your routine, streaks and skin profile are always saved.'
              : 'Log in to pick up right where you left off.'}
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).duration(450)} style={auth.form}>
          <Text style={auth.label}>EMAIL</Text>
          <View style={auth.inputWrap}>
            <Feather name="mail" size={17} color={colors.textMuted} />
            <TextInput
              style={auth.input}
              placeholder="you@email.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              value={email}
              onChangeText={(t) => { setEmail(t); if (error) setError(null); }}
            />
          </View>

          <Text style={[auth.label, { marginTop: 18 }]}>PASSWORD</Text>
          <View style={auth.inputWrap}>
            <Feather name="lock" size={17} color={colors.textMuted} />
            <TextInput
              style={auth.input}
              placeholder="At least 6 characters"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              value={password}
              onChangeText={(t) => { setPassword(t); if (error) setError(null); }}
              onSubmitEditing={submit}
              returnKeyType="go"
            />
          </View>

          {error ? <Text style={auth.error}>{error}</Text> : null}

          <PressableScale haptic="none" style={[auth.cta, busy && auth.ctaBusy]} onPress={busy ? undefined : submit}>
            {busy ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={auth.ctaText}>{mode === 'signup' ? 'Create account' : 'Log in'}</Text>
            )}
          </PressableScale>

          {mode === 'signup' ? (
            <Text style={auth.consent}>
              By creating an account you agree to our Privacy Policy & Terms, and to us using your
              skin profile to personalise your experience.
            </Text>
          ) : null}

          <Pressable
            hitSlop={8}
            onPress={() => { fireHaptic('selection'); setError(null); setMode((m) => (m === 'signup' ? 'signin' : 'signup')); }}
            style={auth.toggle}
          >
            <Text style={auth.toggleText}>
              {mode === 'signup' ? 'Already have an account? ' : 'New here? '}
              <Text style={auth.toggleLink}>{mode === 'signup' ? 'Log in' : 'Create account'}</Text>
            </Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Steps ─────────────────────────────────────────────────────────────────
function Steps({
  step, data, setData, toggle, toggleSensitivity, onBack, onAdvance,
}: {
  step: number;
  data: Data;
  setData: React.Dispatch<React.SetStateAction<Data>>;
  toggle: (key: 'concerns' | 'goals', value: string) => void;
  toggleSensitivity: (value: string) => void;
  onBack: () => void;
  onAdvance: () => void;
}) {
  const insets = useSafeAreaInsets();
  const canSkip = step === 4 || step === 5; // goals, sensitivities
  const continueDisabled = step === 0 && data.name.trim().length === 0;

  return (
    <KeyboardAvoidingView style={steps.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header: back · progress · skip */}
      <View style={[steps.header, { paddingTop: insets.top + 8 }]}>
        <Pressable hitSlop={12} onPress={onBack} style={steps.headerBtn}>
          <Feather name="chevron-left" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={steps.progressWrap}>
          <OnboardingProgress progress={(step + 1) / TOTAL_STEPS} />
        </View>
        {canSkip ? (
          <Pressable hitSlop={12} onPress={onAdvance} style={steps.headerBtn}>
            <Text style={steps.skip}>Skip</Text>
          </Pressable>
        ) : (
          <View style={steps.headerBtn} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={steps.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* keyed so the entrance replays each step */}
        <View key={step} style={{ flex: 1 }}>
          <StepContent step={step} data={data} setData={setData} toggle={toggle} toggleSensitivity={toggleSensitivity} />
        </View>
      </ScrollView>

      <View style={[steps.footer, { paddingBottom: insets.bottom + 12 }]}>
        <PressableScale
          haptic="none"
          style={[steps.cta, continueDisabled && steps.ctaDisabled]}
          onPress={continueDisabled ? undefined : onAdvance}
        >
          <Text style={steps.ctaText}>{step === TOTAL_STEPS - 1 ? 'Finish' : 'Continue'}</Text>
        </PressableScale>
      </View>
    </KeyboardAvoidingView>
  );
}

function StepContent({
  step, data, setData, toggle, toggleSensitivity,
}: {
  step: number;
  data: Data;
  setData: React.Dispatch<React.SetStateAction<Data>>;
  toggle: (key: 'concerns' | 'goals', value: string) => void;
  toggleSensitivity: (value: string) => void;
}) {
  const eyebrow = `Step ${step + 1} of ${TOTAL_STEPS}`;

  if (step === 0) {
    return (
      <StepShell eyebrow={eyebrow} title="First up — what should we call you?" subtitle="We’ll use this to greet you across the app.">
        <TextInput
          style={steps.nameInput}
          placeholder="Your name"
          placeholderTextColor={colors.textMuted}
          value={data.name}
          maxLength={40}
          autoFocus
          autoCapitalize="words"
          returnKeyType="done"
          onChangeText={(t) => setData((d) => ({ ...d, name: t }))}
        />
        {data.name.trim().length > 0 ? (
          <Animated.Text entering={FadeIn.duration(300)} style={steps.namePreview}>
            Hi, {data.name.trim()} 👋
          </Animated.Text>
        ) : null}
      </StepShell>
    );
  }

  if (step === 1) {
    return (
      <StepShell eyebrow={eyebrow} title="A little about you" subtitle="This helps us tailor safe, relevant advice.">
        <Text style={steps.groupLabel}>DATE OF BIRTH</Text>
        <DobField value={data.dob} onChange={(iso) => setData((d) => ({ ...d, dob: iso }))} />
        <Text style={[steps.groupLabel, { marginTop: 24 }]}>GENDER</Text>
        <View style={steps.chips}>
          {GENDERS.map((g) => (
            <ChoiceChip key={g} label={g} selected={data.gender === g} onPress={() => setData((d) => ({ ...d, gender: g }))} />
          ))}
        </View>
      </StepShell>
    );
  }

  if (step === 2) {
    return (
      <StepShell eyebrow={eyebrow} title="How does your skin usually feel?" subtitle="Pick the one that fits best — you can change it later.">
        <View style={steps.chips}>
          {SKIN_TYPES.map((t) => (
            <ChoiceChip
              key={t.value}
              label={t.label}
              emoji={t.emoji}
              selected={data.skinType === t.value}
              onPress={() => setData((d) => ({ ...d, skinType: t.value }))}
            />
          ))}
        </View>
        {data.skinType === 'other' ? (
          <OtherInput
            placeholder="Describe your skin type"
            value={data.skinTypeOther}
            onChangeText={(t) => setData((d) => ({ ...d, skinTypeOther: t }))}
          />
        ) : null}
      </StepShell>
    );
  }

  if (step === 3) {
    return (
      <StepShell eyebrow={eyebrow} title="What would you like to work on?" subtitle="Choose as many as you like.">
        <View style={steps.chips}>
          {CONCERNS.map((c) => (
            <ChoiceChip key={c} label={c} multi selected={data.concerns.includes(c)} onPress={() => toggle('concerns', c)} />
          ))}
        </View>
        {data.concerns.includes(OTHER) ? (
          <OtherInput
            placeholder="Tell us your concern"
            value={data.concernsOther}
            onChangeText={(t) => setData((d) => ({ ...d, concernsOther: t }))}
          />
        ) : null}
      </StepShell>
    );
  }

  if (step === 4) {
    return (
      <StepShell eyebrow={eyebrow} title="Any skin goals on your mind?" subtitle="Optional — this just helps us cheer you on. Skip if you’re not sure.">
        <View style={steps.chips}>
          {GOALS.map((g) => (
            <ChoiceChip key={g} label={g} multi selected={data.goals.includes(g)} onPress={() => toggle('goals', g)} />
          ))}
        </View>
        {data.goals.includes(OTHER) ? (
          <OtherInput
            placeholder="Tell us your goal"
            value={data.goalsOther}
            onChangeText={(t) => setData((d) => ({ ...d, goalsOther: t }))}
          />
        ) : null}
      </StepShell>
    );
  }

  // step === 5 — sensitivities / allergies
  return (
    <StepShell
      eyebrow={eyebrow}
      title="Anything your skin reacts to?"
      subtitle="So we never recommend something that could irritate you. Optional — skip if none come to mind."
    >
      <View style={steps.chips}>
        {SENSITIVITIES.map((s) => (
          <ChoiceChip key={s} label={s} multi selected={data.sensitivities.includes(s)} onPress={() => toggleSensitivity(s)} />
        ))}
        <ChoiceChip
          label={NONE_SENSITIVITY}
          multi
          selected={data.sensitivities.includes(NONE_SENSITIVITY)}
          onPress={() => toggleSensitivity(NONE_SENSITIVITY)}
        />
      </View>
    </StepShell>
  );
}

// Free-text companion to an "Other" chip.
function OtherInput({
  placeholder, value, onChangeText,
}: {
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
}) {
  return (
    <Animated.View entering={FadeIn.duration(280)} style={steps.otherWrap}>
      <Feather name="edit-2" size={15} color={colors.textMuted} />
      <TextInput
        style={steps.otherInput}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        value={value}
        maxLength={60}
        autoFocus
        returnKeyType="done"
        onChangeText={onChangeText}
      />
    </Animated.View>
  );
}

// Date-of-birth scroller. Inline spinner on iOS; tap-to-open dialog on Android.
function DobField({ value, onChange }: { value?: string; onChange: (iso: string) => void }) {
  const [show, setShow] = useState(Platform.OS === 'ios');
  const current = value ? parseISO(value) : new Date(2000, 0, 1);

  const picker = (
    <DateTimePicker
      value={current}
      mode="date"
      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      textColor={colors.textPrimary}
      themeVariant="light"
      maximumDate={new Date()}
      minimumDate={new Date(1920, 0, 1)}
      onChange={(_e, d) => {
        if (Platform.OS !== 'ios') setShow(false);
        if (d) onChange(isoFromDate(d));
      }}
    />
  );

  if (Platform.OS === 'ios') return <View style={steps.dobSpinner}>{picker}</View>;

  return (
    <>
      <PressableScale haptic="selection" style={steps.dobField} onPress={() => setShow(true)}>
        <Feather name="calendar" size={17} color={colors.textMuted} />
        <Text style={[steps.dobText, !value && steps.dobPlaceholder]}>
          {value ? formatDob(value) : 'Select your date of birth'}
        </Text>
      </PressableScale>
      {show ? picker : null}
    </>
  );
}

// ── Done ────────────────────────────────────────────────────────────────────
function Done({ name, onFinish }: { name: string; onFinish: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = useSharedValue(0);

  useEffect(() => {
    fireHaptic('success');
    scale.value = withDelay(120, withSpring(1, { damping: 11, stiffness: 160 }));
  }, [scale]);

  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <View style={[done.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 20 }]}>
      <FloatingBlob color={colors.accentGreen} size={200} top={60} right={-60} delay={0} />
      <FloatingBlob color={colors.accentYellow} size={150} bottom={200} left={-50} delay={500} />

      <View style={done.center}>
        <Animated.View style={[done.checkCircle, checkStyle]}>
          <Feather name="check" size={44} color={colors.background} />
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(260).duration(500)} style={[done.title, { maxWidth: width - 60 }]}>
          You’re all set{name ? `, ${name}` : ''}! 🎉
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(380).duration(500)} style={done.subtitle}>
          Your skin profile is ready. Let’s build a routine that actually sticks.
        </Animated.Text>
      </View>

      <Animated.View entering={FadeIn.delay(560).duration(500)} style={done.footer}>
        <PressableScale haptic="none" style={done.cta} onPress={onFinish}>
          <Text style={done.ctaText}>Start exploring</Text>
          <Feather name="arrow-right" size={18} color={colors.background} />
        </PressableScale>
      </Animated.View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const welcome = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.screenH, overflow: 'hidden' },
  center: { flex: 1, justifyContent: 'center' },
  brand: { fontFamily: fonts.bold, fontSize: 40, color: colors.textPrimary, letterSpacing: -1 },
  tagline: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.textSecondary, marginTop: 14 },
  features: { marginTop: 40, gap: 16 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: colors.backgroundAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  featureText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.textPrimary },
  footer: { gap: 12 },
  cta: {
    height: 56, borderRadius: 16, backgroundColor: colors.textPrimary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.background },
  fine: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});

const auth = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.screenH, flexGrow: 1 },
  back: { alignSelf: 'flex-start', marginBottom: 16, marginLeft: -6 },
  title: { fontFamily: fonts.bold, fontSize: 27, color: colors.textPrimary, letterSpacing: -0.4 },
  subtitle: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.textSecondary, marginTop: 10 },
  form: { marginTop: 32 },
  label: { fontFamily: fonts.semiBold, fontSize: 11, letterSpacing: 1, color: colors.textMuted, marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.backgroundAlt, borderRadius: 14, paddingHorizontal: 14, height: 54,
    borderWidth: 0.5, borderColor: colors.border,
  },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.textPrimary },
  error: { fontFamily: fonts.medium, fontSize: 13, color: colors.danger, marginTop: 14 },
  cta: {
    height: 56, borderRadius: 16, backgroundColor: colors.textPrimary,
    alignItems: 'center', justifyContent: 'center', marginTop: 24,
  },
  ctaBusy: { opacity: 0.7 },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.background },
  consent: {
    fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textMuted,
    textAlign: 'center', marginTop: 16, paddingHorizontal: 8,
  },
  toggle: { alignSelf: 'center', marginTop: 20 },
  toggleText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSecondary },
  toggleLink: { fontFamily: fonts.semiBold, color: colors.textPrimary },
});

const steps = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: spacing.screenH, paddingBottom: 16,
  },
  headerBtn: { width: 48, alignItems: 'flex-start', justifyContent: 'center' },
  progressWrap: { flex: 1 },
  skip: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textSecondary, textAlign: 'right', width: '100%' },
  body: { flexGrow: 1, paddingHorizontal: spacing.screenH, paddingBottom: 24 },
  nameInput: {
    fontFamily: fonts.bold, fontSize: 24, color: colors.textPrimary,
    borderBottomWidth: 1.5, borderBottomColor: colors.textPrimary, paddingVertical: 10,
  },
  namePreview: { fontFamily: fonts.medium, fontSize: 16, color: colors.textSecondary, marginTop: 18 },
  groupLabel: { fontFamily: fonts.semiBold, fontSize: 12, letterSpacing: 1, color: colors.textMuted, marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  otherWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14,
    backgroundColor: colors.backgroundAlt, borderRadius: 14, paddingHorizontal: 14, height: 52,
    borderWidth: 0.5, borderColor: colors.border,
  },
  otherInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.textPrimary },
  dobSpinner: { alignItems: 'center' },
  dobField: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.backgroundAlt, borderRadius: 14, paddingHorizontal: 14, height: 54,
    borderWidth: 0.5, borderColor: colors.border,
  },
  dobText: { fontFamily: fonts.medium, fontSize: 15, color: colors.textPrimary },
  dobPlaceholder: { fontFamily: fonts.regular, color: colors.textMuted },
  footer: { paddingHorizontal: spacing.screenH, paddingTop: 12, borderTopWidth: 0.5, borderTopColor: colors.border },
  cta: { height: 56, borderRadius: 16, backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center' },
  ctaDisabled: { opacity: 0.35 },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.background },
});

const done = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.screenH, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  checkCircle: {
    width: 96, height: 96, borderRadius: 48, backgroundColor: colors.accentGreen,
    alignItems: 'center', justifyContent: 'center', marginBottom: 28,
  },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.textPrimary, textAlign: 'center', letterSpacing: -0.4 },
  subtitle: {
    fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textSecondary,
    textAlign: 'center', marginTop: 12, paddingHorizontal: 16,
  },
  footer: {},
  cta: {
    height: 56, borderRadius: 16, backgroundColor: colors.textPrimary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.background },
});
