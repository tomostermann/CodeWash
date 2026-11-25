import { Fragment, useState } from 'react';
import SafeImage from '../../components/ui/SafeImage';
import ChallengeBox from '../shared/ChallengeBox';
import { slotStateClass, useWrongFlash } from '../shared/useWrongFlash';

// Writing battle: the player spells the pictured item, spaces skipped. A wrong word only
// shakes the slots: it is not a miss (no onAnswer('WRONG')), unlike math.
const WritingPanel = ({ challenge, onAnswer }) => {
    const [input, setInput] = useState('');
    const { isWrong, inputRef, flashWrong } = useWrongFlash(() => setInput(''));
    const answer = challenge?.answer ?? '';
    const answerNoSpaces = answer.replace(/\s/g, '');
    const slotSize = answerNoSpaces.length > 6 ? 'w-7 h-9 text-lg' : 'w-10 h-12 text-2xl';

    const handleChange = (e) => {
        const val = e.target.value.toUpperCase().replace(/\s/g, '');
        setInput(val);
        if (val === answerNoSpaces) {
            onAnswer(val);
            setInput('');
        } else if (val.length === answerNoSpaces.length) {
            flashWrong();
        }
    };

    // One slot per letter, a gap for each space; letterIndex skips the spaces.
    let letterIndex = 0;
    const slots = answer.split('').map((char, i) => {
        if (char === ' ') return <div key={i} className={answerNoSpaces.length > 6 ? 'w-7' : 'w-10'}></div>;
        const index = letterIndex++;
        return (
            <div key={i} className={`${slotSize} border-b-4 flex items-center justify-center font-mono font-bold text-white bg-black/20 rounded-t ${slotStateClass(isWrong, index < input.length)}`}>
                {input[index] || ''}
            </div>
        );
    });

    return (
        <>
            <ChallengeBox>
                <div className="flex items-center justify-center gap-2">
                    {challenge?.images?.map((img, idx) => (
                        <Fragment key={idx}>
                            {idx > 0 && <span className="text-3xl text-yellow-400 font-bold">+</span>}
                            <SafeImage src={img} className="w-24 h-24 object-contain animate-bob" />
                        </Fragment>
                    ))}
                </div>
            </ChallengeBox>
            <div className="relative w-full flex justify-center">
                <input ref={inputRef} type="text" value={input} onChange={handleChange} className="absolute inset-0 opacity-0 cursor-pointer" autoFocus maxLength={answerNoSpaces.length} disabled={isWrong} />
                <div className={`flex gap-1 flex-wrap justify-center ${isWrong ? 'animate-shake' : ''}`}>{slots}</div>
            </div>
        </>
    );
};

export default WritingPanel;
