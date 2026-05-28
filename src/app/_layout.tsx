import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Slot } from 'expo-router';
import { useColorScheme } from 'react-native';

import { AppFrame, MobileAppProvider } from '@/mobile/education-app';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <MobileAppProvider>
        <AppFrame>
          <Slot />
        </AppFrame>
      </MobileAppProvider>
    </ThemeProvider>
  );
}
