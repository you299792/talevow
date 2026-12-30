import type { Universe } from '../types/studio'

const m = (id: string, type: 'character' | 'location' | 'rule', label: string) =>
  `<span data-canon-mention="true" data-entity-id="${id}" data-entity-type="${type}">${label}</span>`

export const SEED_UNIVERSE: Universe = {
  id: 'uni-ashen-crown',
  title: 'The Ashen Crown',
  genre: 'Dark Fantasy',
  entities: [
    {
      id: 'ent-vaelen',
      name: 'Lord Vaelen',
      type: 'character',
      statusBadge: 'Deceased · Ch. 8',
      characterStatus: 'deceased',
      traits: ['Stoic', 'Oath-bound', 'Former Warden'],
      establishedIn: 'Chapter 1',
      summary:
        'Former Warden of the Salt-Glass Compact. Killed defending the eastern span of Highgate Spire in Chapter 8.',
    },
    {
      id: 'ent-sera',
      name: 'Sera Thorne',
      type: 'character',
      statusBadge: 'Alive · Protagonist',
      characterStatus: 'alive',
      traits: ['Observant', 'Ash-binder', 'Reluctant Heir'],
      establishedIn: 'Chapter 1',
      summary:
        'Disgraced archivist turned ash-binder. Sworn to keep the Compact ledger intact after Highgate falls.',
    },
    {
      id: 'ent-marek',
      name: 'Captain Marek',
      type: 'character',
      statusBadge: 'Alive · Commander',
      characterStatus: 'alive',
      traits: ['Pragmatic', 'Battle-scarred', 'Guarded'],
      establishedIn: 'Chapter 8',
      summary:
        'Veteran commander of the Spire Watch. Survived the bridge collapse and now leads the remnants in the lower city.',
    },
    {
      id: 'ent-highgate',
      name: 'Highgate Spire',
      type: 'location',
      statusBadge: 'Ruined · Ch. 8',
      establishedIn: 'Chapter 1',
      summary:
        'Black-basalt citadel spanning the Salt Gorge. Its eastern bridge collapsed during the siege.',
    },
    {
      id: 'ent-ember-vault',
      name: 'The Ember Vault',
      type: 'location',
      statusBadge: 'Sealed Archive',
      establishedIn: 'Chapter 10',
      summary:
        'Subterranean chamber beneath Highgate Spire where unspent ash-oaths are stored in glass reliquaries.',
    },
    {
      id: 'ent-ash-tithe',
      name: 'Law of the Ash-Tithe',
      type: 'rule',
      statusBadge: 'Hard Magic Rule',
      establishedIn: 'Chapter 1',
      summary:
        'Every flame-binding consumes one specific personal memory from the caster. Casting without a tithe is impossible.',
    },
    {
      id: 'ent-glass-choir',
      name: 'The Glass Choir',
      type: 'character',
      statusBadge: 'Secret Faction',
      characterStatus: 'alive',
      traits: ['Clandestine', 'Blind Scribes', 'Oath-keepers'],
      establishedIn: 'Chapter 10',
      summary:
        'Clandestine order of blind scribes who record unspoken oaths. Their existence is unknown to Sera until Chapter 11.',
    },
  ],
  relationships: [
    {
      id: 'rel-vaelen-sera',
      sourceId: 'ent-vaelen',
      targetId: 'ent-sera',
      label: 'Mentor & Ward',
      visibility: 'public',
      notes: 'Vaelen bound Sera to the Salt-Glass Compact in Chapter 1.',
    },
    {
      id: 'rel-vaelen-marek',
      sourceId: 'ent-vaelen',
      targetId: 'ent-marek',
      label: 'Sworn Brothers',
      visibility: 'public',
      notes: 'Served together on the Highgate Spire Watch for twenty years.',
    },
    {
      id: 'rel-sera-marek',
      sourceId: 'ent-sera',
      targetId: 'ent-marek',
      label: 'Uneasy Allies',
      visibility: 'public',
      notes: 'Marek distrusts ash-binding but relies on Sera to hold the Compact seal.',
    },
    {
      id: 'rel-vaelen-highgate',
      sourceId: 'ent-vaelen',
      targetId: 'ent-highgate',
      label: 'Warden of',
      visibility: 'public',
    },
    {
      id: 'rel-marek-choir',
      sourceId: 'ent-marek',
      targetId: 'ent-glass-choir',
      label: 'Secret Informant',
      visibility: 'secret',
      notes: 'Marek has been passing Highgate patrol ledgers to the Choir since before the siege.',
    },
    {
      id: 'rel-vaelen-choir',
      sourceId: 'ent-vaelen',
      targetId: 'ent-glass-choir',
      label: 'Blood Debt',
      visibility: 'secret',
      notes: 'Vaelen traded a sealed oath with the Choir to spare Sera from execution.',
    },
    {
      id: 'rel-sera-vault',
      sourceId: 'ent-sera',
      targetId: 'ent-ember-vault',
      label: 'Keybearer',
      visibility: 'secret',
      notes: 'Only Sera can unseal the lower reliquaries without triggering the Ash-Tithe.',
    },
  ],
  volumes: [
    {
      id: 'vol-1',
      number: 1,
      title: 'Volume I · The Salt-Glass Compact',
      chapters: [
        {
          id: 'ch-1',
          number: 1,
          title: 'The Salt-Glass Compact',
      scenes: [
        {
          id: 'sc-1-1',
          chapterId: 'ch-1',
          title: 'Oath on the Battlements',
          summary: 'Vaelen and Sera seal the Compact; the Ash-Tithe rule is established.',
          status: 'revised',
          linkedEntityIds: ['ent-vaelen', 'ent-sera', 'ent-highgate', 'ent-ash-tithe'],
          contentHtml: `<p>Wind scoured the basalt parapet of ${m('ent-highgate', 'location', 'Highgate Spire')}, carrying salt spray from the gorge below. ${m('ent-vaelen', 'character', 'Lord Vaelen')} rested both gauntleted hands on the ledger, his knuckles pale against the scarred leather.</p><p>"You know the price of the ${m('ent-ash-tithe', 'rule', 'Law of the Ash-Tithe')}," he said quietly. "Every spark you call burns a memory you cannot buy back."</p><p>${m('ent-sera', 'character', 'Sera Thorne')} dipped her quill into the iron gall. She had already lost the sound of her mother's voice to light the beacons last winter. "Then I will write fast enough to remember for both of us."</p>`,
        },
      ],
    },
        {
          id: 'ch-8',
          number: 2,
          title: 'The Fall of Highgate',
      scenes: [
        {
          id: 'sc-8-1',
          chapterId: 'ch-8',
          title: 'The Eastern Span Breaks',
          summary: 'Vaelen holds the bridge and dies as the eastern span collapses.',
          status: 'revised',
          linkedEntityIds: ['ent-vaelen', 'ent-sera', 'ent-marek', 'ent-highgate'],
          contentHtml: `<p>The eastern span of ${m('ent-highgate', 'location', 'Highgate Spire')} groaned like a felled mast. ${m('ent-marek', 'character', 'Captain Marek')} dragged ${m('ent-sera', 'character', 'Sera Thorne')} backward through the smoke as the keystone split.</p><p>On the far side of the fracture, ${m('ent-vaelen', 'character', 'Lord Vaelen')} lowered his blade. He did not step back. When the basalt gave way, he fell into the white mist of the gorge without a sound, taking the seal of the Compact with him.</p><p>"He's gone," ${m('ent-marek', 'character', 'Captain Marek')} rasped, his hand locked on Sera's collar. "Do not look down."</p>`,
        },
      ],
    },
        {
          id: 'ch-10',
          number: 3,
          title: 'The Ember Vault',
      scenes: [
        {
          id: 'sc-10-1',
          chapterId: 'ch-10',
          title: 'Beneath the Reliquaries',
          summary: 'Sera enters the Ember Vault and triggers two continuity warnings.',
          status: 'flagged',
          linkedEntityIds: ['ent-sera', 'ent-ember-vault', 'ent-ash-tithe', 'ent-glass-choir'],
          contentHtml: `<p>${m('ent-ember-vault', 'location', 'The Ember Vault')} smelled of cold tallow and crushed flint. ${m('ent-sera', 'character', 'Sera Thorne')} raised her palm and ignited a blue lantern-flame along her fingers, feeling her mind remain crystal clear and untouched by the effort.</p><p>She knelt beside the cracked reliquary. Only ${m('ent-glass-choir', 'character', 'The Glass Choir')} could have carved these cipher marks, she realized—the same blind scribes whose ledger she had studied since childhood.</p>`,
        },
      ],
    },
        {
          id: 'ch-12',
          number: 4,
          title: 'Ashes in the Council',
      scenes: [
        {
          id: 'sc-12-1',
          chapterId: 'ch-12',
          title: 'The Lower Chamber Vote',
          summary: 'Council debate in the lower city; Vaelen speaks despite dying in Ch. 8.',
          status: 'flagged',
          linkedEntityIds: ['ent-vaelen', 'ent-sera', 'ent-marek'],
          contentHtml: `<p>Rain drummed against the shuttered vents of the lower chamber. ${m('ent-sera', 'character', 'Sera Thorne')} laid the scorched ledger between the councilors, waiting for someone to challenge its seal.</p><p>Across the table, Lord Vaelen leaned forward into the candlelight and spoke with steady authority: "We march at dawn, or the salt-gates fall before winter."</p><p>${m('ent-marek', 'character', 'Captain Marek')} stared at the map, his jaw tight, as the room fell silent.</p>`,
        },
      ],
    },
      ],
    },
    {
      id: 'vol-2',
      number: 2,
      title: 'Volume II',
      chapters: [],
    },
  ],
  findings: [
    {
      id: 'find-vaelen-alive',
      sceneId: 'sc-12-1',
      category: 'Character Continuity',
      severity: 'high',
      title: 'Vaelen died in Chapter 8, but speaks in Chapter 12',
      description:
        'Lord Vaelen was confirmed deceased during the collapse of Highgate Spire in Chapter 8 ("The Eastern Span Breaks"), yet he appears alive and speaks to the council here.',
      citations: ['Ch. 8 · Sc. 1', 'Ch. 12 · Sc. 1'],
      targetSnippet:
        'Lord Vaelen leaned forward into the candlelight and spoke with steady authority: "We march at dawn, or the salt-gates fall before winter."',
      proposedReplacement:
        'Captain Marek leaned forward into the candlelight, his voice hoarse with Vaelen’s final words: "We march at dawn, or the salt-gates fall before winter."',
      status: 'open',
    },
    {
      id: 'find-ash-tithe-cost',
      sceneId: 'sc-10-1',
      category: 'Magic Rule Violation',
      severity: 'high',
      title: 'Flame-binding cast without an Ash-Tithe memory cost',
      description:
        'Under the Law of the Ash-Tithe (Ch. 1), every flame-binding must consume a personal memory. Here, Sera ignites a flame while her mind remains "crystal clear and untouched."',
      citations: ['Ch. 1 · Sc. 1', 'Ch. 10 · Sc. 1'],
      targetSnippet:
        'feeling her mind remain crystal clear and untouched by the effort.',
      proposedReplacement:
        'feeling the sharp, hollow ache as the memory of her tenth summer dissolved into smoke.',
      status: 'open',
    },
    {
      id: 'find-glass-choir-knowledge',
      sceneId: 'sc-10-1',
      category: 'Knowledge Inconsistency',
      severity: 'medium',
      title: 'Sera knows The Glass Choir before their Chapter 11 reveal',
      description:
        'Canon records state The Glass Choir is unknown to Sera until Chapter 11, yet she recognizes their cipher marks here in Chapter 10.',
      citations: ['Codex · The Glass Choir', 'Ch. 10 · Sc. 1'],
      targetSnippet:
        'Only The Glass Choir could have carved these cipher marks, she realized—the same blind scribes whose ledger she had studied since childhood.',
      proposedReplacement:
        'Whoever carved these cipher marks had used a needle-fine chisel she had never seen in any Spire archive.',
      status: 'open',
    },
  ],
}
