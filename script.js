// =============================================
// WEATHER APP — API Module
// =============================================
const API = (() => {
  const API_KEY = 'YOUR_API_KEY_HERE'; // <-- Paste your API key here!
  const BASE_URL = 'https://api.openweathermap.org/data/2.5';

  const fetchWeather = async (city) => {
    const url = `${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) {
      if (response.status === 404) throw new Error('City not found');
      throw new Error('Failed to fetch weather data');
    }
    return response.json();
  };

  const fetchForecast = async (city) => {
    const url = `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch forecast data');
    return response.json();
  };

  const fetchWeatherByCoords = async (lat, lon) => {
    const url = `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch weather for your location');
    return response.json();
  };

  const fetchForecastByCoords = async (lat, lon) => {
    const url = `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch forecast for your location');
    return response.json();
  };

  return { 
    fetchWeather, 
    fetchForecast, 
    fetchWeatherByCoords, 
    fetchForecastByCoords 
  };
})();

// =============================================
// WEATHER APP — Storage Module
// =============================================
const Storage = (() => {
  const cityKey = 'weatherAppLastCity';
  const unitKey = 'weatherAppUnit';

  const saveCity = (city) => {
    localStorage.setItem(cityKey, city);
  };

  const loadCity = () => {
    return localStorage.getItem(cityKey) || 'London';
  };

  const saveUnit = (unit) => {
    localStorage.setItem(unitKey, unit);
  };

  const loadUnit = () => {
    return localStorage.getItem(unitKey) || 'metric';
  };

  return { saveCity, loadCity, saveUnit, loadUnit };
})();

// =============================================
// UI Module
// =============================================
const UI = (() => {
  const cityNameEl = document.getElementById('cityName');
  const temperatureEl = document.getElementById('temperature');
  const conditionEl = document.getElementById('condition');
  const humidityEl = document.getElementById('humidity');
  const windSpeedEl = document.getElementById('windSpeed');
  const weatherIconEl = document.getElementById('weatherIcon');
  const forecastListEl = document.getElementById('forecastList');
  const cityInput = document.getElementById('cityInput');
  const searchBtn = document.getElementById('searchBtn');
  const geoBtn = document.getElementById('geoBtn');
  const unitToggle = document.getElementById('unitToggle');

  let currentUnit = 'metric';
  let currentWeatherData = null;
  let currentForecastData = null;

  const getWeatherBackground = (condition) => {
    const lower = condition.toLowerCase();
    if (lower.includes('clear') || lower.includes('sunny')) return 'sunny';
    if (lower.includes('cloud') || lower.includes('overcast')) return 'cloudy';
    if (lower.includes('rain') || lower.includes('drizzle') || lower.includes('thunderstorm')) return 'rainy';
    if (lower.includes('snow') || lower.includes('ice')) return 'snowy';
    if (lower.includes('mist') || lower.includes('fog') || lower.includes('haze')) return 'misty';
    const hour = new Date().getHours();
    if (hour < 6 || hour > 19) return 'night';
    return 'sunny';
  };

  const setBackground = (condition) => {
    const className = getWeatherBackground(condition);
    document.body.className = className;
  };

  const renderWeather = (data) => {
    currentWeatherData = data;
    const temp = currentUnit === 'metric' 
      ? `${Math.round(data.main.temp)}°C` 
      : `${Math.round(data.main.temp * 9/5 + 32)}°F`;
    
    const windSpeed = currentUnit === 'metric' 
      ? `${Math.round(data.wind.speed * 3.6)} km/h` 
      : `${Math.round(data.wind.speed * 2.237)} mph`;

    cityNameEl.textContent = data.name;
    temperatureEl.textContent = temp;
    conditionEl.textContent = data.weather[0].description;
    humidityEl.textContent = `${data.main.humidity}%`;
    windSpeedEl.textContent = windSpeed;
    
    const iconCode = data.weather[0].icon;
    weatherIconEl.src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
    weatherIconEl.alt = data.weather[0].description;

    setBackground(data.weather[0].description);
  };

  const renderForecast = (data) => {
    currentForecastData = data;
    forecastListEl.innerHTML = '';
    const dailyForecasts = data.list.filter((item, index) => index % 8 === 0).slice(0, 5);
    dailyForecasts.forEach(forecast => {
      const date = new Date(forecast.dt * 1000);
      const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
      const temp = currentUnit === 'metric' 
        ? Math.round(forecast.main.temp) 
        : Math.round(forecast.main.temp * 9/5 + 32);
      const condition = forecast.weather[0].description;
      const iconCode = forecast.weather[0].icon;

      const item = document.createElement('div');
      item.className = 'forecast-item';
      item.innerHTML = `
        <div class="day">${dayName}</div>
        <img src="https://openweathermap.org/img/wn/${iconCode}@2x.png" alt="${condition}" />
        <div class="temp">${temp}°${currentUnit === 'metric' ? 'C' : 'F'}</div>
        <div class="condition-text">${condition}</div>
      `;
      forecastListEl.appendChild(item);
    });
  };

  const showError = (message) => {
    const errorEl = document.createElement('div');
    errorEl.className = 'error-message';
    errorEl.textContent = `❌ ${message}`;
    const container = document.querySelector('.container');
    const existing = container.querySelector('.error-message');
    if (existing) existing.remove();
    container.insertBefore(errorEl, container.querySelector('#weatherDisplay'));
    setTimeout(() => errorEl.remove(), 5000);
  };

  const clearError = () => {
    const container = document.querySelector('.container');
    const existing = container.querySelector('.error-message');
    if (existing) existing.remove();
  };

  const getCity = () => cityInput.value.trim();
  const clearInput = () => { cityInput.value = ''; };
  const focusInput = () => cityInput.focus();
  const setCityInput = (city) => { cityInput.value = city; };

  const updateUnitButton = () => {
    unitToggle.textContent = currentUnit === 'metric' ? '°C' : '°F';
  };

  const toggleUnit = () => {
    currentUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
    Storage.saveUnit(currentUnit);
    updateUnitButton();
    if (currentWeatherData) {
      renderWeather(currentWeatherData);
      if (currentForecastData) renderForecast(currentForecastData);
    }
  };

  const bindSearch = (handler) => {
    searchBtn.addEventListener('click', handler);
    cityInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handler();
    });
  };

  const bindGeo = (handler) => {
    geoBtn.addEventListener('click', handler);
  };

  const bindUnitToggle = () => {
    unitToggle.addEventListener('click', toggleUnit);
  };

  const initUnit = () => {
    currentUnit = Storage.loadUnit();
    updateUnitButton();
  };

  return {
    renderWeather,
    renderForecast,
    showError,
    clearError,
    getCity,
    clearInput,
    focusInput,
    setCityInput,
    bindSearch,
    bindGeo,
    bindUnitToggle,
    initUnit,
  };
})();

