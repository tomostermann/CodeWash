// Hasard des monstres et des auras (DEBT-G-12). Les valeurs attendues ont été relevées sur le
// code reçu, avant l'injection, en remplaçant Math.random par la même graine : mêmes tirages,
// dans le même ordre.
import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HOSTILE_MOBS, SKILL_DATA } from '../../src/constants/gameData.jsx'
import { resolveHit } from '../../src/games/battle/rules.js'
import { fillMissingFields, usePersistence } from '../../src/hooks/usePersistence.js'
import ServicesProvider from '../../src/services/ServicesProvider.jsx'
import { createRandom, createSequenceRandom, mulberry32 } from '../../src/services/random.js'
import { createMemoryStorage } from '../../src/services/storage.js'
import { getMobForSkill, getRandomMob } from '../../src/utils/gameUtils.js'
import { getRandomAura } from '../../src/utils/mobDisplayUtils.js'

const SEED = 2028
const IDS = SKILL_DATA.map((skill) => skill.id)
// Normal, miniboss, boss
const LEVELS = [3, 10, 20]

// Les champs tirés au hasard, sur une ligne : "readingMob=Blaze readingMobAura=lava".
const draws = (skill) =>
  Object.keys(skill)
    .filter((key) => /Mob$|Aura$|^current(Mob|Miniboss|Boss)$/.test(key) && skill[key])
    .map((key) => `${key}=${skill[key]}`)
    .join(' ')

const almostBeaten = (level) => ({
  level,
  xp: 0,
  difficulty: 1,
  mobHealth: 1,
  mobMaxHealth: 60,
  currentMob: 'Zombie',
  earnedBadges: [],
})

const everyCase = (make) =>
  IDS.flatMap((id) => LEVELS.map((level) => `${id} ${level}: ${make(id, level)}`))

const hits = (random) =>
  everyCase((id, level) => draws(resolveHit(almostBeaten(level), id, random).skill))
const cards = (random) => everyCase((id, level) => getMobForSkill({ id }, { level }, random))
const oldSaves = (random) => IDS.map((id) => `${id}: ${draws(fillMissingFields(id, {}, random))}`)
const newProfile = (random) => {
  const services = { storage: createMemoryStorage(), ...(random && { random }) }
  const wrapper = ({ children }) => (
    <ServicesProvider services={services}>{children}</ServicesProvider>
  )
  const { skills } = renderHook(() => usePersistence(1), { wrapper }).result.current
  return IDS.map((id) => `${id}: ${draws(skills[id])}`)
}

