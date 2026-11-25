import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SafeImage from '../../components/ui/SafeImage';
import { BASE_ASSETS, DIFFICULTY_CONTENT } from '../../constants/gameData';
import { playAxolotlNote, playMatch, playMismatch } from '../../utils/soundManager';
import { getTempoDelays } from './tempo';
import { useServices } from '../../services/servicesContext';
import { useI18n } from '../../i18n/i18nContext';

const FIRST_NOTE_DELAY_MS = 500;
const WIN_DELAY_MS = 300;
const NEXT_SEQUENCE_DELAY_MS = 800;
const CIRCLE_CENTER = 120;
const CIRCLE_RADIUS = 85;
const HALF_AXOLOTL = 40;

// Patterns battle (Simon says): watch the axolotls light up, then click them in the same
// order. Each round won hits the mob (onAnswer('WIN', damage)), harder rounds hit harder.
// A wrong click ends the game; "Retry" starts again.
const PatternsPanel = ({ onAnswer, difficulty }) => {
    const { random } = useServices();
    const { t } = useI18n();
    const patternConfig = DIFFICULTY_CONTENT.patterns[difficulty] || DIFFICULTY_CONTENT.patterns[1];
    const { axolotlCount, resetSequence: shouldResetSequence } = patternConfig;

    const [sequence, setSequence] = useState([]);
    const [playerIndex, setPlayerIndex] = useState(0);
    const [isShowingSequence, setIsShowingSequence] = useState(false);
    const [completedRounds, setCompletedRounds] = useState(0);
    const [litAxolotl, setLitAxolotl] = useState(null);
    const [isActive, setIsActive] = useState(false);
    // The game starts once per mount, even when React runs the effect twice (StrictMode)
    const startedRef = useRef(false);

    const axolotlColors = useMemo(() => {
        const allColors = Object.keys(BASE_ASSETS.axolotls);
        return allColors.slice(0, Math.min(axolotlCount, allColors.length));
    }, [axolotlCount]);
    const randomColor = useCallback(() => axolotlColors[Math.floor(random.next() * axolotlColors.length)], [axolotlColors, random]);

    const playSequence = useCallback((notes) => {
        setIsShowingSequence(true);
        setPlayerIndex(0);
        let i = 0;
        const { onDelay, offDelay } = getTempoDelays(completedRounds, difficulty);
        const playNext = () => {
            if (i >= notes.length) {
                setIsShowingSequence(false);
                return;
            }
            setLitAxolotl(notes[i]);
            playAxolotlNote(notes[i]);
            setTimeout(() => {
                setLitAxolotl(null);
                i++;
                setTimeout(playNext, offDelay);
            }, onDelay);
        };
        setTimeout(playNext, FIRST_NOTE_DELAY_MS);
    }, [completedRounds, difficulty]);

    const startGame = useCallback(() => {
        const newSequence = [randomColor()];
        setSequence(newSequence);
        setPlayerIndex(0);
        setCompletedRounds(0);
        setIsActive(true);
        playSequence(newSequence);
    }, [randomColor, playSequence]);

    useEffect(() => {
        if (startedRef.current) return;
        startedRef.current = true;
        startGame();
    }, [startGame]);

    const winRound = () => {
        playMatch();
        const newRounds = completedRounds + 1;
        setCompletedRounds(newRounds);
        // Damage grows with the round: round × 1.5, rounded
        setTimeout(() => onAnswer('WIN', Math.round(newRounds * 1.5)), WIN_DELAY_MS);
        // Difficulty 7 draws a whole new, longer sequence; the others add one note
        const newSequence = shouldResetSequence
            ? Array.from({ length: sequence.length + 1 }, randomColor)
            : [...sequence, randomColor()];
        setSequence(newSequence);
        setPlayerIndex(0);
        setTimeout(() => playSequence(newSequence), NEXT_SEQUENCE_DELAY_MS);
    };

    const handleAxolotlClick = (color) => {
        if (isShowingSequence || !isActive) return;
        playAxolotlNote(color);
        if (color !== sequence[playerIndex]) {
            // Game over; the rounds already won have done their damage
            playMismatch();
            setIsActive(false);
        } else if (playerIndex === sequence.length - 1) {
            winRound();
        } else {
            setPlayerIndex(playerIndex + 1);
        }
    };

    return (
        <div className="w-full flex flex-col items-center gap-1">
            <div className="text-white text-lg font-bold py-1">
                {t('games.patterns.round', { round: completedRounds })} {isShowingSequence && <span className="text-yellow-400 animate-pulse">{t('games.patterns.watch')}</span>}
                {!isShowingSequence && isActive && <span className="text-green-400">{t('games.patterns.yourTurn')}</span>}
            </div>
            {/* Axolotls evenly spread on a circle, the first one at the top */}
            <div className="relative w-[240px] h-[240px]">
                {axolotlColors.map((color, index) => {
                    const angle = (index * (360 / axolotlColors.length) - 90) * (Math.PI / 180);
                    const isLit = litAxolotl === color;
                    return (
                        <div
                            key={color}
                            onClick={() => handleAxolotlClick(color)}
                            className={`absolute w-[80px] h-[80px] cursor-pointer transition-all duration-200 rounded-full p-1 ${isLit ? 'scale-125 ring-4 ring-yellow-400 brightness-150 z-10' : 'hover:scale-110'} ${isShowingSequence ? 'pointer-events-none' : ''}`}
                            style={{ left: CIRCLE_CENTER + CIRCLE_RADIUS * Math.cos(angle) - HALF_AXOLOTL, top: CIRCLE_CENTER + CIRCLE_RADIUS * Math.sin(angle) - HALF_AXOLOTL }}
                        >
                            <SafeImage src={BASE_ASSETS.axolotls[color]} alt={color} className="w-full h-full object-contain drop-shadow-lg" />
                            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-white bg-black/60 px-1 rounded">{color}</span>
                        </div>
                    );
                })}
            </div>
            {!isActive && completedRounds > 0 && (
                <div className="flex flex-col items-center gap-3">
                    <div className="text-red-400 text-lg font-bold animate-pulse">{t('games.patterns.gameOver', { rounds: completedRounds })}</div>
                    <button onClick={startGame} className="bg-blue-600 hover:bg-blue-500 text-white text-xl font-bold py-3 px-6 rounded shadow-[0_4px_0_#1e40af] active:shadow-none active:translate-y-[4px] transition-all">{t('games.patterns.retry')}</button>
                </div>
            )}
        </div>
    );
};

export default PatternsPanel;
