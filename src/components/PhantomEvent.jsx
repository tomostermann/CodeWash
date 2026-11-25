import { useState, useEffect, useRef, useCallback } from 'react';
import { HOSTILE_MOBS } from '../constants/gameData';
import { playSuccessfulHit } from '../utils/soundManager';
import { useI18n } from '../i18n/i18nContext';
import { STORAGE_KEYS } from '../services/config.js';
import { useServices } from '../services/servicesContext.js';

const MIN_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes
const MAX_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
const FLIGHT_DURATION_MS = 8000; // 8 seconds to cross the screen (slow enough for a child to click)
const PHANTOM_OFFSCREEN_LEFT = '-120px'; // Start position offscreen on the left

const PhantomEvent = ({ battlingSkillId, onAwardLevel, onPhantomCaught }) => {
    const { t } = useI18n();
    const { storage, clock, random } = useServices();
    const [isActive, setIsActive] = useState(false);
    const [fromLeft, setFromLeft] = useState(true);
    const [clicked, setClicked] = useState(false);
    const timeoutRef = useRef(null);
    const flightTimeoutRef = useRef(null);
    const spawnPhantomRef = useRef(null);

    // Schedule the next phantom spawn
    const scheduleNextSpawn = useCallback(() => {
        const lastSpawn = parseInt(storage.get(STORAGE_KEYS.PHANTOM_LAST_SPAWN) || '0', 10);
        const timeSinceLastSpawn = clock.now() - lastSpawn;
        
        // Calculate how long until we can spawn again
        let delay;
        if (timeSinceLastSpawn >= MIN_COOLDOWN_MS) {
            // Cooldown has passed, spawn after a random delay (0 to 5 minutes)
            delay = random.next() * (MAX_COOLDOWN_MS - MIN_COOLDOWN_MS);
        } else {
            // Wait for minimum cooldown plus some random extra time
            delay = (MIN_COOLDOWN_MS - timeSinceLastSpawn) + random.next() * (MAX_COOLDOWN_MS - MIN_COOLDOWN_MS);
        }

        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
            if (spawnPhantomRef.current) {
                spawnPhantomRef.current();
            }
        }, delay);
    }, [storage, clock, random]);

    // Spawn the phantom
    const spawnPhantom = useCallback(() => {
        // Randomly choose direction
        const startFromLeft = random.next() > 0.5;
        setFromLeft(startFromLeft);
        setClicked(false);
        setIsActive(true);
        
        // Record spawn time
        storage.set(STORAGE_KEYS.PHANTOM_LAST_SPAWN, clock.now());

        // Set timeout for when phantom reaches the other side
        if (flightTimeoutRef.current) {
            clearTimeout(flightTimeoutRef.current);
        }
        flightTimeoutRef.current = setTimeout(() => {
            setIsActive(false);
            scheduleNextSpawn();
        }, FLIGHT_DURATION_MS);
    }, [storage, clock, random, scheduleNextSpawn]);

    // Keep ref updated
    useEffect(() => {
        spawnPhantomRef.current = spawnPhantom;
    }, [spawnPhantom]);

    // Handle click on phantom
    const handleClick = useCallback(() => {
        if (clicked) return; // Prevent multiple clicks
        
        setClicked(true);
        
        // Play successful hit sound
        playSuccessfulHit();
        
        // Track phantom caught
        if (onPhantomCaught) {
            onPhantomCaught();
        }
        
        // Award level if skill is active
        if (battlingSkillId) {
            onAwardLevel(battlingSkillId);
        }
        
        // Remove phantom after brief delay for visual feedback
        setTimeout(() => {
            setIsActive(false);
            if (flightTimeoutRef.current) {
                clearTimeout(flightTimeoutRef.current);
            }
            scheduleNextSpawn();
        }, 200);
    }, [clicked, battlingSkillId, onAwardLevel, onPhantomCaught, scheduleNextSpawn]);

    // Initialize on mount
    useEffect(() => {
        scheduleNextSpawn();
        
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            if (flightTimeoutRef.current) {
                clearTimeout(flightTimeoutRef.current);
            }
        };
    }, [scheduleNextSpawn]);

    if (!isActive) return null;

    const phantomSrc = HOSTILE_MOBS['Phantom'];

    return (
        <div
            className="fixed top-4 z-[9999] cursor-pointer select-none"
            style={{
                left: fromLeft ? PHANTOM_OFFSCREEN_LEFT : 'calc(100vw)',
                animation: `${fromLeft ? 'phantomFlyLeft' : 'phantomFlyRight'} ${FLIGHT_DURATION_MS}ms linear forwards`,
                opacity: clicked ? 0 : 1,
                transition: 'opacity 0.2s ease-out',
            }}
            onClick={handleClick}
        >
            <div style={{ transform: fromLeft ? 'scaleX(-1)' : 'scaleX(1)' }}>
                <img
                    key={`phantom-${fromLeft}`}
                    src={phantomSrc}
                    alt={t('menu.phantom.alt')}
                    className="w-24 h-24 object-contain drop-shadow-[0_0_10px_rgba(100,200,255,0.8)]"
                    draggable={false}
                />
            </div>
            {clicked && (
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-yellow-400 text-2xl font-bold animate-bounce drop-shadow-[0_0_5px_rgba(255,215,0,0.8)]">
                        {t('menu.phantom.levelUp')}
                    </span>
                </div>
            )}
        </div>
    );
};

export default PhantomEvent;
