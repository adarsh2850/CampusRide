import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Pressable,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';
import { BlurView } from 'expo-blur';
import * as Speech from 'expo-speech';
import CampusRideLogo from './Logo';
import { useTheme } from './themeContext';
import { Ionicons } from '@expo/vector-icons';
import { io } from 'socket.io-client';
import { useAuth } from './auth';
import { API_BASE, api, cookieHeader, errorText } from './api';
import { colors, shadow } from './theme';

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  scroll: { padding: 20, paddingBottom: 36 },
  title: { fontSize: 30, fontWeight: '800', color: colors.ink, marginBottom: 8 },
  subtitle: { fontSize: 15, color: colors.muted, lineHeight: 22, marginBottom: 18 },
  h2: { fontSize: 21, fontWeight: '800', color: colors.ink, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink, marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: colors.ink, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  card: { backgroundColor: colors.surface, borderRadius: 18, padding: 16, marginBottom: 14, overflow: 'hidden', ...shadow },
  button: { backgroundColor: colors.green, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  secondaryText: { color: colors.greenDark },
  danger: { backgroundColor: colors.danger },
  chip: { borderRadius: 999, backgroundColor: '#E7F0E8', paddingHorizontal: 10, paddingVertical: 6, marginRight: 6 },
  chipText: { color: colors.greenDark, fontWeight: '700', fontSize: 12 },
  muted: { color: colors.muted },
  error: { color: colors.danger, marginBottom: 10 },
  map: { height: 280, borderRadius: 18, overflow: 'hidden', marginBottom: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream },
  hero: { backgroundColor: colors.greenDark, padding: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTitle: { color: '#fff', fontSize: 34, fontWeight: '900', marginBottom: 8 },
  heroText: { color: '#DDEBE2', lineHeight: 22 },
});

const RCTVoice = NativeModules.RCTVoice;
const voiceEmitter = RCTVoice ? new NativeEventEmitter(RCTVoice) : null;

const authStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F6F7F9' },
  pageContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 28 },
  shell: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  hero: {
    backgroundColor: '#101722',
    borderRadius: 28,
    paddingHorizontal: 26,
    paddingVertical: 30,
    marginBottom: -18,
  },
  brand: { color: '#F4C542', fontSize: 16, fontWeight: '800', marginBottom: 18 },
  heroTitle: { color: '#FFFFFF', fontSize: 34, fontWeight: '900', marginBottom: 8 },
  heroText: { color: '#DCE4F0', fontSize: 15, lineHeight: 22 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 34,
    paddingBottom: 24,
    borderWidth: 1,
    borderColor: '#E3E8EF',
    overflow: 'hidden',
    ...shadow,
  },
  label: { color: '#25324A', fontSize: 13, fontWeight: '700', marginBottom: 7 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CDD6E2',
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 13,
    color: '#18243A',
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#1557A0',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  secondary: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D71920' },
  secondaryText: { color: '#C5161D' },
  error: { color: '#B33A3A', fontSize: 13, lineHeight: 19, marginBottom: 12 },
});

const dashboardStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F6F7F9' },
  scroll: { padding: 20, paddingBottom: 36 },
  hero: { backgroundColor: '#101722', borderRadius: 26, padding: 24, marginBottom: 22 },
  eyebrow: { color: '#F4C542', fontSize: 13, fontWeight: '800', marginBottom: 8 },
  title: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', marginBottom: 8 },
  text: { color: '#DCE4F0', fontSize: 15, lineHeight: 22 },
  sectionTitle: { color: '#18243A', fontSize: 21, fontWeight: '900', marginBottom: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E3E8EF',
    overflow: 'hidden',
    ...shadow,
  },
  cardTitle: { color: '#18243A', fontSize: 18, fontWeight: '800', marginBottom: 6 },
  cardText: { color: '#667069', fontSize: 14, lineHeight: 20, marginBottom: 12 },
  primary: { backgroundColor: '#2F68B2', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  secondary: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E56B4A', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  secondaryText: { color: '#C94F32', fontSize: 15, fontWeight: '800' },
  status: { color: '#1557A0', fontSize: 13, fontWeight: '800', marginBottom: 8 },
});

const appStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F6F7F9' },
  scroll: { padding: 20, paddingBottom: 40 },
  shell: { width: '100%', maxWidth: 620, alignSelf: 'center' },
  hero: { backgroundColor: '#101722', borderRadius: 26, padding: 24, marginBottom: 18 },
  eyebrow: { color: '#F4C542', fontSize: 13, fontWeight: '800', marginBottom: 8 },
  title: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', marginBottom: 8 },
  subtitle: { color: '#DCE4F0', fontSize: 15, lineHeight: 22 },
  sectionTitle: { color: '#18243A', fontSize: 21, fontWeight: '900', marginBottom: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E3E8EF',
    overflow: 'hidden',
    ...shadow,
  },
  cardTitle: { color: '#18243A', fontSize: 18, fontWeight: '800', marginBottom: 6 },
  cardText: { color: '#667069', fontSize: 14, lineHeight: 20 },
  label: { color: '#25324A', fontSize: 13, fontWeight: '800', marginBottom: 7 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CDD6E2',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#18243A',
    marginBottom: 14,
  },
  primary: { backgroundColor: '#1557A0', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  secondary: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D71920', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  secondaryText: { color: '#C5161D', fontSize: 15, fontWeight: '800' },
  danger: { backgroundColor: '#B33A3A', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  dangerText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  muted: { color: '#667069', fontSize: 14, lineHeight: 20 },
  status: { color: '#1557A0', fontSize: 13, fontWeight: '800', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chip: { backgroundColor: '#E7EFF8', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6 },
  chipText: { color: '#1557A0', fontSize: 12, fontWeight: '800' },
});

const searchStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F6F7F9' },
  scroll: { padding: 20, paddingBottom: 40 },
  shell: { width: '100%', maxWidth: 620, alignSelf: 'center' },
  hero: { backgroundColor: '#101722', borderRadius: 26, padding: 24, marginBottom: 18 },
  eyebrow: { color: '#F4C542', fontSize: 13, fontWeight: '800', marginBottom: 8 },
  title: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', marginBottom: 8 },
  subtitle: { color: '#DCE4F0', fontSize: 15, lineHeight: 22 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E3E8EF',
    overflow: 'hidden',
    ...shadow,
  },
  label: { color: '#25324A', fontSize: 13, fontWeight: '800', marginBottom: 7 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CDD6E2',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#18243A',
    marginBottom: 14,
  },
  map: { height: 270, borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  pickupName: { color: '#18243A', fontSize: 14, fontWeight: '700', lineHeight: 20, marginBottom: 10 },
  locationButton: {
    backgroundColor: '#EAF2FC',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  locationText: { color: '#245792', fontSize: 14, fontWeight: '800' },
  radiusRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  radiusButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CDD6E2',
    backgroundColor: '#F8FAFC',
    paddingVertical: 11,
    alignItems: 'center',
  },
  radiusActive: { borderColor: '#2F68B2', backgroundColor: '#EAF2FC' },
  radiusText: { color: '#25324A', fontSize: 13, fontWeight: '800' },
  radiusActiveText: { color: '#245792' },
  primary: {
    backgroundColor: '#1557A0',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  error: { color: '#B33A3A', fontSize: 13, lineHeight: 19, marginBottom: 12 },
  resultTitle: { color: '#18243A', fontSize: 21, fontWeight: '900', marginTop: 8, marginBottom: 12 },
  empty: { color: '#667069', fontSize: 14, lineHeight: 21, marginBottom: 14 },
});

const LEAFLET_CDN = `
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
`;

const SEARCH_MAP_HTML = `
<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
${LEAFLET_CDN}
<style>html,body,#map{height:100%;width:100%;margin:0;padding:0;background:#e8edf2}.leaflet-control-attribution{font-size:9px}</style>
</head><body><div id="map"></div><script>
const map=L.map('map',{zoomControl:true}).setView([28.6139,77.209],14);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
let marker=L.marker([28.6139,77.209],{draggable:true}).addTo(map);
function setPickup(lat,lng){marker.setLatLng([lat,lng]);map.panTo([lat,lng]);}
function sendPickup(lat,lng){const payload=JSON.stringify({type:'pickup',lat,lng});if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(payload);else window.parent.postMessage(payload,'*')}
marker.on('dragend',()=>{const p=marker.getLatLng();sendPickup(p.lat,p.lng)});
map.on('click',e=>{marker.setLatLng(e.latlng);sendPickup(e.latlng.lat,e.latlng.lng)});
window.addEventListener('message',e=>{try{const data=JSON.parse(e.data);if(data.type==='setPickup')setPickup(data.lat,data.lng)}catch(_){}})
document.addEventListener('message',e=>{try{const data=JSON.parse(e.data);if(data.type==='setPickup')setPickup(data.lat,data.lng)}catch(_){}})
</script></body></html>`;

const TRIP_MAP_HTML = `
<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
${LEAFLET_CDN}
<style>html,body,#map{height:100%;width:100%;margin:0;padding:0;background:#e8edf2}.leaflet-control-attribution{font-size:9px}</style>
</head><body><div id="map"></div><script>
const map=L.map('map',{zoomControl:true}).setView([28.6139,77.209],14);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
let marker=L.marker([28.6139,77.209]).addTo(map);
function updateRider(lat,lng){marker.setLatLng([lat,lng]);map.panTo([lat,lng]);}
window.addEventListener('message',e=>{try{const data=JSON.parse(e.data);if(data.type==='rider')updateRider(data.lat,data.lng)}catch(_){}})
document.addEventListener('message',e=>{try{const data=JSON.parse(e.data);if(data.type==='rider')updateRider(data.lat,data.lng)}catch(_){}})
</script></body></html>`;

const CampusMap = forwardRef(function CampusMap({ html, style, onMessage }, ref) {
  const webViewRef = useRef(null);
  const iframeRef = useRef(null);
  useImperativeHandle(ref, () => ({
    postMessage: (message) => {
      if (Platform.OS === 'web') {
        iframeRef.current?.contentWindow?.postMessage(message, '*');
      } else {
        webViewRef.current?.postMessage(message);
      }
    },
  }), []);
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const listener = (event) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      onMessage?.({ nativeEvent: { data: event.data } });
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [onMessage]);
  if (Platform.OS === 'web') {
    return React.createElement('iframe', {
      ref: iframeRef,
      srcDoc: html,
      sandbox: 'allow-scripts allow-same-origin',
      style: { width: '100%', height: '100%', border: 0 },
    });
  }
  return (
    <WebView
      ref={webViewRef}
      style={style}
      source={{ html }}
      onMessage={onMessage}
      javaScriptEnabled
      domStorageEnabled
      originWhitelist={['*']}
    />
  );
});

function localDateInput() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function Page({ children, scroll = true }) {
  return scroll ? <ScrollView style={styles.page} contentContainerStyle={styles.scroll}>{children}</ScrollView> : <View style={styles.page}>{children}</View>;
}

function Button({ title, onPress, secondary, danger, disabled, compact }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={[styles.button, secondary && styles.secondary, danger && styles.danger, compact && { paddingVertical: 9 }, disabled && { opacity: .5 }]}>
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text>
    </Pressable>
  );
}

function AuthButton({ title, onPress, secondary, disabled }) {
  const { theme } = useTheme();
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        authStyles.button,
        { backgroundColor: theme.primary },
        secondary && [authStyles.secondary, { borderColor: theme.accent }],
        disabled && { opacity: 0.55 },
      ]}
    >
      <Text style={[authStyles.buttonText, secondary && [authStyles.secondaryText, { color: theme.accent }]]}>{title}</Text>
    </Pressable>
  );
}

function Field({ label, value, onChangeText, ...props }) {
  return <><Text style={styles.label}>{label}</Text><TextInput style={styles.input} value={value} onChangeText={onChangeText} placeholderTextColor={colors.muted} {...props} /></>;
}

function AuthField({ label, value, onChangeText, ...props }) {
  const { theme } = useTheme();
  const webTextStyle =
    Platform.OS === 'web'
      ? {
          WebkitTextFillColor: theme.text,
          caretColor: theme.primary,
          outlineStyle: 'none',
        }
      : {};
  return (
    <>
      <Text style={[authStyles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        style={[authStyles.input, {
          backgroundColor: theme.mode === 'dark' ? '#202A36' : '#F8FAFC',
          borderColor: theme.border,
          color: theme.text,
        }, webTextStyle]}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={theme.muted}
        selectionColor={theme.primary}
        caretHidden={false}
        {...props}
      />
    </>
  );
}

function AuthPage({ children }) {
  const { theme } = useTheme();
  return (
    <ScrollView style={[authStyles.page, { backgroundColor: theme.background }]} contentContainerStyle={authStyles.pageContent}>
      <View style={authStyles.shell}>{children}</View>
    </ScrollView>
  );
}

function DashboardButton({ title, onPress, secondary }) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        secondary ? dashboardStyles.secondary : dashboardStyles.primary,
        secondary && { borderColor: theme.accent },
        !secondary && { backgroundColor: theme.primary },
      ]}
    >
      <Text style={[
        secondary ? dashboardStyles.secondaryText : dashboardStyles.primaryText,
        secondary && { color: theme.accent },
      ]}>{title}</Text>
    </Pressable>
  );
}

function AppButton({ title, onPress, secondary, danger, disabled }) {
  const { theme } = useTheme();
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        appStyles.primary,
        { backgroundColor: theme.primary },
        secondary && [appStyles.secondary, { borderColor: theme.accent }],
        danger && appStyles.danger,
        disabled && { opacity: 0.55 },
      ]}
    >
      <Text style={[
        appStyles.primaryText,
        secondary && [appStyles.secondaryText, { color: theme.accent }],
        danger && appStyles.dangerText,
      ]}>{title}</Text>
    </Pressable>
  );
}

