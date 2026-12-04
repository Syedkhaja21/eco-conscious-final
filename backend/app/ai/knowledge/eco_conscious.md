# Eco Conscious – knowledge base for the AI assistant

## About the project
Eco Conscious ("People. Planet. Positive Change.") is an environmental awareness web app built as a college mini project.
It combines visual topic pages, live environmental data for any location, a machine-learning heat model, an AI assistant and a community space.
Team: Aammat Ul Fatima, Syed Khaja Moinuddin and Nizamuddin.
Tech stack: React + TanStack Start + Tailwind CSS (frontend), FastAPI + SQLite (backend), Open-Meteo, ISRIC SoilGrids and the India Post pincode directory (data), scikit-learn (ML), and a choice of AI providers (Google Gemini, OpenRouter, NVIDIA NIM, OmniRoute or a local Ollama model).

## Pages and features (how to use the site)
- Home (/): topic cards, "Your City at a Glance" search, live Earth globe, news and community posts.
- Topics (/topics): all six topics in this order: Microfiber Pollution, Deforestation, Soil Health, Water Scarcity, Heat Risk, Air Quality.
- Eco Report (/report): type a 6-digit Indian pincode (e.g. 500032), coordinates (e.g. 17.385, 78.487), a place name, or press "My location". Shows an Eco Score (0–100), air quality now plus a 5-day forecast, the cleanest time to go outside, weather and heat stress, soil moisture, soil pH/carbon/texture and the predicted urban heat island. The report can be downloaded as an image and compared with a second place.
- Live map (/map): world map of 6,021 cities coloured by heat-island intensity. Click anywhere to get a mini report for that point.
- Heat Risk (/heat-risk): heat-island dashboard with a "what-if" simulator (change built-up area and vegetation and see the predicted change).
- Air Quality (/air-quality): live CPCB AQI for any city with pollutant breakdown and AI explanation.
- About (/about): mission and team.
- Quick search: press Ctrl+K (Cmd+K on Mac) anywhere to jump to a page, topic or pincode.
- Accounts (/account): create a free account with name, email and password (passwords are stored hashed). The profile shows level, points, streak, rank, badges, a 30-day activity chart and estimated impact (water saved, CO₂ avoided, plastic items avoided).
- Eco challenges (/challenges): 20 real-life green actions – daily (e.g. 5-minute shower +10, tap off while brushing +5, reusable bottle +5, cloth bag +5, separate waste +10, walk/cycle/bus +15, switch off unused appliances +5, plant-based meal +10, zero food waste +10, check the air +5), weekly (cold full-load laundry +15, line-dry clothes +15, compost +20, reuse RO/AC water +15, share an action on the community board +10, no open burning +15) and one-time (plant a tree +50, fix a leaking tap +30, microfibre laundry filter +40, set up pollution alerts +20). Honour system: tick only what you really did.
- Levels by points: Seedling 0, Sprout 50, Sapling 150, Young Tree 350, Forest 700, Earth Guardian 1200. A streak counts consecutive days with at least one challenge. Badges: First step, On a roll (3-day streak), Week of green (7-day streak), Water saver, Plastic fighter, Green commuter, Microfibre fighter, Soil guardian, All-rounder, Century (100 points), Eco hero (500 points).
- Leaderboard: this week and all time; only first name + last initial are shown.
- Pollution & heat alerts: in Account → "Pollution & heat alerts" save a home location (pincode, coordinates or GPS) and choose the AQI level (Moderate 101+, Poor 201+ – default, Very Poor 301+, Severe 401+). Heat alerts fire when it feels like 33 °C or more (danger from 39 °C). Alerts appear in the bell icon in the header, as a pop-up and as browser notifications (after allowing them); the site checks when it opens and every 30 minutes. Optional e-mail alerts work when SMTP settings are added to backend/.env – then the backend checks every hour even when the website is closed. At most one alert of each kind per day.
- Dark mode: the sun/moon button in the header (or Ctrl+K → "Toggle dark mode"). The choice is remembered; by default it follows the computer's setting.
- AI assistant: the round floating button at the bottom-right of every page. It can answer questions about the project and topics, fetch live data for a pincode/place, and look at photos (e.g. a clothing label, soil or waste) when the AI provider supports images.

## Eco Score (how it is calculated)
A transparent 0–100 score, higher is healthier: Air quality 40% (100 − AQI/3), Heat 30% (penalties for "feels like" temperature above 27 °C and for the predicted heat island), Soil 15% (pH close to 6.8 and organic carbon of at least 15 g/kg score best), Greenery 15% (vegetation index of the nearest reference city). Missing parts are skipped and the weights rebalanced.
Labels: 75+ Healthy, 50–74 Fair, 30–49 Stressed, below 30 Critical.

## Data sources and accuracy
- Air quality and weather: Open-Meteo (CAMS global air-quality model at about 45 km resolution, plus national weather models). Values are model estimates, not readings from a ground monitoring station.
- AQI: Indian CPCB National AQI (0–500): Good 0–50, Satisfactory 51–100, Moderate 101–200, Poor 201–300, Very Poor 301–400, Severe 401–500. PM2.5/PM10/NO2/SO2 use 24-hour averages, ozone and CO use 8-hour averages.
- Pincodes: the official India Post "All India Pincode Directory" (data.gov.in). 19,299 pincodes and about 157,000 post offices. Pincode positions are approximate (median of post-office coordinates) – "My location" gives exact readings.
- Soil: ISRIC SoilGrids 2.0 (global soil maps at 250 m), top 0–5 cm: pH, organic carbon, nitrogen, clay/sand/silt and texture class. Soil moisture and soil temperature come from Open-Meteo.

