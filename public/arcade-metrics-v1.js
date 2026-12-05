// Project Arcade audience and feature measurements. Rebuild the public asset with scripts/build-metrics.mjs.
(() => {
  'use strict';
  const config = {"actions":{"showcase":{"buttons":{"#collection .filters button":"Filter projects","#collection .view button":"Change collection layout"},"changes":{"#collection input[type=search]":"Search projects"}},"pointlesh":{"buttons":{"button[data-filter]":"Filter features","[data-workflow] [data-step], .workflow-stage":"Explore workflow","a[href='demo/']":"Open playable demo","a[href='https://youtu.be/cIQ67H1NOro']":"Open walkthrough","a.suite-card":"Explore tool suite"}},"the-king-under-the-mountain":{"buttons":{"#journal":"Open journal","#map":"Open map","#hint":"Request hint","#designer":"Open designer","#save":"Open save menu","#load":"Open load menu","#hotspots":"Toggle hotspots","#help":"Open help"},"events":["New adventure","Adventure completed"]},"firstciv":{"buttons":{"[data-action=\"research\"]":"Open research","[data-action=\"production\"]":"Open production","[data-action=\"reports\"]":"Open turn reports","[data-action=\"civilopedia\"]":"Open Civilopedia","[data-action=\"city\"]":"Open city","[data-action=\"spaceship\"]":"Open spaceship","[data-action=\"resume\"]":"Resume campaign","[data-action=\"load\"]":"Open saved games","[data-action=\"help\"]":"Open help"},"events":["Campaign started","Turn advanced"]},"triviagym":{"buttons":{"[data-testid=\"retry-missed-button\"]":"Retry missed questions","[data-testid=\"reverse-button\"]":"Switch drill direction","[data-testid=\"replay-button\"]":"Replay drill"},"changes":{"[data-testid=\"variant-select\"]":"Change drill variant"},"events":["Drill started","Drill paused","Drill resumed","Drill won","Timer expired","Answers revealed"]},"kadurdata":{"buttons":{".language-toggle button":"Switch language",".story-tags button":"Filter articles",".history-range button":"Change history range",".match-columns-button":"Customize match columns"},"changes":{".shot-player-filter select":"Filter shot map"},"events":["Open match","Open player","Open club","Open legionnaire","Compare players","Read article"]},"hive-club":{"buttons":{"#play":"Play spelling word","#repeat":"Repeat word","#definition":"Hear definition","#sentence":"Hear example sentence","#next":"Next practice word","#help":"Open guide"},"events":["Submit spelling attempt"]},"scene-designer":{"buttons":{".demo-card--arcade":"Open Jungle Breakout"}},"jungle-breakout":{"events":["Game started","Power-up collected","Level cleared","Game won","Game over"]},"ai-invaders":{"events":["Game started","Wave cleared","Game over"]},"the-silent-ledger":{"events":["Case started","Interview started","Dialogue choice","Case solved"]},"yautibot":{"buttons":{".world-open":"Open world map","[data-open-saves]":"Open save slots","#intro-help, #help":"View controls","[data-player-mode=\"2\"]":"Choose co-op"},"events":["Level started","Friend rescued","Battery collected","Level completed"]},"multiwalk":{"events":["Room created","Joined room","Played audio sample","Expedition started","Expedition finished"]},"kadurdata-insights":{"buttons":{".language-toggle button":"Switch language",".story-tags button":"Filter articles",".history-range button":"Change history range",".match-columns-button":"Customize match columns"},"changes":{".shot-player-filter select":"Filter shot map"},"events":["Open match","Open player","Open club","Open legionnaire","Compare players","Read article"]}},"drills":{"countries-world-atlas":"World Country Map","countries-world-prompt":"World Country Pinpoint","capitals-world-grid":"World Capital List","capitals-world-sprint":"World Capital Sprint","capitals-world-atlas":"World Capital Map","capitals-world-pinpoint":"World Pinpoint Capitals","flags-world-sprint":"World Flag Sprint","countries-africa-atlas":"Africa Country Map","countries-africa-prompt":"Africa Country Pinpoint","capitals-africa-grid":"Africa Capital List","capitals-africa-sprint":"Africa Capital Sprint","capitals-africa-atlas":"Africa Capital Map","capitals-africa-pinpoint":"Africa Pinpoint Capitals","flags-africa-sprint":"Africa Flag Sprint","countries-asia-atlas":"Asia Country Map","countries-asia-prompt":"Asia Country Pinpoint","capitals-asia-grid":"Asia Capital List","capitals-asia-sprint":"Asia Capital Sprint","capitals-asia-atlas":"Asia Capital Map","capitals-asia-pinpoint":"Asia Pinpoint Capitals","flags-asia-sprint":"Asia Flag Sprint","countries-europe-atlas":"Europe Country Map","countries-europe-prompt":"Europe Country Pinpoint","capitals-europe-grid":"Europe Capital List","capitals-europe-sprint":"Europe Capital Sprint","capitals-europe-atlas":"Europe Capital Map","capitals-europe-pinpoint":"Europe Pinpoint Capitals","flags-europe-sprint":"Europe Flag Sprint","countries-north-america-atlas":"North America Country Map","countries-north-america-prompt":"North America Country Pinpoint","capitals-north-america-grid":"North America Capital List","capitals-north-america-sprint":"North America Capital Sprint","capitals-north-america-atlas":"North America Capital Map","capitals-north-america-pinpoint":"North America Pinpoint Capitals","flags-north-america-sprint":"North America Flag Sprint","countries-south-america-atlas":"South America Country Map","countries-south-america-prompt":"South America Country Pinpoint","capitals-south-america-grid":"South America Capital List","capitals-south-america-sprint":"South America Capital Sprint","capitals-south-america-atlas":"South America Capital Map","capitals-south-america-pinpoint":"South America Pinpoint Capitals","flags-south-america-sprint":"South America Flag Sprint","countries-oceania-atlas":"Oceania Country Map","countries-oceania-prompt":"Oceania Country Pinpoint","capitals-oceania-grid":"Oceania Capital List","capitals-oceania-sprint":"Oceania Capital Sprint","capitals-oceania-atlas":"Oceania Capital Map","capitals-oceania-pinpoint":"Oceania Pinpoint Capitals","flags-oceania-sprint":"Oceania Flag Sprint","country-cities":"Country City Lists","us-states-grid":"US State Map","us-states-pinpoint":"US State Pinpoint","us-state-abbreviations":"US State Abbreviations","us-state-capitals-map":"US State Capital Map","us-state-capitals-pinpoint":"US State Capital Pinpoint","us-state-capitals":"US State Capital Sprint","mountain-climb":"Mountain Climb","mountain-atlas":"Mountain Range Map","river-run":"River Run","river-atlas":"River Map","landmark-locator":"Landmark Locator","landmark-atlas":"Notable Places Map","country-leaders":"Country Leader Timelines","ancient-empires-prompt":"Ancient Empire Capitals","history-years-prompt":"Event Year Sprint","scientists-prompt":"Scientist from Discovery","elements-prompt":"Element from Symbol","planet-order":"Planet Clue Sprint","planet-list":"Solar System Planet List","planet-pinpoint":"Planet Pinpoint","elements-periodic-table":"Element Periodic Table","major-muscles-body-map":"Major Muscle Body Map","major-muscles-pinpoint":"Major Muscle Pinpoint","bones-skeleton-map":"Bone Skeleton Map","bones-pinpoint":"Bone Pinpoint","dinosaur-types-list":"Dinosaur Types List","dinosaur-images":"Dinosaur Image Sprint","world-cup-winners":"World Cup Winner by Year","world-cup-winners-list":"World Cup Winners Grid","world-cup-scorers":"World Cup Scorer Sprint","sports-champions":"Sports Champion Clues","olympic-hosts":"Olympic Host City","actor-movies":"Actor Movie Lists","movie-quotes":"Movie Quote Sprint","actor-images":"Actor Image Set","music-albums-prompt":"Artist from Album","artist-songs":"Artist Hit Song Lists","books-authors-prompt":"Author from Book","author-books":"Author Book Lists","art-artists-prompt":"Artist from Artwork","mythology":"Mythology Domains"},"articles":["beitar-hapoel-tel-aviv-wing-roles-2026-10-03","beitar-jerusalem-at-hapoel-petah-tikva-2026-10-25","beitar-jerusalem-at-hapoel-tel-aviv-2026-09-03","beitar-jerusalem-at-ihoud-bnei-sakhnin-2026-09-07","beitar-jerusalem-at-ironi-tiberias-2026-11-07","beitar-jerusalem-at-maccabi-haifa-2026-12-02","hapoel-be-er-sheva-at-maccabi-haifa-2026-10-26","hapoel-be-er-sheva-at-maccabi-petah-tikva-2026-11-01","hapoel-be-er-sheva-at-sabah-2026-08-25","hapoel-haifa-at-maccabi-tel-aviv-2026-10-24","hapoel-petah-tikva-at-maccabi-haifa-2026-09-05","hapoel-tel-aviv-at-hapoel-haifa-2026-08-30","hapoel-tel-aviv-at-hapoel-ironi-kiryat-shmona-2026-10-10","ihoud-bnei-sakhnin-at-maccabi-tel-aviv-2026-10-10","ironi-tiberias-at-hapoel-ironi-kiryat-shmona-2026-08-29","league-role-snapshot-2026-09-09","legionnaires-weekly-2026-08-24-to-2026-08-30","legionnaires-weekly-2026-08-31-to-2026-09-06","legionnaires-weekly-2026-09-08-to-2026-09-15","legionnaires-weekly-2026-09-14-to-2026-09-21","legionnaires-weekly-2026-10-05-to-2026-10-12","legionnaires-weekly-2026-10-12-to-2026-10-19","legionnaires-weekly-2026-10-19-to-2026-10-26","legionnaires-weekly-2026-10-26-to-2026-11-02","legionnaires-weekly-2026-11-02-to-2026-11-09","legionnaires-weekly-2026-11-16-to-2026-11-23","legionnaires-weekly-2026-11-23-to-2026-11-30","maccabi-haifa-at-hapoel-jerusalem-2026-10-12","maccabi-haifa-at-hapoel-tel-aviv-2026-11-02","maccabi-haifa-at-maccabi-petah-tikva-2026-10-17","maccabi-haifa-at-maccabi-tel-aviv-2026-08-31","maccabi-netanya-at-maccabi-haifa-2026-11-07","maccabi-tel-aviv-at-beitar-jerusalem-2026-10-19","maccabi-tel-aviv-at-hapoel-beer-sheva-2026-09-07","maccabi-tel-aviv-at-hapoel-jerusalem-2026-08-23","ofi-crete-at-hapoel-be-er-sheva-2026-11-05"],"countries":{"Africa/Abidjan":"CI","Africa/Accra":"GH","Africa/Addis_Ababa":"ET","Africa/Algiers":"DZ","Africa/Asmara":"ER","Africa/Asmera":"KE","Africa/Bamako":"ML","Africa/Bangui":"CF","Africa/Banjul":"GM","Africa/Bissau":"GW","Africa/Blantyre":"MW","Africa/Brazzaville":"CG","Africa/Bujumbura":"BI","Africa/Cairo":"EG","Africa/Casablanca":"MA","Africa/Ceuta":"ES","Africa/Conakry":"GN","Africa/Dakar":"SN","Africa/Dar_es_Salaam":"TZ","Africa/Djibouti":"DJ","Africa/Douala":"CM","Africa/El_Aaiun":"EH","Africa/Freetown":"SL","Africa/Gaborone":"BW","Africa/Harare":"ZW","Africa/Johannesburg":"ZA","Africa/Juba":"SS","Africa/Kampala":"UG","Africa/Khartoum":"SD","Africa/Kigali":"RW","Africa/Kinshasa":"CD","Africa/Lagos":"NG","Africa/Libreville":"GA","Africa/Lome":"TG","Africa/Luanda":"AO","Africa/Lubumbashi":"CD","Africa/Lusaka":"ZM","Africa/Malabo":"GQ","Africa/Maputo":"MZ","Africa/Maseru":"LS","Africa/Mbabane":"SZ","Africa/Mogadishu":"SO","Africa/Monrovia":"LR","Africa/Nairobi":"KE","Africa/Ndjamena":"TD","Africa/Niamey":"NE","Africa/Nouakchott":"MR","Africa/Ouagadougou":"BF","Africa/Porto-Novo":"BJ","Africa/Sao_Tome":"ST","Africa/Timbuktu":"CI","Africa/Tripoli":"LY","Africa/Tunis":"TN","Africa/Windhoek":"NA","America/Adak":"US","America/Anchorage":"US","America/Anguilla":"AI","America/Antigua":"AG","America/Araguaina":"BR","America/Argentina/Buenos_Aires":"AR","America/Argentina/Catamarca":"AR","America/Argentina/ComodRivadavia":"AR","America/Argentina/Cordoba":"AR","America/Argentina/Jujuy":"AR","America/Argentina/La_Rioja":"AR","America/Argentina/Mendoza":"AR","America/Argentina/Rio_Gallegos":"AR","America/Argentina/Salta":"AR","America/Argentina/San_Juan":"AR","America/Argentina/San_Luis":"AR","America/Argentina/Tucuman":"AR","America/Argentina/Ushuaia":"AR","America/Aruba":"AW","America/Asuncion":"PY","America/Atikokan":"CA","America/Atka":"US","America/Bahia":"BR","America/Bahia_Banderas":"MX","America/Barbados":"BB","America/Belem":"BR","America/Belize":"BZ","America/Blanc-Sablon":"CA","America/Boa_Vista":"BR","America/Bogota":"CO","America/Boise":"US","America/Buenos_Aires":"AR","America/Cambridge_Bay":"CA","America/Campo_Grande":"BR","America/Cancun":"MX","America/Caracas":"VE","America/Catamarca":"AR","America/Cayenne":"GF","America/Cayman":"KY","America/Chicago":"US","America/Chihuahua":"MX","America/Ciudad_Juarez":"MX","America/Coral_Harbour":"PA","America/Cordoba":"AR","America/Costa_Rica":"CR","America/Coyhaique":"CL","America/Creston":"CA","America/Cuiaba":"BR","America/Curacao":"CW","America/Danmarkshavn":"GL","America/Dawson":"CA","America/Dawson_Creek":"CA","America/Denver":"US","America/Detroit":"US","America/Dominica":"DM","America/Edmonton":"CA","America/Eirunepe":"BR","America/El_Salvador":"SV","America/Ensenada":"MX","America/Fort_Nelson":"CA","America/Fort_Wayne":"US","America/Fortaleza":"BR","America/Glace_Bay":"CA","America/Godthab":"GL","America/Goose_Bay":"CA","America/Grand_Turk":"TC","America/Grenada":"GD","America/Guadeloupe":"GP","America/Guatemala":"GT","America/Guayaquil":"EC","America/Guyana":"GY","America/Halifax":"CA","America/Havana":"CU","America/Hermosillo":"MX","America/Indiana/Indianapolis":"US","America/Indiana/Knox":"US","America/Indiana/Marengo":"US","America/Indiana/Petersburg":"US","America/Indiana/Tell_City":"US","America/Indiana/Vevay":"US","America/Indiana/Vincennes":"US","America/Indiana/Winamac":"US","America/Indianapolis":"US","America/Inuvik":"CA","America/Iqaluit":"CA","America/Jamaica":"JM","America/Jujuy":"AR","America/Juneau":"US","America/Kentucky/Louisville":"US","America/Kentucky/Monticello":"US","America/Knox_IN":"US","America/Kralendijk":"BQ","America/La_Paz":"BO","America/Lima":"PE","America/Los_Angeles":"US","America/Louisville":"US","America/Lower_Princes":"SX","America/Maceio":"BR","America/Managua":"NI","America/Manaus":"BR","America/Marigot":"MF","America/Martinique":"MQ","America/Matamoros":"MX","America/Mazatlan":"MX","America/Mendoza":"AR","America/Menominee":"US","America/Merida":"MX","America/Metlakatla":"US","America/Mexico_City":"MX","America/Miquelon":"PM","America/Moncton":"CA","America/Monterrey":"MX","America/Montevideo":"UY","America/Montreal":"CA","America/Montserrat":"MS","America/Nassau":"BS","America/New_York":"US","America/Nipigon":"CA","America/Nome":"US","America/Noronha":"BR","America/North_Dakota/Beulah":"US","America/North_Dakota/Center":"US","America/North_Dakota/New_Salem":"US","America/Nuuk":"GL","America/Ojinaga":"MX","America/Panama":"PA","America/Pangnirtung":"CA","America/Paramaribo":"SR","America/Phoenix":"US","America/Port-au-Prince":"HT","America/Port_of_Spain":"TT","America/Porto_Acre":"BR","America/Porto_Velho":"BR","America/Puerto_Rico":"PR","America/Punta_Arenas":"CL","America/Rainy_River":"CA","America/Rankin_Inlet":"CA","America/Recife":"BR","America/Regina":"CA","America/Resolute":"CA","America/Rio_Branco":"BR","America/Rosario":"AR","America/Santa_Isabel":"MX","America/Santarem":"BR","America/Santiago":"CL","America/Santo_Domingo":"DO","America/Sao_Paulo":"BR","America/Scoresbysund":"GL","America/Shiprock":"US","America/Sitka":"US","America/St_Barthelemy":"BL","America/St_Johns":"CA","America/St_Kitts":"KN","America/St_Lucia":"LC","America/St_Thomas":"VI","America/St_Vincent":"VC","America/Swift_Current":"CA","America/Tegucigalpa":"HN","America/Thule":"GL","America/Thunder_Bay":"CA","America/Tijuana":"MX","America/Toronto":"CA","America/Tortola":"VG","America/Vancouver":"CA","America/Virgin":"PR","America/Whitehorse":"CA","America/Winnipeg":"CA","America/Yakutat":"US","America/Yellowknife":"CA","Antarctica/Casey":"AQ","Antarctica/Davis":"AQ","Antarctica/DumontDUrville":"AQ","Antarctica/Macquarie":"AU","Antarctica/Mawson":"AQ","Antarctica/McMurdo":"AQ","Antarctica/Palmer":"AQ","Antarctica/Rothera":"AQ","Antarctica/South_Pole":"NZ","Antarctica/Syowa":"AQ","Antarctica/Troll":"AQ","Antarctica/Vostok":"AQ","Arctic/Longyearbyen":"SJ","Asia/Aden":"YE","Asia/Almaty":"KZ","Asia/Amman":"JO","Asia/Anadyr":"RU","Asia/Aqtau":"KZ","Asia/Aqtobe":"KZ","Asia/Ashgabat":"TM","Asia/Ashkhabad":"TM","Asia/Atyrau":"KZ","Asia/Baghdad":"IQ","Asia/Bahrain":"BH","Asia/Baku":"AZ","Asia/Bangkok":"TH","Asia/Barnaul":"RU","Asia/Beirut":"LB","Asia/Bishkek":"KG","Asia/Brunei":"BN","Asia/Calcutta":"IN","Asia/Chita":"RU","Asia/Choibalsan":"MN","Asia/Chongqing":"CN","Asia/Chungking":"CN","Asia/Colombo":"LK","Asia/Dacca":"BD","Asia/Damascus":"SY","Asia/Dhaka":"BD","Asia/Dili":"TL","Asia/Dubai":"AE","Asia/Dushanbe":"TJ","Asia/Famagusta":"CY","Asia/Gaza":"PS","Asia/Harbin":"CN","Asia/Hebron":"PS","Asia/Ho_Chi_Minh":"VN","Asia/Hong_Kong":"HK","Asia/Hovd":"MN","Asia/Irkutsk":"RU","Asia/Istanbul":"TR","Asia/Jakarta":"ID","Asia/Jayapura":"ID","Asia/Jerusalem":"IL","Asia/Kabul":"AF","Asia/Kamchatka":"RU","Asia/Karachi":"PK","Asia/Kashgar":"CN","Asia/Kathmandu":"NP","Asia/Katmandu":"NP","Asia/Khandyga":"RU","Asia/Kolkata":"IN","Asia/Krasnoyarsk":"RU","Asia/Kuala_Lumpur":"MY","Asia/Kuching":"MY","Asia/Kuwait":"KW","Asia/Macao":"MO","Asia/Macau":"MO","Asia/Magadan":"RU","Asia/Makassar":"ID","Asia/Manila":"PH","Asia/Muscat":"OM","Asia/Nicosia":"CY","Asia/Novokuznetsk":"RU","Asia/Novosibirsk":"RU","Asia/Omsk":"RU","Asia/Oral":"KZ","Asia/Phnom_Penh":"KH","Asia/Pontianak":"ID","Asia/Pyongyang":"KP","Asia/Qatar":"QA","Asia/Qostanay":"KZ","Asia/Qyzylorda":"KZ","Asia/Rangoon":"MM","Asia/Riyadh":"SA","Asia/Saigon":"VN","Asia/Sakhalin":"RU","Asia/Samarkand":"UZ","Asia/Seoul":"KR","Asia/Shanghai":"CN","Asia/Singapore":"SG","Asia/Srednekolymsk":"RU","Asia/Taipei":"TW","Asia/Tashkent":"UZ","Asia/Tbilisi":"GE","Asia/Tehran":"IR","Asia/Tel_Aviv":"IL","Asia/Thimbu":"BT","Asia/Thimphu":"BT","Asia/Tokyo":"JP","Asia/Tomsk":"RU","Asia/Ujung_Pandang":"ID","Asia/Ulaanbaatar":"MN","Asia/Ulan_Bator":"MN","Asia/Urumqi":"CN","Asia/Ust-Nera":"RU","Asia/Vientiane":"LA","Asia/Vladivostok":"RU","Asia/Yakutsk":"RU","Asia/Yangon":"MM","Asia/Yekaterinburg":"RU","Asia/Yerevan":"AM","Atlantic/Azores":"PT","Atlantic/Bermuda":"BM","Atlantic/Canary":"ES","Atlantic/Cape_Verde":"CV","Atlantic/Faeroe":"FO","Atlantic/Faroe":"FO","Atlantic/Jan_Mayen":"DE","Atlantic/Madeira":"PT","Atlantic/Reykjavik":"IS","Atlantic/South_Georgia":"GS","Atlantic/St_Helena":"SH","Atlantic/Stanley":"FK","Australia/ACT":"AU","Australia/Adelaide":"AU","Australia/Brisbane":"AU","Australia/Broken_Hill":"AU","Australia/Canberra":"AU","Australia/Currie":"AU","Australia/Darwin":"AU","Australia/Eucla":"AU","Australia/Hobart":"AU","Australia/LHI":"AU","Australia/Lindeman":"AU","Australia/Lord_Howe":"AU","Australia/Melbourne":"AU","Australia/NSW":"AU","Australia/North":"AU","Australia/Perth":"AU","Australia/Queensland":"AU","Australia/South":"AU","Australia/Sydney":"AU","Australia/Tasmania":"AU","Australia/Victoria":"AU","Australia/West":"AU","Australia/Yancowinna":"AU","Brazil/Acre":"BR","Brazil/DeNoronha":"BR","Brazil/East":"BR","Brazil/West":"BR","Canada/Atlantic":"CA","Canada/Central":"CA","Canada/Eastern":"CA","Canada/Mountain":"CA","Canada/Newfoundland":"CA","Canada/Pacific":"CA","Canada/Saskatchewan":"CA","Canada/Yukon":"CA","Chile/Continental":"CL","Chile/EasterIsland":"CL","Europe/Amsterdam":"NL","Europe/Andorra":"AD","Europe/Astrakhan":"RU","Europe/Athens":"GR","Europe/Belfast":"GB","Europe/Belgrade":"RS","Europe/Berlin":"DE","Europe/Bratislava":"SK","Europe/Brussels":"BE","Europe/Bucharest":"RO","Europe/Budapest":"HU","Europe/Busingen":"DE","Europe/Chisinau":"MD","Europe/Copenhagen":"DK","Europe/Dublin":"IE","Europe/Gibraltar":"GI","Europe/Guernsey":"GG","Europe/Helsinki":"FI","Europe/Isle_of_Man":"IM","Europe/Istanbul":"TR","Europe/Jersey":"JE","Europe/Kaliningrad":"RU","Europe/Kiev":"UA","Europe/Kirov":"RU","Europe/Kyiv":"UA","Europe/Lisbon":"PT","Europe/Ljubljana":"SI","Europe/London":"GB","Europe/Luxembourg":"LU","Europe/Madrid":"ES","Europe/Malta":"MT","Europe/Mariehamn":"AX","Europe/Minsk":"BY","Europe/Monaco":"MC","Europe/Moscow":"RU","Europe/Nicosia":"CY","Europe/Oslo":"NO","Europe/Paris":"FR","Europe/Podgorica":"ME","Europe/Prague":"CZ","Europe/Riga":"LV","Europe/Rome":"IT","Europe/Samara":"RU","Europe/San_Marino":"SM","Europe/Sarajevo":"BA","Europe/Saratov":"RU","Europe/Simferopol":"UA","Europe/Skopje":"MK","Europe/Sofia":"BG","Europe/Stockholm":"SE","Europe/Tallinn":"EE","Europe/Tirane":"AL","Europe/Tiraspol":"MD","Europe/Ulyanovsk":"RU","Europe/Uzhgorod":"UA","Europe/Vaduz":"LI","Europe/Vatican":"VA","Europe/Vienna":"AT","Europe/Vilnius":"LT","Europe/Volgograd":"RU","Europe/Warsaw":"PL","Europe/Zagreb":"HR","Europe/Zaporozhye":"UA","Europe/Zurich":"CH","Indian/Antananarivo":"MG","Indian/Chagos":"IO","Indian/Christmas":"CX","Indian/Cocos":"CC","Indian/Comoro":"KM","Indian/Kerguelen":"TF","Indian/Mahe":"SC","Indian/Maldives":"MV","Indian/Mauritius":"MU","Indian/Mayotte":"YT","Indian/Reunion":"RE","Mexico/BajaNorte":"MX","Mexico/BajaSur":"MX","Mexico/General":"MX","Pacific/Apia":"WS","Pacific/Auckland":"NZ","Pacific/Bougainville":"PG","Pacific/Chatham":"NZ","Pacific/Chuuk":"FM","Pacific/Easter":"CL","Pacific/Efate":"VU","Pacific/Enderbury":"KI","Pacific/Fakaofo":"TK","Pacific/Fiji":"FJ","Pacific/Funafuti":"TV","Pacific/Galapagos":"EC","Pacific/Gambier":"PF","Pacific/Guadalcanal":"SB","Pacific/Guam":"GU","Pacific/Honolulu":"US","Pacific/Johnston":"US","Pacific/Kanton":"KI","Pacific/Kiritimati":"KI","Pacific/Kosrae":"FM","Pacific/Kwajalein":"MH","Pacific/Majuro":"MH","Pacific/Marquesas":"PF","Pacific/Midway":"UM","Pacific/Nauru":"NR","Pacific/Niue":"NU","Pacific/Norfolk":"NF","Pacific/Noumea":"NC","Pacific/Pago_Pago":"AS","Pacific/Palau":"PW","Pacific/Pitcairn":"PN","Pacific/Pohnpei":"FM","Pacific/Ponape":"SB","Pacific/Port_Moresby":"PG","Pacific/Rarotonga":"CK","Pacific/Saipan":"MP","Pacific/Samoa":"AS","Pacific/Tahiti":"PF","Pacific/Tarawa":"KI","Pacific/Tongatapu":"TO","Pacific/Truk":"PG","Pacific/Wake":"UM","Pacific/Wallis":"WF","Pacific/Yap":"PG","US/Alaska":"US","US/Aleutian":"US","US/Arizona":"US","US/Central":"US","US/East-Indiana":"US","US/Eastern":"US","US/Hawaii":"US","US/Indiana-Starke":"US","US/Michigan":"US","US/Mountain":"US","US/Pacific":"US","US/Samoa":"AS"}};
  const script = document.currentScript;
  const site = script?.dataset.site;
  if (!site || window.__arcadeMetricsLoaded || !window.crypto?.randomUUID ||
      navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  if (!['tzachshabtay.github.io', script.dataset.host].includes(location.hostname)) return;
  window.__arcadeMetricsLoaded = true;
  const endpoint = 'https://tzach-project-index.tshabtay.chatgpt.site/api/analytics/collect';
  const key = 'project-arcade/session/' + site;
  const idleWindow = 30 * 60 * 1000;
  let memory;
  let previousRoute;

  function sourceGroup() {
    if (!document.referrer) return 'Direct / unknown';
    let host;
    try { host = new URL(document.referrer).hostname; } catch { return 'Direct / unknown'; }
    if (host === 'tzach-project-index.tshabtay.chatgpt.site') return 'Showcase';
    if (host === location.hostname) return 'Direct / unknown';
    if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|search\.brave\.com)$/.test(host)) return 'Search';
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return 'YouTube';
    if (/(^|\.)github\.com$/.test(host)) return 'GitHub';
    if (/(^|\.)(reddit\.com|facebook\.com|instagram\.com|x\.com|t\.co|linkedin\.com|bsky\.app)$/.test(host)) return 'Social';
    return 'Other websites';
  }

  function session() {
    const now = Date.now();
    let current = memory;
    try { current = JSON.parse(sessionStorage.getItem(key)) || current; } catch {}
    if (!current || typeof current.last !== 'number' || now - current.last >= idleWindow) {
      current = {id:crypto.randomUUID(), source:sourceGroup(), last:now};
    }
    current.last = now;
    memory = current;
    try { sessionStorage.setItem(key, JSON.stringify(current)); } catch {}
    return current;
  }

  function post(data) {
    return fetch(endpoint, {method:'POST', body:JSON.stringify(data), mode:'cors', credentials:'omit', keepalive:true,
      referrerPolicy:'origin', headers:{'Content-Type':'text/plain;charset=UTF-8'}});
  }
  function screenGroup() { return innerWidth < 700 ? 'Small' : innerWidth < 1100 ? 'Medium' : 'Large'; }
  function send(type, subject, label, extra = {}) {
    const visit = session();
    void post({type, subject, label, screen:screenGroup(), source:visit.source, session:visit.id,
      event:crypto.randomUUID(), ...extra}).catch(() => {});
  }

  // Only visit dates and a retry token for the current UTC day stay in this site's storage.
  // A different daily token is sent to the server every day, never a lifetime device ID.
  const audienceKey = 'project-arcade/days/' + site;
  let delivered, inFlight;
  const utcDay = () => new Date().toISOString().slice(0,10);
  function markAudience() {
    const day = utcDay();
    if (delivered === day || inFlight || document.hidden || document.prerendering) return;
    const prepare = () => {
      let state;
      try { state = JSON.parse(localStorage.getItem(audienceKey)); } catch {}
      if (state?.day !== day) {
        const age = state ? (Date.parse(day) - Date.parse(state.day)) / 86400000 : Infinity;
        const recent = age > 0 && age < 90 && state.sent && typeof state.first === 'string';
        state = {day,first:recent ? state.first : day,previous:recent ? state.day : null,id:crypto.randomUUID()};
        // Browsers that block storage contribute ordinary traffic only.
        localStorage.setItem(audienceKey, JSON.stringify(state));
      }
      return state;
    };
    const withLock = fn => navigator.locks ? navigator.locks.request(audienceKey, fn) : Promise.resolve().then(fn);
    inFlight = withLock(prepare).then(async state => {
      if (!state.sent) {
        const result = await post({type:'audience', subject:site, label:'Daily audience', event:state.id, session:state.id,
          source:'Direct / unknown', screen:screenGroup(), day, firstDay:state.first, previousDay:state.previous});
        if (!result.ok) return;
        await withLock(() => {
          const current = JSON.parse(localStorage.getItem(audienceKey));
          if (current?.id === state.id) localStorage.setItem(audienceKey, JSON.stringify({...current,sent:true}));
        });
      }
      delivered = day;
    }).catch(() => {}).finally(() => { inFlight = null; });
  }

  let estimatedCountry;
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    estimatedCountry = config.countries[zone]; // Only the two-letter country estimate leaves the device.
  } catch {}

  function route() {
    if (site === 'kadurdata' || site === 'kadurdata-insights') {
      const pages = {matches:'Matches', clubs:'Clubs', players:'Players', legionnaires:'Legionnaires', blog:'Articles'};
      const hash = location.hash.slice(1);
      return {key:Object.hasOwn(pages,hash) ? hash : 'overview', label:Object.hasOwn(pages,hash) ? pages[hash] : 'Overview'};
    }
    if (site === 'multiwalk') {
      const label = document.documentElement.dataset.arcadePage || script.dataset.page;
      return {key:label,label};
    }
    if (site === 'pointlesh') {
      const sections = {story:'Story',features:'Features',suite:'Tool suite',workflows:'Workflows',walkthrough:'Walkthrough'};
      const hash = location.hash.slice(1);
      const label = Object.hasOwn(sections,hash) ? sections[hash] : script.dataset.page;
      return {key:label,label};
    }
    if (site === 'triviagym') {
      const path = location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '');
      const [, kind, slug] = path.replace(/^\/TriviaGym\/?/i, '').match(/^(games|categories)\/([^/]+)/) || [];
      const categories = {geography:'Geography',history:'History',science:'Science',sports:'Sports',culture:'Culture',entertainment:'Culture'};
      const label = kind === 'games' ? (Object.hasOwn(config.drills,slug) ? config.drills[slug] : 'Games') :
        kind === 'categories' ? (Object.hasOwn(categories,slug) ? categories[slug] : 'Categories') : 'Home';
      return {key:path, label};
    }
    return {key:'page', label:script.dataset.page};
  }

  // Periodic cumulative snapshots share a receipt. Closing a tab, retrying a request,
  // and receiving two snapshots out of order must all produce the same total.
  const heartbeatMs = 30000;
  const pending = new Map();
  const sending = new Set();
  let segment;
  let activeAt = null;
  let timer;

  function queueSegment() {
    if (!segment || segment.queued === segment.millis) return;
    segment.queued = segment.millis;
    const packet = {...segment.packet, visibleMs:segment.millis};
    pending.set(packet.event, packet);
    if (pending.size > 32) pending.delete(pending.keys().next().value);
  }

  function sendPending() {
    for (const [id, packet] of pending) {
      if (sending.has(packet)) continue;
      sending.add(packet);
      post(packet).then(response => {
        if ((response.ok || (response.status >= 400 && response.status < 500 && response.status !== 429)) &&
            pending.get(id) === packet) pending.delete(id);
      }).catch(() => {}).finally(() => sending.delete(packet));
    }
  }

  function newSegment(type,label,visit,day) {
    return {millis:0, queued:-1, packet:{type, subject:site, label, day, event:crypto.randomUUID(),
      session:visit.id, source:visit.source, screen:screenGroup(), estimatedCountry}};
  }

  function accrue(now, wall, day) {
    if (activeAt === null || !segment) return;
    // A suspended device can wake long after its scheduled checkpoint.
    const elapsed = Math.max(0, Math.min(now - activeAt, heartbeatMs * 2));
    activeAt = now;
    if (segment.packet.day === day) {
      segment.millis += elapsed;
      return;
    }
    const afterMidnight = Math.min(elapsed, wall - Date.parse(day+'T00:00:00Z'));
    segment.millis += elapsed - afterMidnight;
    queueSegment();
    const {label,session:id,source} = segment.packet;
    segment = newSegment('time',label,{id,source},day);
    segment.millis = afterMidnight;
  }

  function pauseTiming() {
    clearTimeout(timer);
    timer = undefined;
    const wall = Date.now();
    accrue(Math.round(performance.now()),wall,new Date(wall).toISOString().slice(0,10));
    activeAt = null;
    queueSegment();
    sendPending();
  }

  function pageview(heartbeat = false) {
    if (document.visibilityState === 'hidden' || document.prerendering) return pauseTiming();
    const page = route();
    if (!page.label) return pauseTiming();
    const now = Math.round(performance.now());
    const wall = Date.now();
    const day = new Date(wall).toISOString().slice(0,10);
    accrue(now,wall,day);
    const visit = session();
    const navigated = page.key !== previousRoute;
    const changed = navigated || !segment || segment.packet.day !== day || segment.packet.session !== visit.id;
    if (changed) {
      queueSegment();
      segment = newSegment(navigated ? 'view' : 'time',page.label,visit,day);
      previousRoute = page.key;
    }
    activeAt = now;
    markAudience();
    if (changed || heartbeat === true) {
      queueSegment();
      sendPending();
    }
    if (timer === undefined) {
      timer = setTimeout(() => { timer = undefined; pageview(true); },heartbeatMs);
    }
  }

  if (['triviagym','kadurdata','kadurdata-insights','pointlesh'].includes(site)) {
    for (const name of ['pushState','replaceState']) {
      const original = history[name];
      history[name] = function (...args) {
        const result = original.apply(this, args);
        queueMicrotask(pageview);
        return result;
      };
    }
    addEventListener('popstate', pageview);
    addEventListener('hashchange', pageview);
  }
  addEventListener('arcade:page', pageview);
  const actions = config.actions[site] || {};
  const reportFeature = (label, page = route().label) => {
    if (!page || document.prerendering) return;
    markAudience();
    send('feature', site, label, {page});
  };
  // Canvas games and app state changes emit only explicitly registered names.
  addEventListener('arcade:feature', e => {
    const detail = e.detail;
    const label = typeof detail === 'string' ? detail : detail?.label;
    if (!actions.events?.includes(label)) return;
    const article = label === 'Read article' && config.articles.includes(detail?.article) ? detail.article : undefined;
    reportFeature(label,article);
  });
  for (const [eventType,selectors] of [['click',actions.buttons],['change',actions.changes]]) {
    if (!selectors) continue;
    document.addEventListener(eventType, e => {
      if (!e.isTrusted || !(e.target instanceof Element)) return;
      for (const [selector,label] of Object.entries(selectors)) {
        if (e.target.closest(selector)) { reportFeature(label); break; }
      }
    },true);
  }
  document.addEventListener('visibilitychange', pageview);
  document.addEventListener('freeze', pauseTiming);
  document.addEventListener('resume', pageview);
  addEventListener('pagehide', pauseTiming);
  addEventListener('pageshow', event => { if (event.persisted) previousRoute = undefined; pageview(); });
  if (site === 'showcase') {
    const clicked = event => {
      if (!event.isTrusted || (event.type === 'auxclick' && event.button !== 1)) return;
      const link = event.target instanceof Element && event.target.closest('#collection article a[data-metric-link]');
      if (link) send('click', link.closest('article').id, link.dataset.metricLink);
    };
    document.addEventListener('click', clicked, true);
    document.addEventListener('auxclick', clicked, true);
  }
  pageview();
})();
