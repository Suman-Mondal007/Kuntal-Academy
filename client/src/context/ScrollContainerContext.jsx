import { createContext, useContext } from 'react';

const ScrollContainerContext = createContext(null);

export function ScrollContainerProvider({ scrollRef, children }) {
  return (
    <ScrollContainerContext.Provider value={scrollRef}>
      {children}
    </ScrollContainerContext.Provider>
  );
}

/**
 * Returns the ref object pointing to the portal's scrollable <main> element.
 * Falls back to null outside portal layouts (e.g., landing page).
 */
export function useScrollContainerRef() {
  return useContext(ScrollContainerContext);
}
