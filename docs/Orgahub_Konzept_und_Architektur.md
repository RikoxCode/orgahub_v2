# Software-Konzept und Architektur: Orgahub

## 1. Domänenanalyse & Systemkontext
Die Domäne von **Orgahub** ist das **digitale Musikvereins-Management**. Im Zentrum stehen die Verwaltung von Vereinsmitgliedern (Musikern), das Noten- und Partituren-archiv sowie die dynamische Berechtigungs- und Zuteilungslogik für Musikstücke. 

Das System löst das klassische Problem in Musikvereinen, bei dem Noten in Papierform verloren gehen, falsche Register veraltete Stimmen spielen oder vertrauliche Dirigenten-Partituren unberechtigt verteilt werden.

### Kernsubdomänen
1. **Mitgliederverwaltung (Core Domain):** Abbildung der Vereinsstruktur, Instrumentenregister und funktionalen Vereinsrollen.
2. **Bibliotheks- & Archivverwaltung (Core Domain):** Digitale Hinterlegung von Partituren (Gesamtleitung) und Einzelstimmen (Register) inklusive Metadaten (Komponist, Arrangeur, Genre).
3. **Zuteilungs- & Berechtigungs-Engine (Generic/Supporting Domain):** Verknüpfung von Musikstücken mit Mitgliedern basierend auf Rollenhierarchien und expliziten Freigaben.

---

## 2. Personas
Um die Anforderungen an das System greifbar zu machen, werden vier primäre Personas definiert:

### Persona 1: Der Dirigent (z. B. "Christian")
* **Rolle im Verein:** Musikalische Leitung.
* **Bedürfnisse:** Benötigt vollen Zugriff auf das Partituren-Archiv zur Konzertvorbereitung. Muss Partituren digital einsehen und analysieren können. Bestimmt, welche Stücke aktuell aufgelegt werden.
* **Schmerzpunkte:** Verlegte Partituren, langwierige Absprachen mit der Musikkommission zur Notenbeschaffung.

### Persona 2: Das MuKo-Mitglied (z. B. "Sabine")
* **Rolle im Verein:** Musikkommission (Notenwart / Programmausschuss).
* **Bedürfnisse:** Lädt neue Notensätze (PDFs) hoch, pflegt die Metadaten der Stücke, teilt den Musikern ihre spezifischen Stimmen zu und archiviert alte Stücke.
* **Schmerzpunkte:** Hoher logistischer Aufwand beim Sortieren von Papiernoten; unübersichtliche Ordnerstrukturen auf privaten Cloud-Speichern.

### Persona 3: Das Vorstandsmitglied (z. B. "Thomas")
* **Rolle im Verein:** Vereinsadministration (Präsident / Aktuar).
* **Bedürfnisse:** Muss die Mitgliederliste aktuell halten, neue Mitglieder erfassen, Rollen zuweisen und Vereinsaustritte bearbeiten. Hat kein operatives Interesse an den musikalischen Partituren.
* **Schmerzpunkte:** Veraltete Excel-Listen, DSGVO-konforme Speicherung von Mitgliederdaten.

### Persona 4: Das aktive Mitglied (z. B. "Laura")
* **Rolle im Verein:** Musikerin (z. B. 1. Klarinette).
* **Bedürfnisse:** Möchte über das Smartphone oder Tablet jederzeit auf die aktuell für sie freigegebenen Noten/Stimmen ihres Registers zugreifen.
* **Schmerzpunkte:** Vergessene Notenmappen bei der Probe; unklare Versionen von Musikstücken bei kurzfristigen Änderungen.

---

## 3. Use Cases & Wichtige Features

