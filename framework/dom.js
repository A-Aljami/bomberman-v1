import { customEvents } from './custom-events';

class Element {
    constructor(tag, attrs = {}, children = []) {
        this.tag = tag;
        this.attrs = attrs;
        this.children = children;
        this.element = null;
        this.key = attrs.key || null; // For efficient updates
    }

    // Create actual DOM element
    create() {
        this.element = document.createElement(this.tag);

        // Set attributes
        this.setAttributes(this.attrs);

        // Create and append children
        this.children.forEach(child => {
            if (child instanceof Element) {
                this.element.appendChild(child.create());
            } else if (typeof child === 'string' || typeof child === 'number') {
                this.element.appendChild(document.createTextNode(child));
            }
        });

        return this.element;
    }

    // Set attributes on element
    setAttributes(attrs) {
        Object.entries(attrs).forEach(([key, value]) => {
            if (key === 'className') {
                this.element.className = value;
            } else if (key === 'key') {
                // Skip key attribute as it's used internally
                return;
            } else if (key.startsWith('on')) {
                // Handle events via custom-events
                const eventName = key.slice(2).toLowerCase();
                customEvents.addListener(this.element, eventName, value);
            } else {
                this.element.setAttribute(key, value);
            }
        });
    }

    // Update element attributes efficiently
    updateAttrs(newAttrs) {
        const oldAttrs = this.attrs;

        // Remove old event listeners via custom-events
        Object.entries(oldAttrs).forEach(([key, value]) => {
            if (key.startsWith('on')) {
                const eventName = key.slice(2).toLowerCase();
                customEvents.removeListener(this.element, eventName, value);
            }
        });

        // Set new attributes
        this.setAttributes(newAttrs);
        this.attrs = { ...this.attrs, ...newAttrs };
    }

    // Update element children efficiently
    updateChildren(newChildren) {
        // Simple diffing - clear and recreate for now
        // In a more sophisticated implementation, you'd do proper diffing
        while (this.element.firstChild) {
            this.element.removeChild(this.element.firstChild);
        }

        // Add new children
        newChildren.forEach(child => {
            if (child instanceof Element) {
                this.element.appendChild(child.create());
            } else if (typeof child === 'string' || typeof child === 'number') {
                this.element.appendChild(document.createTextNode(child));
            }
        });

        this.children = newChildren;
    }

    // Update the entire element
    update(newAttrs, newChildren) {
        if (newAttrs) {
            this.updateAttrs(newAttrs);
        }
        if (newChildren) {
            this.updateChildren(newChildren);
        }
    }
}

// Helper function to create elements
function createElement(tag, attrs = {}, ...children) {
    return new Element(tag, attrs, children.flat());
}

// Helper function to render element to DOM
function render(element, container) {
    // Clear container
    while (container.firstChild) {
        container.removeChild(container.firstChild);
    }

    if (element instanceof Element) {
        container.appendChild(element.create());
    } else if (typeof element === 'string' || typeof element === 'number') {
        container.appendChild(document.createTextNode(element));
    }
}

// Helper function to update existing element
function updateElement(oldElement, newElement, container) {
    if (oldElement && newElement && oldElement.tag === newElement.tag) {
        // Update in place
        newElement.element = oldElement.element;
        newElement.update(newElement.attrs, newElement.children);
        return newElement;
    } else {
        // Replace element
        render(newElement, container);
        return newElement;
    }
}

// Helper function to create text element
function createTextElement(text) {
    return document.createTextNode(text);
}

// Helper function to create fragment
function createFragment(...children) {
    const fragment = document.createDocumentFragment();
    children.forEach(child => {
        if (child instanceof Element) {
            fragment.appendChild(child.create());
        } else if (typeof child === 'string' || typeof child === 'number') {
            fragment.appendChild(document.createTextNode(child));
        }
    });
    return fragment;
}

export { Element, createElement, render, updateElement, createTextElement, createFragment };
