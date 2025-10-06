import { customEvents } from './custom-events';

class EventBus {
    constructor() {
        this.events = new Map();
    }

    // Subscribe to an event
    on(eventName, callback) {
        if (!this.events.has(eventName)) {
            this.events.set(eventName, new Set());
        }
        this.events.get(eventName).add(callback);

        // Return unsubscribe function
        return () => this.off(eventName, callback);
    }

    // Unsubscribe from an event
    off(eventName, callback) {
        if (this.events.has(eventName)) {
            this.events.get(eventName).delete(callback);
        }
    }

    // Emit an event
    emit(eventName, data) {
        if (this.events.has(eventName)) {
            this.events.get(eventName).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in event handler for ${eventName}:`, error);
                }
            });
        }
    }
}

// Create a singleton event bus
const eventBus = new EventBus();

// Event handling utilities
const eventHandlers = {
    // Create a debounced event handler
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Create a throttled event handler
    throttle(func, limit) {
        let inThrottle;
        return function executedFunction(...args) {
            if (!inThrottle) {
                func(...args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    // Create a custom event handler with automatic cleanup via custom-events
    createHandler(element, eventName, handler, options = {}) {
        const { debounce: debounceTime, throttle: throttleTime, once, passive } = options;

        let finalHandler = handler;
        if (debounceTime) {
            finalHandler = this.debounce(handler, debounceTime);
        } else if (throttleTime) {
            finalHandler = this.throttle(handler, throttleTime);
        }

        // Use custom-events manager
        customEvents.addListener(element, eventName, finalHandler, { once, passive });

        // Return cleanup function using custom-events
        return () => customEvents.removeListener(element, eventName, finalHandler);
    }
};

export { EventBus, eventBus, eventHandlers };
