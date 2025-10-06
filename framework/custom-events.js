// Custom Event Handling System
// This replaces addEventListener with a custom implementation

class CustomEventManager {
    constructor() {
        this.eventListeners = new Map(); // element -> Map(eventType -> Set(callbacks))
        this.eventId = 0;
    }

    // Add event listener (replaces addEventListener)
    addListener(element, eventType, callback, options = {}) {
        if (!this.eventListeners.has(element)) {
            this.eventListeners.set(element, new Map());
        }

        const elementListeners = this.eventListeners.get(element);
        if (!elementListeners.has(eventType)) {
            elementListeners.set(eventType, new Set());
            // Add native event listener for this event type
            element.addEventListener(eventType, (event) => {
                const listeners = elementListeners.get(eventType);
                for (const listener of listeners) {
                    try {
                        listener.callback(event);
                    } catch (error) {
                        console.error('Error in custom event handler:', error);
                    }
                }
            }, options);
        }

        const eventId = ++this.eventId;
        const wrappedCallback = this.wrapCallback(callback, eventId, options);
        
        elementListeners.get(eventType).add({
            id: eventId,
            callback: wrappedCallback,
            originalCallback: callback,
            options
        });

        // Store event ID on element for cleanup
        if (!element._customEventIds) {
            element._customEventIds = new Set();
        }
        element._customEventIds.add(eventId);

        return eventId;
    }

    // Remove event listener (replaces removeEventListener)
    removeListener(element, eventType, callback) {
        if (!this.eventListeners.has(element)) return;

        const elementListeners = this.eventListeners.get(element);
        if (!elementListeners.has(eventType)) return;

        const listeners = elementListeners.get(eventType);
        for (const listener of listeners) {
            if (listener.originalCallback === callback) {
                listeners.delete(listener);
                if (element._customEventIds) {
                    element._customEventIds.delete(listener.id);
                }
                break;
            }
        }

        // Clean up empty sets
        if (listeners.size === 0) {
            elementListeners.delete(eventType);
        }
        if (elementListeners.size === 0) {
            this.eventListeners.delete(element);
        }
    }

    // Wrap callback with custom event handling
    wrapCallback(callback, eventId, options) {
        return (event) => {
            // Build a lightweight wrapper that preserves important props like key
            const customEvent = {
                // Keyboard event essentials
                key: event.key,
                code: event.code,
                keyCode: event.keyCode,
                which: event.which,
                altKey: event.altKey,
                ctrlKey: event.ctrlKey,
                shiftKey: event.shiftKey,
                metaKey: event.metaKey,
                // Mouse/touch scroll basics (non-exhaustive but safe)
                clientX: event.clientX,
                clientY: event.clientY,
                deltaX: event.deltaX,
                deltaY: event.deltaY,
                // Core Event fields
                target: event.target,
                currentTarget: event.currentTarget,
                type: event.type,
                // Methods proxied to native event
                preventDefault: () => event.preventDefault(),
                stopPropagation: () => event.stopPropagation(),
                stopImmediatePropagation: () => event.stopImmediatePropagation(),
                // Custom metadata
                customEventId: eventId,
                originalEvent: event
            };

            // Handle once option
            if (options.once) {
                this.removeListener(event.currentTarget, event.type, callback);
            }

            // Handle passive option
            if (options.passive) {
                // Don't call preventDefault in passive listeners
                const originalPreventDefault = customEvent.preventDefault;
                customEvent.preventDefault = () => {
                    console.warn('preventDefault() called on passive listener');
                };
            }

            // Call the original callback
            try {
                callback(customEvent);
            } catch (error) {
                console.error('Error in custom event handler:', error);
            }
        };
    }

    // Dispatch custom event (replaces dispatchEvent)
    dispatchEvent(element, eventType, eventData = {}) {
        if (!this.eventListeners.has(element)) return;

        const elementListeners = this.eventListeners.get(element);
        if (!elementListeners.has(eventType)) return;

        const listeners = elementListeners.get(eventType);
        const customEvent = {
            target: element,
            currentTarget: element,
            type: eventType,
            ...eventData,
            preventDefault: () => {},
            stopPropagation: () => {},
            stopImmediatePropagation: () => {},
            customEventId: 'dispatched'
        };

        for (const listener of listeners) {
            try {
                listener.callback(customEvent);
            } catch (error) {
                console.error('Error in custom event handler:', error);
            }
        }
    }

