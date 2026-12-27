# Projektstatus

> Wird am Ende jeder Session aktualisiert. Neue Sessions lesen zuerst diese Datei
> und `docs/DECISIONS.md`. Log kurz halten (max. 10 Einträge, ältere löschen –
> die Git-Historie bleibt).

**Aktueller Meilenstein:** B1 – Fehler aus dem Beta-Test von Mitsch (2026-12-13, Vorrang vor W2). Danach W2 weiter. Phase 2 zurückgestellt bis nach den Beta-Tests (D-158). M10-Rest bei Mitsch: Rechtstexte anwaltlich prüfen, Stripe-Live
**Stand main:** M0–M3 und M5–M9 abgeschlossen (M2: Abnahme gegen echtes Stripe offen, D-006; M4: Original-URL live offen, D-117)

## Meilensteine

| # | Meilenstein | Status |
| --- | --- | --- |
| M0 | Projekt-Setup | ✅ fertig |
| M1 | Datenmodell & Login | ✅ fertig |
| M2 | Abo & Planlimits | ✅ fertig (Stripe nur gegen Fake getestet) |
| M3 | Foto-Upload & Verarbeitung | ✅ fertig (Limit „Galerie anlegen“ folgt mit M5) |
| M4 | Video über Bunny Stream | ✅ fertig bis auf Live-Abnahme Original-URL (D-117) |
| M5 | Galerie-Verwaltung | ✅ fertig (Reste unten) |
| M6 | Design-Editor | ✅ fertig |
| M7 | Galerie-Ansicht & Player | ✅ fertig bis auf Live-Abnahme HLS/Original (D-117) |
| M8 | Zugriff, Downloads, Favoriten | ✅ fertig (Dashboard-Ansicht der Favoriten optional, nicht Teil des Kriteriums) |
| M9 | Auslieferung & Statistik | ✅ fertig (Postmark live geprüft 2026-12-13) |
| M10 | Härtung & Launch | ✅ live (Mitsch: Rechtstexte, Postmark, Stripe-Live offen) |
| M11 | Überarbeitung Dashboard & Galerie-Editor | ✅ fertig (Schritte 1–8 + Migration 0015; optionale Reste unten) |
| W1 | Marketing-Website (Landing Page, Preise, Blog, SEO) | ✅ fertig (live abgenommen 2026-11-23; Blog-Freigabe D-153 offen) |
| B1 | Fehler aus dem Beta-Test (Mail, Galerie-Seite, Bibliothek, Galerie-Editor) | 🔄 Schritte 1–6 umgesetzt, Live-Nachtest offen |
| B2 | Downloads: Dateiendungen, Favoriten-Download, ZIP ohne Größengrenze (D-170) | ✅ umgesetzt (Bunny-Edge-Rule bei Mitsch) |
| W3 | SEO-Ausbau (Phasen 1–5, Auftrag Mitsch 2026-12-26; Halt nach jeder Phase) | ✅ Phasen 1–5 fertig und live; offen nur Bildmaterial (Demo-Galerie, Screenshots) |
| W2 | Beta & Sichtbarkeit (Logo, Beta-Modus, Search Console, Zielgruppen-Seiten, Blog) | 🔄 geplant |

## Nächste Schritte (W3, SEO-Ausbau – D-171)

Kein Merge und kein Deployment ohne Freigabe von Mitsch; Halt nach jeder Phase.

- [x] **1. Grundlagen**: Startseiten-Title/H1, Titles ohne Doppelpunkt, eigene Descriptions, robots.txt für Google/Bing, interne Links, „Weiterlesen“ (`related` in der Frontmatter), JSON-LD in Artikeln, Bildplätze (`lib/screenshots.ts`; echte Bilder nach `public/screenshots/` legen, `ready: true` setzen, wartet auf D-165)
- [~] **2. Demo-Galerie `/demo`** (D-172): gebaut mit Platzhaltern. Offen: 10 Fotos und kurzer Film von Mitsch (Rechte und Einverständnis) nach `public/demo/`, dann `DEMO_READY = true` (`lib/demo-gallery.ts`)
- [x] **3. Landingpages** (D-173): Vergleiche Pic-Time/Pixieset, `/fuer-videografen` ausbauen statt neuer Video-Seite, Speicherrechner. Belege und Gliederungen liegen in `docs/SEO-PHASE3.md`. Preise der anderen Anbieter etwa vierteljährlich prüfen und `CHECKED_ON` in `lib/comparisons.ts` anpassen
- [x] **4. Hinweis „Erstellt mit Roses Gallery“** (D-174): Variante A, abschaltbar
- [x] **5. Abschlussprüfung** (live 2026-12-27): 17 Seiten in der Sitemap, je eine H1, eindeutige Titles/Descriptions, Canonicals, JSON-LD gültig, keine toten internen Links. Lighthouse (mobil, Median aus 3): `/` 98, LCP 2,28 s; `/fuer-fotografen` 96, 2,36 s; `/blog/hochzeitsfotos-ausliefern` 97, 1,96 s; neue Seiten 95–96; übrige Kategorien 100. Danach behoben (D-175): Rechtstexte ohne JavaScript lesbar, Seiten liefern nur noch die nötigen Texte. Infotext unter dem Titel ist auf großen Titelbildern jetzt weiß mit Schatten statt grau (Okay von Mitsch 2026-12-27). Ausgangswerte live 2026-12-25 (mobil, Median aus 3): `/` 95, LCP 2,75 s; `/fuer-fotografen` 99, LCP 1,99 s; `/blog/hochzeitsfotos-ausliefern` 99, LCP 1,96 s

## Nächste Schritte (B2, Downloads – D-170)

- [x] **1. Dateiendungen** bei Einzel- und ZIP-Downloads (Originale `.jpg/.png/.tif`, Videos `.mp4/.mov …`). **Mitsch:** Bunny-Edge-Rule für Video-Dateinamen (D-170)
- [x] **2. Nur Favoriten/eine Liste herunterladen**: Auswahl „Alle Fotos“/„Liste …“ im ZIP-Bereich, Link „Als ZIP herunterladen“ je Liste; Liste wird serverseitig gegen das Besucher-Token geprüft (nur Fotos, Videos einzeln)
- [x] **3. ZIP ohne Größengrenze**: Teile à max. 1 GB (`ZIP_PART_BYTES`, Worker baut Teil für Teil → Speicher begrenzt), Mail mit allen Teil-Links, im Browser „Teil n von m“-Buttons. Später optional: ZIP64-Streaming direkt nach R2 (ein einziges Archiv)

## Nächste Schritte (B1, Vorrang vor W2; ein Schritt = ein PR)

Rückmeldung Mitsch vom 2026-12-13 nach eigenem Test auf `roses-gallery.app`. Live-Fehler zuerst. Jeder Fix bekommt einen Test, der den Fehler vorher zeigt.

