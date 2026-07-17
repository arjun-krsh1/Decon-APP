import { NavBar } from '@/components/shared/NavBar';
import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      // Custom frosted-glass tab bar.
      tabBar={(props) => <NavBar {...props} />}
    >
      {/* index just redirects to /shelf on launch — kept out of the tab bar. */}
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="tracker" />
      <Tabs.Screen name="routine" />
      <Tabs.Screen name="shelf" />
      <Tabs.Screen name="skin-ai" />
      <Tabs.Screen name="accounts" />
    </Tabs>
  );
}
