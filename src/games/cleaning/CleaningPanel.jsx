import { useState } from 'react';
import ChallengeBox, { ChallengeText } from '../shared/ChallengeBox';
import ParentalVerificationModal from '../../components/ui/ParentalVerificationModal';
import { useI18n } from '../../i18n/i18nContext';

// Cleaning battle: a real-life chore. "Complete!" asks a parent to confirm before the
// mob is hit (the modal renders in its own portal, outside the scaled battle card).
const CleaningPanel = ({ challenge, onAnswer }) => {
    const { t } = useI18n();
    const [showParentalModal, setShowParentalModal] = useState(false);

    const handleVerified = () => {
        setShowParentalModal(false);
        onAnswer(challenge?.answer);
    };

    return (
        <>
            <ChallengeBox><ChallengeText text={t('games.cleaning.question')} /></ChallengeBox>
            <button onClick={() => setShowParentalModal(true)} className="w-full bg-green-600 hover:bg-green-500 text-white text-3xl font-bold py-4 rounded shadow-[0_4px_0_#166534] active:shadow-none active:translate-y-[4px] transition-all">{t('games.cleaning.complete')}</button>
            <ParentalVerificationModal isOpen={showParentalModal} onClose={() => setShowParentalModal(false)} onVerified={handleVerified} />
        </>
    );
};

export default CleaningPanel;
