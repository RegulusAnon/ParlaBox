# Parlabox - Your Parliament WikiBox simulator

[English](README.md) · [Português](README.pt.md) · [Русский](README.ru.md) · **Français** · [Español](README.es.md)

Cet éditeur statique et autonome crée des **boîtes de composition parlementaire dans le style de Wikipédia**. Il est conçu pour des parlements, assemblées et conseils **hypothétiques ou fictifs**. Il n’utilise que du HTML, du CSS et du JavaScript pur, sans backend, sans compilation et sans dépendances. Il fonctionne sur GitHub Pages ou directement depuis le disque, même hors ligne.

![Aperçu](docs/preview.png)

## Fonctionnalités

- **Rendu fidèle à Wikipédia** :
  - infobox avec un fond `#f8f9fa` et une bordure `1px solid #a2a9b1`, texte à 88 %, largeur de 22em ;
  - en-têtes sur fond `#a2a9b1` ;
  - barres de style `{{Composition bar}}` avec une bordure `#AAAAAA` et un remplissage `#CCCCCC` ou à la couleur de l’entité.
- **Entités illimitées** : partis, fédérations, coalitions, blocs gouvernementaux et d’opposition, groupes et indépendants. Chaque entité a un nom, un sigle, une couleur (sélecteur et code hexadécimal), un nombre de sièges, un type et un camp.
- **Imbrication sur plusieurs niveaux** : les sièges des groupes sont additionnés automatiquement.
- **Éléments générés** : un hémicycle, une barre de composition avec la ligne de majorité, la liste des groupes politiques et un tableau wikitable.
- **Quatre modes d’affichage**, un tri au choix et une mise à jour en temps réel.
- **Export PNG** de 1× à 4×. L’image est dessinée sur un canvas, sans bibliothèque externe, et l’export fonctionne hors ligne.
- **Autres exports** : HTML/CSS autonome, code pour Wikipédia/MediaWiki et hémicycle en SVG pour Commons.
- **Enregistrement et chargement en JSON**, avec une sauvegarde automatique.
- **Cinq langues** : PT, EN, RU, FR et ES.
- **Interface responsive** sur ordinateur et mobile.

## Utilisation

1. Ouvrez `index.html` ou l’adresse GitHub Pages, puis choisissez la langue.
2. Remplissez les **données générales**. Si le nombre total de sièges vaut `0`, la somme est calculée automatiquement. S’il dépasse la somme, la différence devient des sièges vacants.
3. Organisez les entités :
   - `＋` ajoute un membre ;
   - `⇥` place une entité dans celle du dessus ;
   - `⇤` la sort de son groupe ;
   - `↑` et `↓` changent l’ordre ;
   - `✕` supprime l’entité.
4. Cliquez sur **Exporter en PNG** ou choisissez un autre export.

## Publication sur GitHub Pages

1. Créez un dépôt (par exemple `parlabox`) et envoyez tous les fichiers en conservant les dossiers. Pour les commandes git, voir le [README anglais](README.md#publishing-on-github-pages).
2. Allez dans **Settings → Pages → Build and deployment → Source**, puis choisissez **Deploy from a branch**.
3. Sélectionnez la branche `main` et le dossier `/ (root)`, puis cliquez sur **Save**.
4. Après une ou deux minutes, l’éditeur est en ligne à l’adresse `https://<utilisateur>.github.io/parlabox/`.

## Exemples hypothétiques

Le dossier `examples/` contient trois structures fictives, que l’on retrouve aussi dans le menu « Exemples hypothétiques » :

- `nova-lusitania.json` : 400 sièges ;
- `valdoria.json` : 101 sièges, dont des sièges vacants ;
- `aurelia.json` : 650 sièges, avec deux fédérations dans une coalition.

## Remarques

Cet outil est réservé aux structures fictives. Il n’est pas affilié à la Wikimedia Foundation. Licence MIT.

---

**Powered by Patheon Team**
