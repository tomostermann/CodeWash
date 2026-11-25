import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
    Menu, Sparkles, Gift, Maximize, Minimize, Settings, Bug
} from 'lucide-react';

// Modules
import GlobalStyles from './components/ui/GlobalStyles';
import SafeImage from './components/ui/SafeImage';
import PixelHeart from './components/ui/PixelHeart';
import ResetModal from './components/modals/ResetModal';
import BugReportModal from './components/modals/BugReportModal';
import SettingsDrawer from './components/drawers/SettingsDrawer';
import CosmeticsDrawer from './components/drawers/CosmeticsDrawer';
import MenuDrawer from './components/drawers/MenuDrawer';
import SkillCard from './components/skills/SkillCard';
import PhantomEvent from './components/PhantomEvent';
import AchievementToast from './components/ui/AchievementToast';

// Utils & Constants
import { getMobForSkill, getEncounterType, calculateMobHealth } from './utils/gameUtils';
import { 
    THEME_CONFIG, SKILL_DATA, 
    HOMOPHONES, HOSTILE_MOBS
} from './constants/gameData';
import { 
    getBGMManager, setSfxVolume, 
    playActionCardLeft, playActionCardRight, playClick, 
    playLevelUp, playNotification
} from './utils/soundManager';
import { recordLoginDate } from './utils/achievementUtils';
import { useServices } from './services/servicesContext';
import { useI18n } from './i18n/i18nContext';
import { STORAGE_KEYS } from './services/config';
import { DEFAULT_PARENT_STATUS, defaultProfileName, defaultProfileNames, useProfiles } from './hooks/useProfiles';
import { useCarousel } from './hooks/useCarousel';
import { useAchievements } from './hooks/useAchievements';
import { useAutoClear } from './hooks/useAutoClear';
import { usePersistence } from './hooks/usePersistence';
import { useBattle } from './hooks/useBattle';

// Parent verification privilege constants
const PARENT_PRIVILEGE_LEVEL = 200;
const PARENT_PRIVILEGE_DIFFICULTY = 7;
const PARENT_PRIVILEGE_BADGES = [1, 2, 3, 4, 5, 6, 7, 8];

// Voice recognition constants
const MIN_SPOKEN_TEXT_LENGTH = 2;
const MIC_OFF_TEXT = "Mic Off";

// Loot box message duration (ms)
const LOOT_BOX_DURATION = 4000;

