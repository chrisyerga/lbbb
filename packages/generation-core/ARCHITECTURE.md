# Generation Core Architecture

`@lindale/generation-core` is the center of the AI content generation model. It defines a small set of portable primitives and helpers that can be used by multiple apps without coupling those apps to each other or to Convex.

The first consumers are:

- LBBB, through `@lindale/generation-lbbb`.
- `apps/bedtime-mobile`, an Expo React Native proof app.

## Goals

- Keep generation concepts reusable across pet blogs, social personas, t-shirt art, bedtime stories, and future apps.
- Keep iteration fast by staying in the monorepo.
- Avoid prematurely turning generation into a network service.
- Keep Convex integration thin and explicit.
- Make provider execution swappable by using typed provider interfaces.

## Non-Goals

- This package does not store data.
- This package does not call OpenAI, ElevenLabs, or any provider directly.
- This package does not know Convex table names or generated Convex IDs.
- This package does not own app publishing workflows.
- This package does not decide authorization, quotas, moderation, or billing policy.

## System Boundary

```txt
App Domain
    |
    v
App Adapter
    |
    v
Generation Core
    |
    v
Generation Plan
    |
    v
Runtime Adapter
    |------------------> Provider Adapters
    |
    `------------------> App Storage
```

The core receives plain TypeScript data and returns plain TypeScript data. Everything else belongs to the consuming app or runtime adapter.

## Data Flow

1. The app loads its own domain records.
2. The app adapter maps those records into `GenerationRequest`.
3. `buildGenerationPlan()` creates prompts and model selections.
4. The runtime stores the plan snapshot if the job must be reproducible.
5. Provider adapters use the plan to generate artifacts.
6. The runtime persists artifacts back into app-specific tables.

```txt
App      -> Adapter  : Domain records
Adapter  -> Core     : GenerationRequest
Core     -> Runtime  : GenerationPlan
Runtime  -> Provider : Prompt and model specs
Provider -> Runtime  : Artifact and usage
Runtime  -> App      : Persisted app artifact
```

## Taxonomy

The core intentionally uses a flat taxonomy. Specialized app concepts should usually map into one of these records instead of creating new core-level types.

### Entity

An `Entity` is anything that can appear in generated content or media.

Examples:

- Pet in LBBB.
- Family member in a bedtime story.
- Synthetic fitness coach in a social app.
- Product mascot in a t-shirt art app.
- Trending topic location or object.

Important fields:

- `kind`: broad category such as `person`, `pet`, `fictional_character`, or `object`.
- `name`: label used in prompts.
- `description`: semantic context.
- `visualDescription`: image-generation context.
- `referenceAssets`: optional image or media references.
- `metadata`: app-specific source details.

### Persona

A `Persona` is the authored point of view, narrator, or creator identity.

Examples:

- LBBB narrator.
- AI social account.
- Bedtime storyteller.
- T-shirt art curator.
- An implicit writing voice used when posting as a real person.

`Persona` is not necessarily a character in the content. If the persona also appears in the scene, represent it as both a `Persona` and an `Entity`.

### Style

A `Style` is reusable creative direction. It can target text, image, audio, or multiple modalities.

Examples:

- Writing tone.
- Art style prompt suffix.
- ElevenLabs voice profile.
- Brand color and composition guidance.
- Child-safe pacing.

Use `providerProfile` for provider-specific details such as an ElevenLabs voice ID.

### Brief

A `Brief` explains why generation is happening.

Examples:

- A pet memory.
- A trending headline.
- A birthday party.
- A weekly social post topic.
- A bedtime story episode premise.

`Brief.catalyst` captures the kind of trigger without forcing the app to model every trigger type the same way.

### Project

A `Project` is an optional continuity container.

Examples:

- Pet blog.
- Social account.
- Bedtime story series.
- Commerce collection.

Use `Project` when continuity matters. Skip it for one-off generation.

### OutputSpec

`OutputSpec` says what should be generated.

Examples:

- Text-only social post.
- Story plus cover image.
- T-shirt image set.
- Multimodal bedtime story with audio.

### GenerationPlan

A `GenerationPlan` is the frozen instruction set for a run. It contains:

- Original request.
- System and user prompts.
- Optional metadata, image, and audio prompts.
- Model specs by modality.

Apps should store this plan when reproducibility, auditing, or debugging matters.

### Artifact

An `Artifact` is provider output:

- `TextArtifact`
- `ImageArtifact`
- `AudioArtifact`

Artifacts are not app records. A bedtime app might turn a `TextArtifact` into a story chapter, while LBBB turns one into a generated post draft.

## Package Layers

```txt
src/
  types.ts                  # portable data model
  prompts.ts                # pure prompt construction helpers
  providers.ts              # provider adapter contracts
  recipes/
    bedtimeStory.ts         # example app-level request recipe
  index.ts                  # public exports
