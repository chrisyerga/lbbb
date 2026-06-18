# @lindale/generation-core

Portable TypeScript primitives for AI content generation.

`generation-core` describes content generation work without knowing about any one app, database, or runtime. Apps map their own domain records into the core taxonomy, build a `GenerationPlan`, and hand that plan to provider/runtime adapters.

The package is intentionally pure TypeScript:

- No Convex generated types.
- No React or React Native dependency.
- No provider SDK dependency.
- No persistence or job queue assumptions.

## Core Idea

The generator should not care whether output becomes a pet blog post, a social media post, a t-shirt design, or a narrated bedtime story. It should care about the structured generation context:

- `Entity`: anything that can appear in content or media.
- `Persona`: the authored point of view or creator identity.
- `Style`: reusable direction for text, image, audio, or multimodal output.
- `Brief`: why this content is being generated.
- `OutputSpec`: what artifacts should be produced.
- `GenerationPlan`: frozen prompts, models, and request context for a run.
- `Artifact`: text, image, or audio output from providers.

## Installation

Inside this monorepo:

```ts
import { buildGenerationPlan } from '@lindale/generation-core'
```

For package scripts:

```sh
pnpm --filter @lindale/generation-core typecheck
```

## Basic Usage

```ts
import { buildGenerationPlan, type GenerationRequest } from '@lindale/generation-core'

const request: GenerationRequest = {
  project: {
    id: 'social-demo',
    kind: 'social_account',
    name: 'Sunny Strength',
  },
  brief: {
    title: 'Thursday motivation post',
    prompt: 'Write a short post about staying consistent when the weather is bad.',
    catalyst: {
      kind: 'schedule',
      description: 'Weekly Thursday social post',
    },
    audience: 'Busy adults trying to build a sustainable fitness habit.',
  },
  entities: [
    {
      id: 'coach-rio',
      kind: 'person',
      name: 'Coach Rio',
      description: 'Encouraging fitness coach with practical, low-pressure advice.',
      visualDescription: 'Warm smile, green windbreaker, city park background.',
    },
  ],
  persona: {
    id: 'coach-rio-persona',
    name: 'Coach Rio',
    kind: 'explicit_creator',
    artificial: true,
    promptFragments: [
      'Sound practical, warm, and grounded.',
      'Avoid hype and shame.',
      'Prefer one concrete action over generic motivation.',
    ],
  },
  styles: [
    {
      id: 'short-social-caption',
      name: 'Short Social Caption',
      kind: 'text',
      promptFragment: 'Keep it under 120 words with one clear takeaway.',
    },
  ],
  output: {
    kind: 'social_post',
    text: {
      format: 'markdown',
      wordTarget: 100,
    },
  },
}

const plan = buildGenerationPlan(request, {
  models: {
    text: {
      provider: 'openai',
      model: 'gpt-5.4-mini',
    },
  },
})

console.log(plan.prompts.system)
console.log(plan.prompts.user)
```

## Bedtime Story Recipe

The package includes a recipe that creates a `GenerationRequest` for the mobile bedtime story proof app.

```ts
import { buildGenerationPlan, createBedtimeStoryRequest } from '@lindale/generation-core'

const request = createBedtimeStoryRequest({
  title: 'The Moonwell Under the Blanket Fort',
  premise:
    'Mira and Button discover a tiny moonwell inside a blanket fort. Each ripple shows a kind thing someone did that day.',
  childAudience: 'Ages 4 to 8, bedtime read-aloud.',
  characters: [
    {
      id: 'mira',
      kind: 'person',
      name: 'Mira',
      description: 'A thoughtful kid who notices small sounds and hidden patterns.',
      visualDescription: 'Curly hair, star pajamas, yellow rain boots worn indoors.',
    },
    {
      id: 'button',
      kind: 'fictional_character',
      name: 'Button',
      description: 'A pocket-sized moon moth who speaks in tiny lantern flashes.',
      visualDescription: 'Soft silver wings, round black eyes, a warm glow under each wing.',
    },
  ],
  narrator: {
    id: 'auntie-moon',
    name: 'Auntie Moon',
    kind: 'narrator',
    artificial: true,
    pointOfView: 'Tell the story like a beloved aunt whispering beside the window.',
  },
  styles: [
    {
      id: 'storybook-gouache',
      name: 'Storybook Gouache',
      kind: 'image',
      promptFragment: 'Muted gouache textures, rounded shapes, moonlit blues, cream highlights.',
    },
    {
      id: 'velvet-readaloud',
      name: 'Velvet Readaloud',
      kind: 'audio',
      providerProfile: {
        provider: 'elevenlabs',
        externalId: 'voice-id',
      },
    },
  ],
  includeImages: true,
  includeAudio: true,
})

const plan = buildGenerationPlan(request, {
  models: {
    text: { provider: 'openai', model: 'gpt-5.4-mini' },
    image: { provider: 'openai', model: 'gpt-image-2' },
    audio: { provider: 'elevenlabs', model: 'eleven_multilingual_v2' },
  },
})
```

## Provider Adapter Example

Provider execution lives outside the core package. Adapters receive a `GenerationPlan` and return typed artifacts.

```ts
import type { TextGenerationProvider } from '@lindale/generation-core'

export const openAiTextProvider: TextGenerationProvider = {
  provider: 'openai',
  generateText: async (plan) => {
    const prompt = `${plan.prompts.system}\n\n${plan.prompts.user}`

    // Call the provider SDK or fetch API here.
    const body = await callYourTextModel(prompt, plan.models.text)

    return {
      artifact: {
        kind: 'text',
        title: body.title,
        body: body.markdown,
        excerpt: body.excerpt,
        tags: body.tags,
      },
      usage: body.usage,
      providerRequestId: body.requestId,
    }
  },
}
```

## App Adapter Example

App adapters are responsible for translating product-specific data into core records.

In LBBB, `packages/generation-lbbb` maps:

- `pets` and `castMembers` to `Entity`.
- `narrators` to `Persona`.
- `artStyles` and narrator voice profiles to `Style`.
- `petMemories` to `Brief`.

That package does not import Convex generated types. It accepts structural records so Convex functions, tests, scripts, and future services can reuse the same mapping.

```ts
import { buildGenerationPlan } from '@lindale/generation-core'
import { buildPetBlogGenerationRequest } from '@lindale/generation-lbbb'

const request = buildPetBlogGenerationRequest({
  pet,
  castMembers,
  memory,
  narrator,
  narratorTraits,
  artStyle,
})

const plan = buildGenerationPlan(request, {
  models: {
    text: { provider: 'openai', model: narrator.textModel ?? 'gpt-5.4-mini' },
    image: { provider: 'openai', model: narrator.imageModel ?? 'gpt-image-2' },
  },
})
```

## Convex Integration Pattern

Keep Convex authoritative for app state:

1. Public mutation authenticates and authorizes the user.
2. App adapter maps database records into a `GenerationRequest`.
3. Core builds a `GenerationPlan`.
4. Convex stores the plan snapshot on the job.
5. Actions or HTTP actions call provider adapters.
6. Internal mutations persist artifacts, costs, events, and final status.

The core package should not insert documents, schedule jobs, check quotas, or decide publishing behavior.

## Design Rules

- Use generic string IDs in core types.
- Put app-specific IDs, table names, and source metadata in `metadata`.
- Prefer flat `Entity`, `Persona`, and `Style` records over specialized subtypes.
- Keep provider credentials and runtime clients outside this package.
- Store `GenerationPlan` snapshots when reproducibility matters.

## More Detail

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for package boundaries, data flow, and extension guidance.
