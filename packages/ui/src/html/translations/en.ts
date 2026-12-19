import type { LuxenTranslation } from '../shared/localize.js';

const en: LuxenTranslation = {
  $code: 'en',
  $name: 'English',
  $dir: 'ltr',

  loading: 'Loading',
  close: 'Close',

  previousSlide: 'Previous slide',
  nextSlide: 'Next slide',
  toggleFullscreen: 'Toggle fullscreen',
  goToSlide: (n) => `Go to slide ${n}`,

  showPassword: 'Show password',

  dropFiles: (multiple) =>
    multiple ? 'Drop files here or click to browse' : 'Drop a file here or click to browse',
  selectedFiles: 'Selected files',
  removeFile: (name) => `Remove ${name}`,
  fileTypeNotAccepted: 'File type not accepted',
  fileTooLarge: (maxSize) => `Larger than ${maxSize}`,

  increaseValue: 'Increase value',
  decreaseValue: 'Decrease value',

  rangeMinimum: 'Minimum',
  rangeMaximum: 'Maximum',

  clear: 'Clear',
  noResults: 'No results',
  selectOption: 'Please select an option.',
  suggestions: 'Suggestions',
  search: 'Search',

  remove: 'Remove',

  richTextEditor: 'Rich text editor',
  formatting: 'Formatting',
  heading1: 'Heading 1',
  heading2: 'Heading 2',
  heading3: 'Heading 3',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strikethrough: 'Strikethrough',
  highlight: 'Highlight',
  bulletList: 'Bullet list',
  orderedList: 'Ordered list',
  blockquote: 'Blockquote',
  codeBlock: 'Code block',
  horizontalRule: 'Horizontal rule',
  link: 'Link',
  emoji: 'Emoji',
  attachFile: 'Attach file',
  undo: 'Undo',
  redo: 'Redo',

  columns: 'Columns',
  moveColumnUp: (column) => `Move ${column} up`,
  moveColumnDown: (column) => `Move ${column} down`,
  resetColumns: 'Reset columns',
  expandRow: 'Expand',
  collapseRow: 'Collapse',
  showMore: 'Show more',
  noData: 'No data',
  sortedAscending: (column) => `Sorted by ${column}, ascending`,
  sortedDescending: (column) => `Sorted by ${column}, descending`,

  selectRow: 'Select',
  selectAllRows: 'Select all rows',
  rowsSelected: (count) => (count === 1 ? '1 row selected' : `${count} rows selected`),
  filterColumn: (column, active) => `Filter ${column}${active ? ' (active)' : ''}`,
  filterContains: 'Contains…',
  pagination: 'Pagination',
  previousPage: 'Previous',
  nextPage: 'Next',
  pageOf: (page, count) => `Page ${page} of ${count}`,

  stories: 'Stories',
  storyProgress: 'Story progress',
  previousStory: 'Previous story',
  nextStory: 'Next story',
  mute: 'Mute',
  unmute: 'Unmute',
  play: 'Play',
  pause: 'Pause',

  ratingStars: (count) => (count === 1 ? '1 star' : `${count} stars`),

  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  chooseMonth: 'choose a month',
  chooseYear: 'choose a year',
  chooseStartDate: 'Choose the start date',
  chooseEndDate: 'Choose the end date',
  marked: 'marked',
  week: 'Week',
  weekAbbr: 'Wk',
  weekNumber: (number) => `Week ${number}`,
};

export default en;
