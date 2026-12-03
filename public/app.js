const $ = selector => document.querySelector(selector);
const regionCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = Object.fromEntries(regionCodes.map(code => [code, regionNames.of(code)]));
const citiesByRegion = {
  AE: 'Dubai|Abu Dhabi|Sharjah', AR: 'Buenos Aires|Córdoba|Rosario|Mendoza|La Plata', AT: 'Vienna|Graz|Salzburg|Innsbruck|Linz',
  AU: 'Sydney|Melbourne|Brisbane|Perth|Adelaide|Canberra|Gold Coast|Hobart|Darwin|Newcastle|Wollongong',
  BE: 'Brussels|Antwerp|Ghent|Bruges|Liège', BD: 'Dhaka|Chattogram|Sylhet', BG: 'Sofia|Plovdiv|Varna',
  BR: 'São Paulo|Rio de Janeiro|Brasília|Salvador|Belo Horizonte|Curitiba|Recife|Fortaleza|Porto Alegre|Manaus|Belém|Goiânia|Campinas',
  CA: 'Toronto|Vancouver|Montréal|Calgary|Ottawa|Edmonton|Winnipeg|Québec City|Hamilton|Halifax|Victoria|Mississauga|London|Surrey|Burnaby',
  CH: 'Zurich|Geneva|Basel|Bern|Lausanne|Lucerne', CL: 'Santiago|Valparaíso|Concepción',
  CN: 'Beijing|Shanghai|Guangzhou|Shenzhen|Chengdu|Hangzhou|Chongqing|Wuhan|Nanjing|Xi’an',
  CO: 'Bogotá|Medellín|Cali|Barranquilla|Cartagena', CR: 'San José', CZ: 'Prague|Brno|Ostrava',
  DE: 'Berlin|Hamburg|Munich|Cologne|Frankfurt|Stuttgart|Düsseldorf|Dortmund|Leipzig|Bremen|Dresden|Hanover|Nuremberg|Bonn|Essen',
  DK: 'Copenhagen|Aarhus|Odense|Aalborg', DO: 'Santo Domingo|Santiago', DZ: 'Algiers|Oran', EC: 'Quito|Guayaquil|Cuenca',
  EG: 'Cairo|Alexandria|Giza|Luxor', ES: 'Madrid|Barcelona|Valencia|Seville|Málaga|Bilbao|Granada|Zaragoza|Alicante|Murcia|Palma|Vigo|Valladolid|Santander',
  FI: 'Helsinki|Espoo|Tampere|Turku|Oulu', FR: 'Paris|Marseille|Lyon|Toulouse|Nice|Nantes|Montpellier|Strasbourg|Bordeaux|Lille|Rennes|Grenoble',
  GB: 'London|Manchester|Birmingham|Liverpool|Leeds|Bristol|Sheffield|Nottingham|Newcastle|Brighton|Oxford|Cambridge|Leicester|Glasgow|Edinburgh|Cardiff|Belfast|Southampton|Reading|York|Aberdeen|Swansea',
  GE: 'Tbilisi|Batumi|Kutaisi', GH: 'Accra|Kumasi', GR: 'Athens|Thessaloniki|Patras|Heraklion', GT: 'Guatemala City',
  HK: 'Hong Kong', HR: 'Zagreb|Split|Rijeka', HU: 'Budapest|Debrecen|Szeged',
  ID: 'Jakarta|Surabaya|Bandung|Medan|Denpasar|Yogyakarta|Semarang|Makassar',
  IE: 'Dublin|Cork|Galway|Limerick|Waterford', IL: 'Tel Aviv|Jerusalem|Haifa|Be’er Sheva|Rishon LeZion|Netanya|Petah Tikva|Ashdod|Holon|Ashkelon|Ramat Gan|Herzliya|Rehovot|Modi’in|Eilat',
  IN: 'Mumbai|Delhi|New Delhi|Bengaluru|Hyderabad|Chennai|Kolkata|Pune|Ahmedabad|Jaipur|Lucknow|Surat|Kochi|Chandigarh|Indore|Nagpur|Goa|Gurugram|Noida',
  IQ: 'Baghdad|Basra|Erbil', IR: 'Tehran|Shiraz|Isfahan|Mashhad', IS: 'Reykjavík', IT: 'Rome|Milan|Naples|Turin|Palermo|Genoa|Bologna|Florence|Venice|Bari|Verona|Catania',
  JM: 'Kingston|Montego Bay', JO: 'Amman|Aqaba', JP: 'Tokyo|Osaka|Kyoto|Yokohama|Nagoya|Sapporo|Fukuoka|Kobe|Hiroshima|Sendai',
  KE: 'Nairobi|Mombasa|Kisumu', KR: 'Seoul|Busan|Incheon|Daegu|Daejeon|Suwon', KZ: 'Almaty|Astana', LB: 'Beirut|Tripoli', LK: 'Colombo|Kandy',
  LT: 'Vilnius|Kaunas|Klaipėda', LV: 'Riga', MA: 'Casablanca|Rabat|Marrakesh|Tangier|Fez', MX: 'Mexico City|Guadalajara|Monterrey|Puebla|Tijuana|Mérida|Querétaro|Cancún|León|Toluca',
  MY: 'Kuala Lumpur|George Town|Johor Bahru|Ipoh|Kuching|Petaling Jaya', NG: 'Lagos|Abuja|Ibadan|Port Harcourt|Kano',
  NL: 'Amsterdam|Rotterdam|The Hague|Utrecht|Eindhoven|Groningen|Tilburg|Haarlem', NO: 'Oslo|Bergen|Trondheim|Stavanger|Tromsø',
  NP: 'Kathmandu|Pokhara', NZ: 'Auckland|Wellington|Christchurch|Hamilton|Dunedin', PA: 'Panama City', PE: 'Lima|Arequipa|Cusco|Trujillo',
  PH: 'Manila|Quezon City|Cebu City|Davao City|Makati|Pasig|Baguio|Iloilo City', PK: 'Karachi|Lahore|Islamabad|Rawalpindi|Faisalabad|Peshawar',
  PL: 'Warsaw|Kraków|Łódź|Wrocław|Poznań|Gdańsk|Katowice|Lublin|Szczecin', PR: 'San Juan|Ponce', PT: 'Lisbon|Porto|Braga|Coimbra|Faro',
  QA: 'Doha', RO: 'Bucharest|Cluj-Napoca|Timișoara|Iași|Brașov', RS: 'Belgrade|Novi Sad|Niš', RU: 'Moscow|Saint Petersburg|Kazan|Yekaterinburg|Novosibirsk',
  SA: 'Riyadh|Jeddah|Dammam|Mecca|Medina', SE: 'Stockholm|Gothenburg|Malmö|Uppsala|Lund', SG: 'Singapore', SI: 'Ljubljana|Maribor',
  SK: 'Bratislava|Košice', TH: 'Bangkok|Chiang Mai|Phuket|Pattaya', TN: 'Tunis|Sfax|Sousse',
  TR: 'Istanbul|Ankara|İzmir|Antalya|Bursa|Adana|Konya', TW: 'Taipei|New Taipei|Taichung|Kaohsiung|Tainan',
  UA: 'Kyiv|Lviv|Odesa|Kharkiv|Dnipro', UG: 'Kampala', UY: 'Montevideo|Punta del Este',
  US: 'New York|Los Angeles|Chicago|Houston|Phoenix|Philadelphia|San Antonio|San Diego|Dallas|Austin|San José|San Francisco|Seattle|Denver|Boston|Atlanta|Miami|Orlando|Tampa|Washington|Baltimore|Portland|Detroit|Minneapolis|Las Vegas|Nashville|Charlotte|Raleigh|Columbus|Indianapolis|Kansas City|St. Louis|New Orleans|Salt Lake City|Cleveland|Pittsburgh|Sacramento|Oakland|Honolulu',
  VE: 'Caracas|Maracaibo|Valencia', VN: 'Ho Chi Minh City|Hanoi|Da Nang|Hải Phòng', ZA: 'Johannesburg|Cape Town|Durban|Pretoria|Soweto|Gqeberha|Bloemfontein',
};
const placeKey = value => value.normalize('NFKD').replace(/\p{M}/gu, '').trim().toLowerCase();
function options(list, values) {
  list.replaceChildren(...values.map(value => {
    const option = document.createElement('option');
    option.value = value;
    return option;
  }));
}

