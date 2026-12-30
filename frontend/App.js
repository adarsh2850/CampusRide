import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/native/auth';
import { ThemeProvider, useTheme } from './src/native/themeContext';
import {
  AdminScreen,
  AiAssistantScreen,
  HomeScreen,
  LoginScreen,
  PostRideScreen,
  ProfileScreen,
  RegisterScreen,
  SearchScreen,
  TripRoomScreen,
  TripsScreen,
  VehicleScreen,
  WelcomeScreen,
} from './src/native/screens';
import { colors } from './src/native/theme';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
const Root = createNativeStackNavigator();

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

function MainTabs() {
  const { theme } = useTheme();
  return (
    <Tabs.Navigator screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: theme.accent,
      tabBarInactiveTintColor: theme.muted,
      tabBarStyle: { height: 68, paddingBottom: 8, paddingTop: 6, backgroundColor: theme.surfaceGlass },
      tabBarIcon: ({ color, size }) => {
        const icons = { Home: 'home', Search: 'search', Trips: 'car', AI: 'sparkles', Profile: 'person' };
        return <Ionicons name={icons[route.name]} size={size} color={color} />;
      },
    })}>
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Search" component={SearchScreen} />
      <Tabs.Screen name="Trips" component={TripsScreen} />
      <Tabs.Screen name="AI" component={AiAssistantScreen} options={{ title: 'AI Assistant' }} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

function AppStack() {
  const { user } = useAuth();
  return (
    <Root.Navigator>
      <Root.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
      <Root.Screen name="PostRide" component={PostRideScreen} options={{ title: 'Post a ride' }} />
      <Root.Screen name="Vehicle" component={VehicleScreen} options={{ title: 'Rider verification' }} />
      <Root.Screen name="TripRoom" component={TripRoomScreen} options={{ title: 'Trip room' }} />
      {user?.role === 'admin' && <Root.Screen name="Admin" component={AdminScreen} options={{ title: 'Admin console' }} />}
    </Root.Navigator>
  );
}

function RootNavigator() {
  const { user, initializing } = useAuth();
  if (initializing) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream }}><ActivityIndicator color={colors.green} /></View>;
  }

  return user ? <AppStack /> : <AuthStack />;
}

function StatusBarController() {
  const { theme } = useTheme();
  return (
    <StatusBar
      style={theme.mode === 'dark' ? 'light' : 'dark'}
      backgroundColor={theme.background}
      translucent={false}
    />
  );
}

function ThemedSafeArea({ children }) {
  const { theme } = useTheme();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      {children}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <StatusBarController />
        <ThemedSafeArea>
          <AuthProvider>
            <NavigationContainer>
              <RootNavigator />
            </NavigationContainer>
          </AuthProvider>
        </ThemedSafeArea>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
