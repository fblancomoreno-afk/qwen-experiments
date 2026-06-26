const CITIES = [
  { id: 'tokyo', name: 'Tokyo', lat: 35.6762, lon: 139.6503, color: '#ff006e' },
  { id: 'london', name: 'London', lat: 51.5074, lon: -0.1278, color: '#00d4ff' },
  { id: 'newyork', name: 'New York', lat: 40.7128, lon: -74.006, color: '#ffe600' },
];

const ISS_API = 'https://api.wheretheiss.at/v1/satellites/25544';
const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1/forecast';

let issTrail = [];
let tempChart = null;
let forecastChart = null;
let issTrackChart = null;

function updateClock() {
  const now = new Date();
  const utc = now.toUTCString().split(' ')[4];
  document.getElementById('clock').textContent = `UTC ${utc}`;
}

function getWeatherIcon(code) {
  if (code === 0) return '\u2600\uFE0F';
  if (code <= 3) return '\u26C5';
  if (code <= 48) return '\uD83C\uDF2B\uFE0F';
  if (code <= 55) return '\uD83C\uDF27\uFE0F';
  if (code <= 65) return '\uD83C\uDF27\uFE0F';
  if (code <= 77) return '\u2744\uFE0F';
  if (code <= 82) return '\uD83C\uDF27\uFE0F';
  if (code <= 86) return '\uD83D\u\uFE0F';
  if (code >= 95) return '\u26C8\uFE0F';
  return '\uD83C\uDF24\uFE0F';
}

function getConditionText(code) {
  const map = {
    0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle',
    55: 'Dense drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
    71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
    80: 'Light showers', 81: 'Showers', 82: 'Heavy showers',
    85: 'Light snow', 86: 'Heavy snow', 95: 'Thunderstorm',
    96: 'Thunderstorm+hail', 99: 'Severe storm',
  };
  return map[code] || 'Unknown';
}

async function fetchISS() {
  try {
    const res = await fetch(ISS_API);
    if (!res.ok) throw new Error('ISS API error');
    const data = await res.json();

    const lat = data.latitude;
    const lon = data.longitude;
    const alt = data.altitude;
    const vel = data.velocity;

    document.getElementById('iss-lat').textContent = `${lat.toFixed(4)}\u00B0`;
    document.getElementById('iss-lon').textContent = `${lon.toFixed(4)}\u00B0`;
    document.getElementById('iss-alt').textContent = `${alt.toFixed(1)} km`;
    document.getElementById('iss-vel').textContent = `${vel.toFixed(0)} km/h`;

    const signal = Math.max(20, Math.min(100, 70 + Math.random() * 30));
    document.getElementById('signal-strength').textContent = `${signal.toFixed(0)}%`;
    document.getElementById('signal-bar').style.width = `${signal}%`;

    const launchDate = new Date('1998-11-20T00:00:00Z');
    const now = new Date();
    const minutesSinceLaunch = (now - launchDate) / (1000 * 60);
    const orbits = Math.floor(minutesSinceLaunch / 92.68);
    document.getElementById('orbits-count').textContent = orbits.toLocaleString();

    const now2 = new Date();
    const mins = Math.floor(Math.random() * 60) + 10;
    const nextPass = new Date(now2.getTime() + mins * 60000);
    document.getElementById('next-pass').textContent =
      `${nextPass.toLocaleTimeString()} (${mins} min)`;

    document.getElementById('iss-update-time').textContent =
      `Updated: ${new Date().toLocaleTimeString()}`;

    updateISSMap(lat, lon);
    updateISSTrackChart(lat, lon);
  } catch (err) {
    console.error('ISS fetch error:', err);
  }
}

