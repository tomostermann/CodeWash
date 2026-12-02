// Dark box that shows the challenge (word, sum, picture) above the answer area.
// Shared by the reading, math, writing and cleaning panels.
const ChallengeBox = ({ isWrong = false, children }) => (
    <div className={`flex-1 bg-black/40 rounded border-2 flex items-center justify-center mb-3 p-2 relative overflow-hidden w-full ${isWrong ? 'border-red-500 bg-red-900/30 animate-shake' : 'border-[#555]'}`}>
        {children}
    </div>
);

// The challenge's text, sized to always fit the box ("Write: " is a leftover prefix).
export const ChallengeText = ({ text }) => (
    <span
        className="text-white font-bold tracking-wider px-2"
        style={{ fontSize: 'clamp(1rem, 8vw, 2.5rem)', maxWidth: '100%', wordBreak: 'break-word', textAlign: 'center', lineHeight: '1.2' }}
    >
        {text?.replace('Write: ', '') || ''}
    </span>
);

export default ChallengeBox;