const EXPECTED = {
  hits: [
    'reading 3: currentMob=Drowned readingMob=Bogged readingMobAura=plasma',
    'reading 10: currentMob=Creeper readingMob=Ghast readingMobAura=shadow currentMiniboss=Wither Skeleton currentMinibossAura=rainbow',
    'reading 20: currentMob=Zombie readingMob=Pillager readingMobAura=rainbow currentBoss=Wither currentBossAura=nature',
    'math 3: currentMob=Blaze mathMob=Breeze mathMobAura=lava',
    'math 10: currentMob=Blaze mathMob=Spider mathMobAura=gradient currentMiniboss=Wither Skeleton currentMinibossAura=nature',
    'math 20: currentMob=Zombie mathMob=Pillager mathMobAura=gradient currentBoss=Herobrine currentBossAura=plasma',
    'writing 3: currentMob=Creeper writingMob=Slime writingMobAura=rainbow',
    'writing 10: currentMob=Enderman writingMob=Spider writingMobAura=frost currentMiniboss=Creaking currentMinibossAura=nature',
    'writing 20: currentMob=Zombie writingMob=Skeleton writingMobAura=plasma currentBoss=Ender Dragon currentBossAura=shadow',
    'cleaning 3: currentMob=Piglin',
    'cleaning 10: currentMob=Skeleton currentMiniboss=Wither Skeleton currentMinibossAura=shadow',
    'cleaning 20: currentMob=Zombie currentBoss=Herobrine currentBossAura=lava',
    'memory 3: currentMob=Hoglin memoryMob=Turtle',
    'memory 10: currentMob=Drowned memoryMob=Chicken currentMiniboss=Wither Skeleton currentMinibossAura=nature',
    'memory 20: currentMob=Zombie memoryMob=Sniffer currentBoss=Wither currentBossAura=nature',
    'patterns 3: currentMob=Phantom patternMob=Guardian patternMobAura=sparkle',
    'patterns 10: currentMob=Ghast patternMob=Bogged patternMobAura=sparkle currentMiniboss=Ravager currentMinibossAura=lava',
    'patterns 20: currentMob=Zombie patternMob=Slime patternMobAura=nature currentBoss=Warden currentBossAura=shadow',
    'trivia 3: currentMob=Ghast',
    'trivia 10: currentMob=Spider currentMiniboss=Wither Skeleton currentMinibossAura=shadow',
    'trivia 20: currentMob=Zombie currentBoss=Wither currentBossAura=shadow',
  ],
  cards: [
    'reading 3: Bogged',
    'reading 10: Wither Skeleton',
    'reading 20: Ender Dragon',
    'math 3: Ghast',
    'math 10: Elder Guardian',
    'math 20: Wither',
    'writing 3: Bogged',
    'writing 10: Creaking',
    'writing 20: Warden',
    'cleaning 3: Barrel',
    'cleaning 10: Shulker Box',
    'cleaning 20: Ender Chest',
    'memory 3: Armadillo',
    'memory 10: Sniffer',
    'memory 20: Strider',
    'patterns 3: Breeze',
    'patterns 10: Elder Guardian',
    'patterns 20: Ender Dragon',
    'trivia 3: Spider',
    'trivia 10: Ravager',
    'trivia 20: Wither',
  ],
  oldSaves: [
    'reading: readingMob=Bogged readingMobAura=plasma currentMiniboss=Creaking currentBoss=Herobrine currentMinibossAura=shadow currentBossAura=plasma',
    'math: mathMob=Bogged mathMobAura=frost currentMiniboss=Ravager currentBoss=Ender Dragon currentMinibossAura=plasma currentBossAura=nature',
    'writing: writingMob=Breeze writingMobAura=lava currentMiniboss=Creaking currentBoss=Wither currentMinibossAura=gradient currentBossAura=plasma',
    'cleaning: ',
    'memory: memoryMob=Wolf',
    'patterns: patternMob=Blaze patternMobAura=sparkle currentMiniboss=Ravager currentBoss=Herobrine currentMinibossAura=plasma currentBossAura=plasma',
    'trivia: currentMiniboss=Creaking currentBoss=Ender Dragon currentMinibossAura=plasma currentBossAura=frost',
  ],
  newProfile: [
    'reading: currentMob=Bogged currentMiniboss=Wither Skeleton currentBoss=Ender Dragon readingMob=Ghast readingMobAura=shadow currentMinibossAura=plasma currentBossAura=rainbow',
    'math: currentMob=Creeper currentMiniboss=Ravager currentBoss=Ender Dragon mathMob=Slime mathMobAura=nature currentMinibossAura=frost currentBossAura=lava',
    'writing: currentMob=Blaze currentMiniboss=Wither Skeleton currentBoss=Warden writingMob=Slime writingMobAura=nature currentMinibossAura=rainbow currentBossAura=sparkle',
    'cleaning: currentMob=Parched currentMiniboss=Elder Guardian currentBoss=Wither currentMinibossAura=plasma currentBossAura=rainbow',
    'memory: currentMob=Creeper memoryMob=Squid currentMiniboss=Creaking currentBoss=Ender Dragon currentMinibossAura=nature currentBossAura=shadow',
    'patterns: currentMob=Skeleton patternMob=Spider currentMiniboss=Creaking currentBoss=Herobrine patternMobAura=sparkle currentMinibossAura=nature currentBossAura=shadow',
    'trivia: currentMob=Slime currentMiniboss=Elder Guardian currentBoss=Herobrine currentMinibossAura=nature currentBossAura=gradient',
  ],
}

const CASES = [
  ['monstre battu', hits, EXPECTED.hits],
  ['carte sans monstre enregistré', cards, EXPECTED.cards],
  ['ancienne sauvegarde complétée', oldSaves, EXPECTED.oldSaves],
  ['nouveau profil', newProfile, EXPECTED.newProfile],
]

afterEach(() => vi.restoreAllMocks())

describe('caractérisation : tirages du code reçu, Math.random remplacé par une graine', () => {
  it.each(CASES)('%s', (_name, make, expected) => {
    vi.spyOn(Math, 'random').mockImplementation(mulberry32(SEED))
    expect(make()).toEqual(expected)
  })
})

describe('hasard injecté : mêmes tirages, sans toucher à Math.random', () => {
  it.each(CASES)('%s', (_name, make, expected) => {
    const spy = vi.spyOn(Math, 'random')
    expect(make(createRandom({ seed: SEED }))).toEqual(expected)
    expect(spy).not.toHaveBeenCalled()
  })

  it('getRandomMob : jamais le monstre exclu, du premier au dernier', () => {
    const mobs = Object.keys(HOSTILE_MOBS)
    const random = createSequenceRandom([0, 0, 0.999])
    expect(getRandomMob(null, random)).toBe(mobs[0])
    expect(getRandomMob(mobs[0], random)).toBe(mobs[1])
    expect(getRandomMob(null, random)).toBe(mobs.at(-1))
  })

  it('getRandomAura : première et dernière aura', () => {
    const random = createSequenceRandom([0, 0.999])
    expect([getRandomAura(random), getRandomAura(random)]).toEqual(['rainbow', 'nature'])
  })

  it('compétence sans monstre propre : garde un monstre valide, en tire un sinon', () => {
    const noDraw = {
      next: () => {
        throw new Error('aucun tirage attendu')
      },
    }
    const random = createSequenceRandom([0])
    expect(getMobForSkill({ id: 'autre' }, { level: 3, currentMob: 'Zombie' }, noDraw)).toBe(
      'Zombie',
    )
    const first = getRandomMob(null, createSequenceRandom([0]))
    expect(getMobForSkill({ id: 'autre' }, { level: 3, currentMob: 'Inconnu' }, random)).toBe(first)
  })
})
