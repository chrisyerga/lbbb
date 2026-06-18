import type { ConfigContext, ExpoConfig } from 'expo/config'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Moonwell Stories',
  slug: 'moonwell-stories',
  scheme: 'moonwell',
  version: '0.0.1',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  extra: {
    convexUrl: process.env.EXPO_PUBLIC_CONVEX_URL,
  },
})