const countryCodesByName = new Map(Object.entries(countries).map(([code, name]) => [placeKey(name), code]));
const townRequests = new Map();
const townsByCountry = new Map();

function codeForCountry(value) {
  const code = value.trim().toUpperCase();
  const aliases = { USA: 'US', UK: 'GB', 'GREAT BRITAIN': 'GB', 'UNITED STATES OF AMERICA': 'US' };
  return Object.hasOwn(countries, code) ? code : aliases[code] || countryCodesByName.get(placeKey(value));
}

function loadTowns(code, refreshSuggestions) {
  if (!code || townRequests.has(code)) return;
  townRequests.set(code, api('GET', '/api/places?country=' + code).then(result => {
    townsByCountry.set(code, result.towns);
    refreshSuggestions();
  }).catch(() => {
    townRequests.delete(code);
  }));
}

function townNames(code) {
  const common = (citiesByRegion[code] || '').split('|').filter(Boolean);
  const seen = new Set(common.map(placeKey));
  return [...common, ...(townsByCountry.get(code) || []).filter(name => !seen.has(placeKey(name)))];
}

function setCountryFlag(flag, code) {
  flag.hidden = !code;
  if (code) {
    const x = (code.charCodeAt(0) - 65) * 24;
    const y = (code.charCodeAt(1) - 65) * 18;
    flag.style.backgroundPosition = '-' + x + 'px -' + y + 'px';
  }
}

function setupCountryMenu(input, menu, prefix, onSelect) {
  const choices = Object.entries(countries).sort((a, b) => a[1].localeCompare(b[1]));
  let visible = [];
  let active = -1;

  function close() {
    active = -1;
    menu.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function select(code) {
    input.value = countries[code];
    close();
    onSelect();
  }

  function show(query) {
    active = -1;
    input.removeAttribute('aria-activedescendant');
    visible = choices.filter(([code, name]) => placeKey(name).includes(query) || code.toLowerCase() === query);
    const rows = visible.map(([code, name]) => {
      const row = document.createElement('li');
      row.id = prefix + '-country-' + code;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      const flag = document.createElement('span');
      flag.className = 'country-flag';
      flag.setAttribute('aria-hidden', 'true');
      setCountryFlag(flag, code);
      row.append(flag, document.createTextNode(name));
      row.addEventListener('mousedown', event => event.preventDefault());
      row.addEventListener('click', () => select(code));
      return row;
    });
    menu.replaceChildren(...rows);
    menu.hidden = rows.length === 0;
    menu.scrollTop = 0;
    input.setAttribute('aria-expanded', String(!menu.hidden));
  }

  function move(direction) {
    if (menu.hidden) show(placeKey(input.value));
    if (!visible.length) return;
    if (active >= 0) menu.children[active].setAttribute('aria-selected', 'false');
    active = active < 0
      ? (direction > 0 ? 0 : visible.length - 1)
      : (active + direction + visible.length) % visible.length;
    const row = menu.children[active];
    row.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', row.id);
    row.scrollIntoView({ block: 'nearest' });
  }

  input.addEventListener('focus', () => show(''));
  input.addEventListener('click', () => { if (menu.hidden) show(''); });
  input.addEventListener('input', () => show(placeKey(input.value)));
  input.addEventListener('blur', close);
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (!menu.hidden && event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (!menu.hidden && event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      select(visible[active][0]);
    }
  });
  return close;
}