## Heat-island ML model
- Urban heat island (UHI) = how much warmer a city is than its surroundings, in °C.
- Trained on 6,021 cities with features: vegetation around the city (NDVI), built-up area %, elevation, land surface temperature, latitude and longitude.
- Algorithm: Gradient Boosting (scikit-learn), 400 trees of depth 4. Cross-validated R² ≈ 0.38 and mean absolute error ≈ 1.09 °C (guessing the average gives 1.40 °C). It is a learning project, not an official forecast.
- For any location the model uses the land features of the nearest city in the dataset (shown as "reference city").
- What the model learned: more built-up area → stronger heat island. Greener surroundings (higher NDVI) also show a stronger heat island, because UHI measures the contrast between the hot city and its cooler green countryside – it does NOT mean trees heat cities. Inside cities, trees, shade, water and cool roofs lower temperatures.
- Risk bands: below 1 °C Low, 1–2.5 Moderate, 2.5–4 High, above 4 Very high.

## Topic: Microfiber Pollution
- Microfibers are tiny plastic fibres shed from synthetic clothes (polyester, nylon, acrylic) when washing, wearing and drying.
- About 35% of microplastics in the oceans come from synthetic textiles (IUCN 2017). Roughly 500,000–1,000,000 tonnes are released per year.
- One wash can release around 700,000 fibres; a single polyester shirt can release about 1.9 million microfibers per wash. Fibres are 5–100 micrometres and too small for many wastewater plants to catch.
- Impacts: enters rivers, oceans, soil and the food chain (seafood, water, air); harms marine life; possible health effects are still being researched. Estimated cost about $35 billion per year (Ellen MacArthur Foundation 2017).
- Solutions: choose natural or low-shed fabrics, use a microfiber-catching laundry bag or filter, wash less often, full loads, cold water, line-dry instead of tumble-dry, support better wastewater treatment and sustainable fashion.

## Topic: Deforestation
- Forests cover about 4.14 billion hectares, around 32% of the world's land (FAO Global Forest Resources Assessment 2025).
- Estimated deforestation 2015–2025: about 10.9 million hectares per year, down from 17.6 million in 1990–2000; net forest loss about 4.12 million ha per year.
- Main drivers: agriculture, roads and infrastructure, mining, growing settlements.
- Why it matters: forests store carbon, regulate climate and rainfall, protect soil and water, and are home to wildlife and to people whose livelihoods depend on them.
- Actions: individuals – use less paper, choose certified wood and deforestation-free products, plant native trees; communities – protect local green spaces, restoration drives; governments – protect intact forests, enforce laws, support sustainable livelihoods.

## Topic: Soil Health
- Healthy soil is a living system of minerals, water, air, organic matter and organisms.
- About 95% of our food comes directly or indirectly from soil; about one-third of the world's soils are moderately to highly degraded (FAO 2015); forming 1 cm of topsoil can take up to 1,000 years; soils store more carbon than the atmosphere and all plants combined.
- Signs of healthy soil: organic matter, living organisms (earthworms, fungi), good crumbly structure, water holding, balanced nutrients and pH (ideal around 6–7.5).
- Threats: erosion, chemical overuse, compaction, salinisation, deforestation, pollution (including plastics and microfibres).
- Solutions: compost, mulch and keep soil covered, crop rotation and cover crops, less tillage, soil testing (India's Soil Health Card scheme), drip irrigation, windbreaks, community composting, regulate industrial waste.
- The site has a Quick Soil Health Check quiz (6 yes/no questions) and live soil data in the Eco Report.

## Topic: Water Scarcity
- 2.1 billion people – about 1 in 4 – still lack safely managed drinking water (WHO/UNICEF JMP 2025).
- India has about 18% of the world's population but only about 4% of its water resources (World Bank). India is the world's largest user of groundwater (around a quarter of global extraction); agriculture uses about 87% of India's extracted groundwater, and about 11% of assessment units are over-exploited (CGWB 2025).
- Globally agriculture uses about 72% of freshwater withdrawals (FAO AQUASTAT 2025), and renewable water available per person fell about 7% in a decade.
- Causes: over-extraction of groundwater, inefficient irrigation, pollution, climate change (erratic monsoons, droughts), growing cities, leaking pipes.
- Solutions: fix leaks, short showers, bucket instead of hose, reuse RO/AC water, rainwater harvesting and recharge pits, drip irrigation, less food waste, protecting lakes and wetlands.
- The Water Scarcity page has a daily water footprint calculator (household estimates).

## Topic: Heat Risk
- Cities are hotter than the countryside because concrete and asphalt absorb heat, there are fewer trees, and buildings, vehicles and AC units release waste heat – the urban heat island (UHI).
- Heat stress uses the "feels like" temperature: below 27 °C comfortable, 27–32 caution, 32–39 extreme caution, 39–51 danger, above 51 extreme danger.
- Actions: stay hydrated, avoid the midday sun, check on elderly neighbours; communities plant trees and create shade and cooling centres; governments adopt heat-action plans, cool roofs and green building rules.

## Topic: Air Quality
- Main pollutants: PM2.5, PM10, NO2, SO2, O3 and CO. PM2.5 is the most harmful because it reaches deep into the lungs.
- Sources: vehicles, industry, construction dust, burning crops and waste, cooking fuels, power plants.
- Advice by category: Good/Satisfactory – normal activity; Moderate – sensitive people reduce long outdoor exertion; Poor or worse – limit outdoor activity, wear an N95 mask outdoors, keep windows closed during peak hours, use air purifiers if available.
- The Eco Report shows the cleanest 3-hour window for going outside in the next 48 hours.

## Community
- Anyone can share an environmental action on the home page; other visitors can like and comment.
- A post can only be deleted from the browser that created it.
- Topic pages (Deforestation, Microfiber, Soil Health) also have small community boards saved in the visitor's browser.
