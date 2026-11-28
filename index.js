const searchInput = document.querySelector("#search");
const container = document.querySelector(".container");
const body = document.querySelector(".main");
const loader = document.querySelector(".loader");
const formContainer = document.querySelector(".form-container");
const title = document.querySelector(".title");

const REST_COUNTRIES_V5_URL = "https://api.restcountries.com/countries/v5";
const REST_COUNTRIES_KEY = "rc_live_53772da513e94a90b0e90417a781115b";
const REST_COUNTRIES_FALLBACK_URL =
  "https://restcountries.com/v3.1/all?fields=name,flags,capital,population,region,subregion,timezones,latlng";
const OPENWEATHER_KEY = "203e05abc0dab13bbc0136dd4826ba06";
const JSON_SERVER_COUNTRIES_URL = "http://localhost:3000/countries";

// Los paises descargados se guardan una sola vez en el array countries
let countries = [];

const setLoader = (message = "") => {
  if (loader) {
    loader.textContent = message;
  }
};

const renderMessage = (message) => {
  container.innerHTML = `<p class="status-message">${message}</p>`;
};

// Normaliza cada país y descarta objetos inválidos
const normalizeCountry = (item) => {
  if (!item || typeof item !== "object") return null;

  const name =
    typeof item.name === "string"
      ? item.name
      : item.name?.common || item.name?.official || "";

  if (!name) return null;

  const code = (item.cca2 || "").toLowerCase();
  const flag =
    item.flags?.svg ||
    item.flags?.png ||
    item.flag ||
    (code ? `https://flagcdn.com/w320/${code}.png` : "");

  const capital = Array.isArray(item.capital)
    ? item.capital[0] || "N/A"
    : item.capital || "N/A";

  const population =
    typeof item.population === "number"
      ? item.population.toLocaleString("es-ES")
      : item.population || "N/A";

  const region = item.region || "N/A";
  const subregion = item.subregion || "";
  const timezones = Array.isArray(item.timezones) ? item.timezones[0] || "" : "";
  const latlng = Array.isArray(item.latlng)
    ? item.latlng
    : item.capitalInfo?.latlng || [];

  return {
    name,
    flag,
    capital,
    population,
    region,
    subregion,
    timezones,
    latlng
  };
};

function extractValidCountries(rawData) {
  let list = [];
  if (Array.isArray(rawData)) {
    list = rawData;
  } else if (Array.isArray(rawData?.data?.objects)) {
    list = rawData.data.objects;
  } else if (Array.isArray(rawData?.data)) {
    list = rawData.data;
  } else if (Array.isArray(rawData?.countries)) {
    list = rawData.countries;
  }

  return list.map(normalizeCountry).filter(Boolean);
}

const FALLBACK_COUNTRIES = [
  
  {
    name: "Venezuela",
    flag: "https://flagcdn.com/w320/ve.png",
    capital: "Caracas",
    population: "28,301,696",
    region: "Americas",
    subregion: "South America",
    timezones: "UTC-04:00",
    latlng: [8, -66]
  },
  {
    name: "Vanuatu",
    flag: "https://flagcdn.com/w320/vu.png",
    capital: "Port Vila",
    population: "307,145",
    region: "Oceania",
    subregion: "Melanesia",
    timezones: "UTC+11:00",
    latlng: [-16, 167]
  },
  {
    name: "Vietnam",
    flag: "https://flagcdn.com/w320/vn.png",
    capital: "Hanoi",
    population: "97,338,579",
    region: "Asia",
    subregion: "South-Eastern Asia",
    timezones: "UTC+07:00",
    latlng: [16.16666666, 107.83333333]
  },
  {
    name: "Spain",
    flag: "https://flagcdn.com/w320/es.png",
    capital: "Madrid",
    population: "47,351,567",
    region: "Europe",
    subregion: "Southern Europe",
    timezones: "UTC+01:00",
    latlng: [40, -4]
  },
  {
    name: "United States",
    flag: "https://flagcdn.com/w320/us.png",
    capital: "Washington, D.C.",
    population: "331,449,281",
    region: "Americas",
    subregion: "North America",
    timezones: "UTC-05:00",
    latlng: [38, -97]
  }
];