function setupPlaces(prefix, countrySelector) {
  const country = $(countrySelector);
  const city = $('#' + prefix + 'City');
  const list = $('#' + prefix + 'Cities');
  const flags = [$('#' + prefix + 'CountryFlag'), $('#' + prefix + 'CityFlag')];
  let previousCountry = '';
  const getCode = () => codeForCountry(country.value);

  function suggest() {
    const code = getCode();
    const query = placeKey(city.value);
    const names = code ? townNames(code) : [];
    options(list, names.filter(name => placeKey(name).startsWith(query)).slice(0, 20));
    for (const flag of flags) setCountryFlag(flag, code);
    loadTowns(code, suggest);
  }

  function settle() {
    const code = getCode();
    if (code) country.value = countries[code];
    const selected = placeKey(country.value);
    if (selected !== previousCountry && previousCountry) city.value = '';
    previousCountry = selected;
    city.disabled = !selected;
    city.placeholder = selected ? 'Search or type' : 'Pick country first';
    suggest();
  }

  country.addEventListener('input', suggest);
  country.addEventListener('change', settle);
  city.addEventListener('focus', suggest);
  city.addEventListener('input', suggest);
  const closeMenu = setupCountryMenu(country, $('#' + prefix + 'CountryOptions'), prefix, settle);
  settle();
  return () => {
    closeMenu();
    settle();
  };
}

const finishTwinPlace = setupPlaces('tw', '#twC');
const finishOwnPlace = setupPlaces('my', '#country');

let token = null;
let previewUrl = null;
let refreshing = false;
let refreshPending = false;
let mutation = false;
let shownMatches = '';

try {
  token = localStorage.getItem('tm');
} catch {}

function updateEmailOptIn() {
  const enabled = $('#email-optin').checked;
  const email = $('#alert-email');
  $('#email-entry').hidden = !enabled;
  email.disabled = !enabled;
  email.required = enabled;
  if (!enabled) email.value = '';
}

$('#email-optin').addEventListener('change', updateEmailOptIn);
try { localStorage.removeItem('tm-email-alert-preview'); } catch {}
updateEmailOptIn();

function saveToken(next) {
  if (token !== next) {
    shownMatches = '';
    $('#list').replaceChildren();
    $('#hi').textContent = '';
    $('#dash-error').textContent = '';
    $('#link-fallback').hidden = true;
    $('#link-fallback').value = '';
    $('#link-status').textContent = '';
    $('#own-shot').hidden = true;
    $('#own-shot').textContent = 'View screenshot';
    $('#remove-shot').hidden = true;
    $('#own-shot-preview').replaceChildren();
    $('#saved-shot').value = '';
    showFileChoice('saved-shot');
    $('#shot-status').textContent = '';
    $('#saved-alert-email').value = '';
    $('#remove-alert-email').hidden = true;
    $('#alert-email-status').textContent = '';
  }
  token = next;
  try {
    if (next) localStorage.setItem('tm', next);
    else {
      localStorage.removeItem('tm');
    }
  } catch {}
}

async function api(method, path, data, credential = token) {
  const headers = {};
  if (credential) headers.Authorization = 'Bearer ' + credential;
  if (data) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  }).catch(() => {
    throw new Error('Could not reach Twin Match. Check your connection and try again.');
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    throw Object.assign(new Error(payload?.error || 'Twin Match is temporarily unavailable.'), {
      status: response.status,
    });
  }
  return payload;
}

function showFileChoice(id) {
  const file = $('#' + id).files[0];
  const name = $('#' + id + '-name');
  name.textContent = file ? file.name : '';
  name.hidden = !file;
  $('#' + id + '-label').textContent = file ? 'Choose a different screenshot' : 'Choose screenshot';
}

$('#saved-shot').addEventListener('change', () => showFileChoice('saved-shot'));

function updatePreview() {
  showFileChoice('shot');
  const file = $('#shot').files[0];
  const preview = $('#prev');
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = file ? URL.createObjectURL(file) : null;
  $('#preview-error').textContent = '';
  preview.hidden = !previewUrl;
  $('#share-card-choice').hidden = !file;
  $('#card-reminder').hidden = !file;
  $('#share-card').checked = false;
  if (previewUrl) $('#reference').open = true;
  if (previewUrl) preview.src = previewUrl;
  else preview.removeAttribute('src');
}

$('#reference').open = matchMedia('(min-width: 760px)').matches;
$('#shot').addEventListener('change', updatePreview);
$('#prev').addEventListener('error', () => {
  const preview = $('#prev');
  preview.hidden = true;
  $('#preview-error').textContent = 'This image could not be opened. Try a PNG or JPEG.';
});

async function runAction(button, error, action) {
  if (mutation) return;
  mutation = true;
  button.disabled = true;
  error.textContent = '';
  try {
    await action();
  } catch (failure) {
    error.textContent = failure.message;
  } finally {
    button.disabled = false;
    mutation = false;
  }
}

