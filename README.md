<div align="center">

<img src="public/machine.svg" width="100" alt="Chronolinguïstisch instrument">

# Gewenscht Correct Taalgebruik

### Bureau voor chronolinguïstisch redres · Est. MCMXIV

*Een tijd-woord-machine ter bevordering der schriftelijke betamelijkheid.*

![Cloudflare Workers](https://img.shields.io/badge/Hosting-Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![OpenAI](https://img.shields.io/badge/Taalmechanisme-GPT--6.2%20Sol-87673d?style=flat-square)
![JavaScript](https://img.shields.io/badge/Frontend-Vanilla%20JS-d8b77c?style=flat-square)
![Status](https://img.shields.io/badge/Versie-1.6-69835b?style=flat-square)

</div>

---

## De inrichting der machine

Een interactieve steampunk-werkplaats waarin hedendaagsche, al te gemeenzame bewoordingen worden omgesmeed tot keurige schriftuur. Messing, perkament, een interactieve tijdperkenschijf met vijf sectoren, drie mechanisch gekoppelde tandwielen, een bewegende letterband en gegraveerde spreuken en een geanimeerde uitvoer begeleiden een daadwerkelijke GPT-herschrijving.

**Geen bewoording zij dermate gemeenzaam dat zij niet voor verbetering vatbaar is.**

## Bedieningsvoorschriften

1. Voer de oorspronkelijke tekst in.
2. Stel de hiërarchische taalstand (+2 tot −3), het tijdperk en de omvang rechtstreeks op het centrale mechaniek in. De correspondentievorm wordt automatisch uit de brontekst afgeleid.
3. Onderwerp de schriftuur aan stilistisch redres. Er is vooralsnog geen toegangscode vereist.
4. Kopieer of bewaar het resultaat.

De MK V heeft geen afzonderlijk instellingenpaneel: alle instellingen en de startknop zijn in de machine geïntegreerd. Op desktop staan de twee tekstvensters naast de machine, met intern scrollbare tekst; op mobiel wisselt men tussen invoer en uitvoer via twee tabs. De invoer begint leeg; er zijn geen demonstratieteksten of voorbeeldkeuzes. De titel is gevat in een gegraveerde metalen fabrieksplaat met een tandwielvormig embleem. De papierlades, invoer-/uitvoerschakelaar, aandrukrollen en centrale machine delen één doorlopende messing- en koperkleurige behuizing; het papier blijft licht voor leesbaarheid. Vier Nixie-cijfers geven het gekozen jaar aan; buislampjes tonen invoer, verwerking, voltooiing en storing. Selecteer een tijdperk via de sectoren van de tijdschijf of de twee pijlknoppen. De volledige schijf draait naar het gekozen tijdperk, draait tijdens de conversie door en komt vervolgens tot stilstand op de gekozen stand.

De animaties visualiseren de wachttijd en het verschijnen van het antwoord; ze geven geen interne GPT-denkstappen of echte procentuele modelvoortgang weer. Voor gebruik zonder API is de samengestelde GPT-opdracht afzonderlijk te kopiëren.

### Zes standen der stilistische interventie

Alle standen blijven absurdistisch hoogdravend. Nul is gelijkwaardig, niet alledaags. De hiërarchische verhouding wordt zichtbaar gemaakt met messing voor bovengesteld, zilverbrons voor gelijkwaardig en koper voor ondergeschikt.

| Stand | Benaming | Uitwerking |
| --- | --- | --- |
| +2 | Onverbloemde hooghartigheidsbetrachting | Nors, aristocratisch afstandelijk en uitgesproken neerbuigend; de ander mag zich vereerd achten met de enkele mededeeling. |
| +1 | Minzame superioriteitsdemonstratie | Gereserveerde hoffelijkheid van bovenaf, zelfingenomenheid en lichte norsheid. |
| 0 | Buitensporige collegialiteitsbetrachting | Absurdistisch deftig tussen gelijkwaardige collega's. |
| −1 | Buitensporige wellevendheidsbetrachting | Hoogdravende bescheidenheid. |
| −2 | Verregaande onderdanigheidsbetuiging | Archaïsch en kruiperig. |
| −3 | Onvoorwaardelijke zelfverloochening | Ceremoniële zelfvernedering. |

### Tijdperken der spelling

| Tijdperk | Oriëntatie |
| --- | --- |
| Het tijdperk der autocorrectie | Heden |
| De dagen van carbonpapier en wederopbouw | 1950–1970 |
| De dagen van Frans Ferdinand | 1910–1918 |
| Toen de stoomtrein nog ontzag inboezemde | 1865–1890 |
| Ten tijde van trekschuit en ganzenveer | 1805–1830 |

Historische spelling is een door GPT gegenereerde benadering, geen gegarandeerd filologisch correcte transcriptie.

## Technische verantwoording

```mermaid
flowchart LR
    A["Oorspronkelijke schriftuur"] --> B["Taalniveau + tijdperk"]
    B --> C["Cloudflare Worker"]
    C --> D["OpenAI Responses API"]
    D --> E["Gerectificeerde schriftuur"]
```

- **Frontend:** HTML, CSS, vanilla JavaScript; geen buildstap; optionele Google Fonts (Cinzel Decorative en Cormorant SC), met lokale serif-fallbacks.
- **Backend:** Cloudflare Worker met statische assets.
- **Taalmechanisme:** OpenAI Responses API, configureerbaar model via `OPENAI_MODEL`.
- **Toegang en begrenzing:** openbaar gebruik zonder toegangscode, met server-side gedeelde quota; API-sleutel uitsluitend in Worker secrets.
- **Toegankelijkheid:** toetsenbordbediening, statusmeldingen, responsive ontwerp en ondersteuning voor reduced motion.

## Installatie en ingebruikneming

Vereisten: Node.js, een Cloudflare-account en een OpenAI API-sleutel met API-tegoed. API-facturering staat los van ChatGPT. Bepaalde Pro- en Business-abonnementen bieden afzonderlijk te activeren API-tegoed.

```bash
git clone https://github.com/hound83/gewenscht-correct-taalgebruik.git
cd gewenscht-correct-taalgebruik
npx wrangler login
npx wrangler deploy
npx wrangler secret put OPENAI_API_KEY
```

De Worker weigert conversies zolang de API-sleutel of quotumvoorziening ontbreekt. Voeg nooit echte sleutels toe aan Git. De toegangscode is in versie 1.3 op verzoek verwijderd, zowel in de interface als in de backend. Een eventueel bestaand ACCESS_CODE-secret is niet langer nodig. Iedereen met de URL kan het gezamenlijke contingent gebruiken; de Origin-controle is geen authenticatie. Configureer eventueel Cloudflare rate limiting of Cloudflare Access tegen misbruik.

### Contingentering der rectificaties

De server reserveert vóór iedere GPT-aanroep één plaats in een centraal, persistent quotum (SQLite Durable Object). Standaard zijn 100 pogingen per UTC-dag en 1500 per UTC-kalendermaand toegestaan, voor alle bezoekers gezamenlijk. Ook mislukte upstream-aanroepen tellen mee. De quota zijn via `DAILY_CONVERSIONS` en `MONTHLY_CONVERSIONS` in `wrangler.toml` aanpasbaar; 0 blokkeert alle aanvragen. De invoer is beperkt tot 6000 tekens / 12000 UTF-8 bytes, de uitvoer inclusief redeneertokens tot 4000 tokens. De quota beperken het aantal aanvragen, maar vormen geen exact dollarbudget. Configureer daarnaast een afzonderlijk OpenAI-project met een afgedwongen bestedingslimiet, indien beschikbaar, en schakel automatisch opwaarderen uit. OpenAI-limieten kunnen vertraagd worden gehandhaafd. De Durable Object-binding en SQLite-migratie worden automatisch door Wrangler aangemaakt.

Lokaal: maak een bestand `.dev.vars` met `OPENAI_API_KEY=...` en gebruik `npx wrangler dev`. Het standaardmodel is `gpt-6.2-sol` met redeneerinspanning `low`; pas dit desgewenst aan in `wrangler.toml`.

De ingevoerde tekst wordt aan OpenAI verzonden voor verwerking met `store: false`; dit is geen garantie dat er geen tijdelijke service- of beveiligingslogs bestaan. Vermijd vertrouwelijke tekst als het beleid van uw organisatie dit niet toestaat.

## Bouwplan

```text
public/
  index.html       Bedieningspaneel
  style.css        Messing, perkament en mechaniek
  app.js           Conversie en animaties
  mechanism.js     Draaibare tijdschijf en gekoppelde raderen
  mechanism.css    Verfijnde behuizing, gravures en animaties
  compact.css      Geïntegreerde bediening en mobiele tabs
  nixie.css        MK IV: Nixie-buizen, typografie en hiërarchische schaal
  chassis.css      MK V: doorlopende behuizing en mechanische papierlades
  settings.js      Taalstanden, tijdperken en GPT-instructies
  machine.svg      Embleem
src/
  worker.js        Beveiligde GPT-koppeling
wrangler.toml      Cloudflare-configuratie
```

---

<div align="center">

*Dienvolgens rest ons niets dan uwe goedgunstige ingebruikneming te verbeiden.*

</div>
