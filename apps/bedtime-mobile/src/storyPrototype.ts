import { buildGenerationPlan, createBedtimeStoryRequest } from '@lindale/generation-core'
import type { Entity, GenerationPlan, Persona, Style } from '@lindale/generation-core'

const characters: Array<Entity> = [
  {
    id: 'mira',
    kind: 'person',
    name: 'Mira',
    description: 'A thoughtful kid who notices small sounds and hidden patterns.',
    visualDescription: 'Curly hair, star pajamas, yellow rain boots worn indoors.',
    traits: ['curious', 'gentle', 'observant'],
  },
  {
    id: 'button',
    kind: 'fictional_character',
    name: 'Button',
    description: 'A pocket-sized moon moth who speaks in tiny lantern flashes.',
    visualDescription: 'Soft silver wings, round black eyes, a warm glow under each wing.',
    traits: ['loyal', 'funny', 'sleepy'],
  },
]

const narrator: Persona = {
  id: 'auntie-moon',
  slug: 'auntie-moon',
  name: 'Auntie Moon',
  kind: 'narrator',
  artificial: true,
  tagline: 'Warm, patient, and just mysterious enough.',
  pointOfView: 'Tell the story like a beloved aunt whispering from a rocking chair beside the window.',
  promptFragments: [
    'Use lyrical but plain language.',
    'Keep suspense cozy, never scary.',
    'Let the final paragraph slow down like a deep breath.',
  ],
  speechStyleId: 'elevenlabs-auntie-moon-placeholder',
}

const styles: Array<Style> = [
  {
    id: 'sleepy-lantern-prose',
    slug: 'sleepy-lantern-prose',
    name: 'Sleepy Lantern Prose',
    kind: 'text',
    promptFragment: 'Soft sensory detail, short paragraphs, repeated comforting phrases.',
  },
  {
    id: 'storybook-gouache',
    slug: 'storybook-gouache',
    name: 'Storybook Gouache',
    kind: 'image',
    promptFragment: 'Muted gouache textures, rounded shapes, moonlit blues, cream highlights.',
  },
  {
    id: 'velvet-readaloud',
    slug: 'velvet-readaloud',
    name: 'Velvet Readaloud',
    kind: 'audio',
    providerProfile: {
      provider: 'elevenlabs',
      externalId: 'elevenlabs-auntie-moon-placeholder',
      settings: {
        stability: 0.7,
        similarityBoost: 0.8,
      },
    },
  },
]

export function buildPrototypeStoryPlan(): GenerationPlan {
  const request = createBedtimeStoryRequest({
    title: 'The Moonwell Under the Blanket Fort',
    premise:
      'Mira and Button discover a tiny moonwell inside a blanket fort. Each ripple shows a kind thing someone did that day, and they choose one ripple to turn into a dream.',
    childAudience: 'Ages 4 to 8, bedtime read-aloud.',
    characters,
    narrator,
    styles,
    wordTarget: 700,
    includeImages: true,
    includeAudio: true,
  })

  return buildGenerationPlan(request, {
    models: {
      text: {
        provider: 'openai',
        model: 'gpt-5.4-mini',
      },
      image: {
        provider: 'openai',
        model: 'gpt-image-2',
      },
      audio: {
        provider: 'elevenlabs',
        model: 'eleven_multilingual_v2',
      },
    },
  })
}

export const prototypeStoryExcerpt = [
  'Mira tucked the last quilt over two chair backs and crawled inside the soft blue cave.',
  'Button blinked once, twice, then lit the blanket ceiling with a moon-small glow.',
  '"Listen," whispered Auntie Moon. "A kind thing is making ripples somewhere."',
].join('\n\n')
