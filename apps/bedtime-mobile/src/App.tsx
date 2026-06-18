import { StatusBar } from 'expo-status-bar'
import { useMemo } from 'react'
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native'

import { buildPrototypeStoryPlan, prototypeStoryExcerpt } from './storyPrototype'

function MetricPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricPill}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  )
}

function Panel({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.panelTitle}>{title}</Text>
      {children}
    </View>
  )
}

export default function App() {
  const plan = useMemo(() => buildPrototypeStoryPlan(), [])
  const request = plan.request
  const entityNames = request.entities.map((entity) => entity.name).join(', ')
  const imagePromptCount = plan.prompts.image?.length ?? 0
  const audioStyle = request.styles?.find((style) => style.kind === 'audio')

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.moon} />
          <Text style={styles.kicker}>Moonwell Stories</Text>
          <Text style={styles.title}>A mobile proof app for the generic generation core.</Text>
          <Text style={styles.subtitle}>
            This screen is fed by `@lindale/generation-core`: characters, narrator, styles, story brief, image
            prompts, and future ElevenLabs narration all come from the shared contract.
          </Text>
        </View>

        <View style={styles.metrics}>
          <MetricPill label="Output" value={request.output.kind} />
          <MetricPill label="Characters" value={String(request.entities.length)} />
          <MetricPill label="Image prompts" value={String(imagePromptCount)} />
        </View>

        <Panel eyebrow="Create" title={request.brief.title ?? 'Untitled story'}>
          <Text style={styles.bodyText}>{request.brief.prompt}</Text>
          <View style={styles.divider} />
          <Text style={styles.caption}>Cast: {entityNames}</Text>
          <Text style={styles.caption}>Narrator: {request.persona?.name ?? 'Implicit voice'}</Text>
          <Text style={styles.caption}>Audience: {request.brief.audience}</Text>
        </Panel>

        <Panel eyebrow="Generate" title="Convex-backed job stages">
          <View style={styles.stepRow}>
            <Text style={styles.stepNumber}>1</Text>
            <Text style={styles.stepText}>Plan story text from the core request.</Text>
          </View>
          <View style={styles.stepRow}>
            <Text style={styles.stepNumber}>2</Text>
            <Text style={styles.stepText}>Create a cover image from the image style adapter.</Text>
          </View>
          <View style={styles.stepRow}>
            <Text style={styles.stepNumber}>3</Text>
            <Text style={styles.stepText}>Narrate with {audioStyle?.providerProfile?.provider ?? 'audio provider'}.</Text>
          </View>
        </Panel>

        <Panel eyebrow="Read" title="Prototype story excerpt">
          <Text style={styles.storyText}>{prototypeStoryExcerpt}</Text>
        </Panel>

        <Panel eyebrow="Debug" title="Generated user prompt">
          <Text style={styles.promptText}>{plan.prompts.user}</Text>
        </Panel>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5eedf',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  hero: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 34,
    backgroundColor: '#25334f',
    padding: 26,
    minHeight: 260,
    justifyContent: 'flex-end',
    shadowColor: '#17213a',
    shadowOpacity: 0.24,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 18 },
  },
  moon: {
    position: 'absolute',
    top: -34,
    right: -18,
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: '#ffe8a8',
    borderWidth: 10,
    borderColor: '#fff7d7',
  },
  kicker: {
    color: '#fedc91',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  title: {
    color: '#fff8e7',
    fontFamily: 'Georgia',
    fontSize: 34,
    lineHeight: 39,
    fontWeight: '700',
    maxWidth: 310,
  },
  subtitle: {
    color: '#d9e2ff',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 14,
  },
  metrics: {
    flexDirection: 'row',
    gap: 10,
  },
  metricPill: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d9c9a5',
    backgroundColor: '#fff9eb',
    padding: 14,
  },
  metricLabel: {
    color: '#897650',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  metricValue: {
    color: '#2d2619',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 5,
  },
  panel: {
    borderRadius: 28,
    backgroundColor: '#fffaf0',
    borderWidth: 1,
    borderColor: '#ddcda9',
    padding: 20,
  },
  eyebrow: {
    color: '#b06a42',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  panelTitle: {
    color: '#2c281e',
    fontFamily: 'Georgia',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    marginTop: 6,
    marginBottom: 12,
  },
  bodyText: {
    color: '#443d2f',
    fontSize: 16,
    lineHeight: 24,
  },
  divider: {
    height: 1,
    backgroundColor: '#e8dcc2',
    marginVertical: 14,
  },
  caption: {
    color: '#655943',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
  },
  stepRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    marginTop: 10,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#fedc91',
    color: '#493515',
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: '900',
  },
  stepText: {
    flex: 1,
    color: '#3b3528',
    fontSize: 15,
    lineHeight: 22,
  },
  storyText: {
    color: '#322c23',
    fontFamily: 'Georgia',
    fontSize: 19,
    lineHeight: 29,
  },
  promptText: {
    color: '#41382a',
    fontFamily: 'Courier',
    fontSize: 12,
    lineHeight: 18,
  },
})
