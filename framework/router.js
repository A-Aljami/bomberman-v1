import { customEvents } from './custom-events';

class Router {
    constructor(routes = {}) {
        this.routes = routes;
        this.currentComponent = null;
        this.container = null;

        // Bind the handleRoute method to this instance
        this.handleRoute = this.handleRoute.bind(this);

        // Listen for popstate events (browser back/forward) via custom-events
        customEvents.addListener(window, 'popstate', this.handleRoute);
    }

    // Initialize router with container
    init(container) {
        this.container = container;
        this.handleRoute();
    }

    // Handle route changes
    handleRoute() {
        const path = window.location.pathname;
        const component = this.routes[path] || this.routes['*']; // Fallback to wildcard route

        if (component) {
            // Clear container
            while (this.container.firstChild) {
                this.container.removeChild(this.container.firstChild);
            }

            // Render new component
            this.currentComponent = component;
            if (typeof component === 'function') {
                component(this.container);
            } else {
                this.container.appendChild(component);
            }
        }
    }

    // Navigate to a new route
    navigate(path) {
        window.history.pushState({}, '', path);
        this.handleRoute();
    }

    // Add a new route
    addRoute(path, component) {
        this.routes[path] = component;
    }

    // Remove a route
    removeRoute(path) {
        delete this.routes[path];
    }
}

// Create a singleton router instance
const router = new Router();

export { Router, router };
