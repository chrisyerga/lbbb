import type { Brief, Entity, GenerationRequest, Persona, Style } from '@lindale/generation-core'

type LbbbId = string

export type LbbbPetRecord = {
  _id: LbbbId
  name: string
  species?: string
  breed?: string
  bio?: string
  traits?: Array<string>
  avatarAssetId?: LbbbId
}

export type LbbbCastMemberRecord = {
  _id: LbbbId
  linkedPetId?: LbbbId
  name: string
  aliases: Array<string>
  kind: 'pet' | 'person' | 'animal'
  relKind?: 'family' | 'friend' | 'pal' | 'neighbor' | 'nemesis'
  relationship?: string
  species?: string
  breed?: string
  visualDescription: string
  referenceAssetIds: Array<LbbbId>
}

export type LbbbPetMemoryRecord = {
  _id: LbbbId
  petId: LbbbId
  occurredOn: string
  description: string
  sourceAssetIds: Array<LbbbId>
}

export type LbbbNarratorTraitRecord = {
  _id: LbbbId
  slug: string
  label: string
  category: 'personality' | 'tone' | 'register' | 'cultural' | 'pacing'
  promptFragment: string
}

export type LbbbNarratorRecord = {
  _id: LbbbId
  slug: string
  name: string
  tagline: string
  description?: string
  exampleExcerpt?: string
  specializationPrompt: string
  systemPromptAddon?: string
  defaultMoodHints?: Array<string>
  wordTarget: number
  textModel?: string
  defaultArtStyleId: LbbbId
  imageModel?: string
  imagePromptSuffix?: string
  speechProfile?: {
    provider: 'elevenlabs'
    voiceId: string
    settings?: Record<string, unknown>
  }
}

export type LbbbArtStyleRecord = {
  _id: LbbbId
  slug: string
  name: string
  description: string
  imagePromptSuffix: string
}

export function petToEntity(pet: LbbbPetRecord): Entity {
  return {
    id: pet._id,
    kind: 'pet',
    name: pet.name,
    description: pet.bio,
    relationship: 'blog subject',
    traits: pet.traits,
    visualDescription: [pet.species, pet.breed].filter(Boolean).join(', ') || undefined,
    referenceAssets: pet.avatarAssetId
      ? [
          {
            id: pet.avatarAssetId,
            role: 'avatar',
          },
        ]
      : undefined,
    metadata: {
      sourceTable: 'pets',
      species: pet.species,
      breed: pet.breed,
    },
  }
}

export function castMemberToEntity(member: LbbbCastMemberRecord): Entity {
  return {
    id: member._id,
    kind: member.kind,
    name: member.name,
    aliases: member.aliases,
    description: [member.relationship, member.species, member.breed].filter(Boolean).join('; ') || undefined,
    relationship: member.relKind ?? member.relationship,
    visualDescription: member.visualDescription,
    referenceAssets: member.referenceAssetIds.map((assetId) => ({
      id: assetId,
      role: 'reference',
    })),
    metadata: {
      sourceTable: 'castMembers',
      linkedPetId: member.linkedPetId,
    },
  }
}

export function narratorToPersona(narrator: LbbbNarratorRecord, traits: Array<LbbbNarratorTraitRecord> = []): Persona {
  const promptFragments = [
    ...traits.map((trait) => trait.promptFragment.trim()).filter(Boolean),
    narrator.specializationPrompt.trim(),
    narrator.systemPromptAddon?.trim(),
  ].filter((fragment): fragment is string => Boolean(fragment))

  return {
    id: narrator._id,
    slug: narrator.slug,
    name: narrator.name,
    kind: 'narrator',
    artificial: true,
    tagline: narrator.tagline,
    description: narrator.description ?? narrator.exampleExcerpt,
    promptFragments,
    modelPreferences: {
      text: narrator.textModel,
      image: narrator.imageModel,
    },
    speechStyleId: narrator.speechProfile?.voiceId,
    metadata: {
      sourceTable: 'narrators',
      wordTarget: narrator.wordTarget,
      defaultArtStyleId: narrator.defaultArtStyleId,
      defaultMoodHints: narrator.defaultMoodHints,
    },
  }
}

export function artStyleToStyle(artStyle: LbbbArtStyleRecord): Style {
  return {
    id: artStyle._id,
    slug: artStyle.slug,
    name: artStyle.name,
    kind: 'image',
    description: artStyle.description,
    promptFragment: artStyle.imagePromptSuffix,
    metadata: {
      sourceTable: 'artStyles',
    },
  }
}

export function narratorVoiceToStyle(narrator: LbbbNarratorRecord): Style | undefined {
  if (!narrator.speechProfile) return undefined

  return {
    id: narrator.speechProfile.voiceId,
    name: `${narrator.name} voice`,
    kind: 'audio',
    description: narrator.tagline,
    providerProfile: {
      provider: narrator.speechProfile.provider,
      externalId: narrator.speechProfile.voiceId,
      settings: narrator.speechProfile.settings,
    },
    metadata: {
      sourceTable: 'narrators',
      narratorId: narrator._id,
    },
  }
}

export function memoryToBrief(memory: LbbbPetMemoryRecord, pet: LbbbPetRecord): Brief {
  return {
    id: memory._id,
    title: `${pet.name} memory`,
    prompt: memory.description,
    catalyst: {
      kind: 'memory',
      description: memory.description,
      occurredAt: memory.occurredOn,
    },
    audience: 'Public pet blog readers.',
    variables: {
      petName: pet.name,
      memoryDescription: memory.description,
    },
    metadata: {
      sourceTable: 'petMemories',
      petId: memory.petId,
      sourceAssetIds: memory.sourceAssetIds,
    },
  }
}

export function buildPetBlogGenerationRequest(args: {
  pet: LbbbPetRecord
  castMembers?: Array<LbbbCastMemberRecord>
  memory: LbbbPetMemoryRecord
  narrator: LbbbNarratorRecord
  narratorTraits?: Array<LbbbNarratorTraitRecord>
  artStyle: LbbbArtStyleRecord
}): GenerationRequest {
  const voiceStyle = narratorVoiceToStyle(args.narrator)

  return {
    project: {
      id: args.pet._id,
      kind: 'blog',
      name: `${args.pet.name}'s blog`,
      description: args.pet.bio,
      metadata: {
        sourceTable: 'pets',
      },
    },
    brief: memoryToBrief(args.memory, args.pet),
    entities: [petToEntity(args.pet), ...(args.castMembers ?? []).map(castMemberToEntity)],
    persona: narratorToPersona(args.narrator, args.narratorTraits),
    styles: [artStyleToStyle(args.artStyle), voiceStyle].filter((style): style is Style => style !== undefined),
    output: {
      kind: 'blog_post',
      text: {
        format: 'markdown',
        wordTarget: args.narrator.wordTarget,
        schemaHint: 'Return title, excerpt, bodyMarkdown, tags, and imagePrompt.',
      },
      image: {
        count: 4,
        aspectRatio: '1:1',
        noText: true,
      },
    },
  }
}
