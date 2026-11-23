import { useState } from 'react';
import SafeImage from '../../components/ui/SafeImage';
import { DIFFICULTY_CONTENT } from '../../constants/gameData';
import { dealCards } from './deck';
import { playClick, playMatch, playMismatch } from '../../utils/soundManager';
import { useServices } from '../../services/servicesContext';

const CHECK_DELAY_MS = 300;
const MISMATCH_MS = 500;
const WIN_DELAY_MS = 500;

// Memory battle ("Match n' Hatch"): find all the pairs to win (onAnswer('WIN')).
// The deck is dealt once when the panel mounts, i.e. when the battle starts.
// It fills the whole card (layout 'full' in its registry entry).
const MemoryPanel = ({ onAnswer, difficulty, theme }) => {
    const memoryConfig = DIFFICULTY_CONTENT.memory[difficulty] || DIFFICULTY_CONTENT.memory[1];
    const memoryPairs = memoryConfig.pairs;
    const { random } = useServices();
    const [cards] = useState(() => dealCards(memoryPairs, random));
    const [flippedIndices, setFlippedIndices] = useState([]);
    const [matchedPairs, setMatchedPairs] = useState([]);
    const [isProcessingMatch, setIsProcessingMatch] = useState(false);
    const [mismatchShake, setMismatchShake] = useState(false);

    const handleCardClick = (index) => {
        if (isProcessingMatch || flippedIndices.includes(index) || matchedPairs.includes(cards[index].color)) return;
        const newFlipped = [...flippedIndices, index];
        setFlippedIndices(newFlipped);
        playClick();
        if (newFlipped.length !== 2) return;

        setIsProcessingMatch(true);
        setTimeout(() => {
            if (cards[newFlipped[0]].color === cards[newFlipped[1]].color) {
                playMatch();
                const newMatched = [...matchedPairs, cards[newFlipped[0]].color];
                setMatchedPairs(newMatched);
                setFlippedIndices([]);
                setIsProcessingMatch(false);
                if (newMatched.length === memoryPairs) setTimeout(() => onAnswer('WIN'), WIN_DELAY_MS);
            } else {
                playMismatch();
                setMismatchShake(true);
                setTimeout(() => { setMismatchShake(false); setFlippedIndices([]); setIsProcessingMatch(false); }, MISMATCH_MS);
            }
        }, CHECK_DELAY_MS);
    };

    return (
        <div className="flex-1 grid gap-2 bg-black/20 p-2 rounded items-center" style={{ gridTemplateColumns: `repeat(${memoryConfig.gridCols}, 1fr)` }}>
            {cards.map((card, index) => {
                if (matchedPairs.includes(card.color)) return <div key={card.id} className="w-full aspect-[2/3]"></div>;
                const isFlipped = flippedIndices.includes(index);
                return (
                    <div key={card.id} onClick={() => handleCardClick(index)} className={`w-full aspect-[2/3] cursor-pointer transition-all duration-300 perspective-1000 relative transform-style-3d ${isFlipped ? 'rotate-y-180' : ''} ${mismatchShake && isFlipped ? 'animate-shake-flipped border-red-500' : ''}`}>
                        <div className="absolute inset-0 backface-hidden w-full h-full" style={{ backfaceVisibility: 'hidden' }}><SafeImage src={theme?.assets?.cardBack} className="w-full h-full object-cover rounded border border-stone-600" /></div>
                        <div className="absolute inset-0 backface-hidden w-full h-full rotate-y-180 bg-slate-800 rounded border border-white/20 flex items-center justify-center" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}><SafeImage src={card.img} className="w-full h-full object-contain p-1" /></div>
                    </div>
                );
            })}
        </div>
    );
};

export default MemoryPanel;
