class Store {
    constructor(initialState = {}) {
        this.state = initialState;
        this.subscribers = new Set();
    }

    // Get current state
    getState() {
        return this.state;
    }

    // Subscribe to state changes
    subscribe(callback) {
        this.subscribers.add(callback);
        // Return unsubscribe function
        return () => this.subscribers.delete(callback);
    }

    // Update state and notify subscribers
    setState(newState) {
        this.state = { ...this.state, ...newState };
        this.notify();
    }

    // Notify all subscribers of state change
    notify() {
        this.subscribers.forEach(callback => callback(this.state));
    }
}

// Create a singleton store instance
const store = new Store();

export { Store, store };
