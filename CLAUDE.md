# CLAUDE.md

This file provides guidance to AI assistants working on this repository.

## Project Overview

Daily Weather is a static frontend weather application built with vanilla HTML, CSS, and JavaScript. It displays real-time weather conditions and a 7-day forecast using the Open-Meteo API. There is no backend, no build system, and no package manager.

## Repository Structure

```
/
├── index.html    # Single-page HTML structure (search bar, weather display, forecast)
├── script.js     # All application logic: API calls, DOM manipulation, event handling
├── styles.css    # Complete styling with responsive design (mobile breakpoint at 600px)
└── README.md     # User-facing documentation
```

This is a flat repository with all source files in the root directory.

## Development

### Running the Project

Open `index.html` directly in a browser. No install, build, or server step is required.

### Build System

None. There is no package.json, no bundler, and no transpilation. The code runs directly in the browser as-is.

### Testing

There are no automated tests or testing frameworks configured.

### Linting / Formatting

There are no linters or formatters configured (no ESLint, Prettier, etc.).

## Architecture

### Data Flow

1. User searches a city or clicks "Use My Location"
2. `getWeatherByCity(city)` calls the Open-Meteo Geocoding API to resolve city name to coordinates
3. `getWeatherByCoordinates(lat, lon)` calls the Open-Meteo Forecast API for weather data
4. `displayWeather()` and `displayForecast()` update the DOM with results

On page load, the app auto-detects location via the browser Geolocation API and falls back to London.

### External APIs

- **Open-Meteo Forecast API** (`api.open-meteo.com/v1/forecast`) — current weather and 7-day forecast. No API key required.
- **Open-Meteo Geocoding API** (`geocoding-api.open-meteo.com/v1/search`) — city name to coordinates and reverse geocoding. No API key required.

### Key Patterns

- **UI state management**: Three mutually exclusive states (loading, error, weatherDisplay) toggled via a `.hidden` CSS class.
- **Weather code mapping**: `weatherIcons` and `weatherDescriptions` lookup objects in `script.js` map WMO weather codes to emoji icons and human-readable descriptions.
- **DOM references**: All DOM element references are cached in variables at the top of `script.js`.
- **Async/await**: All API calls use `fetch()` with async/await and try-catch error handling.
- **Responsive layout**: CSS Grid with `auto-fit`/`minmax` for forecast cards and weather details. Flexbox for search bar and main weather display. Mobile breakpoint at 600px.

### CSS Conventions

- Global reset (`* { margin: 0; padding: 0; box-sizing: border-box }`)
- Purple gradient theme (`#667eea` to `#764ba2`)
- Font stack: Segoe UI, Tahoma, Geneva, Verdana, sans-serif
- Card-style UI with white backgrounds, rounded corners (`border-radius: 8-15px`), and box shadows

## Deployment

Copy all files (`index.html`, `script.js`, `styles.css`) to any static hosting provider. No preprocessing needed.