```
+---------------------------------------------------------------------------------+
|                                    ORGAHUB                                      |
|                                                                                 |
|   (( Vorstand )) --------------> [ UC-1: Mitglieder verwalten ]                 |
|                                                                                 |
|                                                                                 |
|   (( MuKo / Dirigent )) -------> [ UC-2: Partituren & Noten hochladen ]         |
|         |                                                                       |
|         +----------------------> [ UC-3: Musikstücke zuweisen ]                 |
|                                                                                 |
|                                                                                 |
|   (( Aktives Mitglied )) -------> [ UC-4: Zugewiesene Noten einsehen ]          |
|                                                                                 |
+---------------------------------------------------------------------------------+
```

### UC-1: Mitglieder verwalten (Admin-Ebene)
* **Akteur:** Vorstand
* **Beschreibung:** Der Vorstand legt neue Mitglieder an, definiert deren primäres Instrument und weist ihnen die funktionale Rolle (z. B. MuKo) zu.
* **Feature:** CRUD-Oberfläche für Mitglieder, Profilverwaltung und historische Übersicht der Vereinszugehörigkeit.

### UC-2: Partituren & Noten hochladen (Bibliotheks-Ebene)
* **Akteur:** MuKo, Dirigent
* **Beschreibung:** Ein neues Musikstück wird inklusive PDF-Dateien im Archiv erfasst. Beim Upload wird strikt deklariert, ob es sich um eine *Gesamtpartitur* oder eine *Einzelstimme* (und für welches Instrument) handelt.
* **Feature:** Drag-and-Drop Upload-Schnittstelle mit automatischer Kategorisierung und Metadaten-Erfassung.

### UC-3: Musikstücke zuweisen (Berechtigungs-Ebene)
* **Akteur:** MuKo, Dirigent
* **Beschreibung:** Die Musikkommission gibt ein Stück für die gesamte Band oder gezielte Register frei (z. B. für ein anstehendes Konzertprojekt). Erst durch diese Zuteilung erhalten normale Mitglieder Zugriff auf die Stimmen.
* **Feature:** Zuteilungs-Matrix (Dashboard), in dem Stücke mit Projekten oder Registern verknüpft werden.

### UC-4: Zugewiesene Noten einsehen (Endanwender-Ebene)
* **Akteur:** Aktives Mitglied
* **Beschreibung:** Das Mitglied loggt sich ein und sieht auf seinem Dashboard sofort alle Stücke, die ihm aktuell zugewiesen sind. Es kann die PDF-Stimme für sein Instrument direkt im Web-Viewer öffnen.
* **Feature:** Responsiver PDF-Viewer mit Offline-Caching-Möglichkeit für Proben ohne Internetverbindung.

---

## 4. Berechtigungskonzept (RBAC)
Das System nutzt ein **Role-Based Access Control (RBAC)** Modell. Die Berechtigungen sind kumulativ aufgebaut, wobei der Dirigent eine Sonderrolle einnimmt, die musikalische Höchstrechte besitzt.

### Rollen-Hierarchie & Daten-Isolierung

1. **Rolle: Mitglied**
   * *Berechtigung:* Sicht auf eigene Profildaten. Lesezugriff auf Einzelstimmen (`is_full_score = false`), die explizit dem Mitglied oder seinem Instrumentenregister zugewiesen wurden.
   * *Restriktion:* Kein Zugriff auf Gesamtpartituren; kein Zugriff auf Daten anderer Mitglieder.

2. **Rolle: Vorstand**
   * *Berechtigung:* Voller Schreib- und Lesezugriff auf die Mitgliederverwaltung. Kann Profile erstellen, bearbeiten und Rollen vergeben.
   * *Restriktion:* Sieht im Notenarchiv standardmäßig nur dieselben Einzelstimmen wie ein normales Mitglied (keine Musikkommissions-Rechte).

3. **Rolle: MuKo (Musikkommission)**
   * *Berechtigung:* Voller Lese- und Schreibzugriff auf das gesamte Musikarchiv. Kann Stücke anlegen, Metadaten editieren, Gesamtpartituren einsehen und Zuteilungen steuern.
   * *Restriktion:* Leserecht auf Mitgliederdaten (um zu sehen, wer welches Instrument spielt), aber kein Recht zur Datenänderung oder Rollenvergabe.

