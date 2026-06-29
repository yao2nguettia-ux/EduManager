// src/navigation/index.tsx
import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import { View, ActivityIndicator } from 'react-native'
import { useAuthStore } from '@/stores/authStore'
import { Colors } from '@/utils/theme'

// Auth screens
import { LoginScreen }     from '@/screens/auth/LoginScreen'
import { RegisterScreen }  from '@/screens/auth/RegisterScreen'
import { VerifyOtpScreen } from '@/screens/auth/VerifyOtpScreen'

// IEPP screens
import { DashboardIEPPScreen } from '@/screens/iepp/DashboardIEPPScreen'
import { EcolesScreen }        from '@/screens/iepp/EcolesScreen'
import { EcoleDetailScreen }   from '@/screens/iepp/EcoleDetailScreen'

// Directeur screens
import { DashboardDirecteurScreen } from '@/screens/directeur/DashboardDirecteurScreen'
import { ClassesScreen }            from '@/screens/directeur/ClassesScreen'
import { CantineScreen }            from '@/screens/directeur/CantineScreen'
import { KitsScreen }               from '@/screens/directeur/KitsScreen'

// Enseignant screens
import { DashboardEnseignantScreen } from '@/screens/enseignant/DashboardEnseignantScreen'
import { AppelScreen }               from '@/screens/enseignant/AppelScreen'
import { NotesScreen }               from '@/screens/enseignant/NotesScreen'
import { CompositionsScreen }        from '@/screens/enseignant/CompositionsScreen'

// Shared screens
import { MessagesScreen }   from '@/screens/shared/MessagesScreen'
import { RapportsScreen }   from '@/screens/shared/RapportsScreen'
import { ElevesScreen }     from '@/screens/shared/ElevesScreen'
import { EleveFicheScreen } from '@/screens/shared/EleveFicheScreen'
import { ProfilScreen }     from '@/screens/shared/ProfilScreen'

const Stack = createNativeStackNavigator()
const Tab   = createBottomTabNavigator()

const TAB_ICON_MAP: Record<string, { focused: string; unfocused: string }> = {
  Dashboard:  { focused: 'grid',          unfocused: 'grid-outline' },
  Ecoles:     { focused: 'school',         unfocused: 'school-outline' },
  Classes:    { focused: 'book',           unfocused: 'book-outline' },
  Appel:      { focused: 'clipboard',      unfocused: 'clipboard-outline' },
  Notes:      { focused: 'pencil',         unfocused: 'pencil-outline' },
  Messages:   { focused: 'chatbubble',     unfocused: 'chatbubble-outline' },
  Profil:     { focused: 'person',         unfocused: 'person-outline' },
  Cantine:    { focused: 'restaurant',     unfocused: 'restaurant-outline' },
  Rapports:   { focused: 'bar-chart',      unfocused: 'bar-chart-outline' },
}

// ── Tabs IEPP ─────────────────────────────────────────────────────────
function IeppTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="Dashboard" component={DashboardIEPPScreen}   options={{ title: 'Tableau de bord' }} />
      <Tab.Screen name="Ecoles"    component={EcolesScreen}           options={{ title: 'Écoles' }} />
      <Tab.Screen name="Rapports"  component={RapportsScreen}         options={{ title: 'Rapports' }} />
      <Tab.Screen name="Messages"  component={MessagesScreen}         options={{ title: 'Messages' }} />
      <Tab.Screen name="Profil"    component={ProfilScreen}           options={{ title: 'Profil' }} />
    </Tab.Navigator>
  )
}

// ── Tabs Directeur ────────────────────────────────────────────────────
function DirecteurTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="Dashboard" component={DashboardDirecteurScreen} options={{ title: 'Mon école' }} />
      <Tab.Screen name="Classes"   component={ClassesScreen}             options={{ title: 'Classes' }} />
      <Tab.Screen name="Cantine"   component={CantineScreen}             options={{ title: 'Cantine' }} />
      <Tab.Screen name="Messages"  component={MessagesScreen}            options={{ title: 'Messages' }} />
      <Tab.Screen name="Profil"    component={ProfilScreen}              options={{ title: 'Profil' }} />
    </Tab.Navigator>
  )
}

// ── Tabs Enseignant ───────────────────────────────────────────────────
function EnseignantTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="Dashboard" component={DashboardEnseignantScreen} options={{ title: 'Accueil' }} />
      <Tab.Screen name="Appel"     component={AppelScreen}               options={{ title: 'Appel' }} />
      <Tab.Screen name="Notes"     component={CompositionsScreen}        options={{ title: 'Notes' }} />
      <Tab.Screen name="Messages"  component={MessagesScreen}            options={{ title: 'Messages' }} />
      <Tab.Screen name="Profil"    component={ProfilScreen}              options={{ title: 'Profil' }} />
    </Tab.Navigator>
  )
}

// ── Options communes des tabs ─────────────────────────────────────────
function tabScreenOptions({ route }: any) {
  return {
    headerShown: false,
    tabBarActiveTintColor:   Colors.primary[700],
    tabBarInactiveTintColor: Colors.gray[400],
    tabBarStyle: {
      backgroundColor: Colors.surface,
      borderTopColor:  Colors.border,
      height: 60,
      paddingBottom: 8,
    },
    tabBarLabelStyle: { fontSize: 10, fontWeight: '500' as const },
    tabBarIcon: ({ focused, color, size }: any) => {
      const icons = TAB_ICON_MAP[route.name]
      const name  = (focused ? icons?.focused : icons?.unfocused) ?? 'ellipse-outline'
      return <Ionicons name={name as any} size={size} color={color} />
    },
  }
}

// ── Root Navigator ────────────────────────────────────────────────────
export function RootNavigator() {
  const { isAuthenticated, user, isHydrated } = useAuthStore()

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary[900] }}>
        <ActivityIndicator size="large" color={Colors.surface} />
      </View>
    )
  }

  const getInitialRoute = () => {
    if (!isAuthenticated || !user) return 'Auth'
    if (user.role === 'iepp'      || user.role === 'admin') return 'IeppTabs'
    if (user.role === 'directeur')                          return 'DirecteurTabs'
    if (user.role === 'enseignant')                         return 'EnseignantTabs'
    return 'Auth'
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={getInitialRoute()}
        screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>

        {/* Auth */}
        <Stack.Screen name="Auth"       component={LoginScreen} />
        <Stack.Screen name="Register"   component={RegisterScreen} />
        <Stack.Screen name="VerifyOtp"  component={VerifyOtpScreen} />

        {/* Tab groups */}
        <Stack.Screen name="IeppTabs"       component={IeppTabs}       options={{ animation: 'fade' }} />
        <Stack.Screen name="DirecteurTabs"  component={DirecteurTabs}  options={{ animation: 'fade' }} />
        <Stack.Screen name="EnseignantTabs" component={EnseignantTabs} options={{ animation: 'fade' }} />

        {/* Screens accessibles depuis les tabs */}
        <Stack.Screen name="EcoleDetail" component={EcoleDetailScreen} />
        <Stack.Screen name="Eleves"      component={ElevesScreen} />
        <Stack.Screen name="EleveFiche"  component={EleveFicheScreen} />
        <Stack.Screen name="SaisieNotes" component={NotesScreen} />
        <Stack.Screen name="Kits"        component={KitsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