- [x] **1. Mailversand sichtbar machen** (#142; `redirect` im `try` war unkritisch: `errorCode` wirft unbekannte Fehler inkl. `NEXT_REDIRECT` weiter) (Registrierung per Mail kommt nicht an, „An Kunden senden“ geht nicht; Google-Login geht → Auth an sich ok): `PostmarkMailer` wirft bisher nur den HTTP-Status. Postmark-Antwort (`ErrorCode`, `Message`) in den Fehler übernehmen und über `lib/error-reporter.ts` melden (ohne Empfängeradresse/Inhalt im Log). Anmeldelink: Fehler weiter nicht an Besucher:innen verraten (D-132), aber melden. „An Kunden senden“: verständliche Fehlermeldung im Dialog statt stillem Scheitern. Dabei prüfen: in `sendDeliveryMailAction` steht `redirect()` im `try` – der `NEXT_REDIRECT` wird vom `catch` gefangen (Rate-Limit-Hinweis geht verloren); `redirect` aus dem `try` ziehen. Ursache live klärt Mitsch (D-168). Tests: Postmark-Fehlerantwort → Fehler enthält ErrorCode; Delivery-Dialog zeigt Fehler
- [x] **2. Öffentliche Galerie wirft Fehler** (#143: Entwurf/abgelaufen → deutsche „Galerie nicht verfügbar“-Seite; Inhaber:in sieht eingeloggt eine Vorschau mit Hinweis; Editor zeigt Entwurfs-Hinweis mit „Jetzt veröffentlichen“, Versand-Dialog veröffentlicht auf Wunsch mit. Live-Ursache noch per D-168 bestätigen) (`https://roses-gallery.app/g/redcarpet-party`, Galerie von Mitsch): lokal nachstellen mit einer Galerie mit allem, was der Editor inzwischen setzen kann (Info-Text, Titelbild, Video + Fotos, Theme, Passwort an/aus, Ablaufdatum, Wasserzeichen, Download-Recht, Beta-Modus), `/g/<slug>` als Besucher:in ohne Login öffnen; E2E-Test „veröffentlichte Galerie mit gemischten Medien lädt“ ergänzen. Fehlermeldungen aus dem Server-Log (D-168) zuerst auswerten, sobald vorhanden. Außerdem: veröffentlicht vs. Entwurf – eine Entwurfsgalerie muss sauber 404 (bzw. Hinweis) liefern, nie 500
- [x] (#144) **3. Bibliothek: Mehrfachauswahl** – Button „Alle auswählen“ / „Auswahl aufheben“ (bezogen auf den aktuellen Ordner), Shift+Klick wählt alle Medien zwischen dem zuletzt angeklickten und dem aktuellen aus (auch rückwärts), Zähler „n ausgewählt“. Logik als reine Funktion (`lib/selection.ts`) mit Unit-Test, damit der Galerie-Editor (Schritt 6) sie wiederverwendet; E2E für Shift-Bereich
- [x] (#144) **4. Bibliothek: Ordner-Kacheln** – „Umbenennen“ und „Ordner löschen“ als Icon-Buttons (lucide `Pencil`, `Trash2`) mit `aria-label` und `title`; Text darf nicht mehr über die Kachel laufen (auch mobil, langer Ordnername). Löschen weiter mit Bestätigung
- [x] (#144) **5. Bibliothek: „Verschieben nach …“** – statt nativem `<select>` eigenes Auswahlmenü im App-Stil (Popover mit Ordnerliste inkl. Verschachtelung/Einrückung, Ordner-Icon, „Hauptordner“, Tastatur: Pfeile/Enter/Esc, `role="listbox"`/`option`, Fokus zurück). Als wiederverwendbare Komponente (`components/ui/`), shadcn-Stil manuell (D-002); axe-Test
- [x] (ein PR statt 6a–c; Vorschau ohne Limit mit Lazy-Loading statt Virtualisierung – bei sehr großen Galerien beobachten) **6. Galerie-Editor: Medienbereich neu** (D-169, Mitsch): heute zeigt die Vorschau rechts höchstens 24 Kacheln (`MAX_TILES` in `lib/design-preview.ts`), darunter die Liste aller Galerie-Medien – das ist missverständlich. Neu:
  - **Oben „In dieser Galerie“:** alle Medien der Galerie (kein Limit, bei vielen Medien virtualisiert oder seitenweise nachladen), in Galerie-Reihenfolge und im gewählten Design. Reihenfolge per Ziehen; Mehrfachauswahl (Klick, Shift-Bereich, „Alle auswählen“ – aus Schritt 3); Aktionen für die Auswahl: „Aus Galerie entfernen“ (bleibt in der Bibliothek), „Als Titelbild“ (bei genau einem Foto). Zähler „x Fotos · y Videos in der Galerie“ und „n ausgewählt“
  - **Darunter „Aus der Bibliothek hinzufügen“:** nur Medien, die **noch nicht** in der Galerie sind, mit Ordnernavigation (Ordner öffnen, zurück), Mehrfachauswahl wie oben, Button „n hinzufügen“ (hängt ans Ende an)
  - **Drag-&-Drop-Feld** zum direkten Hochladen (landet in der Bibliothek und direkt in der Galerie, wie heute), mit Fortschritt
  - In mehrere PRs teilen (z. B. 6a Vorschau ohne Limit + Auswahl/Entfernen, 6b Bibliotheksbereich gefiltert + Ordner, 6c Upload-Feld/Zähler). E2E: hinzufügen → erscheint oben und verschwindet unten; entfernen → umgekehrt; Reihenfolge bleibt nach Neuladen
- [ ] **7. Live-Nachtest** der Punkte 1–6 (braucht `roses-gallery.app` in der Allowlist der Routine-Umgebung, D-154) und Ergebnis ins Log

## Nächste Schritte (W2, in dieser Reihenfolge; ein Schritt = ein PR)

Ziel: erste Beta-Testerinnen und -Tester auf die Plattform holen und über Suchmaschinen gefunden werden. Weiter ohne Tracking-Cookies (D-152), keine erfundenen Aussagen.

- [x] **1. Logo einbauen** (D-161, Entwurf A2; `components/brand-mark.tsx`, `lib/brand-icon.ts`, Icons per `pnpm tsx scripts/brand-icons.ts` erzeugt, `favicon.ico` ersetzt durch `icon.svg`, `public/logo.png` für JSON-LD): Bildmarke als SVG-Komponente, Kopfzeile Website + Dashboard, `app/icon.svg` (Favicon), `apple-icon.png`, Logo im OG-Bild und in JSON-LD (`Organization.logo`)
- [x] **2. Beta-Modus** (D-159): `BETA_MODE=1` + `BETA_PLAN` (5 GB seit D-164, unbegrenzt Galerien), Hinweis auf Preis-/Abo-Seite, Kaufen aus (auch serverseitig), Feedback-Karte, „Beta“-Abzeichen. **Mitsch:** `BETA_MODE=1` in Coolify setzen (auch als Build-Variable) und neu deployen
- [x] **3. Search Console/Bing** (D-160, Mitsch 2026-11-25 erledigt; `BETA_MODE=1` ist live): Bestätigung per DNS-TXT, Sitemap einreichen; Code nur, falls Bestätigung per Meta-Tag gewünscht (`GOOGLE_SITE_VERIFICATION`)
- [x] **4. Zielgruppen-Seiten** (`components/marketing/audience-page.tsx`, Texte unter `Audience` in `messages/de.json`, Links von Startseite („Für wen?“) und Fußzeile, verlinkt nur veröffentlichte Blogbeiträge) `/fuer-fotografen` und `/fuer-videografen`: eigene Titel/Beschreibung auf Suchbegriffe wie „Online-Galerie für Hochzeitsfotografen“, „Hochzeitsvideo an Kunden ausliefern“; nur Live-Funktionen; Sitemap, interne Links von Startseite/Blog
- [ ] **5. Blog-Plan** (Gendern mit „:“, D-162; „Galerie-Link statt Dropbox“ ist live): je Routine-Lauf höchstens ein neuer Entwurf (`draft: true`, Freigabe D-153) zu: Online-Galerie vs. WeTransfer (**Entwurf liegt bei:** `content/blog/online-galerie-oder-wetransfer.mdx`, Freigabe D-153), Hochzeitsfotos richtig ausliefern (Größen/Formate) (freigegeben und live, 2026-12-06), Favoritenauswahl mit dem Brautpaar (freigegeben und live, 29a82fc), Passwortschutz & Datenschutz bei Hochzeitsgalerien (**Entwurf liegt bei:** `content/blog/passwortschutz-hochzeitsgalerie.mdx`, Freigabe D-153), 4K-Hochzeitsfilm auf dem Fernseher zeigen (**Entwurf liegt bei:** `content/blog/hochzeitsfilm-auf-dem-fernseher.mdx`, Freigabe D-153). **Liste abgearbeitet:** nächster Lauf schlägt in DECISIONS.md drei neue Themen vor
- [x] **4b. Video-Download für Kund:innen** (D-163): „Original herunterladen“ in der Großansicht bei Download-Recht „Original“, signierte Bunny-URL; FAQ/Videograf:innen-Seite wieder mit Download-Aussage. Live-Prüfung hängt an D-117
- [~] **6a. Website-Performance** (2026-11-25, live, Lighthouse mobil, `scripts/lighthouse-site.sh`): `/` LCP 1,8–2,5 s (TBT 100–420 ms), `/preise` 2,3–2,4 s, `/blog` 1,5 s, Blogbeitrag 1,5 s, CLS überall 0; Barrierefreiheit, Best Practices, SEO je 100. Ziel LCP < 2,5 s erreicht, Startseite am Rand: LCP-Element ist Text, Zeit geht in Serverantwort (~0,7 s simuliert) und Rendern; keine Bilder/Fremdskripte. Zielgruppen-Seiten nach dem nächsten Deploy messen
- [ ] **6b. Screenshots der App** (wartet auf D-165: eigene Fotos/Testgalerie von Mitsch)

## Nächste Schritte (W1, in dieser Reihenfolge; ein Schritt = ein PR)

Rahmen (D-152): Website und App laufen in **derselben** Next.js-App auf `roses-gallery.app` (www → Apex). Website-Seiten liegen in einer Route-Gruppe `src/app/(marketing)/`, App unter `/login`, `/dashboard`, Galerien unter `/g/…`. Keine Tracking-Skripte/Cookies auf der Website (kein Cookie-Banner nötig). Keine erfundenen Aussagen: keine Kundenstimmen, Kundenzahlen oder Bewertungen, die es nicht gibt; Funktionen nur nennen, wenn sie live sind (Phase-2-Funktionen höchstens als „geplant“).

- [x] **1. Website-Rahmen** (Preise/Blog erscheinen in der Navigation erst mit W1-3/W1-4; Kontakt im Fuß nur, wenn `LEGAL_EMAIL` gesetzt ist): Route-Gruppe `(marketing)` mit eigenem Layout: Kopfzeile (Logo, Funktionen, Preise, Blog, „Anmelden“, Button „Kostenlos starten“ → `/login`), Fußzeile (Impressum, Datenschutz, AGB, Kontakt aus `LEGAL_EMAIL`). Startseite und Rechtsseiten ziehen hinein. Deaktivierten CTA auf der Startseite aktivieren. Mobile Navigation. E2E: Navigation Desktop + Mobil, alle Links erreichbar
- [x] **2. Landing Page** (ohne Bilder: es gibt noch keine eigenen/lizenzfreien; Aussagen nur zu Live-Funktionen, „DSGVO-konform“ ersetzt durch „Server in Deutschland“, D-155): Hero mit Kernversprechen (Hybrid-Galerien Foto + Video gleichrangig, 4K ohne erzwungene Kompression, TV-Streaming), Funktionsblöcke (gebrandete Galerien/Themes, Passwort & Download-Rechte, Favoriten, Auslieferungs-Mail, DSGVO/EU-Hosting, 0 % Provision), „So funktioniert's“ in 3 Schritten, FAQ (natives `<details>`), Abschluss-CTA. Bilder nur eigene/lizenzfreie, über `next/image`. Texte in `messages/de.json`. axe-Test
- [x] **3. Preisseite `/preise`** (`lib/pricing.ts` als Darstellungsmodell; Plan-Funktionen aus `FEATURES` sind alle Phase 2 → als „geplant“ markiert; Enterprise-Mail nur mit `LEGAL_EMAIL`; MwSt.-Hinweis offen, D-156): liest Pläne, Preise (Cent → EUR formatiert) und Features **nur** aus `lib/plans.ts`; Umschalter monatlich/jährlich (−20 %), Free-Plan, Enterprise „auf Anfrage“ (Mail-Link). Unit-Test: Seite zeigt genau die Werte aus `plans.ts`. Link aus Kopfzeile und Landing Page
- [x] **4. Blog** (`@next/mdx` + `remark-frontmatter`, Frontmatter per `yaml` + Zod in `lib/blog.ts`; `/blog/[slug]` ohne `dynamicParams` (nicht mit `cacheComponents` vereinbar), unbekannt/Entwurf → notFound; ohne veröffentlichten Beitrag Platzhalter-Param `_`; erster Entwurf liegt bei, s. W1-6): Beiträge als Markdown/MDX in `content/blog/*.mdx` mit Frontmatter (title, description, date, author, draft, cover optional), Frontmatter per Zod geprüft (Build bricht bei Fehlern). `/blog` (Liste, neueste zuerst, ohne Entwürfe in Produktion), `/blog/[slug]` statisch vorgerendert, RSS `/blog/rss.xml`. Vor Umsetzung `node_modules/next/dist/docs/01-app/02-guides/mdx.md` lesen. Tests: Frontmatter-Validierung, Entwürfe ausgeblendet, RSS gültig
- [x] **5. SEO** (`lib/seo.ts`, `lib/site-url.ts`; zusätzlich `X-Robots-Tag: noindex` für `/g/`, `/dashboard`, `/login`; Basis-URL wird beim Build eingebrannt, s. DEPLOYMENT.md): `metadataBase` aus `AUTH_URL` (Fallback `https://roses-gallery.app`), Titel/Beschreibung/Canonical je Seite, `sitemap.ts` (Website + Blog), `robots.ts` (erlaubt Website/Blog; sperrt `/dashboard`, `/api`, `/g/`, `/login`), Galerien zusätzlich `noindex`, `opengraph-image` für Startseite und Blogbeiträge, JSON-LD (Organization, SoftwareApplication mit Preisen aus `plans.ts`). Tests für sitemap/robots/noindex
- [x] **6. Erste Blogbeiträge als Entwurf** (`hochzeitsvideos-ohne-qualitaetsverlust-ausliefern`, `galerie-link-statt-dropbox`; Titel des zweiten ohne „was Brautpaare erwarten“, weil dafür keine Belege vorliegen. **Freigabe durch Mitsch** = `draft: true` entfernen, D-153) (`draft: true`, D-153): z. B. „Hochzeitsvideos ohne Qualitätsverlust an Kunden ausliefern“, „Galerie-Link statt Dropbox: was Brautpaare erwarten“. Sachlich, keine erfundenen Zahlen/Zitate. Mitsch gibt frei, indem `draft` entfernt wird
- [x] **7. Live-Abnahme** (2026-11-23: alles 200, `/api/health` ok, HTTP → HTTPS 302, HSTS mit preload, CSP/X-Frame-Options/nosniff/Referrer/Permissions-Policy gesetzt, robots/sitemap korrekt, `/login` mit `X-Robots-Tag: noindex`; `www` aus der Cloud nicht prüfbar, D-154): `https://roses-gallery.app` und `www` → 200/Weiterleitung, `/api/health`, `/preise`, `/blog`, `/sitemap.xml`, `/robots.txt`, Security-Header/HSTS. Ergebnis ins Log

## Optionale Reste aus M11 (niedrige Priorität, nicht Teil des Abschlusses)

- [x] Wasserzeichen-Standard ins Profil (Abschnitt „Wasserzeichen“ in Profil & Einstellungen, gemeinsame Komponente `components/watermark-form.tsx` mit dem Galerie-Editor; Einstellungen bleiben accountweit, Ein/Aus je Galerie unter „Downloads“)
- [x] „Passwort vergessen“ (D-157): `/login/reset` → Link per Mail → `/login/reset/[token]`, `lib/password-reset.ts`, Migration 0017; danach alle Sitzungen beendet + Hinweis-Mail
- [x] Video-Original-Download/-Vorschau in der Bibliothek (D-145): Buttons „Ansehen“ (signierte Player-URL im `<dialog>`, erst per Klick) und „Original laden“ an fertigen Video-Kacheln (`components/library-video-actions.tsx`, nutzt `/api/videos/{playback,original}`); live hängt der Original-Download weiter an D-117
- [x] E2E-Test für „Als Titelbild“ im Medienpanel (`e2e/gallery-cover.spec.ts`)
- [x] Dashboard-Ansicht der Favoritenlisten je Galerie (CSV): Block „Favoriten“ im Galerie-Editor (Liste, Besucher, Foto-/Video-Nummern wie in der Galerie), Export `GET /api/galleries/[galleryId]/favorites` (Semikolon + BOM für Excel, Formel-Neutralisierung gegen CSV-Injection), `lib/favorites-overview.ts`

## Nächste Schritte (M11, erledigt; ein Schritt = ein PR)

Anlass: Rückmeldung von Mitsch nach dem ersten Live-Test (D-140). Reihenfolge so, dass jeder Schritt für sich lauffähig bleibt.

- [x] **1. Optik & Dashboard-Shell:** wärmeres Farbsystem (Rosé/Creme, Display-Schrift für Überschriften), `dashboard/layout.tsx` mit Kopfzeile/Navigation (Galerien, Bibliothek, Profil & Einstellungen, Abmelden), freundlichere Startseite, Login, Galerieliste als Karten. Nur Optik, keine Funktionsänderung
- [x] **2a. Profil & Einstellungen:** `/dashboard/settings` mit Reitern Profil (Studioname, Ansprechpartner, Telefon, Webseite, Instagram in `branding.contact`, Logo), Abo & Speicher (`/settings/billing`), Sicherheit (`/settings/security`); alte Routen `/dashboard/billing` und `/security` entfallen (kein Redirect, Wunsch Mitsch)
- [x] **2b. Passwort (D-141):** `users.password_hash` (Migration 0013), `lib/account-password.ts`, Passwort setzen/ändern im Profil, Login mit E-Mail + Passwort (Session-Zeile + Cookie selbst angelegt, 2FA greift weiter über `requireAccount`, Rate-Limit 10/10 min je E-Mail). Offen daraus: Wasserzeichen-Standard ins Profil (mit Schritt 5/Galerie-Editor), „Passwort vergessen“ = Anmeldelink
- [x] **3. Datenmodell Bibliothek (D-143: additiv):** `folders`, `gallery_media`, `media.folderId`, `media.setId` nullable, Migration 0014 mit Datenübernahme, `lib/library.ts` (+ Test); Uploads in ein Set schreiben zusätzlich `gallery_media`. `sets`/`media.setId` bleiben bis Schritt 7/8 bestehen (öffentliche Ansicht, ZIP, Favoriten, Statistik lesen noch über Sets). Ursprünglich geplant: Tabellen `folders` (verschachtelt) und `gallery_media` (Medium ↔ Galerie, Position); `media.setId` entfällt, `sets` werden migriert und entfernt (Sortierung: Set-Position, dann Medien-Position); Download-Recht nur noch je Galerie (D-142). Upload ohne Galerie möglich. Migration mit Datenübernahme + Test
- [x] **4. Bibliothek `/dashboard/library`** (PR M11-4; Upload ohne Set per `folderId` in `startUpload`/`startVideoUpload`, `lib/library.ts`: `listFolder`/`deleteFolder`/`deleteMedia`, Thumbnails über `/api/library/thumb/[mediaId]`, Video-Kacheln als Platzhalter; Ordner verschieben nicht, Medien-Löschung entfernt auch aus Galerien): Medienraster, Ordner anlegen/umbenennen/löschen, Upload per Drag & Drop (Foto und Video gemischt) in den aktuellen Ordner, Mehrfachauswahl (verschieben, löschen), Wiederholen-Button bei abgebrochenem Upload
- [~] **5. Galerie-Editor zweispaltig** (5a erledigt: zweispaltiges Layout, ausklappbare Blöcke, Slug ausgeblendet (Link „Galerie ansehen“), Wasserzeichen-Block nur bei aktivem Wasserzeichen, Medienpanel rechts mit Bibliothek hinzufügen/entfernen über `gallery_media`; **5b teilweise:** Reihenfolge per Ziehen + Früher/Später-Buttons erledigt (`reorderGalleryMedia`); **5b Design inline erledigt** (Block „Design“ im Editor, Unterseite `/design` entfernt; Vorschau im Block gestapelt); **5b Upload erledigt** (Drag & Drop + Button „Dateien hochladen“ im Medienpanel, Foto+Video, fügt der Galerie direkt hinzu; `lib/video-upload-client.ts` geteilt mit Bibliothek); **5b Vorschau erledigt** (Design-Vorschau im Editor zeigt echte Fotos der Galerie, `lib/design-preview.ts`; Videos als Platzhalter-Kacheln); **offen 5b:** nichts außer Folge-Migration (Mehrfach-Löschen aus der Bibliothek erledigt: Button „endgültig löschen“ im Medienpanel); Sets-Abschnitt bleibt bis Schritt 7/8): links Einstellungen in ausklappbaren Blöcken (Allgemein, Zugang & Ablauf mit Hinweis „kein Datum = kein Ablauf“, Downloads, Wasserzeichen nur sichtbar wenn aktiv, Design inline statt Unterseite), rechts Live-Vorschau der Galerie mit allen Fotos/Videos; Medien per Drag & Drop in die Vorschau hochladen oder aus der Bibliothek hinzufügen; Mehrfachauswahl zum Entfernen/Löschen; Reihenfolge per Ziehen. Slug wird nicht angezeigt (wird weiter automatisch aus dem Titel erzeugt)
- [x] **6. „An Kunden senden“ als Dialog:** Button „An Kunden senden“ im Editor-Kopf öffnet natives `<dialog>` (`components/dialog-button.tsx`) mit dem bisherigen Versandformular + Protokoll; E2E angepasst
- [x] **7. Öffentliche Ansicht ohne Sets:** `loadPublicGallery` liest `gallery_media` (`items`: Fotos + Videos in Galerie-Reihenfolge), ein gemischtes Raster, Video-Kachel öffnet den Player in der Lightbox (`VideoShelf` entfällt), Download-Recht/ZIP/Favoriten/Statistik/Story/Wasserzeichen je Galerie auf `gallery_media`. ZIP ohne Set-Auswahl, Dateinamen `<slug>-<n>`, Foto-Nummern zählen nur Fotos der Galerie. Design-Vorschau mit Platzhalter-Kacheln. Rest: `sets`/`media.setId`/`zip_exports.setId`/Set-Download-Recht noch im Schema (Schritt 8)
- [x] **8. Aufräumen (D-145):** Set-Seite `/dashboard/sets/[setId]`, Sets-Block im Editor, Set-Aktionen, `seed-set`-Route, `PhotoUploader`/`VideoUploader`/`VideoPreview`/`SortableList` entfernt. Titelbild-Auswahl im Medienpanel („Als Titelbild“, ohne eigenen E2E-Test), Galerieliste zählt über `gallery_media`, Cover-Prüfung über `gallery_media`. E2E: Upload (mehrteilig, Fehlertyp, Video) in `library.spec`, Galerie-Flow über Bibliothek. **Folge-Migration erledigt (D-146, Migration 0015).** Offen: Video-Original-Download/-Vorschau im Dashboard (API `/api/videos/{original,playback}` steht noch); 5b-Reste (Design inline, Live-Vorschau, Drag-&-Drop-Upload in die Vorschau, Reihenfolge per Ziehen, Mehrfach-Löschen)

## Nächste Schritte (M4, in dieser Reihenfolge)

- [x] Bunny-Smoke-Test (2026-10-28): Library erreichbar, API-Key gültig
- [x] `VideoProvider` (Bunny + Fake, `VIDEO_TRANSPORT`), `lib/videos.ts` (start → tus-Parameter, Sync, Buchung genau einmal bei `ready`, signierte Embed-URL, Löschen), API `/api/videos/{start,refresh,playback,remove}`, Webhook `/api/bunny/webhook` (Body nicht vertraut, Status wird per API geholt). Gegen echtes Bunny nur Smoke-Test, kein Upload
- [x] Upload-UI für Video-Sets (`VideoUploader`, tus-js-client, Fortschritt, Abbrechen) + Player-Vorschau (signierte Embed-URL erst per Klick) auf `/dashboard/sets/[setId]`; Seite zieht den Status offener Videos selbst nach (webhook-unabhängig). E2E gegen Fake-tus (`/api/test/tus`). Offen: Fortsetzen nach Reload
- [x] Original-Download: signierte CDN-URL (`signOriginalUrl`, Token `base64url(sha256(key+pfad+expires))`), Aktion `/api/videos/original`, Button im Dashboard. **Live ungeprüft:** `BUNNY_STREAM_CDN_HOSTNAME` steht erst im nächsten Lauf in der Umgebung → dann Original-URL des Test-Videos abrufen (Token-Pfad-Format prüfen)
- [ ] Fertig-Kriterium M4: Upload→Encoding, 4K (D-118) und Embed-Token live verifiziert. **Offen nur Original-URL live:** 403 mit dem Embed-Key, vermutlich eigener Pull-Zone-Key → D-117 (Mitsch)
- [x] Limit „Galerie anlegen“ (`assertCanCreateGallery`) mit M5

## Nächste Schritte (M10, in dieser Reihenfolge)

- [x] Lückenliste NFR: `docs/NFR-LUECKEN.md`
- [x] Security-Header inkl. CSP (D-129) in `next.config.ts`, Unit- und E2E-Test
- [x] Sentry (D-130): `lib/error-reporter.ts` (Envelope-API ohne SDK, No-op ohne `SENTRY_DSN`), `instrumentation.ts` (`onRequestError`), Worker (`failed`, `uncaughtException`). Live ungeprüft (DSN fehlt in der Umgebung)
- [x] 2FA für Creator (TOTP, optional, D-131): `/dashboard/security`, Challenge `/login/2fa`, Unit- und E2E-Test
- [x] Rate-Limits: Magic Link 5/h je E-Mail, 20/h je IP (D-132); 2FA, Passwort-Galerie vorhanden. `x-forwarded-for`-Überschreiben gehört in die Deployment-Doku (D-122)
- [x] Barrierefreiheit Galerie-Ansicht (D-133): axe in Playwright + jsdom, Kontrast-Test, „Romantisch“ nachgebessert (Migration 0012). Offen: Kontrastwarnung für eigene Farben im Editor (optional)
- [x] Aufbewahrungsfrist Events 24 Monate, Job `cleanup-events` (D-134); Wasserzeichen-Kopien bewusst nicht aufgeräumt
- [x] Tägliches DB-Backup (D-135): Job `db-backup`, 30 Tage, `docs/BACKUP.md`. Offen: Wiederherstellungsprobe auf echtem Server, `pg_dump` im Worker-Image
- [x] Deployment-Artefakte (D-136): `Dockerfile`, `docker-compose.prod.yml`, `docs/DEPLOYMENT.md`. **Ungeprüft** (kein Docker in der Cloud), Ausrollen braucht Zugang
- [x] Seiten `/impressum`, `/datenschutz`, `/agb` als Platzhalter (Texte in `messages/de.json` → `Legal`, Rechtstexte vom Anwalt), Links auf der Startseite, E2E
- [x] Rechtstexte als Entwurf (D-137), Anbieterdaten per `LEGAL_*`-Umgebung
- [ ] Fertig-Kriterium M10: Produktion läuft seit 2026-10-30; offen nur Rechtstexte prüfen/`LEGAL_*` (Mitsch deployt nach `docs/DEPLOYMENT.md`, `LEGAL_*` setzen), Rechtstexte anwaltlich prüfen

## Nächste Schritte (M9, erledigt)

- [x] Event-Erfassung datensparsam (F-DASH-02, D-127): `lib/events.ts`, Tabelle `events` ohne Cookie/IP/Besucher-ID (nur Typ, Galerie, Foto/Video, Zeit); `view` beim Rendern von `/g/[slug]` (nur entsperrt), `play` per Server Action beim Videostart (Rate-Limit), `download` bei erfolgreichem Einzel-Download und ZIP-Link, `favorite` beim Hinzufügen
- [x] Statistik pro Galerie im Dashboard (Galerie-Seite): Aufrufe, Wiedergaben, Downloads, Favoriten für 7/30 Tage. Tests: Unit gegen Postgres. Offen: Zeitreihe/Diagramm, Aufbewahrungsfrist/Aufräumen alter Events (M10)
- [x] Auslieferungs-Mail (F-DASH-03, D-128): `lib/delivery-mail.ts`, Abschnitt „Galerie an Kunden senden“ auf der Galerie-Seite (Empfänger ≤ 20, Betreff/Text mit Platzhaltern `{titel} {link} {passwort_hinweis} {fotograf}`), Text + HTML, Protokoll (`delivery_mails`, Migration 0010), Empfänger werden Kunden-Besucher (Ablauf-Erinnerung). Tests: Unit gegen Postgres + E2E. Offen: Logo im Mail-Kopf (signierte URLs laufen ab, D-128), Vorlage nicht dauerhaft speicherbar
- [x] Fertig-Kriterium M9: Mail kommt an (Fake-Postfach in E2E, Postmark-Format per Unit-Test), Aufrufe werden gezählt (Unit-Test Statistik)
- [x] Optional aus M8: Dashboard-Ansicht der Favoritenlisten je Galerie (CSV) – mit M11-Rest erledigt

## Nächste Schritte (M8, erledigt)

- [x] Passwortschutz pro Galerie (F-SEC-01, D-122): `lib/gallery-access.ts` (scrypt-Hash, signiertes Zugangs-Cookie je Galerie, 7 Tage, ungültig nach Passwortwechsel), Redis-Rate-Limit (`lib/rate-limit.ts`, 5 Versuche/10 min je Besucher, 60/h je Galerie), Passwort-Formular auf `/g/[slug]` (gesperrte Galerie liefert nur Titel), Passwort setzen/entfernen im Dashboard. Tests: Unit (Postgres, Redis) + E2E
- [x] Download-Rechte je Galerie und Set (F-SEC-02): `lib/download-policy.ts` (none/web/original, Set überschreibt Galerie), Auswahl im Dashboard (Galerie-Formular, Set-Seite), `GET /api/g/[slug]/download/[mediaId]?size=` → 302 auf signierte URL (60 s, `Content-Disposition`), gleiche Sichtbarkeitsregeln wie die Galerie (Passwort, Ablauf), Download-Links in der Lightbox. Offen/klein: Original-Download hat keine Dateiendung (Medien speichern keinen Dateinamen/Content-Type) – bei Bedarf Spalte ergänzen
- [x] ZIP-Download als Worker-Job (F-SEC-02, D-123): Besucher gibt E-Mail an (`/g/[slug]`, Server Action, Rate-Limit 5/h), Job `build-zip` packt Fotos (`lib/zip-writer.ts`, Store-only, ohne Fremdpaket) nach `<account>/zips/<id>.zip` und mailt `/api/g/[slug]/zip/[id]` (302 auf signierte URL, 7 Tage gültig); Job `cleanup-zip-exports` stündlich. Tests: Unit gegen Postgres + unzip-Prüfung, kein E2E (Formular erscheint erst mit fertigen Fotos, Worker läuft in E2E nicht). Offen: ZIP nur Fotos (keine Videos), in-memory ≤ 1,5 GB (kein Streaming/ZIP64), `AUTH_URL` muss im Worker gesetzt sein (sonst `http://localhost:3000` im Link)
- [x] Wasserzeichen auf Web-Größen (F-SEC-03, D-124): Logo des Accounts, Position/Deckkraft/Größe im Dashboard (Galerie-Seite), Schalter je Galerie (`galleries.watermarkEnabled`, Migration 0009). `lib/watermark.ts` stempelt lazy und cacht die Kopie im Storage (Schlüssel enthält Settings-Signatur); `/api/g/[slug]/img/[mediaId]?w=` (302 auf signierte URL) bedient Raster/Lightbox/Cover, Web-Download und Web-ZIP nutzen die gestempelte Kopie, Originale nie. Tests: Unit gegen Postgres (Pixelprüfung, Cache, Downloads, ZIP). Offen: alte Stempelkopien bleiben bei Einstellungswechsel im Storage (nicht gebucht, kein Cleanup); kein Plan-Gate (D-109: Bud+); Free-Plan ungeprüft
- [x] Favoriten (F-INT-01, D-125): `lib/favorites.ts` (Besucher per HMAC-signiertem Cookie-Token, Gast wird beim ersten Herz angelegt; mehrere Listen ≤ 20, ≤ 2000 Fotos je Liste), Herz im Raster und in der Lightbox, Panel mit Listen, „Liste an den Fotografen senden“ (Mail an Owner: Set + Foto-Nummern) und E-Mail-Magic-Link (`/g/[slug]/v/[token]`, setzt Cookie → gleiche Listen auf anderem Gerät). Rate-Limits (Toggle 600/h, Senden 5/h, Link 5/h). Tests: Unit gegen Postgres + jsdom-Komponententest; kein E2E mit Fotos (Worker fehlt in E2E). Offen: Dashboard-Ansicht der Favoriten je Galerie/CSV (nächster Schritt), Videos nicht favorisierbar
- [x] Teilen (F-INT-02, D-126): „Galerie-Link teilen“ (Web Share API, Fallback Zwischenablage), Story-Bild 1080×1920 (`lib/story-image.ts`, `GET /api/g/[slug]/story/[mediaId]`: Foto auf unscharfer Kopie + Titel, nutzt Wasserzeichen-Kopie, nur bei erlaubtem Web-Download, Rate-Limit 60/h) mit „Als Story teilen“ in der Lightbox (Share-Sheet mit Datei, sonst Download). Direkter Instagram-Share nur über das Share-Sheet des Geräts (kein SDK). Tests: Unit + jsdom
- [x] Fertig-Kriterium M8: Passwort, ZIP-Download, Wasserzeichen, Favoritenlisten – erfüllt (Unit-/Komponententests, E2E 28/28; echte Abnahme mit Fotos/R2 hängt an D-117)

## Nächste Schritte (M7, erledigt)

- [x] Öffentliche Route `/g/[slug]` (`lib/public-gallery.ts`, `noindex`): nur `published` und nicht abgelaufen, sonst `notFound`; Theme/Overrides + Logo über `GalleryView`; Slugs global eindeutig (Migration 0007 benennt Dubletten um, `freeSlug` global, Retry bei Race). Hinweis: `notFound` kommt im gestreamten Suspense-Shell, daher HTTP 200 mit Not-Found-Inhalt (E2E prüft Inhalt). Cover/Fotos folgen im nächsten Schritt
- [x] Foto-Sets: Raster mit echten Fotos (signierte Varianten 1 h, `srcset` 400/1200/2400, lazy loading), Cover aus `coverMediaId` (größte Variante); nur `ready`-Fotos. Kein E2E mit echten Bildern (Worker läuft in E2E nicht) – Unit-Tests gegen Postgres + Komponententest
- [x] Lightbox (`lightbox.tsx`, `gallery-grid.tsx` jetzt Client-Komponente): Klick öffnet, Pfeiltasten/Buttons/Wischen, Esc, Fokus + Scroll-Sperre; `/g/[slug]` reicht Fotos und Cover jetzt tatsächlich durch (zuvor `tiles: []`). Tests als jsdom-Komponententests; kein E2E mit echten Bildern (Worker läuft in E2E nicht)
- [x] Video-Reihen im Netflix-Stil (`video-shelf.tsx`: Hero-Player + Reihe je Video-Set, signierte Embed-URL 4 h, iframe erst nach Klick), Hybrid-Galerie (Video- und Foto-Sets gemeinsam). Nur `ready`-Videos; Titel „Film n“ (Medien haben keinen Titel), keine Poster/Thumbnails (Provider liefert noch keine). Kein E2E mit echtem Video-Set (Worker/Bunny-Fake) – Unit- und Komponententests
- [x] HLS-Player (`hls-player.tsx`, hls.js, nativer HLS-Fallback für Safari inkl. `x-webkit-airplay`): Qualitätswahl, Vollbild (native Controls), Fortsetzen (`resume-position.ts`, localStorage). Provider `signHlsUrl` (Bunny: verzeichnisweiter CDN-Token `token_path`) liefert nur mit `BUNNY_STREAM_CDN_TOKEN_KEY` eine URL, sonst bleibt das Embed-iframe. **Live ungeprüft** (D-117: Token-Format/Segmente, ggf. CORS der Pull-Zone). Tests: Unit + jsdom, kein E2E mit echtem HLS
- [x] AirPlay/Chromecast (`cast.ts`, Button im `HlsPlayer`): Remote Playback API, Fallback WebKit-Picker, Button nur bei Feature-Detection (D-121, kein Cast SDK). Tests: Unit + jsdom; echte Geräte ungeprüft
- [x] Performance: `scripts/lighthouse-lcp.sh` (60 Fotos im Fake-Storage, Produktions-Build, Lighthouse mobil/Slow-4G): LCP erst 3,1 s (Cover lud immer die 2400-px-Variante), mit Cover-`srcset` + `fetchpriority=high` 0,9 s, CLS 0, TBT 82 ms. Einschränkung: lokaler Server, Fake-Storage statt R2/CDN
- [ ] Fertig-Kriterium M7 abschließend prüfen (Abnahme live gegen R2/Bunny hängt an D-117)

## Nächste Schritte (M6, erledigt)

- [x] Theme-Konfiguration als Zod-Schema (`lib/themes.ts`: Schrift, Farben, Raster-Layout, Cover-Stil, `themeCssVars`); 4 System-Themes (Klassisch, Modern, Romantisch, Dunkel) per Migration 0005 mit festen IDs, Test prüft Code ↔ Migration. `resetDb` legt die System-Themes nach dem Truncate neu an. Schriften vorerst System-Stacks (keine Webfonts)
- [x] Galerie-Ansicht-Komponenten (`src/components/gallery/gallery-view.tsx`: `GalleryView`, `GalleryCover`, `GalleryGrid`), Theme per CSS-Variablen, responsiv per Container-Queries (Vorschau = schmaler Container, kein iframe nötig); Logo-Slot vorhanden
- [x] (in M11-5b in den Galerie-Editor verlegt) Editor `/dashboard/galleries/[id]/design`: Themewahl + Anpassung (Schrift, Farben, Raster, Cover-Stil), Speichern in `galleries.themeId`/Overrides; Live-Vorschau mit Umschalter Desktop/Mobil (iframe oder Container-Breite)
- [x] Logo-Upload pro Account (`lib/branding.ts`, `POST /api/branding/logo`, Speicherung in `accounts.branding.logoKey`, PNG/JPEG/WebP per Magic Bytes, ≤1,5 MB, signierte URL); Anzeige in der Vorschau; E2E erweitert. Hinweis: kein Server-Action-Upload, weil `bodySizeLimit` global wirkt
- [x] Fertig-Kriterium M6 („4 Themes mit Live-Vorschau Desktop und Mobil“) per E2E erfüllt; Logo „in jeder Galerie“ folgt mit der öffentlichen Ansicht (M7)

## Reste aus M5 (durch M11 erledigt)

- [x] Sortierung auch für Videos: `reorderGalleryMedia` sortiert Fotos und Videos gemeinsam (M11-5b)
- [x] `/api/test/seed-set` entfernt (M11-8)

## Entscheidungsbedarf

D-170 (Mitsch): Bunny-Edge-Rule für Video-Dateinamen anlegen.

Vor dem ersten Verkauf (Ende der Beta): Preis-Hinweis auf Kleinunternehmerregelung umstellen (D-166); optional `LEGAL_TRADE` (Gewerbe, Gewerbebehörde, Kammer) in Coolify setzen.

D-165: Eigene Fotos (8–12, Einverständnis des Paares) bzw. Demo-Galerie für Screenshots auf der Landing Page.

D-153: Überarbeiteten Video-Beitrag („USB-Stick oder online …“) gegenlesen und freigeben; der Satz zum Video-Download stimmt seit D-163.

Folgen: Stripe-Preise als Bruttopreise anlegen (D-156, nach der Beta); Original-Download im Dashboard live prüfen (D-117).

## Umgebung (Cloud-Sessions)

- Node 22, pnpm 10, Postgres 16 und Redis 7 als Binaries vorhanden; **kein Docker-Daemon** →
  für Integrationstests `postgres`/`redis-server` direkt starten (Hilfsskript folgt in M1).
- `ui.shadcn.com` ist im Netzwerk gesperrt → shadcn-Komponenten manuell aus dem
  Registry-Quelltext anlegen (siehe D-002).
- SessionStart-Hook (`.claude/hooks/session-start.sh`) installiert Abhängigkeiten.

## Log

### 2026-12-27 – Blog-Entwurf Film am Fernseher (Routine)
- W2-5: Entwurf „4K-Hochzeitsfilm auf dem Fernseher zeigen: so klappt der Filmabend“ (`content/blog/hochzeitsfilm-auf-dem-fernseher.mdx`, `draft: true`). Fakten aus dem Code (`components/gallery/hls-player.tsx`, `cast.ts`, `lightbox.tsx`, `lib/public-gallery.ts`, `lib/download-policy.ts`): Streaming-Fassungen bis 4K, Original-Download nur bei Download-Recht „Original“ (gilt für die ganze Galerie). AirPlay/Chromecast aus unserem Player bewusst nicht versprochen: an echten Geräten ungeprüft (D-176). Freigabe durch Mitsch offen (D-153). Themenliste W2-5 ist damit leer.

### 2026-12-26 – SEO-Ausbau Phase 1 (Session mit Mitsch)
- Bestandsaufnahme und Phase 1 (D-171, #155 live), Phase 2 mit Platzhaltern (D-172), Phase 3 (D-173, 2026-12-27), siehe W3. Phase 4 (D-174, #157) und Phase 5 am 2026-12-27. Offen bei Mitsch: Screenshots, Demo-Material.

### 2026-12-20 – Blog-Entwurf Passwortschutz (Routine)
- W2-5: Entwurf „Passwortschutz und Datenschutz bei Hochzeitsgalerien: worauf du achten solltest“ (`content/blog/passwortschutz-hochzeitsgalerie.mdx`, `draft: true`). Fakten aus dem Code (`lib/gallery-access.ts`, `lib/gallery-expiry.ts`, `lib/public-gallery.ts`, `lib/events.ts`, `lib/delivery-mail.ts`, `lib/seo.ts`, `next.config.ts`): Passwort ≥ 6 Zeichen als scrypt-Hash, 5 Versuche/10 min, Freigabe 7 Tage gemerkt, Passwortwechsel sperrt alte Freigaben, Passwort nie in der Auslieferungs-Mail, signierte URLs (Fotos 1 h, Videos 4 h), `/g/` noindex + robots, Download-Rechte je Galerie (Set-Abweichung bewusst weggelassen: im Editor nicht einstellbar), Ablauf + Erinnerung 7 Tage vorher, Statistik ohne Cookies/IP. Keine „DSGVO-konform“-Aussage, keine Serverstandort-Aussage (R2 = US-Anbieter, D-155). „Favoritenauswahl“ ist live (29a82fc). Nächstes Thema: 4K-Hochzeitsfilm auf dem Fernseher zeigen.

### 2026-12-13 – Flaky Favoriten-Test (CI-Timeout in #148)
- Ursache: in `FavoritesProvider.run` liefen `setState`/`setMessage` nach dem `await` außerhalb der Transition → neue Listen wurden gerendert, während `pending` noch `true` war; der nächste Klick traf einen deaktivierten Button und blieb wirkungslos (lokal unter CPU-Last 3/25 reproduziert). Fix: Updates erneut in `startTransition`; Test prüft vor jedem Klick, dass der Button aktiv ist. `asyncUtilTimeout: 5000` (Workaround für denselben Fehler) entfernt.

### 2026-12-13 – B2 Downloads (Session mit Mitsch)
- #146 Dateiendungen (`media.original_ext`, Fallback R2-Content-Type; Video `?filename=` braucht Bunny-Edge-Rule, D-170). B2-2/3: ZIP nur einer Favoritenliste, große ZIPs in Teilen statt „zu groß“ (Migration 0020: `list_id`, `file_base`, `parts`).
- Postmark-Fehler geklärt: Konto war im Testmodus; Freigabe erteilt, Mailversand live von Mitsch getestet (D-168 erledigt). Galerie „redcarpet-party“ war Entwurf.

### 2026-12-13 – B1-1 bis B1-6 (Session mit Mitsch)
- #142 Mail-Fehler sichtbar (Postmark-ErrorCode, Sentry, Hinweis „Mail konnte nicht gesendet werden“ beim Login); #143 Entwürfe: Vorschau für Inhaber:in, verständliche 404-Seite, „Jetzt veröffentlichen“; #144 Bibliothek: „Alle auswählen“, Shift+Klick, Ordner-Icons, eigenes Verschieben-Menü; B1-6 Galerie-Editor: Vorschau zeigt alle Medien, „In dieser Galerie“ mit Mehrfachauswahl/Shift/Entfernen, Upload-Feld, darunter „Aus der Bibliothek hinzufügen“ nur mit fehlenden Medien und Ordnernavigation (`lib/addable-folders.ts`). Aktionen bei >500 Medien in Paketen, Reihenfolge bis 5000.
- Offen: B1-7 Live-Nachtest; D-168 (Postmark-Activity/Coolify-Log) bei Mitsch.

### 2026-12-13 – Beta-Feedback als B1 eingeplant
- Rückmeldung Mitsch: Mail-Registrierung/Mailversand, öffentliche Galerie mit Fehler, Bibliothek (Mehrfachauswahl, Ordner-Icons, Verschieben-Menü), Galerie-Editor-Medienbereich (D-169). B1 hat Vorrang vor W2.

### 2026-12-13 – Blog-Entwurf (Routine)
- W2-5: Entwurf „Favoritenauswahl mit dem Brautpaar: so wird die Albumauswahl einfach“ (`content/blog/favoritenauswahl-brautpaar.mdx`, `draft: true`). Fakten aus dem Code (`lib/favorites.ts`, `lib/favorites-overview.ts`, `components/gallery/favorites.tsx`): Herz im Raster und in der Großansicht ohne Konto, Filter „Nur Favoriten“, mehrere Listen, E-Mail-Link für andere Geräte, Liste per Mail an Account-Owner mit Foto-/Video-Nummern, Übersicht + CSV im Galerie-Editor; Nummern folgen der aktuellen Galerie-Reihenfolge (Tipp: nach Versand nicht umsortieren). „Hochzeitsfotos ausliefern“ ist seit #137 live. Freigabe durch Mitsch offen (D-153). Nächstes Thema: Passwortschutz & Datenschutz bei Hochzeitsgalerien (Achtung D-155: keine „DSGVO-konform“-Aussage).

### 2026-12-06 – Blog-Entwurf Größen/Formate (Routine)
- W2-5: Entwurf „Hochzeitsfotos ausliefern: welche Größen und Formate sinnvoll sind“ (`content/blog/hochzeitsfotos-ausliefern.mdx`, `draft: true`). Fakten aus dem Code: Upload JPEG/PNG/WebP/TIFF bis 100 MB, WebP-Fassungen 400/1200/2400 px Breite (nie hochskaliert, EXIF-Drehung, ohne Metadaten), Original unverändert, Download-Rechte je Galerie, Wasserzeichen nur Web-Größe, ZIP mit Obergrenze. Freigabe durch Mitsch offen (D-153). Nächstes Thema: Favoritenauswahl mit dem Brautpaar.

### 2026-11-29 – Video-Beitrag live, Abhängigkeiten
- Mitsch hat „USB-Stick oder online“ freigegeben (#131); E2E prüfen Blog-Entwürfe jetzt dynamisch (#132). Dependabot-PRs erledigt: Actions v6/v7, Minor/Patch-Gruppe, jsdom 31, `@types/node` 22 statt 26 (#133, Dependabot ignoriert Major von `@types/node`), TypeScript 6 + postgres 4 (#134). Nach dem nächsten Deploy `/api/health`, Login, Galerie kurz prüfen.
