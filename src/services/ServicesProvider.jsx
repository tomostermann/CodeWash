import { useMemo } from 'react';
import { createServices, ServicesContext } from './servicesContext.js';

/**
 * Gives services to every component below it. Services not passed stay the real ones,
 * so a test can replace only the storage, or only the clock.
 * Pass a stable object (created once, outside the render): a new object on every render
 * creates a new context value and re-renders every component that reads it.
 * @param {{ services?: object, children: React.ReactNode }} props
 */
const ServicesProvider = ({ services, children }) => {
    const value = useMemo(() => createServices(services), [services]);
    return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
};

export default ServicesProvider;