    // Remove all listeners for an element
    removeAllListeners(element) {
        if (this.eventListeners.has(element)) {
            this.eventListeners.delete(element);
        }
        if (element._customEventIds) {
            element._customEventIds.clear();
        }
    }

    // Get all listeners for debugging
    getListeners(element, eventType = null) {
        if (!this.eventListeners.has(element)) return [];

        const elementListeners = this.eventListeners.get(element);
        if (eventType) {
            return elementListeners.has(eventType) ? 
                Array.from(elementListeners.get(eventType)) : [];
        }

        const allListeners = [];
        for (const [type, listeners] of elementListeners) {
            allListeners.push(...Array.from(listeners));
        }
        return allListeners;
    }
}

// Create global instance
const customEventManager = new CustomEventManager();

// Custom event functions that replace native methods
export const customEvents = {
    // Add event listener (replaces addEventListener)
    addListener(element, eventType, callback, options = {}) {
        return customEventManager.addListener(element, eventType, callback, options);
    },

    // Remove event listener (replaces removeEventListener)
    removeListener(element, eventType, callback) {
        return customEventManager.removeListener(element, eventType, callback);
    },

    // Dispatch event (replaces dispatchEvent)
    dispatchEvent(element, eventType, eventData = {}) {
        return customEventManager.dispatchEvent(element, eventType, eventData);
    },

    // Remove all listeners for an element
    removeAllListeners(element) {
        return customEventManager.removeAllListeners(element);
    },

    // Get listeners for debugging
    getListeners(element, eventType = null) {
        return customEventManager.getListeners(element, eventType);
    }
};

// Enhanced event handling with custom event types
export const customEventTypes = {
    // Custom click with additional data
    click: (element, callback, options = {}) => {
        return customEvents.addListener(element, 'click', callback, options);
    },

    // Custom input with debouncing
    input: (element, callback, options = {}) => {
        const debounceTime = options.debounce || 0;
        if (debounceTime > 0) {
            let timeout;
            const debouncedCallback = (event) => {
                clearTimeout(timeout);
                timeout = setTimeout(() => callback(event), debounceTime);
            };
            return customEvents.addListener(element, 'input', debouncedCallback, options);
        }
        return customEvents.addListener(element, 'input', callback, options);
    },

    // Custom keydown with key filtering
    keydown: (element, callback, options = {}) => {
        const keyFilter = options.key;
        const wrappedCallback = (event) => {
            if (!keyFilter || event.key === keyFilter) {
                callback(event);
            }
        };
        return customEvents.addListener(element, 'keydown', wrappedCallback, options);
    },

    // Custom scroll with throttling
    scroll: (element, callback, options = {}) => {
        const throttleTime = options.throttle || 0;
        if (throttleTime > 0) {
            let lastCall = 0;
            const throttledCallback = (event) => {
                const now = Date.now();
                if (now - lastCall >= throttleTime) {
                    lastCall = now;
                    callback(event);
                }
            };
            return customEvents.addListener(element, 'scroll', throttledCallback, options);
        }
        return customEvents.addListener(element, 'scroll', callback, options);
    },

    // Custom change event
    change: (element, callback, options = {}) => {
        return customEvents.addListener(element, 'change', callback, options);
    },

    // Custom submit event
    submit: (element, callback, options = {}) => {
        return customEvents.addListener(element, 'submit', callback, options);
    },

    // Custom focus events
    focus: (element, callback, options = {}) => {
        return customEvents.addListener(element, 'focus', callback, options);
    },

    blur: (element, callback, options = {}) => {
        return customEvents.addListener(element, 'blur', callback, options);
    },

    // Custom mouse events
    mouseover: (element, callback, options = {}) => {
        return customEvents.addListener(element, 'mouseover', callback, options);
    },

    mouseout: (element, callback, options = {}) => {
        return customEvents.addListener(element, 'mouseout', callback, options);
    },

    // Custom double click
    dblclick: (element, callback, options = {}) => {
        return customEvents.addListener(element, 'dblclick', callback, options);
    }
};

export default customEvents;