function AppField({ label, value, onChangeText, ...props }) {
  const { theme } = useTheme();
  return (
    <>
      <Text style={[appStyles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        style={[appStyles.input, {
          backgroundColor: theme.mode === 'dark' ? '#202A36' : '#F8FAFC',
          borderColor: theme.border,
          color: theme.text,
        }]}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor="#7B8495"
        {...props}
      />
    </>
  );
}

function GlassLayer() {
  const { theme } = useTheme();
  return (
    <BlurView
      intensity={theme.mode === 'dark' ? 18 : 24}
      tint={theme.mode === 'dark' ? 'dark' : 'light'}
      style={StyleSheet.absoluteFill}
    />
  );
}

function RideCard({ ride, onBook, search = false }) {
  const { theme } = useTheme();
  const rider = ride.rider || {};
  return (
    <View style={[styles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }, search && { borderWidth: 1 }]}>
      <GlassLayer />
      <Text style={{ fontSize: 18, fontWeight: '800', color: theme.text }}>{ride.originLabel} → {ride.destinationLabel}</Text>
      <Text style={[styles.muted, { marginTop: 6 }]}>{new Date(ride.departureTime).toLocaleString()} · {ride.distanceKm} km</Text>
      <View style={[styles.row, { marginTop: 10, flexWrap: 'wrap' }]}>
        <View style={[styles.chip, search && { backgroundColor: '#EAF2FC' }]}><Text style={[styles.chipText, search && { color: '#245792' }]}>₹{ride.fareShare}</Text></View>
        <View style={[styles.chip, search && { backgroundColor: '#FFF1EA' }]}><Text style={[styles.chipText, search && { color: '#C94F32' }]}>{rider.ratingAvg || 0} ★</Text></View>
        <View style={[styles.chip, search && { backgroundColor: '#EAF2FC' }]}><Text style={[styles.chipText, search && { color: '#245792' }]}>{rider.helmetAvailable ? 'Helmet' : 'No helmet'}</Text></View>
      </View>
      {onBook && (search ? (
        <Pressable onPress={() => onBook(ride)} style={searchStyles.primary}>
          <Text style={searchStyles.primaryText}>Request this seat</Text>
        </Pressable>
      ) : (
        <Button title="Request this seat" onPress={() => onBook(ride)} />
      ))}
    </View>
  );
}

export function WelcomeScreen({ navigation }) {
  const { theme } = useTheme();
  return (
    <AuthPage>
      <View style={[authStyles.hero, { backgroundColor: theme.header }]}>
        <View style={{ alignItems: 'flex-start', marginBottom: 14 }}>
          <CampusRideLogo size={80} showWordmark={false} />
        </View>
        <Text style={authStyles.heroTitle}>Ride with people you trust.</Text>
        <Text style={authStyles.heroText}>
          Find campus rides, request a seat, track your trip, and settle a capped fuel share.
        </Text>
      </View>
      <View style={[authStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
        <GlassLayer />
        <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800', marginBottom: 8 }}>
          Campus commutes made simple
        </Text>
        <Text style={{ color: theme.muted, fontSize: 15, lineHeight: 22, marginBottom: 18 }}>
          Create an account with any valid email address, search pickup nodes, and connect with riders.
        </Text>
        <AuthButton title="Login" onPress={() => navigation.navigate('Login')} />
        <AuthButton title="Create account" secondary onPress={() => navigation.navigate('Register')} />
      </View>
    </AuthPage>
  );
}

export function LoginScreen({ navigation }) {
  const { theme } = useTheme();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    setBusy(true); setError('');
    try { await login({ email, password }); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <AuthPage>
      <View style={[authStyles.hero, { backgroundColor: theme.header }]}>
        <View style={{ alignItems: 'flex-start', marginBottom: 14 }}>
          <CampusRideLogo size={80} showWordmark={false} />
        </View>
        <Text style={authStyles.heroTitle}>Welcome back</Text>
        <Text style={authStyles.heroText}>Sign in with your email and password.</Text>
      </View>
      <View style={[authStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
        <GlassLayer />
        {error ? <Text style={authStyles.error}>{error}</Text> : null}
        <AuthField label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <AuthField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
        <AuthButton title={busy ? 'Signing in...' : 'Login'} disabled={busy} onPress={submit} />
        <AuthButton title="Create account" secondary onPress={() => navigation.navigate('Register')} />
      </View>
    </AuthPage>
  );
}

export function RegisterScreen({ navigation }) {
  const { theme } = useTheme();
  const { register, login } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('commuter');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    setBusy(true); setError('');
    const mobile = phone.trim();
    if (!/^(?:\+91[\s-]?)?[6-9]\d{9}$/.test(mobile)) {
      setError('Enter a valid 10-digit Indian mobile number or +91 number.');
      setBusy(false);
      return;
    }
    try {
      await register({ name, email, password, phone: mobile, role });
      await login({ email, password });
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <AuthPage>
      <View style={[authStyles.hero, { backgroundColor: theme.header }]}>
        <View style={{ alignItems: 'flex-start', marginBottom: 14 }}>
          <CampusRideLogo size={80} showWordmark={false} />
        </View>
        <Text style={authStyles.heroTitle}>Join CampusRide</Text>
        <Text style={authStyles.heroText}>Create your account with any valid email. No OTP is required.</Text>
      </View>
      <View style={[authStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
        <GlassLayer />
        {error ? <Text style={authStyles.error}>{error}</Text> : null}
        <AuthField label="Full name" value={name} onChangeText={setName} />
        <AuthField label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <AuthField label="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="9876543210 or +91 9876543210" />
        <AuthField label="Password (8+ characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
        <Text style={authStyles.label}>Register as</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
          {[
            { value: 'commuter', label: 'Commuter' },
            { value: 'rider', label: 'Rider' },
          ].map((option) => (
            <Pressable
              key={option.value}
              onPress={() => setRole(option.value)}
              style={{
                flex: 1,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: role === option.value ? '#1557A0' : '#CDD6E2',
                backgroundColor: role === option.value ? '#E7EFF8' : '#F8FAFC',
                paddingVertical: 13,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: role === option.value ? '#1557A0' : '#25324A', fontWeight: '800' }}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <AuthButton title={busy ? 'Creating...' : 'Register'} disabled={busy} onPress={submit} />
        <AuthButton title="Already have an account? Login" secondary onPress={() => navigation.replace('Login')} />
      </View>
    </AuthPage>
  );
}

export function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [location, setLocation] = useState(null);
  const [locationName, setLocationName] = useState('');
  const [locationError, setLocationError] = useState('');
  useEffect(() => {
    let active = true;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!active) return;
      if (status !== 'granted') {
        setLocationError('Location permission is required to show your current place.');
        return;
      }
      try {
        const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!active) return;
        setLocation(current);
        const places = await Location.reverseGeocodeAsync({
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        });
        if (!active) return;
        const place = places[0];
        const name = [place?.name, place?.street, place?.district, place?.city, place?.region]
          .filter(Boolean)
          .filter((value, index, values) => values.indexOf(value) === index)
          .slice(0, 3)
          .join(', ');
        setLocationName(name || 'Location name unavailable');
      } catch (error) {
        if (active) {
          setLocationError('Could not resolve your current location name.');
          console.warn('CampusRide reverse geocoding failed.', error?.message || error);
        }
      }
    })();
    return () => { active = false; };
  }, []);
  const isRider = user?.role === 'rider';
  const verification = user?.vehicle?.verificationStatus || 'none';
  return (
    <ScrollView style={[appStyles.page, { backgroundColor: theme.background }]} contentContainerStyle={appStyles.scroll}>
      <View style={appStyles.shell}>
      <View style={[appStyles.hero, { backgroundColor: theme.header }]}>
        <Text style={appStyles.eyebrow}>{isRider ? 'RIDER DASHBOARD' : 'COMMUTER DASHBOARD'}</Text>
        <Text style={appStyles.title}>Good day, {user?.name?.split(' ')[0] || 'there'}.</Text>
        <Text style={appStyles.subtitle}>
          {locationName
            ? `Current location: ${locationName}`
            : locationError || (location ? 'Resolving your location name...' : 'Enable location for faster pickup matching.')}
        </Text>
      </View>
      {isRider ? (
        <>
          <Text style={[dashboardStyles.sectionTitle, { color: theme.text }]}>Rider actions</Text>
          <View style={[dashboardStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
            <GlassLayer />
            <Text style={[dashboardStyles.status, { color: theme.primary }]}>Vehicle status: {verification}</Text>
            <Text style={[dashboardStyles.cardTitle, { color: theme.text }]}>Post a campus ride</Text>
            <Text style={[dashboardStyles.cardText, { color: theme.muted }]}>Offer your spare pillion seat on a one-time or recurring route.</Text>
            <DashboardButton title="Post a ride" onPress={() => navigation.navigate('PostRide')} />
          </View>
          <View style={[dashboardStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
            <GlassLayer />
            <Text style={[dashboardStyles.cardTitle, { color: theme.text }]}>Rider verification</Text>
            <Text style={[dashboardStyles.cardText, { color: theme.muted }]}>Submit bike and license details for admin verification before posting.</Text>
            <DashboardButton title="Open rider verification" secondary onPress={() => navigation.navigate('Vehicle')} />
          </View>
          <View style={[dashboardStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
            <GlassLayer />
            <Text style={[dashboardStyles.cardTitle, { color: theme.text }]}>Manage trips</Text>
            <Text style={[dashboardStyles.cardText, { color: theme.muted }]}>Accept requests, enter start codes, complete trips, and review commuters.</Text>
            <DashboardButton title="My trips" secondary onPress={() => navigation.navigate('Trips')} />
          </View>
        </>
      ) : (
        <>
          <Text style={[dashboardStyles.sectionTitle, { color: theme.text }]}>Commuter actions</Text>
          <View style={[dashboardStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
            <GlassLayer />
            <Text style={[dashboardStyles.cardTitle, { color: theme.text }]}>Find a ride</Text>
            <Text style={[dashboardStyles.cardText, { color: theme.muted }]}>Search available rides within 500 m–1 km of your pickup node.</Text>
            <DashboardButton title="Search rides" onPress={() => navigation.navigate('Search')} />
          </View>
          <View style={[dashboardStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
            <GlassLayer />
            <Text style={[dashboardStyles.cardTitle, { color: theme.text }]}>Your trips</Text>
            <Text style={[dashboardStyles.cardText, { color: theme.muted }]}>Request seats, view start codes, track live trips, pay, and review riders.</Text>
            <DashboardButton title="My trips" secondary onPress={() => navigation.navigate('Trips')} />
          </View>
          <View style={[dashboardStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
            <GlassLayer />
            <Text style={[dashboardStyles.cardTitle, { color: theme.text }]}>Become a rider</Text>
            <Text style={[dashboardStyles.cardText, { color: theme.muted }]}>Submit vehicle and license details to unlock ride posting.</Text>
            <DashboardButton title="Rider verification" secondary onPress={() => navigation.navigate('Vehicle')} />
          </View>
        </>
      )}
      {user?.role === 'admin' && <DashboardButton title="Admin console" secondary onPress={() => navigation.navigate('Admin')} />}
      </View>
    </ScrollView>
  );
}

export function SearchScreen({ navigation }) {
  const { theme } = useTheme();
  const mapRef = useRef(null);
  const scrollRef = useRef(null);
  const [resultY, setResultY] = useState(0);
  const [pickup, setPickup] = useState({ lat: 28.6139, lng: 77.209 });
  const [pickupName, setPickupName] = useState('New Delhi');
  const [date, setDate] = useState(localDateInput());
  const [destination, setDestination] = useState('');
  const [radius, setRadius] = useState('1000');
  const [rides, setRides] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);

  const resolvePickupName = async (lat, lng) => {
    try {
      const places = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      const place = places[0];
      const name = [place?.name, place?.street, place?.district, place?.city, place?.region]
        .filter(Boolean)
        .filter((value, index, values) => values.indexOf(value) === index)
        .slice(0, 3)
        .join(', ');
      setPickupName(name || 'Pinned pickup location');
    } catch (error) {
      setPickupName('Pinned pickup location');
      console.warn('CampusRide pickup reverse geocoding failed.', error?.message || error);
    }
  };

  const setPickupPoint = (lat, lng, fromMap = false) => {
    setPickup({ lat, lng });
    resolvePickupName(lat, lng);
    if (!fromMap) {
      mapRef.current?.postMessage(JSON.stringify({ type: 'setPickup', lat, lng }));
    }
  };

  const useCurrentLocation = async () => {
    setLocationBusy(true);
    setError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('Location permission is required.');
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPickupPoint(current.coords.latitude, current.coords.longitude);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLocationBusy(false);
    }
  };

  const search = async () => {
    setBusy(true); setError('');
    setSearched(true);
    try {
      const data = await api.rides.search({
        lat: pickup.lat,
        lng: pickup.lng,
        date,
        destination,
        radius: Number(radius),
      });
      setRides(data.rides || []);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: Math.max(0, resultY + 20), animated: true });
      }, 80);
    }
  };
  const book = async (ride) => {
    try {
      await api.bookings.create({
        rideId: ride.id,
        pickup: { lat: pickup.lat, lng: pickup.lng },
        pickupLabel: pickupName,
      });
      Alert.alert('Request sent', 'The rider will accept or reject your request.');
      navigation.navigate('Trips');
    } catch (e) {
      Alert.alert('Booking failed', errorText(e));
    }
  };
  return (
    <ScrollView ref={scrollRef} style={[searchStyles.page, { backgroundColor: theme.background }]} contentContainerStyle={searchStyles.scroll}>
      <View style={searchStyles.shell}>
        <View style={[searchStyles.hero, { backgroundColor: theme.header }]}>
          <Text style={searchStyles.eyebrow}>PICKUP SEARCH</Text>
          <Text style={searchStyles.title}>Find a ride</Text>
          <Text style={searchStyles.subtitle}>Choose your pickup on the map, then search nearby rides.</Text>
        </View>
        {error ? <Text style={searchStyles.error}>{error}</Text> : null}
        <View style={[searchStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
          <GlassLayer />
          <Text style={[searchStyles.label, { color: theme.text }]}>Pickup node</Text>
          <CampusMap
            ref={mapRef}
            style={searchStyles.map}
            onMessage={(event) => {
              try {
                const data = JSON.parse(event.nativeEvent.data);
                if (data.type === 'pickup') setPickupPoint(data.lat, data.lng, true);
              } catch (error) {
                console.warn('CampusRide map message failed.', error?.message || error);
              }
            }}
            html={SEARCH_MAP_HTML}
          />
          <Text style={[searchStyles.pickupName, { color: theme.text }]}>{pickupName}</Text>
          <Pressable disabled={locationBusy} onPress={useCurrentLocation} style={searchStyles.locationButton}>
            <Text style={searchStyles.locationText}>{locationBusy ? 'Getting location...' : 'Use my current location'}</Text>
          </Pressable>
          <Text style={[searchStyles.label, { color: theme.text }]}>Destination gate</Text>
          <TextInput
            style={searchStyles.input}
            value={destination}
            onChangeText={setDestination}
            placeholder="e.g. Main campus gate"
            placeholderTextColor="#7B8495"
          />
          <Text style={[searchStyles.label, { color: theme.text }]}>Travel date (YYYY-MM-DD)</Text>
          <TextInput
            style={searchStyles.input}
            value={date}
            onChangeText={setDate}
            placeholder="2026-12-30"
            placeholderTextColor="#7B8495"
          />
          <Text style={[searchStyles.label, { color: theme.text }]}>Search radius</Text>
          <View style={searchStyles.radiusRow}>
            {[
              { value: '500', label: '500 m' },
              { value: '750', label: '750 m' },
              { value: '1000', label: '1 km' },
            ].map((option) => (
              <Pressable
                key={option.value}
                onPress={() => setRadius(option.value)}
                style={[searchStyles.radiusButton, radius === option.value && searchStyles.radiusActive]}
              >
                <Text style={[searchStyles.radiusText, radius === option.value && searchStyles.radiusActiveText]}>
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable disabled={busy} onPress={search} style={[searchStyles.primary, { backgroundColor: theme.primary }]}>
            <Text style={searchStyles.primaryText}>{busy ? 'Searching...' : 'Search rides'}</Text>
          </Pressable>
        </View>
        <Text
          style={[searchStyles.resultTitle, { color: theme.text }]}
          onLayout={(event) => setResultY(event.nativeEvent.layout.y)}
        >
          Available rides
        </Text>
        {searched && !busy && rides.length === 0 ? (
          <Text style={[searchStyles.empty, { color: theme.muted }]}>
            No rides found. No rides may have been posted yet, or none match this pickup, date, and destination. Try a larger radius or another date.
          </Text>
        ) : null}
        {!searched && !busy ? (
          <Text style={[searchStyles.empty, { color: theme.muted }]}>Choose a pickup node and search to see available rides.</Text>
        ) : null}
        {rides.map((ride) => <RideCard key={ride.id} ride={ride} onBook={book} search />)}
      </View>
    </ScrollView>
  );
}

export function PostRideScreen({ navigation }) {
  const { user } = useAuth();
  const [originLabel, setOriginLabel] = useState('');
  const [destinationLabel, setDestinationLabel] = useState('');
  const [originLat, setOriginLat] = useState('28.6139');
  const [originLng, setOriginLng] = useState('77.2090');
  const [destLat, setDestLat] = useState('28.6200');
  const [destLng, setDestLng] = useState('77.2150');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('08:00');
  const [recurring, setRecurring] = useState(false);
  const [womenOnly, setWomenOnly] = useState(false);
  const [sameDept, setSameDept] = useState(false);
  const [busy, setBusy] = useState(false);
  if (user?.role !== 'rider' || user?.vehicle?.verificationStatus !== 'verified') return <Page><Text style={styles.title}>Rider verification required</Text><Text style={styles.subtitle}>Your vehicle documents must be verified by an admin before posting rides.</Text><Button title="Open rider verification" onPress={() => navigation.replace('Vehicle')} /></Page>;
  const submit = async () => {
    setBusy(true);
    try {
      const departureTime = new Date(`${date}T${time}:00`).toISOString();
      await api.rides.create({ origin: { lat: Number(originLat), lng: Number(originLng) }, destination: { lat: Number(destLat), lng: Number(destLng) }, originLabel, destinationLabel, departureTime, scheduleType: recurring ? 'recurring' : 'one_time', weekdays: recurring ? [1,2,3,4,5] : [], preferences: { womenOnly, sameDept } });
      Alert.alert('Ride posted', 'Your ride slot is now available.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) { Alert.alert('Could not post ride', errorText(e)); } finally { setBusy(false); }
  };
  return <Page><Text style={styles.title}>Post a ride</Text><Text style={styles.subtitle}>One pillion seat. Verified riders only.</Text><Field label="Origin locality / node" value={originLabel} onChangeText={setOriginLabel} /><Field label="Origin latitude" value={originLat} onChangeText={setOriginLat} keyboardType="decimal-pad" /><Field label="Origin longitude" value={originLng} onChangeText={setOriginLng} keyboardType="decimal-pad" /><Field label="Destination gate" value={destinationLabel} onChangeText={setDestinationLabel} /><Field label="Destination latitude" value={destLat} onChangeText={setDestLat} keyboardType="decimal-pad" /><Field label="Destination longitude" value={destLng} onChangeText={setDestLng} keyboardType="decimal-pad" /><Field label="Departure date" value={date} onChangeText={setDate} /><Field label="Departure time (HH:MM)" value={time} onChangeText={setTime} /><View style={styles.row}><Text style={{ flex: 1 }}>Recurring weekdays</Text><Switch value={recurring} onValueChange={setRecurring} /></View><View style={styles.row}><Text style={{ flex: 1 }}>Women only</Text><Switch value={womenOnly} onValueChange={setWomenOnly} /></View><View style={styles.row}><Text style={{ flex: 1 }}>Same department only</Text><Switch value={sameDept} onValueChange={setSameDept} /></View><Button title={busy ? 'Posting...' : 'Post ride'} disabled={busy} onPress={submit} /></Page>;
}

export function VehicleScreen({ navigation }) {
  const { user, refresh } = useAuth();
  const [model, setModel] = useState(user?.vehicle?.model || '');
  const [plateNumber, setPlateNumber] = useState(user?.vehicle?.plateNumber || '');
  const [licenseNumber, setLicenseNumber] = useState(user?.vehicle?.licenseNumber || '');
  const [helmet, setHelmet] = useState(Boolean(user?.vehicle?.helmetAvailable));
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await api.users.updateVehicle({ model, plateNumber, licenseNumber, licenseImageUrl: '', rcImageUrl: '', helmetAvailable: helmet }); await refresh(); Alert.alert('Submitted', 'Vehicle details submitted for admin verification.'); navigation.goBack(); } catch (e) { Alert.alert('Submission failed', errorText(e)); } finally { setBusy(false); }
  };
  return <Page><Text style={styles.title}>Rider verification</Text><Text style={styles.subtitle}>Submit bike and license details. Posting stays disabled until an admin verifies the rider.</Text><Field label="Bike model" value={model} onChangeText={setModel} /><Field label="Registration plate" value={plateNumber} onChangeText={setPlateNumber} /><Field label="Driving license number" value={licenseNumber} onChangeText={setLicenseNumber} /><View style={styles.row}><Text style={{ flex: 1 }}>Spare pillion helmet available</Text><Switch value={helmet} onValueChange={setHelmet} /></View><Button title={busy ? 'Submitting...' : 'Submit for verification'} disabled={busy} onPress={submit} /></Page>;
}

function BookingCard({ booking, user, navigation, reload }) {
  const { theme } = useTheme();
  const [otp, setOtp] = useState('');
  const [review, setReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const isRider = user?.role === 'rider' && String(booking.commuterId) !== String(user.id);
  const respond = async (action) => { try { await api.bookings.respond(booking.id, action); reload(); } catch (e) { Alert.alert('Response failed', errorText(e)); } };
  const start = async () => { try { await api.bookings.start(booking.id, otp); reload(); } catch (e) { Alert.alert('Start failed', errorText(e)); } };
  const complete = async () => { try { await api.bookings.complete(booking.id); reload(); } catch (e) { Alert.alert('Complete failed', errorText(e)); } };
  const submitReview = async () => { try { await api.reviews.create({ rideId: booking.rideId, rating, tags: [], comment }); setReview(false); Alert.alert('Thanks', 'Review submitted.'); } catch (e) { Alert.alert('Review failed', errorText(e)); } };
  return <View style={[styles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}><GlassLayer /><Text style={{ fontWeight: '800', fontSize: 17, color: theme.text }}>Booking {booking.id.slice(-6).toUpperCase()}</Text><Text style={[styles.muted, { marginTop: 5, color: theme.muted }]}>Status: {booking.status} · Payment: {booking.paymentStatus}</Text>{booking.startOtp && <View style={[styles.chip, { marginTop: 10 }]}><Text style={styles.chipText}>Start code: {booking.startOtp}</Text></View>}{booking.status === 'pending' && isRider && <View style={styles.row}><Button compact title="Accept" onPress={() => respond('accept')} /><Button compact title="Reject" danger onPress={() => respond('reject')} /></View>}{booking.status === 'accepted' && isRider && <><Field label="Commuter's 4-digit start code" value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={4} /><Button title="Start ride" onPress={start} /></>}{booking.status === 'in_progress' && isRider && <Button title="Complete ride" onPress={complete} />}{booking.status === 'in_progress' && <Button title="Open trip room" secondary onPress={() => navigation.navigate('TripRoom', { booking })} />}{booking.status === 'completed' && <><Button title="Payment settlement pending" secondary disabled /><Button title="Submit review" secondary onPress={() => setReview(true)} /></>}<Modal visible={review} transparent animationType="fade" onRequestClose={() => setReview(false)}><View style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'center', padding: 24 }}><View style={styles.card}><Text style={styles.h2}>Rate this ride</Text><View style={styles.row}>{[1,2,3,4,5].map((n) => <Pressable key={n} onPress={() => setRating(n)}><Ionicons name={n <= rating ? 'star' : 'star-outline'} size={30} color={colors.warning} /></Pressable>)}</View><Field label="Optional comment" value={comment} onChangeText={setComment} multiline /><Button title="Submit review" onPress={submitReview} /><Button title="Cancel" secondary onPress={() => setReview(false)} /></View></View></Modal></View>;
}

export function TripsScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [bookings, setBookings] = useState([]);
  const [busy, setBusy] = useState(true);
  const load = async () => { setBusy(true); try { const data = await api.bookings.mine(); setBookings(data.bookings || []); } catch (e) { Alert.alert('Trips unavailable', errorText(e)); } finally { setBusy(false); } };
  useEffect(() => { load(); }, []);
  return (
    <ScrollView style={[appStyles.page, { backgroundColor: theme.background }]} contentContainerStyle={appStyles.scroll}>
      <View style={appStyles.shell}>
        <View style={[appStyles.hero, { backgroundColor: theme.header }]}>
          <Text style={appStyles.eyebrow}>TRIP HISTORY</Text>
          <Text style={appStyles.title}>My trips</Text>
          <Text style={appStyles.subtitle}>Requests, confirmed seats, live trips, payment, and reviews.</Text>
        </View>
        {busy ? <ActivityIndicator color="#2F68B2" /> : bookings.map((booking) => (
          <BookingCard key={booking.id} booking={booking} user={user} navigation={navigation} reload={load} />
        ))}
        {!busy && bookings.length === 0 ? (
          <View style={[appStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
            <GlassLayer />
            <Text style={[appStyles.cardTitle, { color: theme.text }]}>No trips yet</Text>
            <Text style={[appStyles.cardText, { color: theme.muted }]}>Your booking requests and confirmed trips will appear here.</Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

export function ProfileScreen({ navigation }) {
  const { user, logout, refresh } = useAuth();
  const { theme, mode, custom, setMode, setCustom } = useTheme();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [year, setYear] = useState(user?.year || '');
  const [gender, setGender] = useState(user?.gender || 'unspecified');
  const [emergencyName, setEmergencyName] = useState(user?.emergencyContact?.name || '');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergencyContact?.phone || '');
  const [emergencyEmail, setEmergencyEmail] = useState(user?.emergencyContact?.email || '');
  const [upi, setUpi] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { AsyncStorage.getItem('campusride:upi').then((v) => setUpi(v || '')); }, []);
  const save = async () => { setBusy(true); try { await api.users.updateProfile({ name, phone, department, year, gender, emergencyContact: { name: emergencyName, phone: emergencyPhone, email: emergencyEmail } }); await AsyncStorage.setItem('campusride:upi', upi.trim()); await refresh(); Alert.alert('Saved', 'Profile updated.'); } catch (e) { Alert.alert('Save failed', errorText(e)); } finally { setBusy(false); } };
  const applyCustom = (key, value) => setCustom({ ...custom, [key]: value });
  return (
    <ScrollView style={[appStyles.page, { backgroundColor: theme.background }]} contentContainerStyle={appStyles.scroll}>
      <View style={appStyles.shell}>
        <View style={[appStyles.hero, { backgroundColor: theme.header }]}>
          <Text style={appStyles.eyebrow}>ACCOUNT</Text>
          <Text style={appStyles.title}>Profile</Text>
          <Text style={appStyles.subtitle}>Manage your details, emergency contact, UPI, and rider status.</Text>
        </View>
        <View style={[appStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
          <GlassLayer />
          <Text style={[appStyles.cardTitle, { color: theme.text }]}>{user?.name}</Text>
          <Text style={[appStyles.cardText, { color: theme.muted }]}>{user?.email} · {user?.role}</Text>
          <Text style={[appStyles.status, { marginTop: 8 }]}>Vehicle: {user?.vehicle?.verificationStatus || 'none'}</Text>
        </View>
        <View style={[appStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
          <GlassLayer />
          <Text style={[appStyles.sectionTitle, { color: theme.text }]}>Appearance</Text>
          <Text style={[appStyles.cardText, { color: theme.muted }]}>Choose Light, Dark, or Custom mood.</Text>
          <View style={appStyles.row}>
            {[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'custom', label: 'Custom' },
            ].map((option) => (
              <Pressable
                key={option.value}
                onPress={() => setMode(option.value)}
                style={[appStyles.chip, mode === option.value && { backgroundColor: theme.primary }]}
              >
                <Text style={[appStyles.chipText, mode === option.value && { color: '#FFFFFF' }]}>
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
          {mode === 'custom' && (
            <>
              <Text style={[appStyles.label, { marginTop: 14, color: theme.text }]}>Custom colors (hex)</Text>
              <AppField label="Background" value={custom.background} onChangeText={(v) => applyCustom('background', v)} autoCapitalize="none" />
              <AppField label="Header" value={custom.header} onChangeText={(v) => applyCustom('header', v)} autoCapitalize="none" />
              <AppField label="Primary" value={custom.primary} onChangeText={(v) => applyCustom('primary', v)} autoCapitalize="none" />
              <AppField label="Accent" value={custom.accent} onChangeText={(v) => applyCustom('accent', v)} autoCapitalize="none" />
            </>
          )}
        </View>
        <View style={[appStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
          <GlassLayer />
          <Text style={[appStyles.sectionTitle, { color: theme.text }]}>Personal details</Text>
          <AppField label="Name" value={name} onChangeText={setName} />
          <AppField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <AppField label="Department" value={department} onChangeText={setDepartment} />
          <AppField label="Year" value={year} onChangeText={setYear} />
          <Text style={[appStyles.label, { color: theme.text }]}>Gender</Text>
          <View style={appStyles.row}>
            {['unspecified','female','male','other'].map((g) => (
              <Pressable key={g} onPress={() => setGender(g)} style={[appStyles.chip, gender === g && { backgroundColor: '#1557A0' }]}>
                <Text style={[appStyles.chipText, gender === g && { color: '#FFFFFF' }]}>{g}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={[appStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
          <GlassLayer />
          <Text style={[appStyles.sectionTitle, { color: theme.text }]}>Emergency contact</Text>
          <AppField label="Contact name" value={emergencyName} onChangeText={setEmergencyName} />
          <AppField label="Contact phone" value={emergencyPhone} onChangeText={setEmergencyPhone} keyboardType="phone-pad" />
          <AppField label="Contact email" value={emergencyEmail} onChangeText={setEmergencyEmail} autoCapitalize="none" keyboardType="email-address" />
        </View>
        <View style={[appStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
          <GlassLayer />
          <Text style={[appStyles.sectionTitle, { color: theme.text }]}>Payment</Text>
          <AppField label="Your UPI ID" value={upi} onChangeText={setUpi} autoCapitalize="none" />
        </View>
        <AppButton title={busy ? 'Saving...' : 'Save profile'} disabled={busy} onPress={save} />
        <AppButton title="Rider verification" secondary onPress={() => navigation.navigate('Vehicle')} />
        {user?.role === 'admin' && <AppButton title="Admin console" secondary onPress={() => navigation.navigate('Admin')} />}
        <AppButton title="Logout" danger onPress={() => logout()} />
      </View>
    </ScrollView>
  );
}

export function AiAssistantScreen() {
  const { theme } = useTheme();
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hi! I’m your CampusRide AI assistant. Ask me about finding rides, rider verification, trips, payment, or safety.' },
  ]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [speakingIndex, setSpeakingIndex] = useState(-1);
  const voiceSubscriptionsRef = useRef([]);
  const startVoice = async () => {
    setVoiceError('');
    setListening(true);
    try {
      const permission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'CampusRide microphone permission',
          message: 'CampusRide needs microphone access for voice questions.',
          buttonPositive: 'Allow',
          buttonNegative: 'Cancel',
        }
      );
      if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
        throw new Error('Microphone permission is required.');
      }
      if (!RCTVoice || !voiceEmitter) throw new Error('Voice recognition is unavailable on this build.');
      voiceSubscriptionsRef.current.forEach((subscription) => subscription.remove());
      voiceSubscriptionsRef.current = [
        voiceEmitter.addListener('onSpeechResults', (event) => {
          const result = event?.value?.[0] || '';
          if (result) setText(result);
        }),
        voiceEmitter.addListener('onSpeechEnd', () => setListening(false)),
        voiceEmitter.addListener('onSpeechError', (event) => {
          setListening(false);
          setVoiceError(event?.error?.message || event?.message || 'Voice recognition failed.');
        }),
      ];
      RCTVoice.startSpeech(
        'en-IN',
        {
          EXTRA_LANGUAGE_MODEL: 'LANGUAGE_MODEL_FREE_FORM',
          EXTRA_MAX_RESULTS: 5,
          REQUEST_PERMISSIONS_AUTO: false,
        },
        (error) => {
          if (error) {
            setListening(false);
            setVoiceError(error);
          }
        }
      );
    } catch (error) {
      setListening(false);
      setVoiceError(error?.message || 'Voice recognition is unavailable.');
    }
  };
  useEffect(() => () => {
    voiceSubscriptionsRef.current.forEach((subscription) => subscription.remove());
    RCTVoice?.destroySpeech(() => {});
    Speech.stop();
  }, []);
  const speak = (reply, index) => {
    if (speakingIndex === index) {
      Speech.stop();
      setSpeakingIndex(-1);
      return;
    }
    Speech.stop();
    setSpeakingIndex(index);
    Speech.speak(reply, {
      language: 'en-IN',
      rate: 0.92,
      pitch: 1,
      onDone: () => setSpeakingIndex(-1),
      onStopped: () => setSpeakingIndex(-1),
      onError: () => setSpeakingIndex(-1),
    });
  };
  const send = async (value = text) => {
    const message = String(value || '').trim();
    if (!message || busy) return;
    setText('');
    setMessages((prev) => [...prev, { role: 'user', text: message }]);
    setBusy(true);
    try {
      const data = await api.ai.chat(message);
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (error) {
      setMessages((prev) => [...prev, { role: 'assistant', text: errorText(error) }]);
    } finally {
      setBusy(false);
    }
  };
  const quick = [
    'How do I find a ride?',
    'How do I become a verified rider?',
    'Where can I see my trip status?',
    'How does payment settlement work?',
    'What should I do during an SOS?',
  ];
  return (
    <ScrollView style={[appStyles.page, { backgroundColor: theme.background }]} contentContainerStyle={appStyles.scroll}>
      <View style={appStyles.shell}>
        <View style={[appStyles.hero, { backgroundColor: theme.header }]}>
          <Text style={appStyles.eyebrow}>CAMPUSRIDE AI</Text>
          <Text style={appStyles.title}>AI Assistant</Text>
          <Text style={appStyles.subtitle}>Ask questions about rides, verification, trips, payment, and safety.</Text>
        </View>
        <View style={[appStyles.card, { backgroundColor: theme.surfaceGlass, borderColor: theme.border }]}>
          <GlassLayer />
          <Text style={[appStyles.cardTitle, { color: theme.text }]}>Quick questions</Text>
          {quick.map((item) => (
            <Pressable key={item} onPress={() => send(item)} style={[appStyles.secondary, { borderColor: theme.accent, marginBottom: 8 }]}>
              <Text style={[appStyles.secondaryText, { color: theme.accent }]}>{item}</Text>
            </Pressable>
          ))}
        </View>
        {messages.map((message, index) => (
          <View
            key={`${message.role}-${index}`}
            style={[
              appStyles.card,
              {
                backgroundColor: message.role === 'user' ? theme.primary : theme.surfaceGlass,
                borderColor: theme.border,
                alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '92%',
              },
            ]}
          >
            {message.role === 'assistant' && <GlassLayer />}
            <Text style={{ color: message.role === 'user' ? '#FFFFFF' : theme.text, lineHeight: 21 }}>
              {message.text}
            </Text>
            {message.role === 'assistant' && (
              <Pressable onPress={() => speak(message.text, index)} style={{ marginTop: 10, alignSelf: 'flex-start' }}>
                <Text style={{ color: theme.primary, fontWeight: '800' }}>
                  {speakingIndex === index ? 'Stop speaking' : 'Speak reply'}
                </Text>
              </Pressable>
            )}
          </View>
        ))}
        {busy && <Text style={[appStyles.cardText, { color: theme.muted }]}>CampusRide AI is thinking...</Text>}
        {voiceError ? <Text style={[appStyles.cardText, { color: '#C5161D' }]}>{voiceError}</Text> : null}
        <AppField label="Ask CampusRide AI" value={text} onChangeText={setText} multiline />
        <AppButton title={listening ? 'Listening...' : 'Voice input'} secondary disabled={listening} onPress={startVoice} />
        <AppButton title={busy ? 'Sending...' : 'Send'} disabled={busy} onPress={() => send()} />
      </View>
    </ScrollView>
  );
}

export function AdminScreen() {
  const [riders, setRiders] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [references, setReferences] = useState({});
  const [evidence, setEvidence] = useState({});
  const [busy, setBusy] = useState(true);
  const load = async () => { setBusy(true); try { const [riderData, settlementData] = await Promise.all([api.admin.pendingRiders(), api.admin.pendingSettlements()]); setRiders(riderData.riders || []); setSettlements(settlementData.bookings || []); } catch (e) { Alert.alert('Admin data unavailable', errorText(e)); } finally { setBusy(false); } };
  useEffect(() => { load(); }, []);
  const verify = async (id, status) => { try { await api.admin.verifyRider(id, status); load(); } catch (e) { Alert.alert('Verification failed', errorText(e)); } };
  const confirmSettlement = async (id) => {
    const settlementReference = String(references[id] || '').trim();
    if (settlementReference.length < 4) return Alert.alert('Reference required', 'Enter a UPI/cash settlement reference.');
    try {
      await api.bookings.pay(id, { settlementReference, settlementEvidenceUrl: evidence[id] || '' });
      load();
    } catch (e) {
      Alert.alert('Settlement failed', errorText(e));
    }
  };
  return <Page><Text style={styles.title}>Admin console</Text><Text style={styles.subtitle}>Verify riders and confirm completed-payment references.</Text>{busy ? <ActivityIndicator color={colors.green} /> : <><Text style={styles.h2}>Pending rider verification</Text>{riders.map((r) => <View key={r.id} style={styles.card}><Text style={{ fontWeight: '800' }}>{r.name}</Text><Text style={styles.muted}>{r.email}</Text><Text style={{ marginTop: 6 }}>{r.vehicle?.model} · {r.vehicle?.plateNumber} · DL {r.vehicle?.licenseNumber}</Text><View style={styles.row}><Button compact title="Verify" onPress={() => verify(r.id, 'verified')} /><Button compact title="Reject" danger onPress={() => verify(r.id, 'rejected')} /></View></View>)}{riders.length === 0 ? <Text style={styles.muted}>No pending riders.</Text> : null}<Text style={styles.h2}>Pending settlement confirmation</Text>{settlements.map((booking) => <View key={booking.id} style={styles.card}><Text style={{ fontWeight: '800' }}>Booking {booking.id.slice(-6).toUpperCase()}</Text><Text style={styles.muted}>Commuter: {booking.commuter?.name} · Rider: {booking.rider?.name}</Text><Field label="UPI/cash reference" value={references[booking.id] || ''} onChangeText={(value) => setReferences((prev) => ({ ...prev, [booking.id]: value }))} /><Field label="Evidence URL (optional)" value={evidence[booking.id] || ''} onChangeText={(value) => setEvidence((prev) => ({ ...prev, [booking.id]: value }))} autoCapitalize="none" /><Button title="Confirm settlement" onPress={() => confirmSettlement(booking.id)} /></View>)}{settlements.length === 0 ? <Text style={styles.muted}>No pending settlements.</Text> : null}</>}</Page>;
}

export function TripRoomScreen({ route }) {
  const { user } = useAuth();
  const booking = route.params?.booking;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [riderLocation, setRiderLocation] = useState(null);
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [sosBusy, setSosBusy] = useState(false);
  const rideId = booking?.rideId;
  const mapRef = useRef(null);
  useEffect(() => {
    let active = true;
    let s;
    (async () => {
      const header = await cookieHeader();
      s = io(API_BASE, { path: '/socket.io', transports: ['websocket'], extraHeaders: header ? { Cookie: header } : {}, withCredentials: true, autoConnect: true });
      s.on('connect', () => { if (active) { setConnected(true); s.emit('ride:join', rideId, (ack) => !ack?.ok && Alert.alert('Trip room unavailable')); } });
      s.on('disconnect', () => active && setConnected(false));
      s.on('location:rider', (payload) => active && setRiderLocation(payload));
      s.on('chat:message', (payload) => active && setMessages((prev) => [...prev, payload]));
      setSocket(s);
    })();
    return () => { active = false; s?.disconnect(); };
  }, [rideId]);
  useEffect(() => {
    if (riderLocation) {
      mapRef.current?.postMessage(JSON.stringify({
        type: 'rider',
        lat: riderLocation.lat,
        lng: riderLocation.lng,
      }));
    }
  }, [riderLocation]);
  useEffect(() => {
    if (!socket || !connected || user?.role !== 'rider') return;
    let active = true;
    const stream = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (active) socket.emit('location:update', { rideId, lat: location.coords.latitude, lng: location.coords.longitude });
    };
    stream();
    const timer = setInterval(stream, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [socket, connected, user?.role, rideId]);
  const send = () => { if (!text.trim()) return; socket?.emit('chat:send', { rideId, text }); setText(''); };
  const sos = async () => { setSosBusy(true); try { const { status } = await Location.requestForegroundPermissionsAsync(); if (status !== 'granted') throw new Error('Location permission required'); const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }); await api.safety.sos({ bookingId: booking.id, lat: loc.coords.latitude, lng: loc.coords.longitude, note: 'SOS from mobile app' }); Alert.alert('SOS sent', 'Emergency contact and campus admins were alerted.'); } catch (e) { Alert.alert('SOS failed', errorText(e)); } finally { setSosBusy(false); } };
  const share = () => Share.share({ message: `CampusRide live trip: campusride://trip/${booking.id}` });
  const pay = async () => { const stored = await AsyncStorage.getItem('campusride:upi'); if (!stored) return Alert.alert('UPI ID missing', 'Add your UPI ID in Profile first.'); const amount = 40; await Linking.openURL(`upi://pay?pa=${encodeURIComponent(stored)}&pn=CampusRide&am=${amount}&cu=INR`); };
  return <Page scroll={false}><ScrollView contentContainerStyle={styles.scroll}><Text style={styles.title}>Trip room</Text><Text style={styles.subtitle}>{connected ? 'Live connection ready' : 'Connecting...'}</Text><CampusMap ref={mapRef} style={styles.map} html={TRIP_MAP_HTML} /><View style={styles.row}><Button compact title="Share live trip" secondary onPress={share} /><Button compact title="Pay via UPI" secondary onPress={pay} /></View><Button title={sosBusy ? 'Sending SOS...' : 'SOS — alert admins'} danger disabled={sosBusy} onPress={sos} /><Text style={styles.h2}>Pickup chat</Text>{messages.map((m, i) => <View key={i} style={styles.card}><Text>{m.text}</Text><Text style={styles.muted}>{new Date(m.at).toLocaleTimeString()}</Text></View>)}<Field label="Message" value={text} onChangeText={setText} /><Button title="Send" onPress={send} /></ScrollView></Page>;
}
