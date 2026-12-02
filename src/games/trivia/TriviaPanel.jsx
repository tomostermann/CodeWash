import React, { useState } from 'react';
import { playMismatch } from '../../utils/soundManager';

/**
 * Battle panel of the Trivia mini-game: the question and four answers.
 * A right answer hits the mob (onAnswer(answer)). A wrong one counts as a miss
 * (onAnswer('WRONG'), same rule as Math) and greys out that answer so the
 * player can try again on the same question.
 * The parent remounts the panel for each question (key), which clears the greyed answers.
 * @param {{ challenge: { question: string, answer: string, options: string[], category?: string }, onAnswer: (value: string) => void }} props
 */
const TriviaPanel = ({ challenge, onAnswer }) => {
    const [wrongOptions, setWrongOptions] = useState([]);
    const [shakeOption, setShakeOption] = useState(null);

    if (!challenge?.options) return null;

    const choose = (option) => {
        if (option === challenge.answer) {
            onAnswer(option);
            return;
        }
        playMismatch();
        setWrongOptions((previous) => [...previous, option]);
        setShakeOption(option);
        onAnswer('WRONG');
    };

    return (
        <div className="w-full flex flex-col gap-3" data-testid="trivia-panel">
            <div className="bg-black/40 rounded border-2 border-[#555] p-3 text-center">
                {challenge.category && (
                    <div className="text-xs uppercase tracking-wider text-teal-300 mb-1">{challenge.category}</div>
                )}
                <p className="text-white font-bold leading-snug" style={{ fontSize: 'clamp(0.9rem, 4vw, 1.25rem)' }}>
                    {challenge.question}
                </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
                {challenge.options.map((option) => {
                    const isWrong = wrongOptions.includes(option);
                    return (
                        <button
                            key={option}
                            type="button"
                            onClick={() => choose(option)}
                            disabled={isWrong}
                            className={`min-h-12 px-2 py-2 rounded border-2 text-white font-bold text-sm leading-tight transition-all ${
                                isWrong
                                    ? 'bg-red-900/40 border-red-700 text-red-300 line-through cursor-not-allowed'
                                    : 'bg-teal-700 border-teal-400 hover:bg-teal-600 shadow-[0_4px_0_#134e4a] active:shadow-none active:translate-y-[4px]'
                            } ${shakeOption === option ? 'animate-shake' : ''}`}
                        >
                            {option}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default TriviaPanel;
