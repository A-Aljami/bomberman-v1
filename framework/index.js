import { Element, createElement, render, updateElement, createTextElement, createFragment } from './dom';
import { Store, store } from './state';
import { Router, router } from './router';
import { EventBus, eventBus, eventHandlers } from './event';
import { customEvents, customEventTypes } from './custom-events';

// Export all framework components
export {
    // DOM
    Element,
    createElement,
    render,
    updateElement,
    createTextElement,
    createFragment,
    
    // State Management
    Store,
    store,
    
    // Routing
    Router,
    router,
    
    // Events
    EventBus,
    eventBus,
    eventHandlers,
    customEvents,
    customEventTypes
};

// Export a default object with commonly used components
export default {
    createElement,
    render,
    updateElement,
    createTextElement,
    createFragment,
    store,
    router,
    eventBus,
    eventHandlers,
    customEvents,
    customEventTypes
};