```

### `types.ts`

Defines the stable core vocabulary. Keep this file free of app-specific tables, provider SDK response types, and runtime-specific fields.

### `prompts.ts`

Builds default prompt blocks from the taxonomy:

- `buildEntityBlock`
- `buildPersonaBlock`
- `buildStyleBlock`
- `buildDefaultSystemPrompt`
- `buildDefaultUserPrompt`
- `buildImagePrompts`
- `buildGenerationPlan`

These functions are intentionally basic. Apps can pass custom prompts into `buildGenerationPlan()` when they need specialized behavior.

### `providers.ts`

Defines execution contracts:

- `TextGenerationProvider`
- `ImageGenerationProvider`
- `AudioGenerationProvider`
- `GenerationProviders`

Provider adapters belong outside core because they need credentials, SDKs, runtime APIs, and error handling policies.

### `recipes/`

Recipes are convenience functions for common request shapes. They must still return generic core types.

The bedtime story recipe is included because it pressure-tests non-LBBB concepts:

- Child-safe brief.
- Fictional characters.
- Narrator persona.
- Image style.
- Future audio narration.

## App Adapter Pattern

An app adapter converts app records to core records.

For example, `@lindale/generation-lbbb` maps:

```txt
pets              -> Entity
castMembers       -> Entity
narrators         -> Persona
narratorTraits    -> Persona.promptFragments
artStyles         -> Style
speechProfile     -> Style with providerProfile
petMemories       -> Brief
```

Adapter rules:

- Accept structural records.
- Avoid importing generated Convex types.
- Preserve app-specific details in `metadata`.
- Do not call providers.
- Do not persist data.
- Do not enforce authorization.

## Convex Runtime Pattern

Convex remains the app runtime for LBBB and likely early prototypes.

Recommended flow:

```txt
Public Mutation
    |
    v
Auth and Quota
    |
    v
Load App Records
    |
    v
App Adapter
    |
    v
buildGenerationPlan
    |
    v
Store Job Snapshot
    |
    v
Action or HTTP Action
    |
    v
Provider Adapter
    |
    v
Internal State Mutations
    |
    v
App Artifact
```

Convex owns:

- Auth and authorization.
- Quotas and entitlements.
- Durable job state.
- Stream state.
- Events and costs.
- Asset storage.
- App-specific artifacts.

Core owns:

- Portable taxonomy.
- Prompt construction.
- Model selection shape.
- Provider interfaces.

## Provider Adapter Pattern

Provider adapters should be thin wrappers around a provider SDK or HTTP API.

Text provider responsibilities:

- Combine `plan.prompts.system` and `plan.prompts.user`.
- Call the text model.
- Parse the provider response.
- Return a `TextArtifact`.
- Include usage and request IDs when available.

Image provider responsibilities:

- Accept one image prompt from `plan.prompts.image`.
- Call the image provider.
- Return an `ImageArtifact` with an output asset reference or metadata.

Audio provider responsibilities:

- Accept final narration text.
- Resolve voice settings from `Style.providerProfile` or app config.
- Call ElevenLabs or another provider.
- Return an `AudioArtifact`.

## Snapshotting

Store `GenerationPlan` snapshots at job creation time when:

- A user may review or regenerate later.
- Prompt catalog data can change.
- Provider models can change.
- Costs and moderation need auditing.
- A failure needs debugging.

Do not store only foreign keys to mutable app records if reproducibility matters.

## Extension Guidance

### Adding a New App

1. Define the app's domain records.
2. Write an adapter that returns `GenerationRequest`.
3. Start with `buildGenerationPlan()`.
4. Add custom prompts only after the default blocks prove insufficient.
5. Store plan snapshots in the app runtime.
6. Persist provider artifacts into app-specific tables.

### Adding a New Output Kind

Add a `GenerationOutputKind` only when the new output changes planning behavior, not just because an app has a new product name.

Good candidates:

- `shirt_art`
- `audio_narration`
- `image_set`

Poor candidates:

- `dog_blog_post`
- `facebook_caption_for_sister`
- `mira_story_episode`

Those belong in app metadata or `Project`.

### Adding a New Entity Kind

Prefer existing broad kinds first. Add a new `EntityKind` only when prompt construction or UI selection needs to distinguish it across apps.

### Adding Provider-Specific Fields

Prefer `Style.providerProfile`, `ModelSpec.parameters`, or artifact `metadata` over adding provider-specific fields to core records.

## What Should Move Here Next

Good future extraction candidates from LBBB:

- Provider-neutral pricing types.
- Text result parsing contracts.
- Shared prompt evaluation helpers.
- More recipes once two apps repeat the same shape.

Keep in app/runtime packages:

- Convex functions.
- Job tables.
- Auth.
- Quotas.
- Moderation.
- Provider credentials.
- App-specific artifact schemas.
