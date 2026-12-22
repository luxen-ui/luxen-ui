import { registerTranslation, type LuxenTranslation } from '../shared/localize.js';

const ko: LuxenTranslation = {
  $code: 'ko',
  $name: '한국어',
  $dir: 'ltr',

  loading: '로딩 중',
  close: '닫기',

  previousSlide: '이전 슬라이드',
  nextSlide: '다음 슬라이드',
  toggleFullscreen: '전체 화면 전환',
  goToSlide: (n) => `${n}번 슬라이드로 이동`,
  goToSlides: (first, last) => `${first}번~${last}번 슬라이드로 이동`,
  slidePosition: (n, total) => `${total}개 중 ${n}번째`,
  carousel: '캐러셀',
  slide: '슬라이드',
  startRotation: '슬라이드 자동 재생 시작',
  stopRotation: '슬라이드 자동 재생 중지',

  showPassword: '비밀번호 표시',

  // Korean marks no plural here: one sentence for one file or several.
  dropFiles: () => '파일을 여기에 놓거나 클릭하여 찾아보세요',
  selectedFiles: '선택한 파일',
  removeFile: (name) => `${name} 제거`,
  fileTypeNotAccepted: '허용되지 않는 파일 형식',
  fileTooLarge: (maxSize) => `${maxSize} 초과`,

  increaseValue: '값 늘리기',
  decreaseValue: '값 줄이기',

  rangeMinimum: '최솟값',
  rangeMaximum: '최댓값',

  clear: '지우기',
  noResults: '결과 없음',
  selectOption: '옵션을 선택하세요.',
  suggestions: '제안',
  search: '검색',
  resultCount: (count) => `결과 ${count}개`,

  remove: '제거',

  richTextEditor: '서식 있는 텍스트 편집기',
  formatting: '서식',
  heading1: '제목 1',
  heading2: '제목 2',
  heading3: '제목 3',
  bold: '굵게',
  italic: '기울임꼴',
  underline: '밑줄',
  strikethrough: '취소선',
  highlight: '형광펜',
  bulletList: '글머리 기호 목록',
  orderedList: '번호 매기기 목록',
  blockquote: '인용구',
  codeBlock: '코드 블록',
  horizontalRule: '가로줄',
  link: '링크',
  emoji: '이모지',
  attachFile: '파일 첨부',
  undo: '실행 취소',
  redo: '다시 실행',

  columns: '열',
  moveColumnUp: (column) => `${column} 위로 이동`,
  moveColumnDown: (column) => `${column} 아래로 이동`,
  resetColumns: '열 초기화',
  expandRow: '펼치기',
  collapseRow: '접기',
  showMore: '더 보기',
  noData: '데이터 없음',
  sortedAscending: (column) => `${column} 기준 오름차순 정렬됨`,
  sortedDescending: (column) => `${column} 기준 내림차순 정렬됨`,

  selectRow: '선택',
  selectAllRows: '모든 행 선택',
  rowsSelected: (count) => `${count}개 행 선택됨`,
  filterColumn: (column, active) => `${column} 필터${active ? ' (적용됨)' : ''}`,
  filterContains: '포함할 텍스트…',
  pagination: '페이지 매기기',
  previousPage: '이전',
  nextPage: '다음',
  pageOf: (page, count) => `${count}페이지 중 ${page}페이지`,

  stories: '스토리',
  storyProgress: '스토리 진행률',
  previousStory: '이전 스토리',
  nextStory: '다음 스토리',
  mute: '음소거',
  unmute: '음소거 해제',
  play: '재생',
  pause: '일시정지',

  ratingStars: (count) => `별 ${count}개`,

  previousMonth: '이전 달',
  nextMonth: '다음 달',
  previousYear: '이전 연도',
  nextYear: '다음 연도',
  chooseMonth: '월 선택',
  chooseYear: '연도 선택',
  chooseStartDate: '시작 날짜를 선택하세요',
  chooseEndDate: '종료 날짜를 선택하세요',
  marked: '표시됨',
  week: '주',
  weekAbbr: '주',
  weekNumber: (number) => `${number}주`,
};

registerTranslation(ko);

export default ko;