const quickArtists = [
  ['Clairo', 'Bags / Sofia'], ['Drake', 'Hotline Bling / In My Feelings'],
  ['Daft Punk', 'One More Time / Get Lucky'], ['Taylor Swift', 'Cruel Summer / Anti-Hero'],
  ['Ariana Grande', 'we can’t be friends / 7 rings'], ['Billie Eilish', 'BIRDS OF A FEATHER / bad guy'],
  ['Sabrina Carpenter', 'Espresso / Please Please Please'], ['Chappell Roan', 'HOT TO GO! / Good Luck, Babe!'],
  ['Olivia Rodrigo', 'drivers license / vampire'], ['The Weeknd', 'Blinding Lights / Starboy'],
  ['Bad Bunny', 'Tití Me Preguntó / DtMF'], ['Kendrick Lamar', 'Not Like Us / HUMBLE.'],
  ['Tyler, the Creator', 'See You Again / EARFQUAKE'], ['SZA', 'Kill Bill / Snooze'],
  ['Frank Ocean', 'Pink + White / Ivy'], ['Lana Del Rey', 'Summertime Sadness / Video Games'],
  ['Phoebe Bridgers', 'Motion Sickness / Kyoto'], ['Mitski', 'My Love Mine All Mine / Washing Machine Heart'],
  ['Lorde', 'Royals / Green Light'], ['Tame Impala', 'The Less I Know the Better / Let It Happen'],
  ['Radiohead', 'Creep / No Surprises'], ['Arctic Monkeys', '505 / Do I Wanna Know?'],
  ['Cigarettes After Sex', 'Apocalypse / K.'], ['Beach House', 'Space Song / Myth'],
  ['beabadoobee', 'Glue Song / the perfect pair'], ['The Marías', 'No One Noticed / Cariño'],
  ['Men I Trust', 'Show Me How / Tailwhip'], ['Mac DeMarco', 'Chamber of Reflection / My Kind of Woman'],
  ['Fleetwood Mac', 'Dreams / The Chain'], ['Beyoncé', 'Crazy in Love / TEXAS HOLD ’EM'],
  ['Dua Lipa', 'Levitating / Houdini'], ['Charli xcx', '360 / Apple'], ['Doja Cat', 'Paint the Town Red / Say So'],
  ['Rihanna', 'Umbrella / Diamonds'], ['Bruno Mars', 'Locked Out of Heaven / Just the Way You Are'],
  ['Lady Gaga', 'Bad Romance / Poker Face'], ['Harry Styles', 'As It Was / Watermelon Sugar'],
  ['Rosalía', 'DESPECHÁ / MALAMENTE'], ['Karol G', 'PROVENZA / TQG'],
  ['Rauw Alejandro', 'Todo de Ti / 2/Catorce'], ['BTS', 'Dynamite / Butter'],
  ['BLACKPINK', 'Pink Venom / How You Like That'], ['Stray Kids', 'God’s Menu / MANIAC'],
  ['NewJeans', 'Ditto / OMG'], ['Travis Scott', 'SICKO MODE / goosebumps'],
  ['Kanye West', 'Stronger / Heartless'], ['A$AP Rocky', 'Praise The Lord / L$D'],
  ['Playboi Carti', 'Magnolia / Sky'], ['The Beatles', 'Come Together / Let It Be'],
  ['Coldplay', 'Yellow / Viva La Vida'], ['Nirvana', 'Smells Like Teen Spirit / Come As You Are'],
  ['Linkin Park', 'Numb / In the End'], ['Deftones', 'Change / Be Quiet and Drive'],
  ['Paramore', 'Misery Business / Still Into You'], ['Chase Atlantic', 'Swim / Into It'],
  ['Chvrches', 'The Mother We Share / Clearest Blue'], ['Peach Pit', 'Alrighty Aphrodite / Shampoo Bottles'],
].map(([name, description]) => ({ name, description }));

const quickTracks = quickArtists.flatMap(artist => artist.description.split(' / ').map(name => ({
  name, description: artist.name,
})));
const indexedArtists = fetch('/artists.json').then(response => response.ok ? response.json() : []).then(names =>
  names.map(name => ({ name, description: '' }))).catch(() => []);
const musicKey = value => placeKey(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function musicStartsWith(name, query) {
  const title = musicKey(name);
  return title.startsWith(query) || title.includes(' ' + query);
}

function chipField(id, kind) {
  const input = $('#' + id);
  const list = $('#' + id + 'Chips');
  const status = $('#chip-status');
  const entries = new Map();
  const suggestions = $('#' + id + 'Suggestions');
  const lookupStatus = $('#' + id + 'Lookup');
  let lookupTimer;
  let lookupVersion = 0;

  function showLookupStatus(message) {
    lookupStatus.textContent = message;
    lookupStatus.hidden = !message;
  }

  function clearSuggestions() {
    clearTimeout(lookupTimer);
    lookupVersion++;
    suggestions.replaceChildren();
    showLookupStatus('');
  }

  function appendOptions(items) {
    const shown = new Set(Array.from(suggestions.children, choice => choice.dataset.name));
    for (const item of items) {
      const key = placeKey(item.name);
      if (entries.has(key) || shown.has(key) || shown.size >= 5) continue;
      shown.add(key);
      const choice = element('button', item.name, 'g');
      choice.dataset.name = key;
      choice.type = 'button';
      if (item.description) choice.append(element('small', item.description));
      choice.addEventListener('click', () => {
        input.value = item.name;
        commit();
        input.focus();
      });
      suggestions.append(choice);
    }
  }

  input.addEventListener('input', () => {
    clearSuggestions();
    const query = input.value.trim();
    if (query.length < 2) return;
    const prefix = musicKey(query);
    if (!prefix) return;
    const quick = kind === 'artist' ? quickArtists : quickTracks;
    appendOptions(quick.filter(item => musicStartsWith(item.name, prefix)));

    const version = lookupVersion;
    if (kind === 'artist') {
      indexedArtists.then(items => {
        if (lookupVersion === version) appendOptions(items.filter(item => musicStartsWith(item.name, prefix)));
      });
    }
    if (query.length < 3 || suggestions.children.length >= 5 ||
        Array.from(suggestions.children).some(choice => musicKey(choice.dataset.name) === prefix)) return;

    const params = new URLSearchParams({ kind, q: query });
    async function lookup(retry) {
      if (suggestions.children.length >= 5) return;
      if (!suggestions.children.length) showLookupStatus('Searching the music catalog...');
      const result = await api('GET', '/api/music?' + params).catch(() => null);
      if (lookupVersion !== version) return;
      if (result?.retryAfterMs && retry) {
        lookupTimer = setTimeout(() => lookup(false), result.retryAfterMs);
        return;
      }
      if (result?.items) appendOptions(result.items);
      if (suggestions.children.length) showLookupStatus('');
      else if (!result || result.retryAfterMs) showLookupStatus('Search is busy. Press Enter to add your text.');
      else showLookupStatus('No suggestions. Press Enter to add your text.');
    }
    lookupTimer = setTimeout(() => lookup(true), 350);
  });

  function add(value) {
    const name = value.trim().slice(0, 80);
    const key = placeKey(name);
    if (!key || entries.has(key)) return;
    const chip = element('li', '', 'chip');
    const remove = element('button', '×');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove ' + name);
    remove.addEventListener('click', () => {
      entries.delete(key);
      chip.remove();
      status.textContent = 'Removed ' + name;
      input.focus();
    });
    chip.append(element('span', name), remove);
    list.append(chip);
    entries.set(key, name);
    status.textContent = 'Added ' + name;
  }

  function commit() {
    add(input.value);
    input.value = '';
    clearSuggestions();
  }

  input.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
    } else if (event.key === 'ArrowDown' && suggestions.firstElementChild) {
      event.preventDefault();
      suggestions.firstElementChild.focus();
    } else if (event.key === 'Escape') {
      clearSuggestions();
    }
  });
  suggestions.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? event.target.nextElementSibling : event.target.previousElementSibling;
      (next || input).focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      input.focus();
      clearSuggestions();
    }
  });
  input.addEventListener('paste', event => {
    const text = event.clipboardData?.getData('text');
    if (!text || !/[\r\n]/.test(text.trim())) return;
    event.preventDefault();
    for (const line of text.split(/\r?\n|\r/)) add(line);
  });
  $('#' + id + 'Add').addEventListener('click', () => {
    commit();
    input.focus();
  });

  return {
    values() {
      commit();
      return [...entries.values()];
    },
    clear() {
      clearSuggestions();
      entries.clear();
      list.replaceChildren();
    },
  };
}