// =============================================
// App Module
// =============================================
const App = (() => {
  const searchCity = async () => {
    const city = UI.getCity();
    if (!city) return;
    UI.clearError();

    try {
      const weatherData = await API.fetchWeather(city);
      UI.renderWeather(weatherData);
      Storage.saveCity(city);

      const forecastData = await API.fetchForecast(city);
      UI.renderForecast(forecastData);

      UI.clearInput();
      UI.focusInput();
    } catch (error) {
      UI.showError(error.message);
    }
  };

  const searchByGeo = () => {
    if (!navigator.geolocation) {
      UI.showError('Geolocation is not supported by your browser');
      return;
    }

    UI.showError('📍 Getting your location...');
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        UI.clearError();
        try {
          const weatherData = await API.fetchWeatherByCoords(latitude, longitude);
          UI.renderWeather(weatherData);
          UI.setCityInput(weatherData.name);
          Storage.saveCity(weatherData.name);

          const forecastData = await API.fetchForecastByCoords(latitude, longitude);
          UI.renderForecast(forecastData);
        } catch (error) {
          UI.showError(error.message);
        }
      },
      () => {
        UI.showError('Unable to get your location. Please allow location access.');
      }
    );
  };

  const init = () => {
    UI.initUnit();

    UI.bindSearch(searchCity);
    UI.bindGeo(searchByGeo);
    UI.bindUnitToggle();

    // Load last city from localStorage
    const lastCity = Storage.loadCity();
    UI.setCityInput(lastCity);

    // Auto-search on load
    setTimeout(searchCity, 500);
  };

  return { init };
})();

// =============================================
// START THE APP
// =============================================
App.init();