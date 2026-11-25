// Injection des services par contexte React (src/services/servicesContext.js,
// ServicesProvider.jsx), d'abord sur un composant minimal, puis sur <App /> entière :
// la preuve que l'application n'écrit plus en dur dans localStorage ni ne lit Date.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import ServicesProvider from '../../../src/services/ServicesProvider.jsx'
import { setTriviaDeck } from '../../../src/games/trivia'
import { createTriviaDeck } from '../../../src/games/trivia/triviaDeck.js'
import { createFakeClock } from '../../../src/services/clock.js'
import { createRandom, createSequenceRandom } from '../../../src/services/random.js'
import { createServices, useServices } from '../../../src/services/servicesContext.js'
import { createMemoryStorage } from '../../../src/services/storage.js'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const Probe = () => {
  const { clock, storage, random } = useServices()
  return (
    <p>
      {clock.today()} {storage.get('k') ?? 'vide'} {random.next()}
    </p>
  )
}

describe('createServices', () => {
  it('donne les quatre services réels', () => {
    const services = createServices()
    expect(Object.keys(services).sort()).toEqual(['clock', 'random', 'speech', 'storage'])
    expect(typeof services.clock.now()).toBe('number')
  })

  it('remplace seulement ce qu’on lui passe', () => {
    const storage = createMemoryStorage()
    const services = createServices({ storage })
    expect(services.storage).toBe(storage)
    expect(typeof services.random.next).toBe('function')
  })

  it('un service passé à undefined garde le service réel', () => {
    const services = createServices({ random: undefined })
    expect(typeof services.random.next()).toBe('number')
  })
})

describe('useServices', () => {
  it('sans provider : les services réels', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    localStorage.setItem('k', 'réel')
    render(<Probe />)
    expect(screen.getByText(/réel 0\.5$/)).toBeInTheDocument()
    localStorage.clear()
  })

  it('avec provider : les services injectés', () => {
    render(
      <ServicesProvider
        services={{
          clock: createFakeClock('2030-01-02'),
          storage: createMemoryStorage({ k: 'faux' }),
          random: createSequenceRandom([0.25]),
        }}
      >
        <Probe />
      </ServicesProvider>,
    )
    expect(screen.getByText('2030-01-02 faux 0.25')).toBeInTheDocument()
  })

  it('provider sans services : les réels', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    render(
      <ServicesProvider>
        <Probe />
      </ServicesProvider>,
    )
    expect(screen.getByText(/vide 0\.5$/)).toBeInTheDocument()
  })
})

describe('<App /> avec des services injectés', () => {
  it('sauvegarde dans le stockage injecté et date la connexion avec l’horloge injectée', () => {
    localStorage.clear()
    const storage = createMemoryStorage({
      currentProfile_v1: '2',
      heroSkills_v23_p2: JSON.stringify({ skills: { math: { level: 9 } }, stats: {} }),
    })
    render(
      <ServicesProvider services={{ storage, clock: createFakeClock('2030-06-15T12:00:00Z') }}>
        <App />
      </ServicesProvider>,
    )
    const save = JSON.parse(storage.dump().heroSkills_v23_p2)
    expect(save.skills.math.level).toBe(9)
    expect(save.stats.loginDates).toEqual(['2030-06-15'])
    expect(localStorage).toHaveLength(0) // rien n'est écrit dans le vrai localStorage
  })

  it('écrit exactement les 6 clés attendues, avec les noms et le contrôle parental relus', () => {
    localStorage.clear()
    const storage = createMemoryStorage({
      heroProfileNames_v1: JSON.stringify({ 1: 'Lina', 2: 'Player 2', 3: 'Player 3' }),
      heroParentStatus_v1: JSON.stringify({ 1: true, 2: false, 3: false }),
      borderEffect_p1: 'rainbow',
    })
    render(
      <ServicesProvider services={{ storage, clock: createFakeClock('2030-06-15') }}>
        <App />
      </ServicesProvider>,
    )
    const written = storage.dump()
    expect(Object.keys(written).sort()).toEqual([
      'borderColor_p1',
      'borderEffect_p1',
      'currentProfile_v1',
      'heroParentStatus_v1',
      'heroProfileNames_v1',
      'heroSkills_v23_p1',
    ])
    expect(JSON.parse(written.heroProfileNames_v1)[1]).toBe('Lina')
    expect(JSON.parse(written.heroParentStatus_v1)[1]).toBe(true)
    expect(written.borderEffect_p1).toBe('rainbow')
    expect(written.currentProfile_v1).toBe('1')
  })

  it('n’ajoute pas deux fois la date du jour (recordLoginDate via l’horloge injectée)', () => {
    const storage = createMemoryStorage({
      heroSkills_v23_p1: JSON.stringify({ skills: {}, stats: { loginDates: ['2030-06-15'] } }),
    })
    render(
      <ServicesProvider services={{ storage, clock: createFakeClock('2030-06-15T09:00:00Z') }}>
        <App />
      </ServicesProvider>,
    )
    expect(JSON.parse(storage.dump().heroSkills_v23_p1).stats.loginDates).toEqual(['2030-06-15'])
  })

  it('même graine : même chargement et même combat de lecture, sans aucun appel à Math.random (DEBT-G-12, G-15)', () => {
    const draws = vi.spyOn(Math, 'random')
    const play = () => {
      // Une carte au monstre inconnu : App.jsx en tire un à l'affichage.
      const storage = createMemoryStorage({
        heroSkills_v23_p1: JSON.stringify({
          skills: {
            trivia: { level: 3, currentMob: 'Inconnu' },
            reading: { level: 3, mobHealth: 1 },
          },
          stats: {},
        }),
      })
      const services = {
        storage,
        clock: createFakeClock('2030-06-15'),
        random: createRandom({ seed: 2028 }),
      }
      const { container } = render(
        <ServicesProvider services={services}>
          <App />
        </ServicesProvider>,
      )
      const mobs = [...container.querySelectorAll('img')].map((img) => img.alt)
      fireEvent.click(screen.getByText('Enchant!'))
      fireEvent.click(screen.getByText(/Skip \/ Manual Success/))
      const played = { mobs, text: container.textContent, saved: storage.dump() }
      cleanup()
      return played
    }
    const first = play()
    expect(JSON.parse(first.saved.heroSkills_v23_p1).skills.reading.mobHealth).toBeGreaterThan(1)
    expect(play()).toEqual(first)
    expect(draws).not.toHaveBeenCalled()
  })

  it('même graine : même question Trivia et mêmes réponses dans le même ordre (DEBT-G-12)', () => {
    const draws = vi.spyOn(Math, 'random')
    const ask = (seed) => {
      // Un paquet neuf : il retient les questions déjà posées.
      setTriviaDeck(
        createTriviaDeck({
          service: { fetchQuestions: () => Promise.reject(new Error('hors ligne')) },
          warn: () => {},
        }),
      )
      render(
        <ServicesProvider
          services={{
            storage: createMemoryStorage(),
            clock: createFakeClock('2030-06-15'),
            random: createRandom({ seed }),
          }}
        >
          <App />
        </ServicesProvider>,
      )
      // Reading est au centre au démarrage ; la carte précédente est Library (Trivia).
      fireEvent.click(document.querySelector('button.absolute.left-0'))
      fireEvent.click(screen.getByText('Answer!'))
      const text = screen.getByTestId('trivia-panel').textContent
      cleanup()
      return text
    }
    expect(ask(2028)).toBe(ask(2028))
    expect(new Set([1, 2, 3, 4, 5].map(ask)).size).toBeGreaterThan(1)
    expect(draws).not.toHaveBeenCalled()
  })
})