const artistChips = chipField('myA', 'artist');
const trackChips = chipField('myT', 'recording');
const twinArtistChips = chipField('twA', 'artist');
const twinTrackChips = chipField('twT', 'recording');

const entrySteps = [...document.querySelectorAll('[data-step]')];
let currentStep = 0;

function fillSelects(selector, values) {
  for (const select of document.querySelectorAll(selector)) {
    for (const value of values) {
      const option = element('option', String(value));
      option.value = String(value);
      select.append(option);
    }
  }
}

const thisYear = new Date().getFullYear();
fillSelects('[data-year]', Array.from({ length: Math.max(1, thisYear - 2007) }, (_, index) => thisYear - index));
fillSelects('[data-month]', Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, index, 1)))));
fillSelects('[data-listening]', ['Early morning', 'Morning', 'Afternoon', 'Early evening', 'Evening', 'Late night']);
fillSelects('[data-decade]', Array.from({ length: 9 }, (_, index) => (index + 1) * 10 + 's'));

function showStep(index, focus = true) {
  currentStep = index;
  const last = index === entrySteps.length - 1;
  entrySteps.forEach((step, position) => { step.hidden = position !== index; });
  $('#step-label').textContent = 'Step ' + (index + 1) + ' of ' + entrySteps.length;
  $('#step-progress').value = index + 1;
  $('#f').dataset.chapter = index + 1;
  $('#step-back').hidden = index === 0;
  $('#step-next').hidden = last;
  $('#submit').hidden = !last;
  $('#err').textContent = '';
  if (focus) entrySteps[index].querySelector('legend').focus();
}

$('#step-back').addEventListener('click', () => {
  if (!mutation && currentStep > 0) showStep(currentStep - 1);
});
showStep(0, false);

$('#f').addEventListener('submit', async event => {
  event.preventDefault();
  if (mutation) return;
  for (const field of entrySteps[currentStep].querySelectorAll('input, select')) {
    if (!field.reportValidity()) return;
  }
  if (currentStep < entrySteps.length - 1) {
    showStep(currentStep + 1);
    return;
  }
  finishTwinPlace();
  finishOwnPlace();
  const data = {
    nickname: $('#nick').value,
    country: $('#country').value,
    myArtists: artistChips.values(),
    myTracks: trackChips.values(),
    twinCountry: $('#twC').value,
    twinArtists: twinArtistChips.values(),
    twinTracks: twinTrackChips.values(),
    contact: $('#contact').value,
    ...($('#email-optin').checked ? { alertEmail: $('#alert-email').value.trim() } : {}),
    adult: $('#adult').checked,
    myCity: $('#myCity').value,
    myAge: $('#myAge').value,
    mySign: $('input[name=mySign]:checked').value,
    twinCity: $('#twCity').value,
    twinAge: $('#twAge').value,
    twinSign: $('input[name=twSign]:checked').value,
    sharedSong: $('#shared').value,
    myListen: $('#myListen').value,
    myMonth: $('#myMonth').value,
    myYear: $('#myYear').value,
    twinListen: $('#twListen').value,
    twinMonth: $('#twMonth').value,
    twinYear: $('#twYear').value,
    hopFrom: $('#hopFrom').value,
    hopTo: $('#hopTo').value,
    sharedGenre: $('#sharedGenre').value,
    sharedArtists: $('#sharedArtists').value,
    sharedPlays: $('#sharedPlays').value,
    sharedAge: $('#sharedAge').value,
  };
  const error = $('#err');
  const ownMusic = data.myArtists.length + data.myTracks.length;
  const twinMusic = data.twinArtists.length + data.twinTracks.length;
  const ownCount = ownMusic + [data.myCity, data.myAge, data.mySign, data.myListen, data.myYear].filter(value => value.trim()).length;
  const twinCount = twinMusic + [data.twinCity, data.twinAge, data.twinSign, data.twinListen, data.twinYear].filter(value => value.trim()).length;
  if (ownMusic > 30 || twinMusic > 30) {
    showStep(ownMusic > 30 ? 2 : 1);
    error.textContent = 'Use up to 30 artists and tracks for each person.';
    return;
  }
  if (ownCount < 2 || twinCount < 1) {
    showStep(twinCount < 1 ? 0 : 2);
    error.textContent = twinCount < 1
      ? 'Add at least one clue about your twin here or on the music step.'
      : 'Add at least two clues about yourself.';
    return;
  }
  await runAction($('#submit'), error, async () => {
    const screenshot = $('#share-card').checked ? await prepareScreenshot($('#shot').files[0]) : null;
    const profile = await api('POST', '/api/profile', data);
    saveToken(profile.token);
    if (screenshot) {
      try {
        await uploadScreenshot(screenshot);
      } catch {
        $('#shot-status').textContent = 'Your search is saved. To retry the screenshot, choose the file below.';
        $('#saved-shot').closest('details').open = true;
      }
    }
    $('#f').reset();
    updateEmailOptIn();
    finishTwinPlace();
    finishOwnPlace();
    showStep(0, false);
    for (const field of [artistChips, trackChips, twinArtistChips, twinTrackChips]) field.clear();
    $('#chip-status').textContent = '';
    $('#shot').value = '';
    updatePreview();
  });
  if (token) refresh();
});

$('#del').addEventListener('click', async () => {
  if (mutation || !confirm('Delete your profile and connection requests?')) return;
  await runAction($('#del'), $('#dash-error'), async () => {
    try {
      await api('DELETE', '/api/profile');
    } catch (failure) {
      if (failure.status !== 401) throw failure;
    }
    saveToken(null);
  });
  if (!token) refresh();
});

