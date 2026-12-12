import { findDistrict } from '../data/karnatakaDistricts.js';

function buildFarmingAdvisory({ tempC, humidity, rainMm, windMs }) {
  const tips = [];

  if (rainMm >= 5) {
    tips.push({
      activity: 'Pesticide & Fertilizer Spraying',
      status: 'Avoid Today',
      advice:
        'Active rainfall detected—postpone foliar spraying and top-dressing fertilizer to prevent wash-off and soil runoff.',
    });
    tips.push({
      activity: 'Irrigation & Field Drainage',
      status: 'Pause Irrigation',
      advice:
        'Skip supplemental irrigation and inspect bunds/channels so excess rainwater drains cleanly from root zones.',
    });
  } else if (rainMm > 0.5) {
    tips.push({
      activity: 'Harvesting & Grain Drying',
      status: 'Use Caution',
      advice:
        'Light rain present—cover harvested produce with tarpaulin and avoid open sun-drying.',
    });
  } else {
    tips.push({
      activity: 'Spraying & Field Operations',
      status: windMs > 5 ? 'Moderate Wind' : 'Favourable Window',
      advice:
        windMs > 5
          ? 'Wind speed is elevated; spray early morning when wind settles to prevent drift.'
          : 'Dry conditions with manageable wind—suitable for scheduled spraying, weeding, or harvesting.',
    });
  }

  if (humidity >= 85 && tempC >= 20 && tempC <= 32) {
    tips.push({
      activity: 'Fungal Disease Watch',
      status: 'High Humidity Alert',
      advice:
        'High humidity (>85%) increases risk of leaf blast, blight, and mildew. Inspect undersides of leaves and ensure good plant spacing.',
    });
  }

  if (tempC >= 35) {
    tips.push({
      activity: 'Heat & Soil Moisture Management',
      status: 'High Temperature',
      advice:
        'High heat increases evaporation. Irrigate during early morning or evening hours and use mulching where feasible.',
    });
  }

  return tips;
}

export async function getWeatherForLocation({ district = 'MYSORE', village = '' } = {}) {
  const distObj = findDistrict(district);
  const apiKey = (process.env.WEATHER_API_KEY || '').trim();

  if (!apiKey) {
    return {
      configured: false,
      district: distObj,
      village: village.trim(),
      message:
        'Live weather API key (WEATHER_API_KEY) is not configured in environment variables. Displaying official weather portals instead of synthetic weather.',
      setupSteps: [
        'Obtain a free OpenWeatherMap API key from https://openweathermap.org/api',
        'Add WEATHER_API_KEY=your_key to .env.local',
        'Restart the backend server (npm run server)',
      ],
      officialLinks: [
        {
          name: 'India Meteorological Department (IMD)',
          url: 'https://mausam.imd.gov.in/',
          description: 'Official national forecasts and district warnings.',
        },
        {
          name: 'Karnataka State Natural Disaster Monitoring Centre (KSNDMC)',
          url: 'https://ksndmc.karnataka.gov.in/',
          description: 'Official Karnataka hobli/gram panchayat rainfall and weather advisories.',
        },
      ],
      checkedAt: new Date().toISOString(),
    };
  }

  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${distObj.lat}&lon=${distObj.lon}&appid=${encodeURIComponent(apiKey)}&units=metric`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${distObj.lat}&lon=${distObj.lon}&appid=${encodeURIComponent(apiKey)}&units=metric&cnt=16`;

  const [currRes, foreRes] = await Promise.all([fetch(currentUrl), fetch(forecastUrl)]);
  if (!currRes.ok) {
    const errText = await currRes.text();
    throw new Error(`Weather provider returned ${currRes.status}: ${errText.slice(0, 160)}`);
  }

  const current = await currRes.json();
  const forecastData = foreRes.ok ? await foreRes.json() : { list: [] };

  const rain1h = Number(current.rain?.['1h'] || current.rain?.['3h'] || 0);
  const tempC = Number(current.main?.temp ?? 0);
  const humidity = Number(current.main?.humidity ?? 0);
  const windMs = Number(current.wind?.speed ?? 0);

  const forecast = (forecastData.list || []).map((slot) => ({
    dtTxt: slot.dt_txt,
    tempC: Math.round(Number(slot.main?.temp ?? 0) * 10) / 10,
    humidity: Number(slot.main?.humidity ?? 0),
    rainMm: Number(slot.rain?.['3h'] || 0),
    condition: slot.weather?.[0]?.description || 'Clear',
    windMs: Number(slot.wind?.speed ?? 0),
  }));

  return {
    configured: true,
    source: 'OpenWeatherMap Live API',
    lastUpdated: new Date().toISOString(),
    district: distObj,
    village: village.trim(),
    current: {
      tempC: Math.round(tempC * 10) / 10,
      feelsLikeC: Math.round(Number(current.main?.feels_like ?? tempC) * 10) / 10,
      humidity,
      windMs,
      rainMm: rain1h,
      condition: current.weather?.[0]?.description || 'N/A',
      main: current.weather?.[0]?.main || 'N/A',
    },
    forecast,
    advisories: buildFarmingAdvisory({ tempC, humidity, rainMm: rain1h, windMs }),
    alerts:
      rain1h >= 15
        ? ['Heavy rainfall detected in current observation—protect stored grain and clear field drainage.']
        : [],
  };
}