const App = () => {
    const { storage, clock, random, speech } = useServices();
    const { t } = useI18n();
    const {
        currentProfile, setCurrentProfile, profileNames, renameProfile, parentStatus, setParentVerified,
    } = useProfiles();
    const {
        skills, setSkills, activeTheme, setActiveTheme, stats, setStats,
        selectedBorder, setSelectedBorder, borderColor, setBorderColor,
        loadProfile, getProfileStats,
    } = usePersistence(currentProfile);
    const { achievementToast, unlockedAchievements, checkAchievements } = useAchievements({ stats, skills });
    const [lootBox, setLootBox] = useState(null); 
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isCosmeticsOpen, setIsCosmeticsOpen] = useState(false);
    const [isResetOpen, setIsResetOpen] = useState(false);
    const [isBugReportOpen, setIsBugReportOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [spokenText, setSpokenText] = useState("");
    // The battle itself (state, hits, misses, deaths) lives in useBattle (task 20)
    const {
        battlingSkillId, challengeData, playerHealth, damageNumbers, bossHealing, showDeathOverlay, showLevelRestored,
        answer: handleSuccessHit, startBattle: beginBattle, endBattle: finishBattle, setSkillDifficulty,
    } = useBattle({
        skills, setSkills, setStats, checkAchievements, random, showLoot: setLootBox,
        // A new reading word must not be judged on what was heard for the previous one
        onNewChallenge: (challengeType) => { if (challengeType === 'reading') setSpokenText(''); },
    });
    const {
        isDragging, visibleItems, step, startDrag, moveDrag, endDrag, clickCard,
    } = useCarousel({
        items: SKILL_DATA,
        locked: Boolean(battlingSkillId),
        onStep: (direction) => (direction > 0 ? playActionCardRight() : playActionCardLeft()),
    });
    const [isFullscreen, setIsFullscreen] = useState(false);
    const recognitionRef = useRef(null);
    const challengeDataRef = useRef(null);
    const loginTrackedRef = useRef(false); // Track if we've already recorded today's login
    const [bgmVol, setBgmVol] = useState(0.3);
    const [sfxVol, setSfxVolState] = useState(0.5);
    const bgmManager = useRef(getBGMManager());
    
    
    // Calculate unlocked borders based on earned badges (memoized)
    const unlockedBorders = React.useMemo(() => {
        const unlockedBadges = new Set();
        // Tier to badge name mapping
        const tierToBadge = ['Wood', 'Stone', 'Gold', 'Iron', 'Emerald', 'Diamond', 'Netherite', 'Obsidian'];
        
        Object.values(skills).forEach(skill => {
            if (skill.earnedBadges && Array.isArray(skill.earnedBadges)) {
                skill.earnedBadges.forEach(tier => {
                    // Convert tier number to badge name (tier 1 = Wood = index 0)
                    if (tier >= 1 && tier <= 8) {
                        unlockedBadges.add(tierToBadge[tier - 1]);
                    }
                });
            }
            // Check for Star badge (level 180+) - this is awarded separately
            if (skill.level >= 180) {
                unlockedBadges.add('Star');
            }
        });
        return Array.from(unlockedBadges);
    }, [skills]);
    
    // Update BGM volume
    useEffect(() => { 
        bgmManager.current.setVolume(bgmVol); 
    }, [bgmVol]);
    
    // Update SFX volume in sound manager
    useEffect(() => {
        setSfxVolume(sfxVol);
    }, [sfxVol]);
    
    // Keep challengeDataRef in sync with challengeData state for voice listener
    useEffect(() => {
        challengeDataRef.current = challengeData;
    }, [challengeData]);
    
    // Listen for fullscreen changes
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, []);
    
    // Start BGM on first user interaction
    const startBGM = useCallback(() => {
        if (!bgmManager.current.isPlaying) {
            bgmManager.current.play();
        }
    }, []);

    // Toggle fullscreen mode
    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.warn('Failed to enter fullscreen:', err);
            });
        } else {
            document.exitFullscreen().catch(err => {
                console.warn('Failed to exit fullscreen:', err);
            });
        }
        playClick();
    };

    // Wrapper for setActiveTheme to track theme changes
    const handleThemeChange = useCallback((newTheme) => {
        if (newTheme !== activeTheme) {
            setActiveTheme(newTheme);
            setStats(prevStats => {
                const newStats = {
                    ...prevStats,
                    themeChanges: (prevStats.themeChanges || 0) + 1
                };
                
                // Check achievements
                setTimeout(() => {
                    checkAchievements(prevStats, newStats, skills, skills);
                }, 100);
                
                return newStats;
            });
        }
    }, [activeTheme, skills, checkAchievements]);
    
    // Wrapper for setSelectedBorder to track border changes
    const handleBorderChange = useCallback((newBorder) => {
        if (newBorder !== selectedBorder) {
            setSelectedBorder(newBorder);
            setStats(prevStats => {
                const newStats = {
                    ...prevStats,
                    borderChanges: (prevStats.borderChanges || 0) + 1
                };
                
                // Check achievements
                setTimeout(() => {
                    checkAchievements(prevStats, newStats, skills, skills);
                }, 100);
                
                return newStats;
            });
        }
    }, [selectedBorder, skills, checkAchievements]);

    // Award a free level from phantom click
    const handlePhantomLevelAward = (skillId) => {
        if (!skillId) return;
        
        // Play level up sound
        playLevelUp();
        
        setSkills(prev => {
            const current = prev[skillId];
            return {
                ...prev,
                [skillId]: {
                    ...current,
                    level: current.level + 1
                }
            };
        });
        
        // Show celebration notification
        const skillConfig = SKILL_DATA.find(s => s.id === skillId);
        if (skillConfig) {
            setLootBox({ 
                level: skills[skillId].level + 1, 
                skillName: skillConfig.fantasyName, 
                itemKey: 'phantomBonus', 
                img: HOSTILE_MOBS['Phantom']
            });
            playNotification();
        }
    };

    const startBattle = (id) => {
        const skill = SKILL_DATA.find(s => s.id === id); 
        beginBattle(id);
        playClick();
        startBGM(); // Start BGM on first battle (user interaction)
        if (skill.challengeType === 'reading' && speech.isAvailable()) startVoiceListener(id);
    };

    const endBattle = () => {
        console.log('[Battle] Ending battle, cleaning up speech recognition');
        finishBattle();
        stopVoiceRecognition();
        playClick();
    };

    const handleSwitchProfile = (newId) => {
        if (newId === currentProfile) return;
        playClick();
        // Same render as the profile change, or the save effects write the old
        // profile's values into the new one (DEBT-P-10).
        loadProfile(newId);
        setCurrentProfile(newId);
    };
    const handleRenameProfile = (id, newName) => {
        renameProfile(id, newName);
    };
    const handleParentVerified = (profileId, verified) => {
        setParentVerified(profileId, verified);
        
        if (verified && profileId === currentProfile) {
            // When parent verification passes, apply parent privileges to all skills
            setSkills(prev => {
                const updated = {};
                Object.keys(prev).forEach(skillId => {
                    const current = prev[skillId];
                    updated[skillId] = {
                        ...current,
                        level: PARENT_PRIVILEGE_LEVEL,
                        difficulty: PARENT_PRIVILEGE_DIFFICULTY,
                        earnedBadges: [...PARENT_PRIVILEGE_BADGES],
                        mobHealth: calculateMobHealth(PARENT_PRIVILEGE_DIFFICULTY, PARENT_PRIVILEGE_LEVEL),
                        mobMaxHealth: calculateMobHealth(PARENT_PRIVILEGE_DIFFICULTY, PARENT_PRIVILEGE_LEVEL)
                    };
                });
                return updated;
            });
            
            // Force a re-render to ensure UI immediately reflects the new levels
            setTimeout(() => {
                setSkills(current => ({ ...current }));
            }, 0);
        }
    };
    const handleReset = () => {
        // Remove skills data for current profile
        storage.remove(STORAGE_KEYS.skills(currentProfile));
        if (currentProfile === 1) storage.remove(STORAGE_KEYS.LEGACY_SKILLS);
        
        // Update parent status in storage directly
        const currentParentStatus = storage.get(STORAGE_KEYS.PARENT_STATUS);
        const parentStatusObj = currentParentStatus ? JSON.parse(currentParentStatus) : { ...DEFAULT_PARENT_STATUS };
        parentStatusObj[currentProfile] = false;
        storage.set(STORAGE_KEYS.PARENT_STATUS, JSON.stringify(parentStatusObj));
        
        // Update profile name in storage directly
        const currentProfileNames = storage.get(STORAGE_KEYS.PROFILE_NAMES);
        const profileNamesObj = currentProfileNames ? JSON.parse(currentProfileNames) : defaultProfileNames(t);
        profileNamesObj[currentProfile] = defaultProfileName(currentProfile, t);
        storage.set(STORAGE_KEYS.PROFILE_NAMES, JSON.stringify(profileNamesObj));
        
        window.location.reload();
    };

    // Helper function to stop and cleanup speech recognition
    // recognitionRef holds the handle returned by speech.listen(): { stop }.
    const stopVoiceRecognition = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            console.log('[Speech Recognition] Stopped');
            recognitionRef.current = null;
        }
        setIsListening(false);
        setSpokenText(MIC_OFF_TEXT);
    };

    const startVoiceListener = (targetId) => {
        if (!speech.isAvailable()) {
            console.warn('[Speech Recognition] Web Speech API not available');
            return;
        }
        
        // If recognition already exists and is active, don't reinitialize
        if (recognitionRef.current) {
            console.log('[Speech Recognition] Already initialized, skipping');
            return;
        }
        
        console.log('[Speech Recognition] Initializing for skill:', targetId);
        recognitionRef.current = speech.listen({
            onStart: () => {
                console.log('[Speech Recognition] Started listening');
                setIsListening(true);
                setSpokenText("Listening...");
            },
            onEnd: () => {
                console.log('[Speech Recognition] Ended');
                setIsListening(false);
                // Auto-restart if still in Reading challenge
                // Note: battlingSkillId is intentionally checked from closure - if battle has ended
                // by the time this timeout fires, we don't want to restart (which is the desired behavior)
                if (battlingSkillId === 'reading' || targetId === 'reading') {
                    // Small delay before restarting to avoid rapid restarts
                    setTimeout(() => {
                        // Double-check that we're still in reading challenge
                        if (battlingSkillId === 'reading') {
                            console.log('[Speech Recognition] Auto-restarting');
                            recognitionRef.current = null; // Clear ref to allow restart
                            startVoiceListener(targetId);
                        }
                    }, 100);
                } else {
                    setSpokenText(MIC_OFF_TEXT);
                }
            },
            onError: (code, kind) => {
                console.error('[Speech Recognition] Error:', code);
                if (code === 'no-speech') {
                    console.log('[Speech Recognition] No speech detected, continuing...');
                } else if (code === 'not-allowed') {
                    console.error('[Speech Recognition] Microphone permission denied');
                    setSpokenText("Mic permission denied");
                    setIsListening(false);
                } else {
                    console.error('[Speech Recognition] Error type:', code, kind);
                }
            },
            // t is already upper-cased and stripped of punctuation by the adapter.
            onResult: (t) => {
                console.log('[Speech Recognition] Recognized text:', t);
                setSpokenText(t);
                // Use the ref to get the CURRENT challenge data
                const currentChallenge = challengeDataRef.current;
                if (currentChallenge && currentChallenge.type === 'reading') {
                    if (t === currentChallenge.answer || HOMOPHONES[currentChallenge.answer]?.includes(t)) {
                        console.log('[Speech Recognition] Correct answer!');
                        handleSuccessHit(targetId || battlingSkillId);
                    } else if (t && t.length >= MIN_SPOKEN_TEXT_LENGTH) {
                        // Wrong answer - trigger error feedback
                        console.log('[Speech Recognition] Wrong answer');
                        handleSuccessHit(targetId || battlingSkillId, 'WRONG');
                    }
                }
            },
        });
        console.log('[Speech Recognition] Start command issued');
    };

    // Toggle mic on/off when mic button is clicked
    const toggleMicListener = (targetId) => {
        console.log('[Mic Toggle] isListening:', isListening);
        
        if (!speech.isAvailable()) {
            console.warn('[Mic Toggle] Web Speech API not available');
            setSpokenText("Mic not available");
            return;
        }
        
        // If currently listening, stop it
        if (recognitionRef.current && isListening) {
            console.log('[Mic Toggle] Stopping recognition');
            stopVoiceRecognition();
        } else {
            // If not listening, start it
            console.log('[Mic Toggle] Starting recognition');
            startVoiceListener(targetId);
        }
    };

    useAutoClear(lootBox, setLootBox, LOOT_BOX_DURATION);
    
    // Track login date (once per day)
    useEffect(() => {
        if (loginTrackedRef.current) return; // Skip if already tracked
        loginTrackedRef.current = true;
        
        // recordLoginDate adds today only once; returning prev skips the re-render.
        setStats(prev => {
            const loginDates = recordLoginDate(prev.loginDates || [], clock.today());
            return loginDates === prev.loginDates ? prev : { ...prev, loginDates };
        });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Run once on mount, guarded by loginTrackedRef
    
    const currentThemeData = THEME_CONFIG[activeTheme] || THEME_CONFIG.minecraft;
    const containerStyle = { ...currentThemeData.style, fontFamily: '"VT323", monospace' };

    // Helper to get the aura for the current mob encounter
    const getAuraForSkill = (skillConfig, userSkill) => {
        // Memory and Cleaning don't use auras
        if (skillConfig.id === 'memory' || skillConfig.id === 'cleaning') {
            return null;
        }
        
        const encounterType = getEncounterType(userSkill.level);
        
        if (encounterType === 'boss') {
            return userSkill.currentBossAura;
        }
        
        if (encounterType === 'miniboss') {
            return userSkill.currentMinibossAura;
        }
        
        // Combat skills have their own auras
        const combatSkillAuras = {
            'reading': userSkill.readingMobAura,
            'math': userSkill.mathMobAura,
            'writing': userSkill.writingMobAura,
            'patterns': userSkill.patternMobAura
        };
        
        return combatSkillAuras[skillConfig.id] || null;
    };

    return (
        <div className="min-h-screen overflow-hidden relative flex flex-col bg-cover bg-center bg-no-repeat font-sans text-stone-100" style={containerStyle}>
            <GlobalStyles />
            <div className="absolute inset-0 bg-black/30 pointer-events-none z-0"></div>
            
            {/* Top Left Buttons */}
            {/* Button dimensions: p-3 (12px) + icon(48px) + p-3 (12px) + border-2*2 (4px) = 76px + 8px gap = 84px spacing */}
            <button 
                onClick={() => { setIsMenuOpen(false); setIsCosmeticsOpen(false); setIsSettingsOpen(true); playClick(); }} 
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg" 
                style={{ top: '24px', left: '24px' }}
            >
                <Settings size={48} className="text-slate-400" />
            </button>
            <button 
                onClick={() => { setIsMenuOpen(false); setIsSettingsOpen(false); setIsCosmeticsOpen(true); playClick(); }} 
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg" 
                style={{ top: '24px', left: 'calc(24px + 76px + 12px)' }}
            >
                <Sparkles size={48} className="text-purple-400" />
            </button>
            
            {/* Player Health Display - Centered */}
            <div className="absolute z-40 flex gap-1.5" style={{ bottom: '20px', left: '50%', transform: 'translateX(-50%)' }}>{Array(10).fill(0).map((_, i) => (<PixelHeart key={i} size={48} filled={i < playerHealth} />))}</div>
            
            {/* Cosmetics drawer overlay - click to close */}
            {isCosmeticsOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40"
                    onClick={() => { setIsCosmeticsOpen(false); playClick(); }}
                />
            )}
            <CosmeticsDrawer 
                isOpen={isCosmeticsOpen} 
                activeTheme={activeTheme} 
                setActiveTheme={handleThemeChange}
                selectedBorder={selectedBorder}
                setSelectedBorder={handleBorderChange}
                borderColor={borderColor}
                setBorderColor={setBorderColor}
                unlockedBorders={unlockedBorders}
                unlockedAchievements={unlockedAchievements}
            />
            
            {/* Settings drawer overlay - click to close */}
            {isSettingsOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40"
                    onClick={() => { setIsSettingsOpen(false); playClick(); }}
                />
            )}
            <SettingsDrawer 
                isOpen={isSettingsOpen} 
                onReset={() => setIsResetOpen(true)} 
                bgmVol={bgmVol} 
                setBgmVol={setBgmVol} 
                sfxVol={sfxVol} 
                setSfxVol={setSfxVolState} 
                currentProfile={currentProfile} 
                onSwitchProfile={handleSwitchProfile} 
                profileNames={profileNames} 
                onRenameProfile={handleRenameProfile} 
                getProfileStats={getProfileStats} 
                parentStatus={parentStatus} 
                onParentVerified={handleParentVerified} 
                currentSkills={skills} 
            />
            <ResetModal isOpen={isResetOpen} onClose={() => setIsResetOpen(false)} onConfirm={handleReset} />
            <BugReportModal isOpen={isBugReportOpen} onClose={() => setIsBugReportOpen(false)} />
            
            {/* Top Right Buttons */}
            {/* Button dimensions: p-3 (12px) + icon(48px) + p-3 (12px) + border-2*2 (4px) = 76px + 8px gap = 84px spacing */}
            <button 
                onClick={toggleFullscreen} 
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg" 
                style={{ top: '24px', right: 'calc(24px + 76px + 12px)' }} 
                aria-label={isFullscreen ? t('menu.fullscreen.exit') : t('menu.fullscreen.enter')} 
                title={isFullscreen ? t('menu.fullscreen.exit') : t('menu.fullscreen.enter')}
            >
                {isFullscreen ? <Minimize size={48} /> : <Maximize size={48} />}
            </button>
            <button 
                onClick={() => { setIsSettingsOpen(false); setIsCosmeticsOpen(false); setIsMenuOpen(true); playClick(); }} 
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg" 
                style={{ top: '24px', right: '24px' }}
            >
                <Menu size={48} />
            </button>
            
            {/* Achievement drawer overlay - click to close */}
            {isMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40"
                    onClick={() => { setIsMenuOpen(false); playClick(); }}
                />
            )}
            <MenuDrawer isOpen={isMenuOpen} skills={skills} stats={stats} />
            
            {/* Bottom Right Bug Report Button */}
            <button 
                onClick={() => { setIsMenuOpen(false); setIsCosmeticsOpen(false); setIsSettingsOpen(false); setIsBugReportOpen(true); playClick(); }} 
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg" 
                style={{ bottom: '24px', right: '24px' }}
            >
                <Bug size={48} className="text-red-400" />
            </button>
            
            {/* Backdrop overlay when battling - click to exit */}
            {battlingSkillId && (
                <div
                    className="fixed inset-0 bg-black/50 z-40"
                    style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', minWidth: '100vw', minHeight: '100vh' }}
                    onClick={endBattle}
                />
            )}
            <main className="flex-1 relative flex flex-col items-center justify-center w-full">
                <div className="z-10 relative mb-[-30px] md:mb-[-50px] pointer-events-none opacity-90"><SafeImage src={currentThemeData.assets.logo} fallbackSrc="https://placehold.co/800x300/333/FFD700?text=LOGO+PLACEHOLDER&font=monsterrat" alt={t('menu.home.logoAlt')} className="w-[480px] md:w-[720px] lg:w-[960px] h-[105px] md:h-[158px] lg:h-[210px] object-contain drop-shadow-2xl" /></div>
                <h1 className="text-9xl text-yellow-400 tracking-widest uppercase mt-[-20px] mb-[95px] z-20 relative drop-shadow-[4px_4px_0_#000]" style={{ textShadow: '6px 6px 0 #000' }}>{t('menu.home.title')}</h1>
                
                {/* Left Chevron - Parenthesis style with gradient fade */}
                <button 
                    onClick={() => step(-1)} 
                    className="flex absolute left-0 z-30 items-center justify-center h-full"
                    style={{ 
                        background: 'linear-gradient(to right, rgba(100, 100, 100, 0.6), transparent)',
                        width: '80px',
                        padding: '0'
                    }}
                >
                    <svg 
                        width="60" 
                        height="450" 
                        viewBox="0 0 60 450" 
                        className="animate-chevron-left"
                        style={{ opacity: 0.8 }}
                    >
                        <path 
                            d="M 50 25 Q 15 225 50 425" 
                            stroke="rgba(150, 150, 150, 0.9)" 
                            strokeWidth="8" 
                            fill="none" 
                            strokeLinecap="round"
                        />
                    </svg>
                </button>
                
                {/* Right Chevron - Parenthesis style with gradient fade */}
                <button 
                    onClick={() => step(1)} 
                    className="flex absolute right-0 z-30 items-center justify-center h-full"
                    style={{ 
                        background: 'linear-gradient(to left, rgba(100, 100, 100, 0.6), transparent)',
                        width: '80px',
                        padding: '0'
                    }}
                >
                    <svg 
                        width="60" 
                        height="450" 
                        viewBox="0 0 60 450" 
                        className="animate-chevron-right"
                        style={{ opacity: 0.8 }}
                    >
                        <path 
                            d="M 10 25 Q 45 225 10 425" 
                            stroke="rgba(150, 150, 150, 0.9)" 
                            strokeWidth="8" 
                            fill="none" 
                            strokeLinecap="round"
                        />
                    </svg>
                </button>
                <div 
                    className={`relative w-full flex items-center justify-center perspective-1000 h-[650px] mb-12 ${battlingSkillId ? 'z-50' : ''}`}
                    style={{ cursor: battlingSkillId ? 'default' : (isDragging ? 'grabbing' : 'grab') }}
                    onMouseDown={(e) => startDrag(e.clientX)}
                    onMouseMove={(e) => moveDrag(e.clientX)}
                    onMouseUp={endDrag}
                    onMouseLeave={endDrag}
                    onTouchStart={(e) => startDrag(e.touches[0].clientX)}
                    onTouchMove={(e) => { e.preventDefault(); moveDrag(e.touches[0].clientX); }}
                    onTouchEnd={endDrag}
                >
                    {visibleItems.map((item) => {
                        const isItemBattling = item.offset === 0 && battlingSkillId === item.id;
                        // Calculate curved positioning based on offset
                        const getVerticalOffset = (offset) => {
                            if (offset === 0) return -55; // Center card lowered by 5px (was -60)
                            if (Math.abs(offset) === 1) return -30; // Adjacent cards at intermediate height
                            if (Math.abs(offset) === 2) return 20; // Outer cards at lowest position
                            return 75; // Hidden positions (±3) - off-screen, continuing the parabolic curve
                        };
                        const translateY = getVerticalOffset(item.offset);
                        // Add subtle rotation for 3D effect - negative values warp outward
                        const rotateX = Math.abs(item.offset) === 3 ? -12 : (Math.abs(item.offset) === 2 ? -8 : (Math.abs(item.offset) === 1 ? -4 : 0));
                        
                        return (
                        <div 
                            key={item.key} 
                            className="absolute transition-all duration-500 ease-out" 
                            style={{ 
                                transform: `translateX(${item.offset * 320}px) translateY(${translateY}px) rotateX(${rotateX}deg) scale(${item.offset === 0 ? 1.1 : 0.85})`, 
                                opacity: item.offset === 0 ? 1 : (Math.abs(item.offset) === 3 ? 0 : (Math.abs(item.offset) === 2 ? 0.3 : 0.6)), 
                                zIndex: isItemBattling ? 50 : (item.offset === 0 ? 20 : 10 - Math.abs(item.offset)), 
                                filter: item.offset === 0 ? 'none' : 'brightness(0.5) blur(1px)', 
                                cursor: item.offset !== 0 && !battlingSkillId ? 'pointer' : 'default',
                                // Smooth entry/exit transitions along the parabola
                                transitionTimingFunction: 'cubic-bezier(0.4, 0.0, 0.2, 1)'
                            }} 
                            onClick={() => clickCard(item.offset)}
                        >
                            <SkillCard 
                                config={item} data={skills[item.id]} themeData={currentThemeData} isCenter={item.offset === 0} isBattling={item.offset === 0 && battlingSkillId === item.id}
                                mobName={getMobForSkill(item, skills[item.id])} 
                                mobAura={getAuraForSkill(item, skills[item.id])}
                                challenge={challengeData} isListening={isListening} spokenText={spokenText} damageNumbers={damageNumbers.filter(d => d.skillId === item.id)}
                                onStartBattle={() => startBattle(item.id)} onEndBattle={endBattle}
                                onMathSubmit={(val) => handleSuccessHit(item.id, val)} onMicClick={() => toggleMicListener(item.id)}
                                difficulty={skills[item.id].difficulty || 1} 
                                setDifficulty={(newDiff) => setSkillDifficulty(item.id, newDiff)} 
                                unlockedDifficulty={Math.min(7, Math.floor(skills[item.id].level / 20) + 1)}
                                selectedBorder={selectedBorder}
                                borderColor={borderColor}
                                bossHealing={bossHealing === item.id}
                            />
                        </div>
                        );
                    })}
                </div>
            </main>
            {lootBox && <div className="fixed bottom-8 left-1/2 z-50 animate-toast w-full max-w-2xl pointer-events-none transform -translate-x-1/2"><div className="bg-black/80 border-4 border-yellow-500 rounded-full p-4 px-12 flex items-center justify-between shadow-[0_0_30px_rgba(255,215,0,0.6)] backdrop-blur-md mx-4"><div className="flex items-center gap-4"><div className="bg-yellow-500/20 p-3 rounded-full border-2 border-yellow-400"><Gift size={32} className="text-yellow-300 animate-bounce" /></div><div className="text-left"><h2 className="text-2xl text-yellow-400 font-bold leading-none mb-1">{t('menu.lootBox.levelReached', { level: lootBox.level })}</h2><p className="text-stone-300 text-sm">{lootBox.skillName}</p></div></div><div className="text-right pl-8 border-l-2 border-stone-600 flex items-center gap-4"><SafeImage src={lootBox.img} alt={t('menu.lootBox.badgeAlt')} className="w-12 h-12 object-contain" /><div><p className="text-stone-400 text-xs uppercase tracking-wider">{t('menu.lootBox.unlocked')}</p><p className="text-2xl text-green-400 font-bold">{t(`menu.lootBox.${lootBox.itemKey}`)}</p></div></div></div></div>}
            
            {/* Achievement Toast */}
            {achievementToast && (
                <AchievementToast 
                    achievementId={achievementToast.achievementId}
                    tierIndex={achievementToast.tierIndex}
                />
            )}
            
            {/* Death Overlay - Minecraft-style YOU DIED screen */}
            {showDeathOverlay && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-red-900/60 animate-pulse pointer-events-none">
                    <div className="text-center">
                        <h1 className="text-8xl font-bold text-red-500 drop-shadow-[0_0_20px_rgba(255,0,0,0.8)]" style={{ textShadow: '4px 4px 0 #000, -2px -2px 0 #000' }}>
                            {t('menu.death.title')}
                        </h1>
                        <p className="text-2xl text-red-300 mt-4">{t('menu.death.levelLost')}</p>
                        <p className="text-lg text-stone-400 mt-2">{t('menu.death.rest')}</p>
                    </div>
                </div>
            )}
            
            {/* Level Restored celebration */}
            {showLevelRestored && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
                    <div className="text-center animate-bounce">
                        <h1 className="text-6xl font-bold text-green-400 drop-shadow-[0_0_20px_rgba(0,255,0,0.8)]" style={{ textShadow: '4px 4px 0 #000' }}>
                            {t('menu.restored.title')}
                        </h1>
                        <p className="text-2xl text-yellow-400 mt-4">{t('menu.restored.welcome')}</p>
                    </div>
                </div>
            )}
            
            {/* Phantom Fly-By Bonus Event */}
            <PhantomEvent 
                battlingSkillId={battlingSkillId} 
                onAwardLevel={handlePhantomLevelAward}
                onPhantomCaught={() => {
                    setStats(prevStats => {
                        const newStats = {
                            ...prevStats,
                            phantomsCaught: (prevStats.phantomsCaught || 0) + 1
                        };
                        
                        // Check achievements
                        setTimeout(() => {
                            checkAchievements(prevStats, newStats, skills, skills);
                        }, 100);
                        
                        return newStats;
                    });
                }}
            />
        </div>
    );
};

export default App;