const getCountries = async () => {
  setLoader("Cargando países...");
  let loaded = [];

  if (loaded.length === 0) {
  try {
    const fileRes = await fetch("./countries-raw.json");
    if (fileRes.ok) {
      const fileData = await fileRes.json();
      loaded = extractValidCountries(fileData);
    }
  } catch (err) {
    console.warn("No se pudo leer countries-raw.json:", err);
  }
}

if (loaded.length === 0) {
  try {
    const localFileRes = await fetch("./countries-raw.json");
    if (localFileRes.ok) {
      const localFileData = await localFileRes.json();
      loaded = extractValidCountries(localFileData);
    }
  } catch {}
}
  try {
    const localRes = await fetch(JSON_SERVER_COUNTRIES_URL);
    if (localRes.ok) {
      const localData = await localRes.json();
      loaded = extractValidCountries(localData);
    }
  } catch {}

  if (loaded.length === 0) {
    try {
      const v5Res = await fetch(`${REST_COUNTRIES_V5_URL}?limit=250`, {
        headers: { Authorization: `Bearer ${REST_COUNTRIES_KEY}` }
      });
      if (v5Res.ok) {
        const v5Data = await v5Res.json();
        loaded = extractValidCountries(v5Data);
      }
    } catch {}
  }

  if (loaded.length === 0) {
    try {
      const fallbackRes = await fetch(REST_COUNTRIES_FALLBACK_URL);
      if (fallbackRes.ok) {
        const fallbackData = await fallbackRes.json();
        loaded = extractValidCountries(fallbackData);
      }
    } catch {}
  }

  // Descarta cualquier entrada falsa llamada "País sin nombre"
  loaded = loaded.filter(
    (c) => c && c.name && c.name.trim().toLowerCase() !== "país sin nombre"
  );

  countries = loaded.length > 0 ? loaded : FALLBACK_COUNTRIES;
  setLoader("");
};

// Consulta el clima en OpenWeatherMap cuando queda un solo país
const getWeatherForCountry = async (country) => {
  const hasCoords = Array.isArray(country.latlng) && country.latlng.length >= 2;
  const queryUrl = hasCoords
    ? `https://api.openweathermap.org/data/2.5/weather?lat=${country.latlng[0]}&lon=${country.latlng[1]}&units=metric&lang=es&appid=${OPENWEATHER_KEY}`
    : `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(country.capital || country.name)}&units=metric&lang=es&appid=${OPENWEATHER_KEY}`;

  const response = await fetch(queryUrl);
  if (!response.ok) {
    throw new Error("No se pudo obtener el clima");
  }
  return response.json();
};

// Vista cuando hay entre 2 y 10 países
const renderCountriesList = (filteredCountries) => {
  const cardsHtml = filteredCountries
    .map(
      (country) => `
        <article class="country-card" data-name="${country.name}">
          <img src="${country.flag}" alt="Bandera de ${country.name}">
          <h2 class="country-card__name">${country.name}</h2>
        </article>
      `
    )
    .join("");

  container.innerHTML = `<div class="countries-grid">${cardsHtml}</div>`;

  container.querySelectorAll(".country-card").forEach((card) => {
    card.addEventListener("click", () => {
      searchInput.value = card.getAttribute("data-name");
      searchInput.dispatchEvent(new Event("input"));
    });
  });
};

// Vista cuando hay 1 solo país
const renderSingleCountry = async (country) => {
  container.innerHTML = `
    <article class="country-detail">
      <div class="country-detail__flag-box">
        <img src="${country.flag}" alt="Bandera de ${country.name}">
        <div class="weather-bar" id="weather-bar">
          <span>Cargando clima...</span>
        </div>
      </div>
      <div class="country-detail__info">
        <h2 class="country-detail__title">${country.name}</h2>
        <p class="country-detail__meta">${country.capital}</p>
        <p class="country-detail__meta">${country.population} habitantes</p>
        <p class="country-detail__meta">${country.region}</p>
        ${country.subregion ? `<p class="country-detail__meta">${country.subregion}</p>` : ""}
        ${country.timezones ? `<p class="country-detail__meta">${country.timezones}</p>` : ""}
      </div>
    </article>
  `;

  const weatherBar = document.querySelector("#weather-bar");

  try {
    const weather = await getWeatherForCountry(country);
    const temp = Number(weather.main?.temp).toFixed(2);
    const description = weather.weather?.[0]?.description || "Clima disponible";
    const iconCode = weather.weather?.[0]?.icon;
    const iconUrl = iconCode
      ? `https://openweathermap.org/img/wn/${iconCode}@2x.png`
      : "";

    if (weatherBar) {
      weatherBar.innerHTML = `
        ${iconUrl ? `<img src="${iconUrl}" alt="${description}">` : ""}
        <span>${description}</span>
        <span>|</span>
        <span>${temp} Celcius</span>
      `;
    }
  } catch (error) {
    console.error(error);
    if (weatherBar) {
      weatherBar.innerHTML = `<span>Clima no disponible</span>`;
    }
  }
};

// Filtrado en tiempo real usando .filter()
searchInput.addEventListener("input", async (e) => {
  const query = e.target.value.trim().toLowerCase();

  if (!query) {
    container.innerHTML = "";
    return;
  }

  if (countries.length === 0) {
    renderMessage("Cargando países, espera un segundo...");
    return;
  }

  const matches = countries.filter((country) =>
    country.name.toLowerCase().includes(query)
  );

  if (matches.length > 10) {
    renderMessage("Demasiados paises, especifica mejor tu busqueda");
    return;
  }

  if (matches.length > 1 && matches.length <= 10) {
    renderCountriesList(matches);
    return;
  }

  if (matches.length === 1) {
    await renderSingleCountry(matches[0]);
    return;
  }

  renderMessage("No se encontraron paises con ese nombre");
});

getCountries();