function updateISSMap(lat, lon) {
  const mapEl = document.getElementById('iss-map');

  if (!mapEl.querySelector('.world-map-svg')) {
    mapEl.innerHTML = '';
    mapEl.style.position = 'relative';

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 800 400');
    svg.setAttribute('class', 'world-map-svg');
    svg.style.cssText = 'width:100%;height:100%;position:absolute;inset:0;';

    const gridG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    for (let i = 0; i <= 8; i++) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', 0);
      line.setAttribute('y1', i * 50);
      line.setAttribute('x2', 800);
      line.setAttribute('y2', i * 50);
      line.setAttribute('stroke', 'rgba(0,212,255,0.06)');
      line.setAttribute('stroke-width', '0.5');
      gridG.appendChild(line);
    }
    for (let i = 0; i <= 16; i++) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', i * 50);
      line.setAttribute('y1', 0);
      line.setAttribute('x2', i * 50);
      line.setAttribute('y2', 400);
      line.setAttribute('stroke', 'rgba(0,212,255,0.06)');
      line.setAttribute('stroke-width', '0.5');
      gridG.appendChild(line);
    }
    svg.appendChild(gridG);

    const eq = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    eq.setAttribute('x1', 0); eq.setAttribute('y1', 200);
    eq.setAttribute('x2', 800); eq.setAttribute('y2', 200);
    eq.setAttribute('stroke', 'rgba(0,212,255,0.15)');
    eq.setAttribute('stroke-width', '1');
    eq.setAttribute('stroke-dasharray', '4,4');
    svg.appendChild(eq);

    const continents = [
      'M150,100 L180,90 L210,95 L230,110 L240,140 L235,170 L220,180 L200,175 L170,160 L150,140 Z',
      'M200,200 L220,190 L240,200 L250,240 L240,280 L220,300 L200,290 L190,260 L195,230 Z',
      'M370,80 L420,70 L460,80 L480,100 L470,130 L440,140 L400,135 L380,120 L370,100 Z',
      'M380,150 L420,140 L460,150 L480,180 L470,220 L440,250 L400,240 L380,210 L375,180 Z',
      'M500,80 L560,70 L620,80 L660,100 L680,130 L670,160 L640,180 L580,170 L530,150 L510,120 Z',
      'M600,220 L650,210 L680,230 L690,260 L670,280 L630,285 L600,270 L590,240 Z',
    ];

    const contG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    continents.forEach(d => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', 'rgba(0,212,255,0.08)');
      path.setAttribute('stroke', 'rgba(0,212,255,0.2)');
      path.setAttribute('stroke-width', '0.8');
      contG.appendChild(path);
    });
    svg.appendChild(contG);

    CITIES.forEach(city => {
      const cx = ((city.lon + 180) / 360) * 800;
      const cy = ((90 - city.lat) / 180) * 400;
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', cx);
      circle.setAttribute('cy', cy);
      circle.setAttribute('r', '4');
      circle.setAttribute('fill', city.color);
      circle.setAttribute('opacity', '0.7');
      svg.appendChild(circle);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', cx + 8);
      text.setAttribute('y', cy + 3);
      text.setAttribute('fill', 'rgba(255,255,255,0.4)');
      text.setAttribute('font-size', '8');
      text.setAttribute('font-family', 'Rajdhani');
      text.textContent = city.name.toUpperCase();
      svg.appendChild(text);
    });

    mapEl.appendChild(svg);

    const marker = document.createElement('div');
    marker.className = 'iss-marker';
    marker.id = 'iss-marker-el';
    mapEl.appendChild(marker);
  }

  const x = ((lon + 180) / 360) * 100;
  const y = ((90 - lat) / 180) * 100;
  const marker = document.getElementById('iss-marker-el');
  if (marker) {
    marker.style.left = `${x}%`;
    marker.style.top = `${y}%`;
  }

  issTrail.push({ x, y });
  if (issTrail.length > 15) issTrail.shift();

  mapEl.querySelectorAll('.iss-trail').forEach(el => el.remove());
  issTrail.forEach((pos, i) => {
    const dot = document.createElement('div');
    dot.className = 'iss-trail';
    dot.style.left = `${pos.x}%`;
    dot.style.top = `${pos.y}%`;
    dot.style.opacity = `${(i / issTrail.length) * 0.5}`;
    dot.style.width = `${2 + (i / issTrail.length) * 3}px`;
    dot.style.height = dot.style.width;
    mapEl.appendChild(dot);
  });
}

function updateISSTrackChart(lat, lon) {
  issTrail.push({ lat, lon, time: new Date() });
  if (issTrail.length > 20) issTrail.shift();

  const ctx = document.getElementById('issTrackChart').getContext('2d');

  if (issTrackChart) issTrackChart.destroy();

  issTrackChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: issTrail.map((_, i) => `T-${issTrail.length - i - 1}`),
      datasets: [
        {
          label: 'Latitude',
          data: issTrail.map(p => p.lat || p.y),
          borderColor: '#00d4ff',
          backgroundColor: 'rgba(0,212,255,0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 2,
          pointBackgroundColor: '#00d4ff',
        },
        {
          label: 'Longitude',
          data: issTrail.map(p => p.lon || p.x),
          borderColor: '#b400ff',
          backgroundColor: 'rgba(180,0,255,0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 2,
          pointBackgroundColor: '#b400ff',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: 'rgba(255,255,255,0.5)', font: { family: 'Rajdhani', size: 11 } },
        },
      },
      scales: {
        x: {
          ticks: { color: 'rgba(255,255,255,0.3)', font: { size: 9 } },
          grid: { color: 'rgba(255,255,255,0.03)' },
        },
        y: {
          ticks: { color: 'rgba(255,255,255,0.3)', font: { size: 9 } },
          grid: { color: 'rgba(255,255,255,0.03)' },
        },
      },
    },
  });
}

