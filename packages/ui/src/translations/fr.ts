import { registerTranslation, type LuxenTranslation } from '../shared/localize.js';

const fr: LuxenTranslation = {
  $code: 'fr',
  $name: 'Français',
  $dir: 'ltr',

  loading: 'Chargement',
  close: 'Fermer',

  confirm: 'Confirmer',
  cancel: 'Annuler',

  previousSlide: 'Diapositive précédente',
  nextSlide: 'Diapositive suivante',
  toggleFullscreen: 'Basculer en plein écran',
  goToSlide: (n) => `Aller à la diapositive ${n}`,
  goToSlides: (first, last) => `Aller aux diapositives ${first} à ${last}`,
  slidePosition: (n, total) => `${n} sur ${total}`,
  carousel: 'carrousel',
  slide: 'diapositive',
  startRotation: 'Lancer le défilement des diapositives',
  stopRotation: 'Arrêter le défilement des diapositives',

  showPassword: 'Afficher le mot de passe',

  dropFiles: (multiple) =>
    multiple
      ? 'Déposez des fichiers ici ou cliquez pour parcourir'
      : 'Déposez un fichier ici ou cliquez pour parcourir',
  selectedFiles: 'Fichiers sélectionnés',
  removeFile: (name) => `Retirer ${name}`,
  fileTypeNotAccepted: 'Type de fichier non accepté',
  fileTooLarge: (maxSize) => `Dépasse ${maxSize}`,
  filesAdded: (count, refused) =>
    `${count} ${count === 1 ? 'fichier ajouté' : 'fichiers ajoutés'}${
      refused ? `, ${refused} non ${refused === 1 ? 'accepté' : 'acceptés'}` : ''
    }`,
  fileRemoved: (name) => `${name} retiré`,
  oneFileOnly: (name) => `Un seul fichier possible : ${name} a été gardé`,
  foldersNotAccepted: 'Les dossiers ne sont pas acceptés ici',
  noFileInFolder: 'Aucun fichier accepté dans ce dossier',

  increaseValue: 'Augmenter la valeur',
  decreaseValue: 'Diminuer la valeur',

  rangeMinimum: 'Minimum',
  rangeMaximum: 'Maximum',

  clear: 'Effacer',
  noResults: 'Aucun résultat',
  selectOption: 'Veuillez sélectionner une option.',
  suggestions: 'Suggestions',
  search: 'Rechercher',
  options: 'Options',
  resultCount: (count) => (count === 1 ? '1 résultat' : `${count} résultats`),

  remove: 'Retirer',

  keyCommand: 'Commande',
  keyControl: 'Contrôle',
  keyOption: 'Option',
  keyAlt: 'Alt',
  keyShift: 'Maj',
  keyWindows: 'Windows',
  keyArrowUp: 'Flèche haut',
  keyArrowDown: 'Flèche bas',
  keyArrowLeft: 'Flèche gauche',
  keyArrowRight: 'Flèche droite',
  keyEscape: 'Échap',
  keyEnter: 'Entrée',
  keyBackspace: 'Retour arrière',
  keyDelete: 'Supprimer',
  keyTab: 'Tabulation',
  keySpace: 'Espace',
  keyHome: 'Début',
  keyEnd: 'Fin',
  keyPageUp: 'Page haut',
  keyPageDown: 'Page bas',

  richTextEditor: 'Éditeur de texte enrichi',
  formatting: 'Mise en forme',
  heading1: 'Titre 1',
  heading2: 'Titre 2',
  heading3: 'Titre 3',
  bold: 'Gras',
  italic: 'Italique',
  underline: 'Souligné',
  strikethrough: 'Barré',
  highlight: 'Surligner',
  bulletList: 'Liste à puces',
  orderedList: 'Liste numérotée',
  blockquote: 'Citation',
  codeBlock: 'Bloc de code',
  horizontalRule: 'Trait horizontal',
  link: 'Lien',
  emoji: 'Émoji',
  attachFile: 'Joindre un fichier',
  undo: 'Annuler',
  redo: 'Rétablir',
  apply: 'Appliquer',
  linkAddress: 'Adresse du lien',
  linkInvalid: 'Saisissez une adresse valide, comme https://example.com',
  removeLink: 'Retirer le lien',
  fillField: 'Veuillez renseigner ce champ.',

  columns: 'Colonnes',
  moveColumnUp: (column) => `Monter ${column}`,
  moveColumnDown: (column) => `Descendre ${column}`,
  resetColumns: 'Réinitialiser les colonnes',
  expandRow: 'Déplier',
  collapseRow: 'Replier',
  showMore: 'Afficher plus',
  noData: 'Aucune donnée',
  sortedAscending: (column) => `Trié par ${column}, ordre croissant`,
  sortedDescending: (column) => `Trié par ${column}, ordre décroissant`,

  selectRow: 'Sélectionner',
  selectAllRows: 'Sélectionner toutes les lignes',
  rowsSelected: (count) =>
    count <= 1 ? `${count} ligne sélectionnée` : `${count} lignes sélectionnées`,
  filterColumn: (column, active) => `Filtrer ${column}${active ? ' (actif)' : ''}`,
  filterContains: 'Contient…',
  pagination: 'Pagination',
  previousPage: 'Précédent',
  nextPage: 'Suivant',
  pageOf: (page, count) => `Page ${page} sur ${count}`,
  rowLevel: (level) => `niveau ${level}`,
  loadFailed: 'Impossible de charger les données',
  retry: 'Réessayer',

  stories: 'Stories',
  storyPosition: (n, total) => `Story ${n} sur ${total}`,
  chapterPosition: (n, total) => `chapitre ${n} sur ${total}`,
  openStory: 'Ouvrir la story',
  storySeen: (name) => `${name} (vue)`,
  videoError: 'Impossible de lire cette vidéo',
  previousStory: 'Story précédente',
  nextStory: 'Story suivante',
  mute: 'Couper le son',
  unmute: 'Activer le son',
  play: 'Lecture',
  pause: 'Pause',

  ratingStars: (count) => (count === 1 ? '1 étoile' : `${count} étoiles`),
  ratingValue: (value, max) =>
    `${String(Math.round(value * 10) / 10).replace('.', ',')} sur ${max} ${max === 1 ? 'étoile' : 'étoiles'}`,
  selectRating: 'Veuillez sélectionner une note.',

  previousMonth: 'Mois précédent',
  nextMonth: 'Mois suivant',
  previousYear: 'Année précédente',
  nextYear: 'Année suivante',
  chooseMonth: 'choisir un mois',
  chooseYear: 'choisir une année',
  chooseStartDate: 'Choisissez la date de début',
  chooseEndDate: 'Choisissez la date de fin',
  marked: 'marqué',
  week: 'Semaine',
  weekAbbr: 'Sem.',
  weekNumber: (number) => `Semaine ${number}`,

  wholeYear: (year) => `Année ${year}`,
  yearShort: 'Année',
  period: 'Période',
  choosePeriod: 'Choisissez une période',
  periodType: 'Type de période',
  periodCalendar: 'Calendrier',
  periodRolling: 'Glissant',
  exactDates: 'Sur mesure',
  rangeFrom: 'Du',
  rangeTo: 'Au',
  analyzed: 'Analysé',
  toDate: 'à ce jour',
  rollingPeriods: 'Périodes glissantes',
  dateOrLater: (date) => `Choisissez le ${date} ou après`,
  dateOrEarlier: (date) => `Choisissez le ${date} ou avant`,
  quarterShort: (n) => `T${n}`,
  halfShort: (n) => `S${n}`,
  quarterOfYear: (n, year) => `T${n} ${year}`,
  halfOfYear: (n, year) => `S${n} ${year}`,
  lastDuration: (amount, unit) => {
    const feminine = unit === 'week';
    const [one, many] = {
      day: ['jour', 'jours'],
      week: ['semaine', 'semaines'],
      month: ['mois', 'mois'],
      year: ['an', 'ans'],
    }[unit];
    return amount === 1
      ? `${feminine ? 'La dernière' : 'Le dernier'} ${one}`
      : `${amount} ${feminine ? 'dernières' : 'derniers'} ${many}`;
  },
};

registerTranslation(fr);

export default fr;