4. **Rolle: Dirigent**
   * *Berechtigung:* Verschmilzt die Rechte der *MuKo* mit erweiterten musikalischen Kompetenzen. Hat Vollzugriff auf alle Partituren und die Zuteilungslogik.
   * *Restriktion:* Analog zur MuKo kein Administrationsrecht für Vorstandsaufgaben.

---

## 5. Architektur-Konzept
Orgahub basiert auf einer entkoppelten **3-Schichten-Architektur**, um Skalierbarkeit, Wartbarkeit und maximale Sicherheit der Notendateien zu gewährleisten.

### Komponenten-Diagramm

```
+-----------------------------------------------------------------------+
|                           PRÄSENTATIONSSCHICHT                        |
|                                                                       |
|   +-----------------------+              +------------------------+   |
|   |   Mitglieder-Spiegel  |              |    Noten-Dashboard     |   |
|   |  (Vorstands-Ansicht)  |              |    (Responsive Web)    |   |
|   +-----------+-----------+              +-----------+------------+   |
+---------------|--------------------------------------|----------------+
                |                                      |
                | HTTPS / REST-API                     | HTTPS / Blob-Stream
                v                                      v
+-----------------------------------------------------------------------+
|                             LOGIKSCHICHT                              |
|                                                                       |
|   +-----------------------+              +------------------------+   |
|   |    Auth- & RBAC-      |              |   Datei-Validierung    |   |
|   |      Middleware       |              |    & URL-Signierung    |   |
|   +-----------+-----------+              +-----------+------------+   |
+---------------|--------------------------------------|----------------+
                |                                      |
                | SQL Abfragen                         | Secure Storage API
                v                                      v
+-----------------------------------------------------------------------+
|                            DATENSCHICHT                               |
|                                                                       |
|   +-----------------------+              +------------------------+   |
|   |  Relationale DB Core  |              |   Geschützter Blob-    |   |
|   |  (User & Metadaten)   |              |  Object-Store (PDFs)   |   |
|   +-----------------------+              +------------------------+   |
+-----------------------------------------------------------------------+
```

### Schichtenbeschreibung

1. **Präsentationsschicht (Frontend WebUI):**
   Eine moderne, komponentenbasierte Web-Oberfläche. Sie steuert die Benutzerführung und rendert die UI-Elemente dynamisch anhand der Benutzerrolle (RBAC-gesteuertes UI-Rendering). Dateiinhalte werden über sichere Stream-Komponenten direkt im Browser angezeigt, ohne dass sie im temporären Browser-Cache als ungeschützte Dateien verbleiben.

2. **Logikschicht (Backend & API-Schnittstelle):**
   Das Gehirn der Applikation. Jede Anfrage wird durch eine strikte *RBAC-Middleware* geleitet. Wenn ein Benutzer eine Notendatei anfordert, prüft das Backend in der Datenbank, ob der Benutzer die Rolle (MuKo/Dirigent) oder eine aktive Zuteilung besitzt. Erst nach erfolgreicher Validierung generiert das Backend eine kurzlebige, digital signierte URL für den Objektspeicher.

3. **Datenschicht (Storage & Persistence):**
   * **Relationale Datenbank:** Speichert strukturierte Daten wie Mitgliederprofile, Rollen-Enums, Metadaten von Musikstücken und die Zuteilungstabellen. Die Relationen garantieren Datenintegrität (z. B. automatisches Löschen von Zuteilungen, wenn ein Musikstück entfernt wird).
   * **Object Storage (Blob Store):** Ein dedizierter, nicht öffentlich erreichbarer Speicher für die PDF-Dateien. Dateien können ausschließlich über den Token-Mechanismus der Logikschicht abgerufen werden, was Daten-Diebstahl effektiv verhindert.
