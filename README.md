# Website van Nelleke 3D Modelleke

<a href="https://nelleke-3d-modelleke.github.io/"><img src="beeld/logo.png" align="right" width="130" alt="Nelleke 3D Modelleke"></a>

De bron van **[nelleke-3d-modelleke.github.io](https://nelleke-3d-modelleke.github.io/)**: galerij, uitleg en 3D-weergave.

## Hoe het bijwerkt
- Elke gebouwrepo publiceert zijn eigen pagina. Bij een wijziging in `model/`, `renders/` of `scripts/` leest GitHub Actions het `.FCStd`-bestand opnieuw in en maakt daaruit de 3D-weergave. **Het FreeCAD-bestand is de bron**; er staat geen los 3D-bestand in een repo.
- De beelden op de site zijn de bestanden uit `renders/`. Die maak je zelf opnieuw met de [tooling](https://github.com/nelleke-3d-modelleke/tooling): eerst `scene`, dan `renders`.
- Deze repo maakt de hoofdpagina, de uitleg, de stijl en de 3D-viewer. Wijzig je `bron/maak.py` of `bron/gebouwen.py`, draai dan `bron/alles_bijwerken.sh`.

## Bestanden
- `bron/gebouwen.py` – teksten, bronnen en bijschriften. `bron/maak.py` – maakt de pagina's.
- `bron/glb.py`, `bron/glb.mjs` – model vereenvoudigen en comprimeren voor het web. `bron/viewer.js` – rondvliegen (three.js).
- `.github/workflows/gebouw.yml` – de gedeelde stappen voor alle gebouwrepo's.

Lokaal: `cd bron && npm ci && npm run bundel`, dan `python3 bron/maak.py hoofd uit` en `python3 bron/maak.py gebouw oude-station ../oude-station uit/oude-station`.

## Licentie
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.nl). Uitgezonderd: de lettertypes in `lettertype/` (SIL Open Font License, Special Elite: Apache 2.0; zie de licentiebestanden daar; Nelleke Baksteen is een eigen letter, gemaakt met `bron/letter_baksteen.py`), `beeld/thalia-oud.webp` (G. Dukker, Rijksdienst voor het Cultureel Erfgoed, CC BY-SA 4.0), `beeld/station-oud.webp` (Het Utrechts Archief, publiek domein), het lettertype Montserrat (SIL OFL 1.1) en three.js en meshoptimizer (MIT). Gemaakt met hulp van Claude.