$('#refresh').addEventListener('click', () => refresh());

function element(tag, label, className) {
  const node = document.createElement(tag);
  node.textContent = label;
  if (className) node.className = className;
  return node;
}

const displayCountries = new Map(Object.values(countries).map(name => [musicKey(name), name]));
const displayExpiry = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const revealedMatches = new Set();

function renderMatch(match) {
  const card = element('article', '', 'card candidate');
  if (match.mutual) {
    card.classList.add('mutual-match');
    if (!revealedMatches.has(match.id)) {
      card.classList.add('match-reveal-in');
      revealedMatches.add(match.id);
    }
    card.append(element('h3', 'You connected!', 'match-reveal'));
  } else {
    revealedMatches.delete(match.id);
  }
  const heading = element('div', '', 'row sp');
  const country = displayCountries.get(match.country) || match.country;
  heading.append(
    element('strong', match.nickname + (country ? ' \u00b7 ' + country : '')),
    element('span', (match.tier === 'confirmed' ? 'Strong match · ' : 'Possible match · ') + match.score + '%',
      match.tier === 'confirmed' ? 'tag' : 'tag l'),
  );
  card.append(heading);
  if (match.clues) {
    const count = value => value === 1 ? '1 clue' : value + ' clues';
    card.append(element('p', count(match.clues.yourCard) + ' on your card matched them. ' +
      count(match.clues.theirCard) + ' on their card matched you.', 'mute'));
  }
  if (match.sharedSong) {
    card.append(element('p', 'Your cards agree on the shared song.', 'mute'));
  }
  if (match.sharedCard) card.append(element('p', 'Your connection cards share details.', 'mute'));
  const actions = element('div', '', 'row match-actions');
  const preview = element('div', '');
  if (match.mutual) {
    actions.append(element('strong', match.contact ? 'Mutual connection: ' + match.contact : 'Mutual connection'));
    if (match.hasScreenshot) {
      const button = element('button', 'View screenshot', 'g');
      button.type = 'button';
      button.addEventListener('click', () => viewScreenshot(button, preview, '/api/screenshot/' + match.id));
      actions.append(button);
    }
  } else if (match.iRequested) {
    actions.append(element('span', 'Request sent. Shared details stay private until they connect back.', 'mute'));
  } else {
    const button = element('button', match.theyRequested ? 'Connect back' : 'Connect');
    button.addEventListener('click', async () => {
      if (mutation) return;
      let connected = false;
      await runAction(button, $('#dash-error'), async () => {
        await api('POST', '/api/connect', { id: match.id });
        connected = true;
      });
      if (connected) refresh();
    });
    actions.append(button);
  }
  card.append(actions, preview);
  return card;
}

async function prepareScreenshot(file) {
  if (!file || file.size > 15000000) throw new Error('Choose an image under 15 MB.');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This image could not be opened. Try a PNG or JPEG.');
  }
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { alpha: false });
    for (const [dimension, quality] of [[1280, 0.8], [1024, 0.72], [800, 0.62], [640, 0.55]]) {
      const scale = Math.min(1, dimension / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= 200000) return blob;
    }
  } finally {
    bitmap.close();
  }
  throw new Error('The image is too large. Try cropping it before uploading.');
}

async function uploadScreenshot(blob) {
  const response = await fetch('/api/screenshot', {
    method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'image/jpeg' }, body: blob,
  }).catch(() => null);
  if (!response?.ok) {
    const failure = response ? await response.json().catch(() => null) : null;
    throw new Error(failure?.error || 'Could not save your screenshot. Try again.');
  }
}

async function viewScreenshot(button, container, path) {
  if (container.childElementCount) {
    container.replaceChildren();
    button.textContent = 'View screenshot';
    return;
  }
  button.disabled = true;
  const activeToken = token;
  try {
    const response = await fetch(path, { headers: { Authorization: 'Bearer ' + activeToken } });
    if (!response.ok) throw new Error('This screenshot is unavailable.');
    const blob = await response.blob();
    if (activeToken !== token || !container.isConnected) return;
    const image = element('img', '', 'shared-shot');
    image.alt = 'Shared Audio Twin screenshot';
    const url = URL.createObjectURL(blob);
    image.addEventListener('load', () => URL.revokeObjectURL(url), { once: true });
    image.addEventListener('error', () => {
      URL.revokeObjectURL(url);
      container.replaceChildren();
      button.textContent = 'View screenshot';
      $('#dash-error').textContent = 'This screenshot could not be opened.';
    }, { once: true });
    image.src = url;
    container.append(image);
    button.textContent = 'Hide screenshot';
  } catch (failure) {
    $('#dash-error').textContent = failure.message;
  } finally {
    button.disabled = false;
  }
}

$('#upload-shot').addEventListener('click', async () => {
  await runAction($('#upload-shot'), $('#shot-status'), async () => {
    const blob = await prepareScreenshot($('#saved-shot').files[0]);
    await uploadScreenshot(blob);
    $('#saved-shot').value = '';
    showFileChoice('saved-shot');
    $('#own-shot-preview').replaceChildren();
    $('#own-shot').textContent = 'View screenshot';
    $('#shot-status').textContent = 'Screenshot saved for mutual connections.';
  });
  refresh();
});

$('#own-shot').addEventListener('click', () =>
  viewScreenshot($('#own-shot'), $('#own-shot-preview'), '/api/screenshot'));

$('#remove-shot').addEventListener('click', async () => {
  await runAction($('#remove-shot'), $('#shot-status'), async () => {
    await api('DELETE', '/api/screenshot');
    $('#own-shot-preview').replaceChildren();
    $('#own-shot').textContent = 'View screenshot';
    $('#shot-status').textContent = 'Screenshot removed.';
  });
  refresh();
});

let activityKey = '';
let activityEntries = [];
let activityIndex = 0;
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

