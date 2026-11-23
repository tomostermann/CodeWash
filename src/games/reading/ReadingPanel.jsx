import { useState } from 'react';
import { Mic } from 'lucide-react';
import ChallengeBox, { ChallengeText } from '../shared/ChallengeBox';
import { checkReadingAnswer } from '../../utils/gameUtils';
import { useAutoOff } from '../shared/useAutoOff';

const WRONG_FLASH_MS = 500;
const SPEECH_STATUS = ['Listening...', 'Mic Off'];

// Reading battle: the player reads the word aloud. App.jsx listens and hits the mob; this
// panel only shows what was heard, flashes red for a wrong word, and offers the mic button.
// speech = { spokenText, isListening, onMicClick }
const ReadingPanel = ({ challenge, onAnswer, speech = {} }) => {
    const { spokenText, isListening, onMicClick } = speech;
    const [isWrong, setIsWrong] = useState(false);
    const [lastHeard, setLastHeard] = useState('');
    useAutoOff(isWrong, () => setIsWrong(false), WRONG_FLASH_MS);

    // Each new text heard is checked once, while rendering (no effect needed).
    // Same rule as App.jsx: homophones count, very short text is noise.
    if (spokenText && !SPEECH_STATUS.includes(spokenText) && spokenText !== lastHeard) {
        setLastHeard(spokenText);
        if (checkReadingAnswer(spokenText, challenge?.answer) === 'wrong') setIsWrong(true);
    }

    return (
        <>
            <ChallengeBox isWrong={isWrong}>
                <ChallengeText text={challenge?.question} />
                <div className={`absolute bottom-1 text-xs ${isWrong ? 'text-red-400' : 'text-gray-400'}`}>{spokenText || (isListening ? 'Listening...' : 'Mic Off')}</div>
            </ChallengeBox>
            <button onClick={onMicClick} className={`w-full text-center p-2 rounded border-2 transition-colors flex items-center justify-center gap-2 ${isListening ? 'border-red-500 bg-red-900/20' : 'border-gray-600 hover:bg-white/10'}`}>
                {isListening ? <Mic className="inline animate-pulse text-red-500" /> : <><Mic className="inline text-gray-500" /><span className="text-xs uppercase font-bold text-stone-400">Tap to Speak</span></>}
            </button>
            <button onClick={() => onAnswer(challenge?.answer)} className="mt-auto text-xs text-gray-500 underline hover:text-white self-center">Skip / Manual Success</button>
        </>
    );
};

export default ReadingPanel;