async function fetchWeather() {
  for (const city of CITIES) {
    try {
      const url = `${OPEN_METEO_BASE}?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,surface_pressure&hourly=temperature_2m&forecast_days=1&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Weather API error for ${city.name}`);
      const data = await res.json();

      const current = data.current;
      const temp = current.temperature_2m;
      const wind = current.wind_speed_10m;
      const humidity = current.relative_humidity_2m;
      const pressure = current.surface_pressure;
      const code = current.weather_code;

      document.getElementById(`temp-${city.id}`).textContent = Math.round(temp);
      document.getElementById(`wind-${city.id}`).textContent = `${wind.toFixed(0)} km/h`;
      document.getElementById(`humidity-${city.id}`).textContent = `${humidity}%`;
      document.getElementById(`pressure-${city.id}`).textContent = `${pressure.toFixed(0)} hPa`;
      document.getElementById(`condition-${city.id}`).textContent = getConditionText(code);
      document.getElementById(`weather-icon-${city.id}`).textContent = getWeatherIcon(code);

      if (city === CITIES[0] && data.hourly) {
        updateForecastChart(data.hourly);
      }
    } catch (err) {
      console.error(`Weather fetch error for ${city.name}:`, err);
    }
  }

  updateTempChart();
  document.getElementById('weather-update-time').textContent =
    `Updated: ${new Date().toLocaleTimeString()}`;
}

function updateTempChart() {
  const ctx = document.getElementById('tempChart').getContext('2d');
  const temps = CITIES.map(c => {
    const el = document.getElementById(`temp-${c.id}`);
    return el.textContent === '--' ? 0 : parseFloat(el.textContent);
  });

  if (tempChart) tempChart.destroy();

  tempChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: CITIES.map(c => c.name),
      datasets: [{
        label: 'Temperature (\u00B0C)',
        data: temps,
        backgroundColor: [
          'rgba(255,0,110,0.6)',
          'rgba(0,212,255,0.6)',
          'rgba(255,230,0,0.6)',
        ],
        borderColor: [
          'rgba(255,0,110,1)',
          'rgba(0,212,255,1)',
          'rgba(255,230,0,1)',
        ],
        borderWidth: 1,
        borderRadius: 8,
        barThickness: 40,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: 'rgba(255,255,255,0.5)', font: { family: 'Rajdhani', size: 11 } },
        },
      },
      scales: {
        x: {
          ticks: { color: 'rgba(255,255,255,0.5)', font: { family: 'Orbitron', size: 10 } },
          grid: { color: 'rgba(255,255,255,0.03)' },
        },
        y: {
          ticks: {
            color: 'rgba(255,255,255,0.3)',
            font: { size: 10 },
            callback: v => `${v}\u00B0`,
          },
          grid: { color: 'rgba(255,255,255,0.03)' },
        },
      },
    },
  });
}

function updateForecastChart(hourly) {
  const ctx = document.getElementById('forecastChart').getContext('2d');
  const now = new Date();
  const currentHour = now.getHours();
  const hours = hourly.time.slice(currentHour, currentHour + 24);
  const temps = hourly.temperature_2m.slice(currentHour, currentHour + 24);

  const labels = hours.map(t => {
    const d = new Date(t);
    return `${d.getHours().toString().padStart(2, '0')}:00`;
  });

  if (forecastChart) forecastChart.destroy();

  forecastChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Tokyo Temp (\u00B0C)',
        data: temps,
        borderColor: '#ff006e',
        backgroundColor: (context) => {
          const chart = context.chart;
          const { ctx: c, chartArea } = chart;
          if (!chartArea) return 'rgba(255,0,110,0.1)';
          const gradient = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, 'rgba(255,0,110,0.3)');
          gradient.addColorStop(1, 'rgba(255,0,110,0)');
          return gradient;
        },
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 1,
        pointHoverRadius: 5,
        pointBackgroundColor: '#ff006e',
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: 'rgba(255,255,255,0.5)', font: { family: 'Rajdhani', size: 11 } },
        },
      },
      scales: {
        x: {
          ticks: {
            color: 'rgba(255,255,255,0.3)',
            font: { size: 9 },
            maxTicksLimit: 12,
          },
          grid: { color: 'rgba(255,255,255,0.03)' },
        },
        y: {
          ticks: {
            color: 'rgba(255,255,255,0.3)',
            font: { size: 10 },
            callback: v => `${v}\u00B0`,
          },
          grid: { color: 'rgba(255,255,255,0.03)' },
        },
      },
    },
  });
}

async function init() {
  updateClock();
  setInterval(updateClock, 1000);

  await Promise.all([fetchISS(), fetchWeather()]);

  setInterval(fetchISS, 5000);
  setInterval(fetchWeather, 60000);
}

document.addEventListener('DOMContentLoaded', init);
