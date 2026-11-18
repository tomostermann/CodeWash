// Tests unitaires de l'adapter micro (src/services/speech.js) et de la règle de
// réponse en lecture (checkReadingAnswer). Faux SpeechRecognition injecté.
import { describe, it, expect, vi } from 'vitest'
import {
  createSpeechService,
  normalizeTranscript,
  getSpeechErrorKind,
} from '../../src/services/speech.js'
import { checkReadingAnswer } from '../../src/utils/gameUtils.js'

// Faux SpeechRecognition : garde la dernière instance pour simuler les événements.
const makeFakeRecognition = ({ startThrows = false, stopThrows = false } = {}) => {
  const instances = []
  class FakeRecognition {
    constructor() {
      this.start = vi.fn(() => {
        if (startThrows) throw new Error('already started')
      })
      this.stop = vi.fn(() => {
        if (stopThrows) throw new Error('not started')
      })
      instances.push(this)
    }
  }
  return { FakeRecognition, instances }
}

const result = (...transcripts) => ({
  results: transcripts.map((transcript) => [{ transcript }]),
})

describe('normalizeTranscript', () => {
  it('met en majuscules et retire la ponctuation', () => {
    expect(normalizeTranscript('cat.')).toBe('CAT')
    expect(normalizeTranscript('i love mom!')).toBe('I LOVE MOM')
    expect(normalizeTranscript('t-rex')).toBe('TREX')
  })

  it('accepte une valeur vide', () => {
    expect(normalizeTranscript(undefined)).toBe('')
  })
})

describe('getSpeechErrorKind', () => {
  it.each([
    ['no-speech', 'ignore'],
    ['aborted', 'ignore'],
    ['not-allowed', 'permission'],
    ['service-not-allowed', 'permission'],
    ['audio-capture', 'no-microphone'],
    ['network', 'service-unavailable'],
    ['start-failed', 'start-failed'],
    ['bizarre', 'unknown'],
  ])('%s → %s', (code, kind) => {
    expect(getSpeechErrorKind(code)).toBe(kind)
  })
})

describe('createSpeechService', () => {
  it('indisponible sans SpeechRecognition : isAvailable false, listen renvoie null', () => {
    const speech = createSpeechService({ getRecognitionClass: () => undefined })
    expect(speech.isAvailable()).toBe(false)
    expect(speech.listen({})).toBeNull()
  })

  it('listen : configure en-US continu, démarre, et relaie les événements', () => {
    const { FakeRecognition, instances } = makeFakeRecognition()
    const speech = createSpeechService({ getRecognitionClass: () => FakeRecognition })
    const handlers = { onStart: vi.fn(), onResult: vi.fn(), onError: vi.fn(), onEnd: vi.fn() }

    expect(speech.isAvailable()).toBe(true)
    speech.listen(handlers)
    const rec = instances[0]
    expect(rec.lang).toBe('en-US')
    expect(rec.continuous).toBe(true)
    expect(rec.start).toHaveBeenCalledOnce()

    rec.onstart()
    rec.onresult(result('dog', 'cat.'))
    rec.onerror({ error: 'network' })
    rec.onend()
    expect(handlers.onStart).toHaveBeenCalledOnce()
    // Seul le dernier résultat compte, normalisé.
    expect(handlers.onResult).toHaveBeenCalledExactlyOnceWith('CAT')
    expect(handlers.onError).toHaveBeenCalledExactlyOnceWith('network', 'service-unavailable')
    expect(handlers.onEnd).toHaveBeenCalledOnce()
  })

  it('langue configurable', () => {
    const { FakeRecognition, instances } = makeFakeRecognition()
    createSpeechService({ getRecognitionClass: () => FakeRecognition, lang: 'fr-FR' }).listen()
    expect(instances[0].lang).toBe('fr-FR')
  })

  it('handlers optionnels : les événements sans handler ne plantent pas', () => {
    const { FakeRecognition, instances } = makeFakeRecognition()
    createSpeechService({ getRecognitionClass: () => FakeRecognition }).listen()
    const rec = instances[0]
    expect(() => {
      rec.onstart()
      rec.onresult(result('cat'))
      rec.onerror({ error: 'no-speech' })
      rec.onend()
    }).not.toThrow()
  })

  it('start() qui lève une exception → onError("start-failed")', () => {
    const { FakeRecognition } = makeFakeRecognition({ startThrows: true })
    const onError = vi.fn()
    createSpeechService({ getRecognitionClass: () => FakeRecognition }).listen({ onError })
    expect(onError).toHaveBeenCalledExactlyOnceWith('start-failed', 'start-failed')
  })

  it('stop() arrête la reconnaissance, même si elle est déjà arrêtée', () => {
    const { FakeRecognition, instances } = makeFakeRecognition({ stopThrows: true })
    const session = createSpeechService({ getRecognitionClass: () => FakeRecognition }).listen()
    expect(() => session.stop()).not.toThrow()
    expect(instances[0].stop).toHaveBeenCalledOnce()
  })

  it('par défaut, lit window.webkitSpeechRecognition au moment de l’appel', () => {
    const speech = createSpeechService()
    expect(speech.isAvailable()).toBe(false) // jsdom n'en a pas
    const { FakeRecognition, instances } = makeFakeRecognition()
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognition)
    expect(speech.isAvailable()).toBe(true)
    speech.listen()
    expect(instances).toHaveLength(1)
    vi.unstubAllGlobals()
  })
})

describe('checkReadingAnswer', () => {
  it('mot exact → correct', () => {
    expect(checkReadingAnswer('CAT', 'CAT')).toBe('correct')
  })

  it('homophone → correct', () => {
    expect(checkReadingAnswer('SEA', 'SEE')).toBe('correct')
    expect(checkReadingAnswer('2', 'TO')).toBe('correct')
  })

  it('autre mot d’au moins 2 caractères → wrong', () => {
    expect(checkReadingAnswer('DOG', 'CAT')).toBe('wrong')
    expect(checkReadingAnswer('UH', 'CAT')).toBe('wrong')
  })

  it('1 caractère, texte vide ou pas de réponse attendue → ignore', () => {
    expect(checkReadingAnswer('A', 'CAT')).toBe('ignore')
    expect(checkReadingAnswer('', 'CAT')).toBe('ignore')
    expect(checkReadingAnswer('CAT', undefined)).toBe('ignore')
  })
})