function initMarginSmoke() {
  const enabled = matchMedia('(min-width: 1000px) and (any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const touchMode = matchMedia('(pointer: coarse) and (prefers-reduced-motion: no-preference)');
  const main = document.querySelector('main');
  const title = $('#smoke-title');
  const playground = $('#smoke-playground');
  const canvas = document.createElement('canvas');
  canvas.className = 'margin-ripples';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  main.before(canvas);

  const palette = [[.20, .19, 1], [.05, .81, 1], [.61, 1, .24], [1, .67, .12], [1, .12, .51], [.56, .19, 1]];
  let fluid;
  let unavailable = false;
  let width, height, left, right;
  let source, lastSource;
  let frame = 0;
  let lastFrame = 0;
  let lastDeposit = 0;
  let activePointer = null;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    ({ left, right } = main.getBoundingClientRect());
    canvas.style.maskImage = playground.open ? 'none'
      : `linear-gradient(90deg,#000 ${left - 18}px,#0009 ${left + 42}px ${right - 42}px,#000 ${right + 18}px)`;
    fluid.resize(width, height);
  }

  function draw(now) {
    frame = 0;
    const emitting = source && now - source.moved < 2400;
    if (!emitting && now - lastDeposit > 9300) {
      fluid.clear();
      return;
    }
    const dt = Math.min(.05, Math.max(.001, (now - lastFrame) / 1000));
    lastFrame = now;
    if (emitting && now - lastDeposit >= 32) {
      const previous = lastSource?.side === source.side ? lastSource : source;
      const dx = source.x - previous.x;
      const dy = source.y - previous.y;
      const distance = Math.hypot(dx, dy);
      const steps = distance < 140 ? Math.max(1, Math.min(5, Math.ceil(distance / 14))) : 1;
      const shade = now / 410;
      const forceX = Math.max(-48, Math.min(48, dx * 1.24));
      const forceY = Math.max(-25, Math.min(32, dy * .61)) - 7;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const x = previous.x + dx * t;
        const y = previous.y + dy * t;
        for (let band = 0; band < 3; band++) {
          const hue = shade + (band - 1) * 1.38;
          const base = Math.floor(hue);
          const mix = hue - base;
          const first = palette[(base + palette.length) % palette.length];
          const second = palette[(base + palette.length + 1) % palette.length];
          const [r, g, b] = first.map((channel, j) => (channel + (second[j] - channel) * mix) * .17);
          const offset = (band - 1) * 11;
          fluid.deposit((x + offset) / width, (y + offset * .15) / height,
            forceX / steps, forceY / steps, { r, g, b });
        }
      }
      lastSource = source;
      lastDeposit = now;
    }
    fluid.advance(dt, now / 1000);
    frame = requestAnimationFrame(draw);
  }

  function stopEmitting() {
    source = undefined;
    lastSource = undefined;
  }

  function move(event) {
    if (event.pointerType !== 'mouse') return;
    const x = event.clientX;
    const y = event.clientY;
    const side = x < left ? -1 : x > right ? 1 : 0;
    if (!side) {
      stopEmitting();
      return;
    }
    emit(x, y, side);
  }

  function emit(x, y, side) {
    const now = performance.now();
    source = { x, y, side, moved: now };
    if (!frame) {
      lastFrame = now;
      frame = requestAnimationFrame(draw);
    }
  }

  function disconnect() {
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', stopEmitting);
    cancelAnimationFrame(frame);
    frame = 0;
    activePointer = null;
    stopEmitting();
    canvas.hidden = true;
    document.body.classList.remove('smoke-glass');
  }

  function prepareFluid() {
    if (unavailable) return false;
    if (!fluid) {
      try {
        fluid = createLightswindSmoke(canvas);
      } catch {
        unavailable = true;
      }
      if (!fluid) unavailable = true;
    }
    return Boolean(fluid);
  }

  function sync() {
    title.disabled = !touchMode.matches;
    if (playground.open) {
      if (!touchMode.matches) playground.close();
      return;
    }
    if (!enabled.matches || touchMode.matches) {
      disconnect();
      fluid?.clear();
      return;
    }
    if (!prepareFluid()) return;
    resize();
    canvas.hidden = false;
    document.body.classList.add('smoke-glass');
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', stopEmitting);
  }

  title.addEventListener('click', () => {
    if (!touchMode.matches || playground.open) return;
    disconnect();
    playground.prepend(canvas);
    playground.showModal();
    if (!prepareFluid()) {
      $('#smoke-unavailable').hidden = false;
      return;
    }
    fluid.clear();
    resize();
    canvas.hidden = false;
    window.addEventListener('resize', resize);
  });
  $('.smoke-done').addEventListener('click', () => playground.close());
  playground.addEventListener('close', () => {
    disconnect();
    fluid?.clear();
    $('#smoke-unavailable').hidden = true;
    main.before(canvas);
    sync();
  });
  canvas.addEventListener('pointerdown', event => {
    if (!playground.open || activePointer !== null) return;
    activePointer = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    emit(event.clientX, event.clientY, 1);
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId === activePointer) emit(event.clientX, event.clientY, 1);
  });
  function endTouch(event) {
    if (event.pointerId !== activePointer) return;
    activePointer = null;
    stopEmitting();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, endTouch);
  }
  canvas.addEventListener('webglcontextlost', () => {
    unavailable = true;
    fluid = undefined;
    disconnect();
    if (playground.open) $('#smoke-unavailable').hidden = false;
  });
  enabled.addEventListener('change', sync);
  touchMode.addEventListener('change', sync);
  sync();
}

initMarginSmoke();

function showActivity(animate = false) {
  $('#activity-controls').hidden = activityEntries.length < 2;
  $('#activity-position').textContent = (activityIndex + 1) + ' of ' + activityEntries.length;
  if (!activityEntries.length) return;
  const event = activityEntries[activityIndex];
  const message = event.kind === 'connection'
    ? (event.total === 1 ? 'A pair connected' : event.total + ' pairs connected')
    : (event.total === 1 ? 'Someone started a twin search' : event.total + ' people started a twin search');
  const now = Math.floor(Date.now() / 900000) * 900000;
  const age = Math.max(0, now - event.bucket);
  const time = age === 0 ? 'Less than 15 min ago' : age < 3600000 ? 'In the past hour' : age < 86400000 ? 'In the past day' : 'In the past week';
  const row = element('div', '', animate ? 'activity-event activity-motion' : 'activity-event');
  const stamp = element('time', time);
  stamp.dateTime = new Date(event.bucket).toISOString();
  row.append(element('strong', message), stamp);
  $('#activity-window').replaceChildren(row);
}

