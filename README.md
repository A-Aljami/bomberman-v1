# CSS Organization

This folder contains all the CSS styles for the Bomberman game application.

## Files

### `index.css`
- Styles for the main menu page (`index.html`)
- Contains basic layout, typography, and button styles
- Uses a dark theme with blue accent colors

### `game.css`
- Styles for the main game page (`game.html`)
- Contains all game-specific styles including:
  - Map tiles and layout
  - Player controls and buttons
  - Bomb animations and effects
  - Game UI elements
  - Responsive design elements

## Structure

- **Base styles**: Body, containers, typography
- **Layout components**: Game map, controls, player info
- **Interactive elements**: Buttons, hover effects, animations
- **Game-specific styles**: Tiles, players, bombs, explosions

## Usage

Each HTML file links to its corresponding CSS file:
- `index.html` → `./css/index.css`
- `game.html` → `./css/game.css`

## Benefits of Separation

1. **Maintainability**: Easier to find and modify specific styles
2. **Reusability**: CSS can be reused across multiple pages
3. **Performance**: Better caching and loading optimization
4. **Organization**: Cleaner, more professional code structure
5. **Collaboration**: Multiple developers can work on different CSS files
