import { useState } from 'react';
import ChallengeBox, { ChallengeText } from '../shared/ChallengeBox';
import { slotStateClass, useWrongFlash } from '../shared/useWrongFlash';

// Math battle: the player types the result, one slot per digit. A full wrong answer is a
// miss (onAnswer('WRONG')), unlike writing.
const MathPanel = ({ challenge, onAnswer }) => {
    const [input, setInput] = useState('');
    const { isWrong, inputRef, flashWrong } = useWrongFlash(() => setInput(''));
    const answer = String(challenge?.answer);

    const handleChange = (e) => {
        const val = e.target.value.replace(/[^0-9-]/g, '');
        setInput(val);
        if (val === answer) {
            onAnswer(val);
            setInput('');
        } else if (val.length === answer.length) {
            flashWrong();
            onAnswer('WRONG');
        }
    };

    return (
        <>
            <ChallengeBox><ChallengeText text={challenge?.question} /></ChallengeBox>
            <div className="relative w-full flex justify-center">
                <input ref={inputRef} type="text" inputMode="numeric" pattern="[0-9]*" value={input} onChange={handleChange} className="absolute inset-0 opacity-0 cursor-pointer" autoFocus maxLength={answer.length} disabled={isWrong} />
                <div className={`flex gap-2 ${isWrong ? 'animate-shake' : ''}`}>
                    {answer.split('').map((_char, i) => (
                        <div key={i} className={`w-10 h-12 border-b-4 flex items-center justify-center text-2xl font-mono font-bold text-white bg-black/20 rounded-t ${slotStateClass(isWrong, i < input.length)}`}>{input[i] || ''}</div>
                    ))}
                </div>
            </div>
        </>
    );
};

export default MathPanel;