function nextActivity() {
  if (activityEntries.length < 2) return;
  activityIndex = (activityIndex + 1) % activityEntries.length;
  showActivity(!matchMedia('(prefers-reduced-motion: reduce)').matches);
}

async function refreshActivity() {
  try {
    const stats = await api('GET', '/api/stats');
    $('#demo-notice').hidden = !stats.demo;
    $('#count').textContent = stats.count === 0
      ? 'Be the first to start a search'
      : stats.count === 1
        ? '1 person looking for their twin'
        : stats.count.toLocaleString() + ' people looking for their twin';
    if (stats.activity24h) {
      $('#activity-searches').textContent = stats.activity24h.search.toLocaleString();
      $('#activity-connections').textContent = stats.activity24h.connection.toLocaleString();
    }
    const events = stats.activity || [];
    const key = JSON.stringify(events);
    if (key !== activityKey) {
      if (!events.length) $('#activity-window').replaceChildren(element('p', 'New searches and mutual connections will appear here.', 'mute'));
      activityKey = key;
      activityEntries = events;
      activityIndex = 0;
      showActivity();
    }
  } catch {}
}

setInterval(() => {
  if (lessMotion.matches || document.hidden || $('#activity').matches(':hover') ||
      $('#activity').contains(document.activeElement)) return;
  nextActivity();
}, 6000);

$('#save-alert-email').addEventListener('click', async () => {
  const field = $('#saved-alert-email');
  const status = $('#alert-email-status');
  if (!field.value.trim()) {
    status.textContent = 'Enter an email address first.';
    field.focus();
    return;
  }
  if (!field.reportValidity()) return;
  await runAction($('#save-alert-email'), status, async () => {
    await api('PUT', '/api/email-alert', { email: field.value.trim() });
    field.value = '';
    status.textContent = 'Email saved privately for one future match alert.';
  });
  refresh();
});

$('#remove-alert-email').addEventListener('click', async () => {
  const status = $('#alert-email-status');
  await runAction($('#remove-alert-email'), status, async () => {
    await api('DELETE', '/api/email-alert');
    status.textContent = 'Saved email removed.';
  });
  refresh();
});

function setView(signedIn) {
  document.body.classList.toggle('signed-in', signedIn);
  const activity = $('#activity');
  const activityParent = signedIn ? $('#dashboard-activity') : $('#join-side');
  if (activity.parentElement !== activityParent) activityParent.append(activity);
  $('#start').hidden = signedIn;
  $('#join').hidden = signedIn;
  $('#dash').hidden = !signedIn;
}

async function refresh() {
  if (refreshing) {
    refreshPending = true;
    return;
  }
  if (mutation) return;
  refreshing = true;
  const activeToken = token;
  const refreshButton = $('#refresh');
  refreshButton.disabled = true;
  setView(Boolean(activeToken));
  try {
    refreshActivity();
    if (!activeToken) return;
    const data = await api('GET', '/api/matches');
    if (token !== activeToken || mutation) return;
    $('#load-error').textContent = '';
    $('#hi').textContent = 'Hi ' + data.me.nickname + '. Your profile expires ' +
      displayExpiry.format(data.me.expires) + '.';
    const matchKey = JSON.stringify(data.matches);
    if (shownMatches !== matchKey) {
      shownMatches = matchKey;
      $('#list').replaceChildren(...data.matches.map(renderMatch));
    }
    $('#own-shot').hidden = !data.me.hasScreenshot;
    $('#remove-shot').hidden = !data.me.hasScreenshot;
    $('#remove-alert-email').hidden = !data.me.hasAlertEmail;
    $('#save-alert-email').textContent = data.me.hasAlertEmail ? 'Replace email' : 'Save email';
    $('#empty').hidden = data.matches.length > 0;
  } catch (failure) {
    if (token !== activeToken || mutation || !activeToken) return;
    if (failure.status === 401) {
      saveToken(null);
      setView(false);
      $('#list').replaceChildren();
      $('#hi').textContent = '';
      $('#err').textContent = 'This profile is no longer available. You can create a new one below.';
    } else {
      $('#load-error').textContent = failure.message;
    }
  } finally {
    refreshButton.disabled = false;
    refreshing = false;
    if (refreshPending || token !== activeToken) {
      refreshPending = false;
      refresh();
    }
  }
}

function searchUrl() {
  return new URL('/', location.origin);
}

async function copyLink(url, success) {
  const fallback = $('#link-fallback');
  fallback.hidden = true;
  fallback.value = '';
  try {
    await navigator.clipboard.writeText(url.href);
    $('#link-status').textContent = success;
  } catch {
    fallback.value = url.href;
    fallback.hidden = false;
    fallback.select();
    $('#link-status').textContent = 'Select and copy the link below.';
  }
}

$('#copy-private').addEventListener('click', () => {
  if (!token) return;
  const url = searchUrl();
  url.hash = 'recover=' + token;
  copyLink(url, 'Private link copied.');
});

$('#share-search').addEventListener('click', async () => {
  const url = searchUrl();
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Find your Audio Twin', url: url.href });
      return;
    } catch (failure) {
      if (failure.name === 'AbortError') return;
    }
  }
  copyLink(url, 'Public site link copied.');
});

async function restoreSearch() {
  const match = location.hash.match(/^#recover=([a-f0-9]{48})$/i);
  if (!match) return;
  history.replaceState(null, '', location.pathname + location.search);
  const recovered = match[1];
  if (token === recovered) return;
  if (token && !confirm('Open this saved search in place of the current one on this browser?')) return;
  try {
    await api('GET', '/api/matches', undefined, recovered);
    saveToken(recovered);
  } catch (failure) {
    $('#err').textContent = failure.status === 401 ? 'This private search link has expired.' : failure.message;
  }
}

restoreSearch().finally(refresh);
setInterval(() => {
  if (!document.hidden) refresh();
}, 20000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});
