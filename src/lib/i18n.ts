/*
  Język strony: polski albo angielski.

  Polski jest domyślny i taki zostaje, dopóki ktoś nie wybierze inaczej -
  odwrotnie niż w aplikacji, która pyta o język system. Strona nie ma o co
  pytać: kto ją otwiera, ten najczęściej właśnie po polsku ją dostał.

  Wybór siedzi w CIASTECZKU, nie w localStorage - inaczej niż motyw. Powód jest
  konkretny: napisy składa serwer (to są komponenty serwerowe Next.js), więc
  musi znać język JESZCZE PRZED wysłaniem strony. localStorage czyta dopiero
  przeglądarka i cała strona przyjechałaby po polsku, żeby zaraz przemrugnąć na
  angielski.

  Napisy stoją w jednym obiekcie na język - tak samo jak w aplikacji
  (core/text/Words.kt). Nazwy pól mówią, GDZIE napis stoi, nie co znaczy.
*/

export type Language = "pl" | "en";

/** Nazwa ciasteczka. Zmiana skasuje ludziom dotychczasowy wybór. */
export const LANGUAGE_COOKIE = "kajet-jezyk";

/** Rok - język ma przeżyć zamknięcie przeglądarki. */
export const LANGUAGE_MAX_AGE = 60 * 60 * 24 * 365;

export const DEFAULT_LANGUAGE: Language = "pl";

export function knownLanguage(value: string | null | undefined): Language {
  return value === "en" ? "en" : DEFAULT_LANGUAGE;
}

// Nazwy języków zostają w swoim języku - „Polski", nie „polski/Polish".
// Skrót stoi obok flagi na wąskim ekranie, gdzie na pełną nazwę nie ma
// miejsca; lista po rozwinięciu i tak podpisuje języki pełnym imieniem.
export const LANGUAGE_CHOICES: { id: Language; label: string; short: string }[] = [
  { id: "pl", label: "Polski", short: "PL" },
  { id: "en", label: "English", short: "EN" },
];

export type Words = {
  // --- Rzeczy wspólne ---
  save: string;
  cancel: string;
  close: string;
  back: string;
  delete: string;
  rename: string;
  create: string;
  open: string;
  search: string;
  settings: string;
  account: string;
  signIn: string;
  signOut: string;
  untitled: string;
  language: string;

  // --- Zapis ---
  saved: string;
  saving: string;
  unsavedWillSave: string;
  unsavedPressSave: string;
  autosaveOn: string;
  autosaveOff: string;
  saveFailed: string;
  saveLost: string;
  saveOutdated: string;
  requestLost: string;
  requestOutdated: string;
  willSaveWhenYouType: string;

  // --- Biblioteka ---
  library: string;
  folders: string;
  allNotes: string;
  favorites: string;
  noFolder: string;
  newFolder: string;
  folderName: string;
  trash: string;
  moveNoteToFolder: string;

  // --- Notatka ---
  noteTitle: string;
  noteContent: string;
  writeHere: string;
  bold: string;
  italic: string;
  strike: string;
  underline: string;
  highlight: string;
  textColourOfSelection: string;
  noColour: string;
  colourWord: string;
  collapse: string;
  linkAddress: string;
  insertWord: string;

  // --- Kod ---
  codeRun: string;
  codeRunning: string;
  codeLanguage: string;
  codeTitle: string;
  codePreview: string;
  codePreviewAbout: string;
  htmlConsole: string;
  htmlConsoleAbout: string;
  htmlConsoleEmpty: string;
  htmlConsoleClear: string;
  htmlConsoleScriptError: string;
  htmlConsoleUnhandledPromise: string;
  htmlConsoleLineWord: string;


  /** Format daty i godziny; służy też za znacznik języka w pomocnikach. */
  locale: string;

  // --- Biblioteka ---
  myNotes: string;
  libraryTitle: string;
  nothingMatchesFilters: string;
  noFavoritesYet: string;
  nothingHereYet: string;
  inTrash: string;
  noLimit: string;
  until: string;
  newText: string;
  mindMap: string;
  handwritten: string;
  newCode: string;
  app: string;
  admin: string;
  searchPlaceholder: string;
  folder: string;
  all: string;
  kind: string;
  kindText: string;
  kindCode: string;
  kindHandwritten: string;
  kindMindMaps: string;
  filterButton: string;
  filtersLabel: string;
  emptyPageTitle: string;
  emptyPageHeading: string;
  backToStart: string;
  favoritesEmptyHeading: string;
  favoritesEmptyAbout: string;
  emptyEyebrow: string;
  emptyHeading: string;
  emptyAbout: string;
  textNote: string;
  codeFile: string;
  columnNote: string;
  columnKind: string;
  columnFolder: string;
  columnSize: string;
  columnChanged: string;
  columnActions: string;
  tagFavorite: string;
  tagShared: string;
  openNote: string;
  starIt: string;
  unstarIt: string;
  moveToTrash: string;
  confirmTrash: string;
  /* Zaznaczanie wielu notatek naraz w spisie. */
  bulkBarLabel: string;
  bulkRowLabel: string;
  bulkSelectAll: string;
  bulkClear: string;
  bulkMove: string;
  bulkPickTarget: string;
  bulkNothingPicked: string;
  bulkConfirmTrash: string;
  pagerLabel: string;
  earlier: string;
  next: string;
  pageWord: string;
  ofWord: string;


  // --- Kosz i foldery ---
  trashTitle: string;
  trashAbout: string;
  backToList: string;
  emptyTrashButton: string;
  confirmEmptyTrash: string;
  trashEmptyHeading: string;
  trashEmptyAbout: string;
  columnTrashed: string;
  restore: string;
  forGood: string;
  confirmPurge: string;
  trashPagerLabel: string;
  deleteFolder: string;
  saveLook: string;
  createFolderButton: string;
  folderColourGroup: string;
  folderIconGroup: string;


  // --- Nowa notatka ---
  newNoteEyebrow: string;
  newTextNoteTitle: string;
  newTextNoteAbout: string;
  newCodeNoteTitle: string;
  newCodeNoteAbout: string;
  newMindMapTitle: string;
  newMindMapAbout: string;
  newHandwritingTitle: string;
  newHandwritingAbout: string;
  createNoteButton: string;
  createFileButton: string;
  createMapButton: string;
  metaNewText: string;
  metaNewCode: string;
  metaNewMindMap: string;
  metaNewHandwriting: string;
  codeDisabledHere: string;
  codeDisabledForAccount: string;

  // --- Nie ma takiej strony ---
  metaNoteNotFound: string;
  metaPageNotFound: string;
  error404: string;
  noteNotFoundHeading: string;
  noteNotFoundAbout: string;
  lookInTrash: string;
  pageNotFoundHeading: string;
  pageNotFoundLead: string;
  pageNotFoundWrite: string;
  pageNotFoundWriteLink: string;
  homePage: string;
  sharedLinkNote: string;

  // --- Coś poszło nie tak (src/app/error.tsx) ---
  errorWord: string;
  errorHeading: string;
  errorLead: string;
  errorTryAgain: string;
  errorWriteUs: string;

  // --- Strona notatki ---
  noteHandwritten: string;
  noteTextKind: string;
  noteCodeKind: string;
  changedWord: string;
  favoriteWord: string;
  editing: string;
  editingMindMap: string;
  editingHandwriting: string;
  handwritingUnreadable: string;
  codeUnreadable: string;
  largeNoteEyebrow: string;
  largeNoteHeading: string;
  downloadNote: string;
  sharingEyebrow: string;
  shareThisNote: string;
  shareAbout: string;
  shareButton: string;
  sharePreparing: string;
  whatTheyMayDo: string;
  readOnly: string;
  readAndEdit: string;
  emailOptional: string;
  orJustTheLink: string;
  mailNotSet: string;
  validForDays: string;
  zeroMeansForever: string;
  allowWithoutAccount: string;
  alreadyShared: string;
  columnWho: string;
  columnRights: string;
  columnValidUntil: string;
  byNameNeedsSignIn: string;
  linkWord: string;
  rightEdit: string;
  rightRead: string;
  expiredMark: string;
  noDeadline: string;
  openedWord: string;
  revoke: string;
  confirmRevoke: string;
  inTrashWord: string;
  trashedWord: string;
  noteInTrashAbout: string;


  // --- Wspólne kawałki widoku ---
  copyWord: string;
  copiedWord: string;
  copyLink: string;
  linkCopied: string;
  justAMoment: string;
  confirmationLabel: string;
  areYouSure: string;
  emptyNoteText: string;
  deleteForGood: string;
  confirmPurgeNote: string;
  confirmTrashNote: string;
  addToFavorites: string;
  removeFromFavorites: string;
  attachmentsEyebrow: string;
  filesWithNote: string;
  sendFile: string;
  sendingFile: string;
  fileLabel: string;
  nameInNote: string;
  namePlaceholder: string;
  columnName: string;
  previewWord: string;
  openInNewTab: string;
  removeAttachment: string;
  mindMapLabel: string;
  noteUnreadableHere: string;


  // --- Panel kodu ---
  codeFileNamePlaceholder: string;
  codeWord: string;
  savingWord: string;
  previewEyebrow: string;
  htmlPreviewFrame: string;
  runningEyebrow: string;
  runOnServer: string;
  cannotRunHere: string;
  codeLineNumbersHidden: string;
  standardInput: string;
  stdinPlaceholder: string;
  exitCodeWord: string;
  interruptedByTimeout: string;


  // --- Edytor tekstu na stronie ---
  inkColour: string;
  greyColour: string;
  blueColour: string;
  redColour: string;
  greenColour: string;
  brownColour: string;
  photoAlt: string;
  textLookToolbar: string;
  heading1: string;
  heading2: string;
  heading3: string;
  bulletListHint: string;
  numberedListHint: string;
  taskListHint: string;
  quoteWord: string;
  codeInText: string;
  codeBlockWord: string;
  linkWord2: string;
  sendingPhoto: string;
  insertPhotoInNote: string;
  writeSomethingFirst: string;
  saveNoteFirst: string;
  formulaWord: string;
  wholeNoteFont: string;
  wholeNoteSize: string;
  wholeNoteColour: string;
  defaultSize: string;
  defaultColour: string;
  alignLeft: string;
  alignCentre: string;
  alignRight: string;
  ownTextColour: string;
  photoInNote: string;
  shrinkPhoto: string;
  growPhoto: string;
  removePhotoFromNote: string;
  photoPlacement: string;
  photoBeside: string;
  photoOwnLine: string;
  photoChoose: string;
  photoUnchoose: string;
  photoMove: string;
  photoLeft: string;
  photoRight: string;
  photoUp: string;
  photoDown: string;
  autosaveHint: string;
  autosaveOffHint: string;


  // --- Edytor odręczny na stronie ---
  penInk: string;
  penTeal: string;
  penBurgundy: string;
  penBlue: string;
  penHighlighter: string;
  handwritingToolbar: string;
  toolPen: string;
  toolFineliner: string;
  toolHighlighter: string;
  toolEraser: string;
  toolPointer: string;
  toolShapes: string;
  undoLastThing: string;
  shapeLine: string;
  shapeArrow: string;
  shapeRect: string;
  shapeRoundRect: string;
  shapeEllipse: string;
  shapeTriangle: string;
  shapeDiamond: string;
  shapeStar: string;
  shapeFillOn: string;
  shapeFillOff: string;
  shapeSquareLock: string;
  shapeRemove: string;
  addOwnColour: string;
  pickOwnColourNewSlot: string;
  ownInkColour: string;
  backgroundWord: string;
  bgPlain: string;
  bgLined: string;
  bgGrid: string;
  bgDots: string;
  bgStave: string;
  clearPage: string;
  confirmClearPage: string;
  uploadAndPlace: string;
  drawSomethingFirst: string;
  uploadingWord: string;
  photoWord: string;
  insertAgain: string;
  removeSelectedPhoto: string;
  previousPage: string;
  nextPage: string;
  pageGrowsHint: string;
  pageAddsHint: string;
  toolHand: string;
  fingerPans: string;
  fingerDraws: string;
  fullscreenOn: string;
  fullscreenOff: string;
  zoomActualSize: string;
  zoomFitWidth: string;
  deskHint: string;
  closeWord: string;
  toolOptions: string;
  photoMenu: string;
  photoFromDisk: string;
  pageMenu: string;
  addPageWord: string;
  lassoShortHint: string;
  inkColourGroup: string;
  colourMenu: string;
  textShortHint: string;
  styleMenu: string;
  plainText: string;
  insertMenu: string;
  noteLookMenu: string;
  noteLookWord: string;
  alignMenu: string;
  toolMarker: string;
  toolPencil: string;
  toolDashed: string;
  widthWord: string;
  sizeWord: string;
  eraserPart: string;
  eraserPartHint: string;
  eraserWhole: string;
  eraserWholeHint: string;
  removePage: string;
  confirmRemovePage: string;
  addPageHint: string;
  scPens: string;
  scEraserMode: string;
  toolLasso: string;
  lassoHint: string;
  selectedCount: string;
  cutWord: string;
  pasteWord: string;
  deleteWord: string;
  scClipboard: string;
  scSelectAll: string;
  scNudge: string;
  toolText: string;
  textHint: string;
  textBackground: string;
  removeTextBox: string;
  keyWheel: string;
  keySpace: string;
  keyMiddleButton: string;
  shortcutsWord: string;
  scTools: string;
  scSize: string;
  scDelete: string;
  scEscape: string;
  scZoom: string;
  scZoomKeys: string;
  scPan: string;
  scPages: string;
  handwritingCanvas: string;


  // --- Edytor mapy myśli na stronie ---
  fontBody: string;
  fontHeading: string;
  fontMono: string;
  newNodeText: string;
  mindMapToolbar: string;
  nodeWord: string;
  childWord: string;
  besideWord: string;
  connectWord: string;
  connectFinish: string;
  connectHint: string;
  deleteNode: string;
  undoWord: string;
  redoWord: string;
  arrangeWord: string;
  zoomOutWord: string;
  zoomInWord: string;
  fitAll: string;
  mapViewControls: string;
  smallerTextWord: string;
  largerTextWord: string;
  ownFrameColour: string;
  ownNodeTextColour: string;
  expandBranch: string;
  collapseBranch: string;
  nodeTextLabel: string;
  mindMapCanvas: string;
  selectedNode: string;
  editNodeText: string;
  moreMenu: string;
  mmKeyDoubleClick: string;
  mmKeyDrag: string;
  mmScDoubleClick: string;
  mmScEnter: string;
  mmScTab: string;
  mmScDelete: string;
  mmScPan: string;
  mmScEscape: string;
  nodeFontLabel: string;
  nodeColourLabel: string;
  nodeTextColourLabel: string;
  colourFromTheme: string;
  colourOwnWord: string;
  themeColourButton: string;
  shapeRectangle: string;
  shapeOval: string;
  connectionsLabel: string;
  connectionsAbout: string;
  nodeWithoutName: string;
  disconnectWord: string;
  keepConnection: string;
  dragToConnect: string;
  dragToResize: string;
  releaseToConnect: string;
  releaseOnEmpty: string;
  emptyMap: string;
  emptyMapAbout: string;
  nodePlaceholder: string;
  inkLabelWord: string;
  inkLabelTitle: string;
  inkLabelAbout: string;
  inkLabelSheet: string;
  inkLabelClear: string;
  inkLabelDone: string;
  inkLabelRemove: string;


  // --- Strona główna ---
  homeEyebrow: string;
  // Tytuł strony głównej w trzech kawałkach, bo środkowe słowo dostaje
  // atramentowe podkreślenie i musi stać w osobnym znaczniku.
  homeTitleBefore: string;
  homeTitleWord: string;
  homeTitleAfter: string;
  homeLead: string;
  haveInviteCode: string;
  downloadForAndroid: string;
  latestRelease: string;
  skipToContent: string;
  homeKindsTitle: string;
  homeKindsIntro: string;
  homeKindHandTitle: string;
  homeKindHandBody: string;
  homeHandPicture: string;
  homeKindTextTitle: string;
  homeKindTextBody: string;
  homeTextPicture: string;
  homeKindMapTitle: string;
  homeKindMapBody: string;
  homeKindCodeTitle: string;
  homeKindCodeBody: string;
  homeCodePicture: string;
  homeWhereTitle: string;
  homeNoAccountTitle: string;
  homeNoAccountBody: string;
  homeWithAccountTitle: string;
  homeWithAccountBody: string;
  homeAiTitle: string;
  homeAiBody: string;
  homeAiConsent: string;
  homeAiPrivacy: string;
  homeAiPicture: string;
  homeShareTitle: string;
  homeShareBody: string;
  homeDownloadTitle: string;
  homeStepOne: string;
  homeStepTwo: string;
  homeStepThree: string;
  homeDownloadFacts: string;
  homeDownloadPage: string;
  homeDownloadFile: string;
  homeInviteTitle: string;
  homeInviteBody: string;

  // --- Udostępniona notatka ---
  metaSharedNote: string;
  linkEyebrow: string;
  cannotShowNote: string;
  sharedNoteCaption: string;
  mayChangeIt: string;
  readOnlyMark: string;
  openAsOwner: string;
  printNote: string;
  printClose: string;
  printTooLarge: string;
  codeRunOwnerOnly: string;
  thisIsAKajetNote: string;
  liveNow: string;
  liveNowHint: string;
  liveConnecting: string;
  liveOffline: string;
  liveAlsoHere: string;
  liveChangeFrom: string;
  liveGone: string;
  liveAppMark: string;
  sharedFolderCaption: string;
  sharedFolderEmpty: string;
  sharedByWord: string;
  openInApp: string;
  addedToLibrary: string;
  backToSharedFolder: string;
  sharedWithMe: string;
  sharedWithMeAbout: string;
  sharedMark: string;
  removeFromShared: string;
  removedFromShared: string;
  shareThisFolder: string;
  shareFolderAbout: string;
  folderSharingHeading: string;
  newTextNoteHere: string;
  acceptedMark: string;
  seeWhatItIs: string;


  // --- Potwierdzenie adresu ---
  metaConfirm: string;
  emailAddressEyebrow: string;
  goToSignIn: string;
  backToRegister: string;
  noLinkHeading: string;
  noLinkBody: string;
  linkDeadHeading: string;
  linkDeadBody: string;
  linkExpiredHeading: string;
  linkExpiredBody: string;
  addressConfirmed: string;

  // --- Do pobrania ---
  metaDownload: string;
  toDownload: string;
  downloadLead: string;
  downloadWord: string;
  publishedWord: string;
  whatChanged: string;
  noAppYet: string;
  noAppYetBody: string;
  howToInstall: string;
  howToInstallBody: string;
  olderVersions: string;


  // --- Rejestracja ---
  metaRegister: string;
  newAccountEyebrow: string;
  createAccountHeading: string;
  registerLead: string;
  haveAccountAlready: string;
  inviteCode: string;
  inviteCodePlaceholder: string;
  codeCameFromLink: string;
  loginOptional: string;
  loginPlaceholder: string;
  loginIsVisible: string;
  atLeastEightChars: string;
  repeatPassword: string;
  creatingAccount: string;
  createAccountButton: string;
  preferGoogle: string;
  googleAccountEyebrow: string;
  googleAccountAbout: string;
  checkingCode: string;
  onWithGoogle: string;

  // --- Nowe hasło ---
  metaNewPassword: string;
  newPasswordEyebrow: string;
  setNewPasswordHeading: string;
  newPasswordAbout: string;
  saveNewPassword: string;
  newPasswordLabel: string;
  linkDeadHeading2: string;
  linkOneHourAbout: string;
  passwordEyebrow: string;
  forgotPasswordHeading: string;
  forgotPasswordAbout: string;
  mailNotSetHere: string;
  sendLinkButton: string;
  sendingWord: string;
  backToSignIn: string;


  // --- Łączenie urządzenia ---
  metaConnectDevice: string;
  appEyebrow: string;
  noCodeHeading: string;
  noCodeAbout: string;
  ordinarySignIn: string;
  mobileAppEyebrow: string;
  connectDeviceHeading: string;
  codeExpiredAbout: string;
  signInDenied: string;
  openTheApp: string;
  orStayInPanel: string;
  deviceFallback: string;
  connecting: string;
  denying: string;
  notMeDeny: string;
  afterApprovalAbout: string;


  // --- Moje konto ---
  adminPanelLink: string;
  profileEyebrow: string;
  roleWord: string;
  roleAdmin: string;
  roleUser: string;
  signInOnSite: string;
  viaPassword: string;
  viaSession: string;
  lastSignIn: string;
  notedNever: string;
  accountSince: string;
  noteList: string;
  spaceEyebrow: string;
  limitValidUntil: string;
  spaceRunningOut: string;
  writingEyebrow: string;
  howIWriteHere: string;
  writingLead: string;
  saveSettings: string;
  autoSaveTitle: string;
  autoSaveAbout: string;
  boldFontTitle: string;
  boldFontAbout: string;
  fontOfNewNote: string;
  textSizeLabel: string;
  zeroMeansDefault: string;
  alignmentLabel: string;
  deviceTokensEyebrow: string;
  tokenSignIn: string;
  tokenSignInAbout: string;
  issueToken: string;
  issuingToken: string;
  deviceName: string;
  deviceNamePlaceholder: string;
  lastUseWord: string;
  saveName: string;
  issuedWord: string;
  neverUsed: string;
  revokeToken: string;
  confirmRevokeToken: string;
  revokeAllTokens: string;
  confirmRevokeAll: string;
  noTokensYet: string;
  loginEyebrow: string;
  accessEyebrow: string;
  saveLogin: string;
  passwordChangeAbout: string;
  passwordSetAbout: string;
  changePasswordButton: string;
  setPasswordButton: string;
  currentPassword: string;
  repeatNewPassword: string;
  signOutEyebrow: string;
  signOutAbout: string;
  signOutThisBrowser: string;
  signOutEverywhere: string;
  signOutEverywhereTitle: string;
  signOutEverywhereAbout: string;


  // --- Panel administratora ---
  metaAdmin: string;
  adminCaption: string;
  adminOverview: string;
  adminAccounts: string;
  adminCodes: string;
  adminApp: string;
  adminLog: string;
  serverState: string;
  statAccounts: string;
  statNotes: string;
  statNotesNote: string;
  statSpace: string;
  statSpaceNote: string;
  statFreeCodes: string;
  statFreeCodesNote: string;
  lastWeekEyebrow: string;
  statNewAccounts: string;
  statNotesToday: string;
  statCrashes: string;
  statFreeSpace: string;
  statFreeSpaceNote: string;
  unknownWord: string;
  worthCheckingEyebrow: string;
  serverNearlyFullTitle: string;
  diskUnderLimitTitle: string;
  mailOffTitle: string;
  noSmtpHint: string;
  googleOffTitle: string;
  googleEnvHint: string;
  noReleaseTitle: string;
  noReleaseHint: string;
  codeOffTitle: string;
  codeOffHint: string;
  issueInviteCode: string;
  manageAccounts: string;
  publishApp: string;


  // --- Panel: konta ---
  accountsLead: string;
  searchAccountPlaceholder: string;
  clearWord: string;
  tagAdministrator: string;
  tagBlocked: string;
  tagNoCodeRunning: string;
  tagAiAllowed: string;
  accountSinceShort: string;
  blockReasonLabel: string;
  quotaSection: string;
  setQuota: string;
  quotaInMb: string;
  forHowManyDays: string;
  quotaHint: string;
  changeLogin: string;
  newLogin: string;
  changeEmail: string;
  newEmail: string;
  sendPasswordLink: string;
  setPasswordForUser: string;
  atLeast8Placeholder: string;
  unblockAccount: string;
  blockAccount: string;
  blockReasonPlaceholder: string;
  blockReasonAria: string;
  adminAccountEyebrow: string;
  adminAccountFromServer: string;
  takeCodeRunning: string;
  allowCodeRunning: string;
  takeAiAccess: string;
  allowAiAccess: string;
  aiSection: string;
  aiDailyLimitLabel: string;
  setAiLimit: string;
  aiLimitHint: string;
  aiNoUsageYet: string;
  recomputeStorage: string;
  deleteAccount: string;

  // --- Panel: kody ---
  newCodeEyebrow: string;
  issueInviteCodeHeading: string;
  codesLead: string;
  issueCode: string;
  issuingCode: string;
  howManyAccounts: string;
  codeNumbersRule: string;
  seatsHint: string;
  quotaMbLabel: string;
  codeQuotaHint: string;
  validDaysHint: string;
  codeAiPerDayLabel: string;
  codeAiPerDayHint: string;
  columnCodeGrants: string;
  noSpaceAtAll: string;
  validForDaysLabel: string;
  mailNotSetCodes: string;
  descriptionForYou: string;
  descriptionPlaceholder: string;
  issuedCodes: string;
  noCodesYet: string;
  columnCode: string;
  columnUse: string;
  columnValidTo: string;
  columnDescription: string;
  copyCode: string;
  tagSpent: string;
  tagExpired: string;
  tagFree: string;
  usedByWord: string;
  defaultWord: string;
  confirmDeleteCode: string;

  // --- Panel: dziennik ---
  logLead: string;
  logEmpty: string;
  columnWhen: string;
  columnWho2: string;
  columnAction: string;
  columnDetails: string;
  deletedAccount: string;

  // --- Panel: awarie aplikacji ---
  adminCrashes: string;
  metaAdminCrashes: string;
  crashesLead: string;
  crashesEmpty: string;
  columnHowMany: string;
  columnDevice: string;
  crashShowReport: string;
  crashNoAccount: string;

  // --- Panel: wydania ---
  metaAdminApp: string;
  newReleaseEyebrow: string;
  publishAppHeading: string;
  publishAppLead: string;
  publishedReleases: string;
  noReleasesYet: string;
  columnVersion: string;
  columnFile: string;
  columnDownloads: string;
  columnPublished: string;
  releaseNumberWord: string;
  tagDownloadable: string;
  publishedByWord: string;
  makeCurrent: string;
  confirmDeleteRelease: string;
  apkFileLabel: string;
  versionLabel: string;
  versionPlaceholder: string;
  versionHint: string;
  releaseNumberLabel: string;
  releaseNumberHint: string;
  readFromFile: string;
  couldNotReadRelease: string;
  whatChangedLabel: string;
  releaseNotesPlaceholder: string;
  replacePreviousHint: string;
  publishRelease: string;
  nginxTooBig: string;
  connectionDropped2: string;
  uploadAborted: string;
  pickApkFile: string;
  sendingFileStage: string;
  savingReleaseStage: string;
  uploadFailed: string;


  // --- Logowanie: powody i pożegnania ---
  metaSignIn: string;
  signInEntrance: string;
  signInLead: string;
  signInWithGoogleButton: string;
  googleInAppHint: string;
  noAccountAsk: string;
  registerOnCode: string;
  signInBlocked: string;
  signInCodeRequired: string;
  signInNotLinked: string;
  signInConfiguration: string;
  signInAccessDenied: string;
  signInOAuthStart: string;
  signInOAuthCallback: string;
  signInOAuthCreate: string;
  signInInterrupted: string;
  signInVerification: string;
  signInDefault: string;
  byeEverywhere: string;
  byePasswordChanged: string;
  byePasswordSet: string;
  siteDescription: string;
  sendStraightTo: string;
  searchAccountLabel: string;
  deleteOlderReleases: string;


  // --- Odpowiedzi API i biblioteki serwera ---
  apiDbBehind: string;
  apiNoDatabase: string;
  apiUnexpected: string;
  apiCrashTooOften: string;
  apiCrashTooBig: string;
  apiCrashUnreadable: string;
  apiVersionTooOften: string;
  apiNotSignedIn: string;
  apiTokenDead: string;
  apiTokenExpired: string;
  apiAccountBlocked: string;
  apiIdentityFailed: string;
  apiMustSignIn: string;
  apiNoteNotYours: string;
  apiFolderNotYours: string;
  apiLinkDead: string;
  apiLinkExpired: string;
  apiShareReadOnly: string;
  apiSharedByName: string;
  apiSharedToSomeoneElse: string;
  apiSignInToOpen: string;
  ownerWord: string;
  guestWord: string;
  unknownDeviceWord: string;
  apiChallengeGone: string;
  apiChallengeExpiredAskApp: string;
  apiChallengeDenied: string;
  apiChallengeOtherAccount: string;
  apiChallengeExpired: string;
  apiChallengeWrongAccount: string;
  apiPreviewBelow: string;
  apiRunningOff: string;
  apiRunFailed: string;
  apiRunnerBroken: string;
  apiInstallDocker: string;
  apiNoDockerRights: string;
  apiNoDocker: string;
  apiAddToDockerGroup: string;
  apiOffInServerSettings: string;
  apiRunnerReady: string;
  apiConflict: string;
  apiNoteWithoutBody: string;
  apiTrashFirst: string;
  apiGiveAttachmentName: string;
  apiNoSuchAttachment: string;
  apiNoSuchAccount: string;
  apiFileGoneFromDisk: string;
  apiNoSuchCode: string;
  apiCodeExpired: string;
  apiCodeUsedUp: string;
  apiBadRequest: string;
  apiGiveDeviceName: string;
  apiSignInDenied: string;
  apiCodeExpiredOrUsed: string;
  apiGiveEmailAndPassword: string;
  apiWrongCredentials: string;
  apiUploadUnreadable: string;
  apiFileKindRefused: string;
  apiFileContentMismatch: string;
  apiFileSaveFailed: string;
  apiGiveAttachmentToDelete: string;
  apiUnknownShape: string;
  apiNoteUnknownShape: string;
  apiFolderUnknownShape: string;
  apiNoteNotOnServer: string;
  apiLoginCodeMissing: string;
  actGiveInviteCode: string;
  apiFileEmpty: string;
  apiNoSuchNoteOnServer: string;
  apiFileOrNameMissing: string;
  apiCodeRunningOffForAccount: string;
  apiCodeRunningOffKeepWriting: string;
  apiGiveLanguageAndCode: string;
  apiNothingToRun: string;
  apiUnknownAddress: string;
  apiAiNoConsent: string;
  apiAiWrongKind: string;
  apiAiNoInstruction: string;
  apiAiTimeout: string;
  apiAiBusy: string;
  apiAiOverloaded: string;
  apiAiBroken: string;
  apiAiNoAnswer: string;
  apiAiHistoryCleared: string;
  aiTitle: string;
  aiHint: string;
  aiAsk: string;
  aiWorking: string;
  aiUndo: string;
  aiUndone: string;
  aiUndoFailed: string;
  aiNoteNotSavedYet: string;
  aiQuestionLabel: string;
  aiHistoryTitle: string;
  aiHistoryEmpty: string;
  aiForgetHistory: string;
  aiNeedsConsent: string;
  aiGoToAccount: string;
  aiConsentSection: string;
  aiConsentWhatHappens: string;
  aiConsentTraining: string;
  aiConsentVoluntary: string;
  aiConsentGiven: string;
  aiConsentAgree: string;
  aiConsentWithdraw: string;
  aiConsentWithdrawn: string;
  /*
    Odmowy KajetAI. Widzi je człowiek w panelu przy notatce, więc mówią
    o tym, co się stało z jego notatką, a nie o kształcie odpowiedzi modelu.
  */
  aiNoQuestionAsked: string;
  aiUnknownTool: string;
  aiTextUnsavable: string;
  aiTextUnchanged: string;
  aiCodeUnsavable: string;
  aiCodeUnchanged: string;
  aiMapUnsavable: string;
  aiCodeNoteUnreadable: string;
  aiMindMapUnreadable: string;
  // Odmowy strażnika mapy myśli.
  aiMapNoOperations: string;
  aiMapNodeUnnamed: string;
  aiMapNewNodeLoose: string;
  aiMapNodeUnderItself: string;
  aiMapNodeUnderOwnBranch: string;
  aiMapAddedNodeLoose: string;
  aiMapNodeWithoutName: string;
  aiMapTwoSameLinks: string;
  aiMapLinkToNowhere: string;
  aiMapSelfLink: string;


  apiServerBusy: string;
  apiTryInSeconds: string;
  apiNotAnApk: string;
  apiUploadFailed: string;
  apiCannotRunLanguage: string;
  apiNotAProgram: string;
  apiGoogleNoEmail: string;
  apiNoInviteForGoogle: string;


  // --- Odpowiedzi akcji panelu ---
  actTokenRevoked: string;
  actNoSuchToken: string;
  actGiveDeviceName: string;
  actNoTokensToRevoke: string;
  actSavedAutosaveOn: string;
  actSavedAutosaveOff: string;
  actPasswordTooShort: string;
  actCheckWhatYouTyped: string;
  actPasswordsDiffer: string;
  actGiveCurrentPassword: string;
  actCurrentPasswordWrong: string;
  actLoginRules: string;
  actLoginTaken: string;
  actRestored: string;
  actDeletedForGood: string;
  actMovedToFolder: string;
  actTakenOutOfFolder: string;
  actGiveFolderName: string;
  actFolderNameTooLong: string;
  actLookChanged: string;
  actMissingId: string;
  actNoteInTrash: string;
  actTrashEmpty: string;
  actNoSuchNote: string;
  actNotYourNote: string;
  actNoSuchFolder: string;
  actUnknownAction: string;
  actNotAnEmail: string;
  actPasswordMinEight: string;
  actPasswordsDifferTwice: string;
  actEmailTaken: string;
  actLoginTakenPickAnother: string;
  actAccountCreated: string;
  actResetLinkSent: string;
  actLinkDeadAskNew: string;
  actLinkExpiredHour: string;
  actNoAccountOnAddress: string;
  actPasswordChangedEverywhere: string;
  actSignInDenied: string;
  actNoFileArrived: string;
  actAdminOnly: string;
  actAdminAccountFromServer: string;
  actCheckNumbers: string;
  actCopyRegistrationLink: string;
  actUnlimitedGiven: string;
  actNoSpaceGiven: string;
  actLoginRulesAdmin: string;
  actBadLogin: string;
  actAccountHasAddress: string;
  actAddressOnAnother: string;
  actConfirmationSent: string;
  actConfirmationFailed: string;


  actOnlyTextNotes: string;
  actRefreshAfterConflict: string;
  actNothingChanged: string;
  actMindMapUnreadable: string;
  actNotAMindMap: string;
  actHandwritingNeedsPage: string;
  actHandwritingUnreadable: string;
  actNotHandwriting: string;
  actLanguageUnsupported: string;
  actPickLanguage: string;
  actNoteDeletedForGood: string;
  actAddedToFavorites: string;
  actRemovedFromFavorites: string;
  actAttachmentDataMissing: string;
  actAttachmentGone: string;
  actOnlyOwnNote: string;
  actShareMailFailed: string;
  actLinkReady: string;
  actShareGone: string;
  actShareRevoked: string;
  actSavedNote: string;
  actNoteGone: string;
  actWhichNote: string;
  actPickFileFirst: string;
  actNotACodeFile: string;


  actCopyConfirmLink: string;
  actResetMailFailed: string;
  actStorageRecomputed: string;
  actVersionExample: string;
  actPickApkFirst: string;
  actUploadLost: string;
  actCopyDownloadLink: string;
  actNoReleaseLeft: string;
  actDeviceWillSignIn: string;
  actNoReleaseForDownload: string;
  actReleaseFileGone: string;
  actWhichAccount: string;
  actWhichCode: string;
  actCodeDeleted: string;
  actInviteMailFailed: string;
  actNoSuchRelease: string;
  daysWord: string;

  // --- Paski edytorów i nagłówek strony ---
  strokeOpacity: string;
  fontLabel: string;
  tableWord: string;
  dividerWord: string;
  clearColourHint: string;
  themeLabel: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;

  // --- Logowanie ---
  signInTitle: string;
  emailAddress: string;
  password: string;
  wrongCredentials: string;
  tooManyAttempts: string;
  forgotPassword: string;

  // --- Stopka i dokumenty ---
  footerTerms: string;
  footerPrivacy: string;
  metaTerms: string;
  metaPrivacy: string;
  acceptTerms: string;
  mustAcceptTerms: string;

  // --- Kontakt ---
  footerContact: string;
  metaContact: string;
  contactEyebrow: string;
  contactHeading: string;
  contactLead: string;
  contactNameLabel: string;
  contactSubjectLabel: string;
  contactMessageLabel: string;
  contactSendButton: string;
  contactSendingWord: string;
  contactSent: string;
  contactFillEverything: string;
  contactTooMany: string;
  contactFailed: string;
  contactNotSet: string;
  contactMailInstead: string;
  contactCaptchaMissing: string;
  contactCaptchaFailed: string;
  contactCaptchaUnavailable: string;

  // --- Skasowanie własnego konta ---
  deleteAccountEyebrow: string;
  deleteAccountLead: string;
  deleteAccountWhatGoes: string;
  sendDeletionCodeButton: string;
  sendingDeletionCode: string;
  deletionCodeSent: string;
  deletionCodeLabel: string;
  deletionCodeHint: string;
  deleteAccountForever: string;
  deletingAccount: string;
  confirmDeleteAccount: string;
  deletionGiveCode: string;
  deletionCodeWrong: string;
  deletionCodeExpired: string;
  deletionTooManyTries: string;
  deletionMailFailed: string;
  byeAccountDeleted: string;
};

const pl: Words = {
  save: "Zapisz",
  cancel: "Anuluj",
  close: "Zamknij",
  back: "Wróć",
  delete: "Usuń",
  rename: "Zmień nazwę",
  create: "Utwórz",
  open: "Otwórz",
  search: "Szukaj",
  settings: "Ustawienia",
  account: "Moje konto",
  signIn: "Zaloguj się",
  signOut: "Wyloguj się",
  untitled: "Bez nazwy",
  language: "Język",

  saved: "Zapisane",
  saving: "Zapisuję…",
  unsavedWillSave: "Zapiszę za chwilę",
  unsavedPressSave: "Niezapisane – kliknij Zapisz (Ctrl+S)",
  autosaveOn: "Autozapis włączony",
  autosaveOff: "Autozapis wyłączony",
  saveFailed: "Nie udało się zapisać",
  saveLost:
    "Zapis nie doszedł do serwera. Treść dalej jest na ekranie – jeśli to się powtórzy, " +
    "skopiuj ją i odśwież stronę.",
  saveOutdated:
    "Ta strona jest starsza niż serwer – zapis stąd już nie przejdzie. Skopiuj treść " +
    "i odśwież stronę.",
  requestLost: "Serwer nie odpowiedział. Odśwież stronę i spróbuj jeszcze raz.",
  requestOutdated: "Ta strona jest starsza niż serwer. Odśwież ją i spróbuj jeszcze raz.",
  willSaveWhenYouType: "Zapisze się samo",

  library: "Biblioteka",
  folders: "Foldery",
  allNotes: "Wszystkie",
  favorites: "Ulubione",
  noFolder: "Bez folderu",
  newFolder: "Nowy folder",
  folderName: "Nazwa folderu",
  trash: "Kosz",
  moveNoteToFolder: "Przenieś notatkę do folderu",

  noteTitle: "Tytuł",
  noteContent: "Treść notatki",
  writeHere: "Pisz tutaj…",
  bold: "Pogrubienie",
  italic: "Kursywa",
  strike: "Przekreślenie",
  underline: "Podkreślenie",
  highlight: "Wyróżnienie",
  textColourOfSelection: "Kolor zaznaczonego fragmentu",
  noColour: "Bez koloru",
  colourWord: "Kolor",
  collapse: "Zwiń",
  linkAddress: "Adres odnośnika",
  insertWord: "Wstaw",

  codeRun: "Uruchom",
  codeRunning: "Uruchamiam…",
  codeLanguage: "Język",
  codeTitle: "Tytuł / nazwa pliku",
  codePreview: "Tak wygląda ta strona",
  codePreviewAbout: "Podgląd odświeża się w trakcie pisania.",
  htmlConsole: "Konsola",
  htmlConsoleAbout:
    "To, co strona wypisze przez console.log, oraz błędy skryptów. Konsola zajmuje " +
    "to samo miejsce, w którym przy innych językach widać wynik uruchomienia.",
  htmlConsoleEmpty: "Strona nic jeszcze nie wypisała.",
  htmlConsoleClear: "Wyczyść",
  htmlConsoleScriptError: "Błąd w skrypcie",
  htmlConsoleUnhandledPromise: "Nieobsłużone odrzucenie Promise: ",
  htmlConsoleLineWord: "wiersz",

  locale: "pl-PL",

  myNotes: "Moje notatki",
  libraryTitle: "Moje notatki – Kajet",
  nothingMatchesFilters: "Nic nie pasuje do filtrów.",
  noFavoritesYet: "Nie masz jeszcze ulubionych notatek.",
  nothingHereYet: "Nic tu jeszcze nie ma.",
  inTrash: "w koszu",
  noLimit: "bez limitu",
  until: "do",
  newText: "Nowa notatka tekstowa",
  mindMap: "Mapa myśli",
  handwritten: "Odręczna",
  newCode: "Nowy plik z kodem",
  app: "Aplikacja",
  admin: "Admin",
  searchPlaceholder: "Tytuł lub tag…",
  folder: "Folder",
  all: "Wszystkie",
  kind: "Rodzaj",
  kindText: "Tekstowe",
  kindCode: "Kod",
  kindHandwritten: "Odręczne",
  kindMindMaps: "Mapy myśli",
  filterButton: "Filtruj",
  filtersLabel: "Filtry",
  emptyPageTitle: "Pusta strona",
  emptyPageHeading: "Dalej już nic nie ma",
  backToStart: "Wróć na początek",
  favoritesEmptyHeading: "Nie masz jeszcze ulubionych notatek",
  favoritesEmptyAbout:
    "Naciśnij gwiazdkę przy dowolnej notatce, a jej skrót pojawi się tutaj. Sama notatka " +
    "zostaje tam, gdzie leżała.",
  emptyEyebrow: "Pusto",
  emptyHeading: "Jeszcze nic tu nie ma",
  emptyAbout:
    "Napisz notatkę tekstową albo plik z kodem na komputerze. Możesz też zsynchronizować " +
    "notatki z aplikacji na telefonie lub tablecie – wystarczy to samo konto.",
  textNote: "Notatka tekstowa",
  codeFile: "Plik z kodem",
  columnNote: "Notatka",
  columnKind: "Rodzaj",
  columnFolder: "Folder",
  columnSize: "Rozmiar",
  columnChanged: "Zmieniona",
  columnActions: "Działania",
  tagFavorite: "ulubiona",
  tagShared: "udostępniona",
  openNote: "Otwórz notatkę",
  starIt: "Oznacz gwiazdką",
  unstarIt: "Usuń gwiazdkę",
  moveToTrash: "Przenieś do kosza",
  confirmTrash: "Przenieść do kosza?",
  bulkBarLabel: "Działania na zaznaczonych notatkach",
  bulkRowLabel: "Zaznacz notatkę",
  bulkSelectAll: "Zaznacz wszystkie",
  bulkClear: "Odznacz",
  bulkMove: "Przenieś",
  bulkPickTarget: "Do folderu",
  bulkNothingPicked: "Nie zaznaczono żadnej notatki.",
  bulkConfirmTrash: "Przenieść zaznaczone notatki do kosza?",
  pagerLabel: "Strony listy notatek",
  earlier: "Wcześniejsze",
  next: "Następne",
  pageWord: "Strona",
  ofWord: "z",

  trashTitle: "Kosz – Kajet",
  trashAbout:
    "Notatki z kosza zostają tu, dopóki ich nie przywrócisz albo nie usuniesz na " +
    "stałe. Aplikacja na telefonie i tablecie usunie je u siebie przy następnej " +
    "synchronizacji.",
  backToList: "Wróć do listy",
  emptyTrashButton: "Opróżnij kosz",
  confirmEmptyTrash: "Usunąć na stałe wszystkie notatki z kosza?",
  trashEmptyHeading: "Kosz jest pusty",
  trashEmptyAbout: "Tu trafią notatki przeniesione do kosza.",
  columnTrashed: "Przeniesiona do kosza",
  restore: "Przywróć",
  forGood: "Na stałe",
  confirmPurge: "Usunąć na stałe? Tej operacji nie można cofnąć.",
  trashPagerLabel: "Strony kosza",
  deleteFolder: "Usuń folder",
  saveLook: "Zapisz wygląd",
  createFolderButton: "Utwórz folder",
  folderColourGroup: "Kolor folderu",
  folderIconGroup: "Ikona folderu",

  newNoteEyebrow: "Nowa notatka",
  newTextNoteTitle: "Notatka tekstowa",
  newTextNoteAbout: "Zapisana notatka pojawi się też na telefonie i tablecie.",
  newCodeNoteTitle: "Plik z kodem",
  newCodeNoteAbout:
    "Plik otworzysz i tutaj, i w aplikacji. Kod uruchomisz jednym przyciskiem.",
  newMindMapTitle: "Mapa myśli",
  newMindMapAbout: "Zapisaną mapę otworzysz na telefonie i tablecie.",
  newHandwritingTitle: "Notatka odręczna",
  newHandwritingAbout:
    "Pisz myszą albo rysikiem. Zapisaną notatkę zobaczysz na telefonie i tablecie.",
  createNoteButton: "Utwórz notatkę",
  createFileButton: "Utwórz plik",
  createMapButton: "Utwórz mapę",
  metaNewText: "Nowa notatka tekstowa – Kajet",
  metaNewCode: "Nowy plik z kodem – Kajet",
  metaNewMindMap: "Nowa mapa myśli – Kajet",
  metaNewHandwriting: "Nowa notatka odręczna – Kajet",
  codeDisabledHere: "Uruchamianie kodu jest tu wyłączone. Zapisywanie działa jak zwykle.",
  codeDisabledForAccount: "Administrator wyłączył uruchamianie kodu na Twoim koncie.",

  metaNoteNotFound: "Nie ma takiej notatki – Kajet",
  metaPageNotFound: "Nie ma takiej strony – Kajet",
  error404: "Błąd 404",
  noteNotFoundHeading: "Nie ma takiej notatki",
  noteNotFoundAbout:
    "Pod tym adresem nie ma notatki. Być może należy do kogoś innego, odnośnik " +
    "wygasł albo notatka leży w koszu.",
  lookInTrash: "Zajrzyj do kosza",
  pageNotFoundHeading: "Nie ma takiej strony",
  pageNotFoundLead:
    "Może to literówka w adresie, może strona się przeniosła, a może pies zjadł tę " +
    "kartkę – jak kiedyś zadanie domowe. Twoim notatkom nic się nie stało: są tam, " +
    "gdzie zawsze.",
  pageNotFoundWrite: "A jeśli ta strona powinna istnieć,",
  pageNotFoundWriteLink: "napisz do nas",
  homePage: "Strona główna",
  sharedLinkNote:
    "Jeśli prowadził tu odnośnik do udostępnionej notatki, poproś o nowy – stare " +
    "przestają działać.",

  errorWord: "Błąd",
  errorHeading: "Coś się popsuło",
  errorLead:
    "Strona zatrzymała się w połowie ruchu. Zwykle wystarczy spróbować jeszcze raz. " +
    "Zapisane notatki są całe – leżą tam, gdzie zawsze.",
  errorTryAgain: "Spróbuj jeszcze raz",
  errorWriteUs: "A jeśli to wraca przy każdym wejściu,",

  noteHandwritten: "Notatka odręczna",
  noteTextKind: "Notatka tekstowa",
  noteCodeKind: "Plik z kodem",
  changedWord: "Zmieniona",
  favoriteWord: "ulubiona",
  editing: "Edycja",
  editingMindMap: "Edycja mapy myśli",
  editingHandwriting: "Edycja odręczna",
  handwritingUnreadable:
    "Nie udało się otworzyć tej notatki. Nie zapisuj jej – inaczej stracisz to, co jest " +
    "w środku.",
  codeUnreadable: "Nie udało się odczytać treści pliku z kodem.",
  largeNoteEyebrow: "Duży plik",
  largeNoteHeading: "Ten plik jest za duży dla edytora w przeglądarce",
  downloadNote: "Pobierz plik",
  sharingEyebrow: "Udostępnianie",
  shareThisNote: "Udostępnij tę notatkę",
  shareAbout:
    "Odnośnik działa dla każdego, kto go dostanie, także bez konta. Udostępnienie na adres " +
    "e-mail otworzy tylko osoba zalogowana tym adresem.",
  shareButton: "Udostępnij",
  sharePreparing: "Przygotowuję…",
  whatTheyMayDo: "Co może zrobić druga osoba",
  readOnly: "Tylko czytać",
  readAndEdit: "Czytać i poprawiać",
  emailOptional: "Adres e-mail (możesz zostawić pusty)",
  orJustTheLink: "albo sam odnośnik",
  mailNotSet:
    "Poczta nie jest skonfigurowana, więc wiadomość nie zostanie wysłana. Odnośnik " +
    "skopiujesz z listy poniżej.",
  validForDays: "Ważne przez (dni)",
  zeroMeansForever: "Zero oznacza bez terminu.",
  allowWithoutAccount: "Pozwól otworzyć bez zakładania konta",
  alreadyShared: "Już udostępnione",
  columnWho: "Komu",
  columnRights: "Prawa",
  columnValidUntil: "Ważne do",
  byNameNeedsSignIn: "imiennie, wymaga zalogowania",
  linkWord: "odnośnik",
  rightEdit: "poprawianie",
  rightRead: "czytanie",
  expiredMark: " (termin minął)",
  noDeadline: "bez terminu",
  openedWord: "otwarte",
  revoke: "Odbierz dostęp",
  confirmRevoke: "Odebrać dostęp? Odnośnik przestanie działać.",
  inTrashWord: "W koszu",
  trashedWord: "Przeniesiona do kosza",
  noteInTrashAbout: "Ta notatka jest w koszu. Przywróć ją, żeby znów edytować, albo usuń na stałe.",

  copyWord: "Kopiuj",
  copiedWord: "Skopiowane",
  copyLink: "Skopiuj odnośnik",
  linkCopied: "Skopiowany",
  justAMoment: "Chwilę…",
  confirmationLabel: "Potwierdzenie",
  areYouSure: "Na pewno?",
  emptyNoteText: "Ta notatka jest pusta.",
  deleteForGood: "Usuń na stałe",
  confirmPurgeNote: "Usunąć notatkę na stałe? Tej operacji nie można cofnąć.",
  confirmTrashNote: "Przenieść notatkę do kosza? Możesz ją później przywrócić.",
  addToFavorites: "Dodaj do ulubionych",
  removeFromFavorites: "Usuń z ulubionych",
  attachmentsEyebrow: "Załączniki",
  filesWithNote: "Pliki przy notatce",
  sendFile: "Wyślij plik",
  sendingFile: "Wysyłam…",
  fileLabel: "Plik",
  nameInNote: "Nazwa w notatce (opcjonalnie)",
  namePlaceholder: "np. zdjecie-1.png",
  columnName: "Nazwa",
  previewWord: "Podgląd",
  openInNewTab: "Otwórz w nowej karcie",
  removeAttachment: "Usuń załącznik",
  mindMapLabel: "Mapa myśli",
  noteUnreadableHere:
    "Nie udało się otworzyć tej notatki na stronie. Spróbuj w aplikacji – tam powinna " +
    "się pokazać.",

  codeFileNamePlaceholder: "np. zadanie1.py",
  codeWord: "Kod",
  savingWord: "Zapisuję…",
  previewEyebrow: "Podgląd",
  htmlPreviewFrame: "Podgląd strony HTML",
  runningEyebrow: "Uruchomienie",
  runOnServer: "Uruchom na serwerze",
  cannotRunHere: "Tego kodu nie uruchomisz na stronie. Zapisywanie działa jak zwykle.",
  codeLineNumbersHidden:
    "Numery wierszy są ukryte w tym dużym pliku, żeby pisanie i przewijanie pozostały płynne.",
  standardInput: "Wejście standardowe (opcjonalnie)",
  stdinPlaceholder: "To, co program ma przeczytać…",
  exitCodeWord: "kod wyjścia",
  interruptedByTimeout: "przerwane (limit czasu)",

  inkColour: "Atrament",
  greyColour: "Szary",
  blueColour: "Niebieski",
  redColour: "Czerwony",
  greenColour: "Zielony",
  brownColour: "Brązowy",
  photoAlt: "zdjęcie",
  textLookToolbar: "Wygląd tekstu",
  heading1: "Nagłówek 1",
  heading2: "Nagłówek 2",
  heading3: "Nagłówek 3",
  bulletListHint: "Lista – Enter zaczyna kolejną pozycję",
  numberedListHint: "Lista numerowana – Enter numeruje dalej",
  taskListHint: "Lista zadań – kliknij pole, aby zaznaczyć zadanie",
  quoteWord: "Cytat",
  codeInText: "Kod w tekście",
  codeBlockWord: "Blok kodu",
  linkWord2: "Odnośnik",
  sendingPhoto: "Wysyłam zdjęcie…",
  insertPhotoInNote: "Wstaw zdjęcie w treść notatki",
  writeSomethingFirst: "Najpierw napisz coś – zdjęcie wstawisz do zapisanej notatki.",
  saveNoteFirst: "Najpierw zapisz notatkę – potem wstawisz zdjęcie.",
  formulaWord: "Wzór",
  wholeNoteFont: "Krój pisma całej notatki",
  wholeNoteSize: "Rozmiar pisma całej notatki",
  wholeNoteColour: "Kolor pisma całej notatki",
  defaultSize: "Domyślna",
  defaultColour: "Domyślny kolor",
  alignLeft: "Do lewej",
  alignCentre: "Do środka",
  alignRight: "Do prawej",
  ownTextColour: "Własny kolor pisma",
  photoInNote: "Zdjęcie w notatce",
  shrinkPhoto: "Zmniejsz zdjęcie",
  growPhoto: "Powiększ zdjęcie",
  removePhotoFromNote: "Usuń zdjęcie z notatki",
  photoPlacement: "Ułożenie wiersza ze zdjęciami",
  photoBeside: "Obok poprzedniego",
  photoOwnLine: "Od nowego wiersza",
  photoChoose: "Wybierz zdjęcie",
  photoUnchoose: "Odznacz zdjęcie",
  photoMove: "Przeciągnij, żeby przesunąć zdjęcie",
  photoLeft: "Przesuń zdjęcie w lewo",
  photoRight: "Przesuń zdjęcie w prawo",
  photoUp: "Przesuń zdjęcie wyżej",
  photoDown: "Przesuń zdjęcie niżej",
  autosaveHint: "Notatka zapisuje się sama, kiedy przestaniesz pisać.",
  autosaveOffHint: "Autozapis jest wyłączony. Zapisz przyciskiem albo skrótem Ctrl+S.",

  penInk: "Atrament",
  penTeal: "Morski",
  penBurgundy: "Bordo",
  penBlue: "Niebieski",
  penHighlighter: "Zakreślacz",
  handwritingToolbar: "Odręczne",
  toolPen: "Pióro",
  toolFineliner: "Cienkopis",
  toolHighlighter: "Zakreślacz",
  toolEraser: "Gumka",
  toolPointer: "Wskaźnik – przesuwa zdjęcia",
  toolShapes: "Kształty – przeciągnij, żeby wstawić",
  undoLastThing: "Cofnij ostatnią zmianę",
  shapeLine: "Linia",
  shapeArrow: "Strzałka",
  shapeRect: "Prostokąt",
  shapeRoundRect: "Prostokąt zaokrąglony",
  shapeEllipse: "Elipsa",
  shapeTriangle: "Trójkąt",
  shapeDiamond: "Romb",
  shapeStar: "Gwiazda",
  shapeFillOn: "Wypełnienie kolorem obrysu",
  shapeFillOff: "Bez wypełnienia",
  shapeSquareLock: "Proporcje 1:1 – koło i kwadrat",
  shapeRemove: "Usuń kształt",
  addOwnColour: "Dodaj własny kolor",
  pickOwnColourNewSlot: "Dobierz własny kolor – dojdzie do palety",
  ownInkColour: "Własny kolor pisma",
  backgroundWord: "Tło",
  bgPlain: "Gładkie",
  bgLined: "W linie",
  bgGrid: "W kratkę",
  bgDots: "W kropki",
  bgStave: "Pięciolinia",
  clearPage: "Wyczyść stronę",
  confirmClearPage:
    "Wyczyścić wszystkie kreski na tej stronie? Pola tekstowe i obrazy zostaną.",
  uploadAndPlace: "Wyślij zdjęcie i umieść je na tej stronie",
  drawSomethingFirst: "Najpierw narysuj coś – zdjęcie wstawisz do zapisanej notatki.",
  uploadingWord: "Wysyłam…",
  photoWord: "Zdjęcie",
  insertAgain: "Wstaw jeszcze raz",
  removeSelectedPhoto: "Usuń zaznaczone zdjęcie ze strony",
  previousPage: "Poprzednia strona",
  nextPage: "Następna strona",
  pageGrowsHint: "strona rośnie, kiedy piszesz przy dolnej krawędzi",
  pageAddsHint: "nowa strona dochodzi, kiedy piszesz przy dolnej krawędzi",
  toolHand: "Przesuwanie kartki (albo trzymaj spację)",
  fingerPans: "Palec przesuwa kartkę - stuknij, żeby palec pisał",
  fingerDraws: "Palec pisze - stuknij, żeby palec przesuwał kartkę",
  fullscreenOn: "Pełny ekran",
  fullscreenOff: "Zamknij pełny ekran",
  zoomActualSize: "Rozmiar rzeczywisty (100%)",
  zoomFitWidth: "Dopasuj do szerokości",
  deskHint:
    "Ctrl + kółko przybliża, kółko przewija, spacja albo środkowy przycisk przesuwa kartkę. Skróty: ?",
  closeWord: "Zamknij",
  toolOptions: "Ustawienia narzędzia",
  photoMenu: "Zdjęcie: wyślij nowe albo wstaw jeszcze raz",
  photoFromDisk: "Wyślij z komputera…",
  pageMenu: "Strona: tło, nowa strona, czyszczenie",
  addPageWord: "Dodaj stronę",
  lassoShortHint: "Obrysuj fragment, żeby go zaznaczyć",
  inkColourGroup: "Barwa",
  colourMenu: "Własna barwa i krycie",
  textShortHint: "Kliknij na kartce, żeby dodać pole",
  styleMenu: "Styl akapitu",
  plainText: "Zwykły tekst",
  insertMenu: "Wstaw: odnośnik, zdjęcie, tabelę, wzór, linię",
  noteLookMenu: "Wygląd całej notatki: krój, rozmiar, barwa",
  noteLookWord: "Notatka",
  alignMenu: "Wyrównanie",
  toolMarker: "Pisak",
  toolPencil: "Ołówek",
  toolDashed: "Przerywana",
  widthWord: "Grubość",
  sizeWord: "Rozmiar",
  eraserPart: "Wyciera",
  eraserPartHint: "Gumka wyciera tylko to, po czym przejedziesz",
  eraserWhole: "Całe kreski",
  eraserWholeHint: "Gumka usuwa całą kreskę (i kształt), której dotkniesz",
  removePage: "Usuń stronę",
  confirmRemovePage: "Usunąć stronę {n} razem z wszystkim, co na niej jest? Da się to cofnąć (Ctrl+Z).",
  addPageHint: "Dołóż pustą stronę na końcu",
  scPens: "Pisak: pióro, cienkopis, ołówek, linia przerywana",
  scEraserMode: "Gumka: przełącz wycieranie kawałka / całych kresek",
  toolLasso: "Lasso – obrysuj, żeby zaznaczyć",
  lassoHint: "Obrysuj fragment. Zaznaczenie przeciągniesz, a stąd wytniesz, skopiujesz, wkleisz albo usuniesz.",
  selectedCount: "Zaznaczono: {n}. Przeciągnij, żeby przesunąć (także na inną stronę).",
  cutWord: "Wytnij",
  pasteWord: "Wklej",
  deleteWord: "Usuń",
  scClipboard: "Kopiuj / wytnij / wklej zaznaczenie",
  scSelectAll: "Zaznacz wszystko na stronie",
  scNudge: "Przesuń zaznaczenie o punkt (z Shiftem o 10)",
  toolText: "Pole tekstowe – kliknij na kartce",
  textHint: "Kliknij na kartce, żeby dodać pole, albo w pole, żeby je poprawić. Pole przeciągniesz, a rogiem rozciągniesz.",
  textBackground: "Tło pola",
  removeTextBox: "Usuń pole tekstowe",
  keyWheel: "kółko",
  keySpace: "Spacja",
  keyMiddleButton: "środkowy przycisk",
  shortcutsWord: "Skróty klawiszowe",
  scTools: "Zakreślacz (marker), gumka, lasso, tekst, kształty, wskaźnik, rączka",
  scSize: "Cieńsza / grubsza kreska",
  scDelete: "Usuń zaznaczony kształt albo zdjęcie",
  scEscape: "Odznacz, a potem wyjdź z pełnego ekranu",
  scZoom: "Przybliż albo oddal wokół kursora (też szczypanie na gładziku)",
  scZoomKeys: "Przybliż / oddal / dopasuj do szerokości",
  scPan: "Trzymaj spację albo środkowy przycisk myszy i przeciągnij kartkę",
  scPages: "Poprzednia / następna strona",
  handwritingCanvas: "Edytor odręczny",

  fontBody: "Tekstowy",
  fontHeading: "Nagłówkowy",
  fontMono: "Maszynowy",
  newNodeText: "Nowy węzeł",
  mindMapToolbar: "Mapa myśli",
  nodeWord: "Węzeł",
  childWord: "Gałąź",
  besideWord: "Obok",
  connectWord: "Połącz",
  connectFinish: "Zakończ łączenie",
  connectHint:
    "Klikaj kolejne węzły, żeby połączyć je z wybranym. Skończysz tym samym " +
    "przyciskiem albo klawiszem Esc.",
  deleteNode: "Usuń węzeł",
  undoWord: "Cofnij",
  redoWord: "Ponów",
  arrangeWord: "Rozmieść",
  zoomOutWord: "Oddal",
  zoomInWord: "Przybliż",
  fitAll: "Dopasuj do okna",
  mapViewControls: "Widok planszy",
  smallerTextWord: "Mniejsze pismo",
  largerTextWord: "Większe pismo",
  ownFrameColour: "Własny kolor ramki węzła",
  ownNodeTextColour: "Własny kolor pisma w węźle",
  expandBranch: "Rozwiń gałąź",
  collapseBranch: "Zwiń gałąź",
  nodeTextLabel: "Tekst węzła",
  mindMapCanvas: "Edytor mapy myśli",
  selectedNode: "Wybrany węzeł",
  editNodeText: "Zmień tekst węzła",
  moreMenu: "Więcej",
  mmKeyDoubleClick: "dwuklik",
  mmKeyDrag: "przeciągnij tło",
  mmScDoubleClick: "W pustym miejscu - nowy węzeł, w węźle - zmiana tekstu",
  mmScEnter: "Zmień tekst wybranego węzła",
  mmScTab: "Dodaj gałąź do wybranego węzła",
  mmScDelete: "Usuń wybrany węzeł albo linię",
  mmScPan: "Przesuń planszę (Shift + kółko - w bok)",
  mmScEscape: "Odznacz, zakończ łączenie, wyjdź z pełnego ekranu",
  nodeFontLabel: "Pismo",
  nodeColourLabel: "Kolor węzła",
  nodeTextColourLabel: "Kolor pisma",
  colourFromTheme: "dobierany do motywu",
  colourOwnWord: "własny",
  themeColourButton: "Z motywu",
  shapeRectangle: "Prostokąt",
  shapeOval: "Owal",
  connectionsLabel: "Połączenia",
  connectionsAbout: "Możesz też kliknąć linię na planszy i rozłączyć ją tam.",
  nodeWithoutName: "węzeł bez nazwy",
  disconnectWord: "Rozłącz",
  keepConnection: "Zostaw połączenie",
  dragToConnect: "Przeciągnij do innego węzła, żeby je połączyć, albo na puste miejsce, żeby dodać nowy",
  dragToResize: "Przeciągnij, żeby zmienić rozmiar węzła",
  releaseToConnect: "Puść, żeby połączyć.",
  releaseOnEmpty: "Puść na pustym miejscu, żeby dołożyć tam nowy węzeł.",
  emptyMap: "Pusta mapa",
  emptyMapAbout:
    "Dodaj pierwszy węzeł przyciskiem „Węzeł” albo kliknij dwa razy w planszę, " +
    "a potem dokładaj gałęzie.",
  nodePlaceholder: "Kliknij dwa razy, aby wpisać",
  inkLabelWord: "Podpis",
  inkLabelTitle: "Podpis rysikiem",
  inkLabelAbout:
    "Napisz hasło myszką, rysikiem albo palcem. Podpis dopasuje się do ramki węzła.",
  inkLabelSheet: "Pole do pisania",
  inkLabelClear: "Wyczyść",
  inkLabelDone: "Gotowe",
  inkLabelRemove: "Usuń podpis",

  homeEyebrow: "Notatnik",
  homeTitleBefore: "Jeden ",
  homeTitleWord: "Kajet",
  homeTitleAfter: " na telefon, tablet i przeglądarkę.",
  homeLead:
    "Pismo odręczne, tekst, mapy myśli i kod w jednym notatniku. Piszesz w aplikacji, " +
    "a w przeglądarce robisz to samo na tym samym koncie.",
  haveInviteCode: "Mam kod zaproszenia",
  downloadForAndroid: "Pobierz na Androida",
  latestRelease: "Najnowsze wydanie aplikacji",
  skipToContent: "Przejdź do treści",
  homeKindsTitle: "Cztery rodzaje notatek",
  homeKindsIntro: "Każdy rodzaj otwierasz w aplikacji i na stronie. Wszystkie leżą w jednej bibliotece.",
  homeKindHandTitle: "Pismo odręczne",
  homeKindHandBody:
    "Pióro, cienkopis, zakreślacz, gumka i kształty. Na tablecie piszesz rysikiem, " +
    "a na stronie poprawisz notatkę myszką albo palcem. Kolory atramentu są te same tu i tam.",
  homeHandPicture:
    "Domek narysowany krzywo atramentem na kartce papieru; szczyt dachu z kominem " +
    "i dym wychodzą poza jej krawędź",
  homeKindTextTitle: "Tekst",
  homeKindTextBody:
    "Nagłówki, listy zadań, cytaty, tabele i zdjęcia w treści. Wszystko z jednego paska " +
    "nad polem pisania.",
  homeTextPicture:
    "Trzy linijki pisma odręcznego zapisane atramentem, z zamaszystym podkreśleniem " +
    "pod ostatnim słowem",
  homeKindMapTitle: "Mapa myśli",
  homeKindMapBody:
    "Węzły łączysz w gałęzie i rozsuwasz po kartce. Tab dodaje gałąź, Delete usuwa węzeł.",
  homeKindCodeTitle: "Kod",
  homeKindCodeBody:
    "Plik z kodem trzymasz w notatce i uruchamiasz go na serwerze. Ponad dziesięć " +
    "języków, od Pythona po SQL.",
  homeCodePicture:
    "Kartka położona krzywo, a na niej konsola Pythona: polecenie print z napisem " +
    "Hello World i to samo Hello World wypisane pod spodem",
  homeWhereTitle: "Gdzie mają leżeć Twoje notatki?",
  homeNoAccountTitle: "Bez konta",
  homeNoAccountBody:
    "Aplikacja działa bez logowania. Notatki zostają na urządzeniu, w folderze, " +
    "który wskażesz, jako zwykłe pliki. Żadna z nich nie trafia na serwer.",
  homeWithAccountTitle: "Z kontem",
  homeWithAccountBody:
    "Notatki trafiają na serwer. Otwierasz je na stronie i w aplikacji, a po zmianie " +
    "telefonu czy tabletu wracają same. Kosz, foldery i ulubione też są wspólne.",
  homeAiTitle: "Asystent KajetAI",
  homeAiBody:
    "Napisz zwykłym zdaniem, co ma się w notatce zmienić. KajetAI skróci wykład, " +
    "uporządkuje listę, dopisze brakujący akapit, poprawi błąd w kodzie albo doda gałąź " +
    "do mapy myśli. Jeśli czegoś nie zrozumie, dopyta zamiast zgadywać. Wynik cofasz " +
    "jednym przyciskiem.",
  homeAiConsent:
    "Asystent nie jest jeszcze dla wszystkich – konto musi mieć do niego dostęp. Trzeba " +
    "się też zgodzić na to, że treść notatki przeczyta model językowy Google. Bez zgody " +
    "KajetAI nie zrobi nic, a do notatek odręcznych nie zagląda w ogóle.",
  homeAiPrivacy: "Zobacz, co dokładnie wysyłamy",
  homeAiPicture:
    "Rysunek: kartka z trzema linijkami pisma, w której jedna linijka jest skreślona, " +
    "a nad nią dopisana nowa; obok trzy iskry",
  homeShareTitle: "Udostępnianie",
  homeShareBody:
    "Notatkę udostępniasz odnośnikiem albo wysyłasz na adres e-mail. Otwarty odnośnik " +
    "każdy przeczyta w przeglądarce, bez konta i bez aplikacji. Odbiorca dostaje podgląd " +
    "tylko do odczytu, a wysyłka na e-mail trafia do osoby z kontem na tym serwerze.",
  homeDownloadTitle: "Aplikacja na Androida",
  homeStepOne: "Pobierz plik na telefon.",
  homeStepTwo: "Zgódź się na instalację spoza sklepu Play. Telefon sam o to zapyta.",
  homeStepThree: "Otwórz pobrany plik i gotowe.",
  homeDownloadFacts:
    "Działa od Androida 8.0 wzwyż. Na stronie pobierania znajdziesz opis zmian " +
    "i starsze wydania.",
  homeDownloadPage: "Otwórz stronę pobierania",
  homeDownloadFile: "Pobierz plik",
  homeInviteTitle: "Konto na zaproszenie",
  homeInviteBody:
    "Konto zakładasz wyłącznie na kod zaproszenia. Kod dostaniesz od osoby prowadzącej " +
    "serwer.",

  metaSharedNote: "Udostępniona notatka – Kajet",
  linkEyebrow: "Odnośnik",
  cannotShowNote: "Nie możemy pokazać tej notatki",
  sharedNoteCaption: "udostępniona notatka",
  mayChangeIt: "masz prawo do zmian",
  readOnlyMark: "tylko do czytania",
  openAsOwner: "Otwórz jako właściciel",
  printNote: "Drukuj",
  printClose: "Zamknij",
  printTooLarge: "Ta notatka jest za duża, żeby ją wydrukować ze strony. Pobierz plik i wydrukuj go u siebie.",
  codeRunOwnerOnly:
    "Kod uruchamia tylko osoba, do której należy notatka. Zapisywanie działa jak zwykle.",
  thisIsAKajetNote: "To jest notatka z Kajetu.",
  liveNow: "Połączono",
  liveNowHint: "Zmiany innych osób pokazują się tu od razu, bez odświeżania.",
  liveConnecting: "Łączę…",
  liveOffline: "Bez połączenia – zmiany innych dojdą, gdy wróci sieć",
  liveAlsoHere: "Teraz w notatce:",
  liveChangeFrom: "Zmiana od:",
  liveGone: "Tej notatki już tu nie ma albo odebrano Ci do niej dostęp. To, co widzisz, nie zapisze się.",
  liveAppMark: "aplikacja",
  sharedFolderCaption: "udostępniony folder",
  sharedFolderEmpty: "W tym folderze nic jeszcze nie ma.",
  sharedByWord: "Udostępnia:",
  openInApp: "Otwórz w aplikacji Kajet",
  addedToLibrary: "Udostępnienie trafiło do Twojej biblioteki – znajdziesz je też w aplikacji Kajet.",
  backToSharedFolder: "Wróć do folderu",
  sharedWithMe: "Udostępnione mi",
  sharedWithMeAbout: "Notatki i foldery udostępnione Ci imiennie. Pojawiają się tu po otwarciu odnośnika z zaproszenia.",
  sharedMark: "udostępnione",
  removeFromShared: "Usuń z moich udostępnionych",
  removedFromShared:
    "Usunięte z Twojej listy. Odnośnik nadal działa – otwórz go ponownie, żeby " +
    "wróciło.",
  shareThisFolder: "Udostępnij folder",
  shareFolderAbout: "Odbiorca zobaczy folder z podfolderami i wszystkim, co w nim jest – także notatki dodane później. Z prawem do zmian może też dodawać i usuwać notatki (usunięte trafiają do Twojego kosza).",
  folderSharingHeading: "Udostępnianie folderu",
  newTextNoteHere: "Nowa notatka tekstowa",
  acceptedMark: "przyjęte",
  seeWhatItIs: "Zobacz, o co chodzi",

  metaConfirm: "Potwierdzenie adresu – Kajet",
  emailAddressEyebrow: "Adres e-mail",
  goToSignIn: "Przejdź do logowania",
  backToRegister: "Wróć do rejestracji",
  noLinkHeading: "Brak odnośnika",
  noLinkBody:
    "Ten adres jest niepełny. Otwórz cały odnośnik prosto z wiadomości e-mail.",
  linkDeadHeading: "Odnośnik już nie działa",
  linkDeadBody:
    "Ten odnośnik został już użyty albo jest nieprawidłowy. Jeśli konto działa, po prostu " +
    "się zaloguj.",
  linkExpiredHeading: "Odnośnik wygasł",
  linkExpiredBody:
    "Odnośnik był ważny przez dobę. Zaloguj się i poproś o nowe potwierdzenie w " +
    "ustawieniach konta.",
  addressConfirmed: "Adres potwierdzony",

  metaDownload: "Kajet na Androida – do pobrania",
  toDownload: "Do pobrania",
  downloadLead:
    "Notatnik na telefon i tablet: pismo odręczne, tekst, mapy myśli i kod. Po zalogowaniu " +
    "tym samym kontem notatki są te same tutaj i w aplikacji.",
  downloadWord: "Pobierz",
  publishedWord: "opublikowane",
  whatChanged: "Co się zmieniło",
  noAppYet: "Aplikacji jeszcze tu nie ma",
  noAppYetBody:
    "Administrator tego serwera nie udostępnił jeszcze żadnej wersji. Sama strona działa " +
    "normalnie – notatki otworzysz w przeglądarce.",
  howToInstall: "Jak to zainstalować",
  howToInstallBody:
    "Plik nie pochodzi ze sklepu Google Play, więc telefon poprosi o zgodę. Po " +
    "pobraniu otwórz plik i pozwól przeglądarce instalować aplikacje z tego źródła " +
    "– Android nazywa to „instalowaniem nieznanych aplikacji”. Kolejne wersje " +
    "wystarczy pobrać stąd i otworzyć, a notatki zostaną na miejscu.",
  olderVersions: "Starsze wersje",

  metaRegister: "Załóż konto – Kajet",
  newAccountEyebrow: "Nowe konto",
  createAccountHeading: "Załóż konto w Kajecie",
  registerLead:
    "Konto zakłada się na kod od administratora. Jeśli go nie masz, poproś o niego osobę, " +
    "która prowadzi ten serwer. Bez konta też możesz pisać w aplikacji – notatki zostają " +
    "wtedy tylko na urządzeniu.",
  haveAccountAlready: "Masz już konto?",
  inviteCode: "Kod zaproszenia",
  inviteCodePlaceholder: "np. KAJET-7QX2-9MB4",
  codeCameFromLink: "Kod wpisał się sam z odnośnika.",
  loginOptional: "Login (możesz zostawić pusty)",
  loginPlaceholder: "utworzymy go z adresu e-mail",
  loginIsVisible: "Login widzą osoby, którym udostępnisz notatkę.",
  atLeastEightChars: "Co najmniej osiem znaków.",
  repeatPassword: "Powtórz hasło",
  creatingAccount: "Zakładam konto…",
  createAccountButton: "Załóż konto",
  preferGoogle: "Wolę konto Google",
  googleAccountEyebrow: "Konto Google",
  googleAccountAbout:
    "Wpisz kod zaproszenia. Sprawdzimy go i przeniesiemy Cię do Google. Konto " +
    "zostanie utworzone dla adresu, którym zalogujesz się w Google – nie musisz go " +
    "tutaj wpisywać.",
  checkingCode: "Sprawdzam kod…",
  onWithGoogle: "Dalej przez Google",

  metaNewPassword: "Nowe hasło – Kajet",
  newPasswordEyebrow: "Nowe hasło",
  setNewPasswordHeading: "Ustaw nowe hasło",
  newPasswordAbout:
    "Po zmianie wylogujemy wszystkie urządzenia, więc zaloguj się na nowo także " +
    "w aplikacji na telefonie i tablecie.",
  saveNewPassword: "Zapisz nowe hasło",
  newPasswordLabel: "Nowe hasło",
  linkDeadHeading2: "Ten odnośnik już nie działa",
  linkOneHourAbout:
    "Odnośnik jest ważny przez godzinę i działa jeden raz. Poproś o nowy za pomocą " +
    "formularza poniżej.",
  passwordEyebrow: "Hasło",
  forgotPasswordHeading: "Nie pamiętam hasła",
  forgotPasswordAbout:
    "Podaj adres e-mail powiązany z kontem. Wyślemy odnośnik do ustawienia nowego " +
    "hasła.",
  mailNotSetHere:
    "Poczta na tym serwerze nie jest skonfigurowana, więc wiadomość nie zostanie " +
    "wysłana. Poproś administratora o pomoc.",
  sendLinkButton: "Wyślij odnośnik",
  sendingWord: "Wysyłam…",
  backToSignIn: "Wróć do logowania",

  metaConnectDevice: "Połącz urządzenie – Kajet",
  appEyebrow: "Aplikacja",
  noCodeHeading: "Brak kodu",
  noCodeAbout:
    "Otwórz tę stronę z aplikacji Kajet przyciskiem „Zaloguj przez Google”. Bez kodu " +
    "z aplikacji nie da się połączyć urządzenia.",
  ordinarySignIn: "Zwykłe logowanie do panelu",
  mobileAppEyebrow: "Aplikacja mobilna",
  connectDeviceHeading: "Połącz urządzenie",
  codeExpiredAbout:
    "Ten kod logowania wygasł albo został już użyty. Wróć do aplikacji i uruchom " +
    "logowanie jeszcze raz.",
  signInDenied: "To logowanie zostało wcześniej odrzucone.",
  openTheApp: "Otwórz aplikację",
  orStayInPanel: "Albo zostań w panelu",
  deviceFallback: "Urządzenie",
  connecting: "Łączę…",
  denying: "Odrzucam…",
  notMeDeny: "To nie ja – odrzuć",
  afterApprovalAbout:
    "Po zatwierdzeniu aplikacja zaloguje się sama, w ciągu kilku sekund. Możesz też " +
    "wrócić do niej przyciskiem „Otwórz aplikację”, gdy się pojawi.",

  adminPanelLink: "Panel administratora",
  profileEyebrow: "Profil",
  roleWord: "Rola",
  roleAdmin: "Administrator",
  roleUser: "Użytkownik",
  signInOnSite: "Logowanie na stronie",
  viaPassword: "hasło",
  viaSession: "sesja (bez hasła)",
  lastSignIn: "Ostatnie logowanie",
  notedNever: "jeszcze nie odnotowane",
  accountSince: "Konto od",
  noteList: "Spis notatek",
  spaceEyebrow: "Miejsce",
  limitValidUntil: "limit obowiązuje do",
  spaceRunningOut:
    "Miejsce się kończy. Opróżnij kosz albo poproś administratora o większy limit.",
  writingEyebrow: "Pisanie",
  howIWriteHere: "Pisanie na stronie",
  writingLead:
    "Te ustawienia zapisują się przy koncie, więc obowiązują w każdej przeglądarce. Krój, " +
    "rozmiar i wyrównanie dotyczą nowych notatek. Wygląd otwartej notatki zmienisz " +
    "paskiem nad tekstem.",
  saveSettings: "Zapisz ustawienia",
  autoSaveTitle: "Autozapis",
  autoSaveAbout:
    "Włączony: notatka zapisuje się sama, kiedy przestaniesz pisać. Wyłączony: zapisujesz " +
    "ją przyciskiem „Zapisz” albo skrótem Ctrl+S.",
  boldFontTitle: "Grubsze pismo",
  boldFontAbout:
    "Grubsze pismo w polu do pisania – łatwiej je czytać. Sama notatka zostaje bez zmian.",
  fontOfNewNote: "Krój nowej notatki",
  textSizeLabel: "Rozmiar pisma",
  zeroMeansDefault: "Zero oznacza rozmiar domyślny",
  alignmentLabel: "Wyrównanie",
  deviceTokensEyebrow: "Tokeny urządzeń",
  tokenSignIn: "Logowanie przez token",
  tokenSignInAbout:
    "W aplikacji zwykle wystarczy adres e-mail i hasło. Token przydaje się wtedy, gdy " +
    "konto powstało przez Google i nie ma jeszcze hasła – albo gdy wolisz nie wpisywać " +
    "hasła na cudzym urządzeniu.",
  issueToken: "Wydaj token",
  issuingToken: "Wydaję…",
  deviceName: "Nazwa urządzenia",
  deviceNamePlaceholder: "np. telefon, tablet, laptop",
  lastUseWord: "ostatnio użyty",
  saveName: "Zapisz nazwę",
  issuedWord: "wydany",
  neverUsed: "jeszcze nie użyty",
  revokeToken: "Unieważnij",
  confirmRevokeToken:
    "Unieważnić ten token? Aplikacja na tym urządzeniu poprosi o ponowne zalogowanie.",
  revokeAllTokens: "Unieważnij wszystkie tokeny",
  confirmRevokeAll:
    "Unieważnić wszystkie tokeny? Każde urządzenie będzie musiało zalogować się od nowa.",
  noTokensYet:
    "Nie ma jeszcze żadnego tokenu. Wydaj jeden, jeśli logujesz się w aplikacji bez hasła.",
  loginEyebrow: "Login",
  accessEyebrow: "Dostęp",
  saveLogin: "Zapisz login",
  passwordChangeAbout:
    "Zmiana hasła wylogowuje konto wszędzie: z tej przeglądarki, z pozostałych przeglądarek " +
    "i ze wszystkich urządzeń z aplikacją. Zaraz po zmianie zalogujesz się nowym hasłem.",
  passwordSetAbout:
    "To konto nie ma jeszcze hasła (konto założone przez Google). Ustaw hasło, " +
    "jeśli chcesz logować się w aplikacji mobilnej adresem i hasłem zamiast " +
    "tokenem. Ustawienie hasła wylogowuje konto wszędzie.",
  changePasswordButton: "Zmień hasło",
  setPasswordButton: "Ustaw hasło",
  currentPassword: "Dotychczasowe hasło",
  repeatNewPassword: "Powtórz nowe hasło",
  signOutEyebrow: "Wylogowanie",
  signOutAbout:
    "Zwykłe wylogowanie dotyczy tylko tej przeglądarki – pozostałe przeglądarki i " +
    "aplikacje na urządzeniach nadal są zalogowane.",
  signOutThisBrowser: "Wyloguj się z tej przeglądarki",
  signOutEverywhere: "Wyloguj wszędzie",
  signOutEverywhereTitle: "Wylogowuje ze wszystkich urządzeń naraz",
  signOutEverywhereAbout:
    "„Wyloguj wszędzie” wylogowuje ze wszystkich przeglądarek i unieważnia " +
    "wszystkie tokeny aplikacji – dokładnie to samo dzieje się przy zmianie hasła. " +
    "Notatki zapisane na urządzeniach zostają na miejscu.",

  metaAdmin: "Panel administratora – Kajet",
  adminCaption: "panel administratora",
  adminOverview: "Przegląd",
  adminAccounts: "Konta",
  adminCodes: "Kody zaproszeń",
  adminApp: "Aplikacja",
  adminLog: "Dziennik",
  serverState: "Stan serwera",
  statAccounts: "Konta",
  statNotes: "Notatki",
  statNotesNote: "poza koszem",
  statSpace: "Zajęte miejsce",
  statSpaceNote: "razem na wszystkich kontach",
  statFreeCodes: "Niewykorzystane kody",
  statFreeCodesNote: "jeszcze ważne",
  lastWeekEyebrow: "Ostatni tydzień",
  statNewAccounts: "Nowe konta",
  statNotesToday: "Notatki dziś",
  statCrashes: "Awarie aplikacji",
  statFreeSpace: "Wolne miejsce",
  statFreeSpaceNote: "na dysku serwera",
  unknownWord: "nie wiadomo",
  worthCheckingEyebrow: "Do sprawdzenia",
  serverNearlyFullTitle: "Serwer jest prawie pełny",
  diskUnderLimitTitle: "Na dysku jest mniej miejsca niż w granicy serwera",
  mailOffTitle: "Poczta wychodząca nie jest skonfigurowana",
  noSmtpHint:
    "Bez SMTP nie wysyłamy zaproszeń, potwierdzeń ani powiadomień o udostępnieniu. " +
    "Odnośniki nadal da się kopiować ze strony.",
  googleOffTitle: "Logowanie przez Google jest wyłączone",
  googleEnvHint: "Uzupełnij AUTH_GOOGLE_ID i AUTH_GOOGLE_SECRET w pliku .env.",
  noReleaseTitle: "Aplikacja nie została opublikowana",
  noReleaseHint:
    "Dopóki nic tu nie ma, strona /download informuje odwiedzających, że aplikacji " +
    "nie ma jeszcze do pobrania. Opublikujesz ją w zakładce „Aplikacja”.",
  codeOffTitle: "Uruchamianie kodu nie działa",
  codeOffHint:
    "Dopóki to nie działa, aplikacja informuje użytkowników, że uruchamianie jest " +
    "niedostępne. Kod nadal da się pisać i zapisywać.",
  issueInviteCode: "Wydaj kod zaproszenia",
  manageAccounts: "Zarządzaj kontami",
  publishApp: "Opublikuj aplikację",

  accountsLead:
    "Limit zero oznacza miejsce bez ograniczeń. Limit podany na określoną liczbę dni wraca " +
    "po terminie do poprzedniej wartości.",
  searchAccountPlaceholder: "Login lub e-mail…",
  clearWord: "Wyczyść",
  tagAdministrator: "administrator",
  tagBlocked: "zablokowane",
  tagNoCodeRunning: "bez uruchamiania kodu",
  tagAiAllowed: "KajetAI",
  accountSinceShort: "konto z",
  blockReasonLabel: "Powód blokady",
  quotaSection: "Limit miejsca",
  setQuota: "Ustaw limit",
  quotaInMb: "Limit w MB",
  forHowManyDays: "Na ile dni",
  quotaHint:
    "Tak samo jak przy kodzie zaproszenia: 0 to „nic”, −1 to „bez ograniczeń”. " +
    "Czyli 0 MB to konto bez miejsca, −1 MB to miejsce bez limitu, a −1 dni to limit " +
    "na stałe.",
  changeLogin: "Zmień login",
  newLogin: "Nowy login",
  changeEmail: "Zmień e-mail",
  newEmail: "Nowy adres e-mail",
  sendPasswordLink: "Wyślij odnośnik do zmiany hasła",
  setPasswordForUser: "Ustaw hasło",
  atLeast8Placeholder: "Co najmniej 8 znaków",
  unblockAccount: "Odblokuj konto",
  blockAccount: "Zablokuj konto",
  blockReasonPlaceholder: "Powód (opcjonalnie)",
  blockReasonAria: "Powód blokady",
  adminAccountEyebrow: "Konto administratora",
  adminAccountFromServer:
    "Tego konta panel nie zmienia. Uprawnienia, hasło i adres administratora ustawia się tylko na serwerze.",
  takeCodeRunning: "Wyłącz uruchamianie kodu",
  allowCodeRunning: "Zezwól na uruchamianie kodu",
  takeAiAccess: "Odbierz dostęp do KajetAI",
  allowAiAccess: "Przyznaj dostęp do KajetAI",
  aiSection: "KajetAI",
  aiDailyLimitLabel: "Zapytań na dobę",
  setAiLimit: "Ustaw limit",
  aiLimitHint: "Zero oznacza limit domyślny.",
  aiNoUsageYet: "To konto jeszcze o nic nie prosiło.",
  recomputeStorage: "Przelicz zajęte miejsce",
  deleteAccount: "Usuń konto",

  newCodeEyebrow: "Nowy kod",
  issueInviteCodeHeading: "Wydaj kod zaproszenia",
  codesLead:
    "Kod na jedno miejsce to zwykłe zaproszenie dla jednej osoby. Większa liczba miejsc " +
    "przydaje się, gdy zapraszasz całą klasę jednym kodem.",
  issueCode: "Wydaj kod",
  issuingCode: "Wydaję…",
  howManyAccounts: "Na ile kont",
  codeNumbersRule:
    "W każdym polu niżej te dwie liczby znaczą to samo: 0 to „nic”, a −1 to „bez " +
    "ograniczeń”. Wszystko inne to zwykła liczba.",
  seatsHint: "−1: dowolnie wiele razy",
  quotaMbLabel: "Limit miejsca w MB",
  codeQuotaHint: "0: bez miejsca · −1: bez limitu",
  validDaysHint: "−1: bez terminu",
  codeAiPerDayLabel: "KajetAI: zapytań na dobę",
  codeAiPerDayHint: "0: bez asystenta. Liczbę zmienisz potem w spisie kont.",
  columnCodeGrants: "Co nadaje",
  noSpaceAtAll:
    "To konto nie ma jeszcze nadanego miejsca, więc nic się na serwerze nie zapisze. " +
    "Poproś o nie osobę prowadzącą serwer.",
  validForDaysLabel: "Ważny przez (dni)",
  mailNotSetCodes:
    "Poczta nie jest skonfigurowana, więc wiadomość nie zostanie wysłana. Odnośnik " +
    "skopiujesz z listy poniżej.",
  descriptionForYou: "Opis (dla Ciebie)",
  descriptionPlaceholder: "np. klasa 2B, wrzesień",
  issuedCodes: "Wydane kody",
  noCodesYet: "Nie ma jeszcze żadnego kodu. Wydaj pierwszy za pomocą formularza powyżej.",
  columnCode: "Kod",
  columnUse: "Wykorzystanie",
  columnValidTo: "Ważny do",
  columnDescription: "Opis",
  copyCode: "Skopiuj kod",
  tagSpent: "wykorzystany",
  tagExpired: "przeterminowany",
  tagFree: "niewykorzystany",
  usedByWord: "wykorzystany przez",
  defaultWord: "domyślny",
  confirmDeleteCode:
    "Usunąć ten kod? Osoby, które jeszcze go nie wykorzystały, nie założą już " +
    "konta.",

  logLead: "Ostatnie dwieście czynności administratorów.",
  logEmpty: "Dziennik jest pusty. Wpisy pojawią się po pierwszej czynności w panelu.",
  columnWhen: "Kiedy",
  columnWho2: "Kto",
  columnAction: "Czynność",
  columnDetails: "Szczegóły",
  deletedAccount: "konto usunięte",

  adminCrashes: "Awarie",
  metaAdminCrashes: "Awarie aplikacji – Kajet",
  crashesLead:
    "Raporty z aplikacji na Androida. Ta sama awaria zgłoszona wiele razy jest w " +
    "jednym wierszu.",
  crashesEmpty: "Nie przyszedł jeszcze żaden raport o awarii.",
  columnHowMany: "Ile razy",
  columnDevice: "Urządzenie",
  crashShowReport: "Pokaż cały raport",
  crashNoAccount: "bez konta",

  metaAdminApp: "Aplikacja na Androida – Kajet",
  newReleaseEyebrow: "Nowe wydanie",
  publishAppHeading: "Opublikuj aplikację do pobrania",
  publishAppLead:
    "Wgrany plik trafia na stronę pobierania, skąd pobierze go każdy, kto chce mieć Kajet " +
    "na telefonie. Aplikacja sprawdza numer wydania na serwerze i sama informuje " +
    "o dostępnej aktualizacji.",
  publishedReleases: "Opublikowane wydania",
  noReleasesYet:
    "Nie ma jeszcze żadnego wydania. Strona pobierania informuje odwiedzających, że " +
    "aplikacji nie ma jeszcze do pobrania.",
  columnVersion: "Wersja",
  columnFile: "Plik",
  columnDownloads: "Pobrania",
  columnPublished: "Opublikowano",
  releaseNumberWord: "numer wydania",
  tagDownloadable: "do pobrania",
  publishedByWord: "opublikowane przez",
  makeCurrent: "Opublikuj",
  confirmDeleteRelease: "Usunąć to wydanie? Plik zniknie z dysku serwera.",
  apkFileLabel: "Plik aplikacji (APK)",
  versionLabel: "Wersja",
  versionPlaceholder: "np. 1.4.2",
  versionHint: "Numer widoczny dla użytkownika – to samo, co versionName w aplikacji.",
  releaseNumberLabel: "Numer wydania",
  releaseNumberHint:
    "Numer odczytany z pliku. Po nim aplikacja poznaje, że jest starsza, więc nie da się " +
    "go tu podmienić.",
  readFromFile: "odczytane z pliku",
  couldNotReadRelease:
    "Nie udało się odczytać wersji z tego pliku. Wpisz numer wydania i wersję ręcznie, " +
    "dokładnie takie same jak w aplikacji – inaczej nikt nie dostanie powiadomienia " +
    "o aktualizacji.",
  whatChangedLabel: "Co się zmieniło",
  releaseNotesPlaceholder: "Możesz zostawić puste. Ten opis widzą pobierający.",
  replacePreviousHint:
    "Zostaje wtedy tylko to jedno wydanie. Odznacz, jeśli chcesz móc wrócić do poprzedniego.",
  publishRelease: "Opublikuj wydanie",
  nginxTooBig:
    "Nginx odrzucił plik jako za duży. Podnieś client_max_body_size w jego ustawieniach.",
  connectionDropped2: "Połączenie urwało się w trakcie wysyłania.",
  uploadAborted: "Wysyłanie przerwane.",
  pickApkFile: "Wskaż plik APK z aplikacją.",
  sendingFileStage: "Wysyłam plik…",
  savingReleaseStage: "Zapisuję wydanie…",
  uploadFailed: "Nie udało się wysłać.",

  metaSignIn: "Zaloguj się – Kajet",
  signInEntrance: "Logowanie",
  signInLead:
    "Po zalogowaniu zobaczysz swoje notatki – tutaj je przeczytasz i poprawisz.",
  signInWithGoogleButton: "Zaloguj się przez Google",
  googleInAppHint:
    "W aplikacji zalogujesz się przez Google, hasłem albo tokenem ze strony konta.",
  noAccountAsk: "Nie masz konta?",
  registerOnCode: "Załóż je na kod zaproszenia",
  signInBlocked: "To konto zostało zablokowane. Napisz do administratora.",
  signInCodeRequired:
    "Na ten adres nie ma jeszcze konta. Nowe konto Google zakłada się na stronie " +
    "rejestracji: wpisz tam kod od administratora, a przejdziemy do Google od razu po " +
    "jego sprawdzeniu.",
  signInNotLinked:
    "Ten adres jest już używany przy logowaniu hasłem. Zaloguj się hasłem, a potem " +
    "możesz powiązać konto Google.",
  signInConfiguration:
    "Logowanie przez Google nie działa na tym serwerze. Zaloguj się hasłem albo napisz " +
    "do administratora.",
  signInAccessDenied: "Google nie zezwoliło na logowanie albo to konto nie ma dostępu.",
  signInOAuthStart: "Nie udało się rozpocząć logowania przez Google. Spróbuj jeszcze raz.",
  signInOAuthCallback:
    "Google nie dokończyło logowania. Spróbuj jeszcze raz. Jeśli błąd wraca, napisz do " +
    "administratora – to ustawienie po stronie serwera.",
  signInOAuthCreate:
    "Nie udało się założyć konta przez Google. Spróbuj jeszcze raz albo załóż konto hasłem " +
    "na kodzie zaproszenia.",
  signInInterrupted: "Logowanie zostało przerwane. Spróbuj jeszcze raz.",
  signInVerification: "Odnośnik do logowania wygasł albo został już użyty.",
  signInDefault: "Nie udało się zalogować. Spróbuj jeszcze raz.",
  byeEverywhere:
    "Wylogowano ze wszystkich urządzeń. Aplikacje na telefonie i tablecie poproszą " +
    "o ponowne zalogowanie. Notatki zapisane na urządzeniach zostały na miejscu.",
  byePasswordChanged:
    "Hasło zmienione. Dla bezpieczeństwa konto zostało wylogowane wszędzie – zaloguj się " +
    "nowym hasłem.",
  byePasswordSet:
    "Hasło ustawione. Zaloguj się nim teraz; tego samego hasła użyjesz w aplikacji na telefonie.",
  siteDescription:
    "Notatnik na telefon, tablet i przeglądarkę. Pismo odręczne, tekst, mapy myśli " +
    "i kod – w jednym miejscu.",
  sendStraightTo: "Wyślij od razu na adres",
  searchAccountLabel: "Szukaj konta",
  deleteOlderReleases: "Usuń starsze wydania – z bazy i z dysku",

  apiDbBehind:
    "Serwer jest w trakcie aktualizacji i na razie nie przyjmuje notatek. Twoje notatki " +
    "na urządzeniu są bezpieczne. Jeśli to potrwa, napisz do administratora.",
  apiNoDatabase: "Serwer nie ma połączenia ze swoją bazą danych. Spróbuj za chwilę.",
  apiUnexpected: "Nieoczekiwany błąd serwera.",
  apiCrashTooOften: "Za dużo raportów o awariach naraz. Spróbuj za kilka minut.",
  apiCrashTooBig: "Raport o awarii jest za duży.",
  apiCrashUnreadable: "Nie da się odczytać raportu o awarii.",
  apiVersionTooOften: "Za dużo pytań o aktualizację naraz. Spróbuj za kilka minut.",
  apiNotSignedIn: "Nie jesteś zalogowany. Zaloguj się w ustawieniach aplikacji.",
  apiTokenDead: "Ten token już nie działa. Zaloguj się jeszcze raz.",
  apiTokenExpired: "Token wygasł. Zaloguj się jeszcze raz.",
  apiAccountBlocked: "To konto zostało zablokowane. Napisz do administratora.",
  apiIdentityFailed: "Nie udało się potwierdzić tożsamości.",
  apiMustSignIn: "Musisz się zalogować.",
  apiNoteNotYours: "Ta notatka należy do kogoś innego.",
  apiFolderNotYours: "Ten folder należy do kogoś innego.",
  apiLinkDead: "Ten odnośnik już nie działa albo notatka została usunięta.",
  apiLinkExpired: "Ten odnośnik wygasł. Poproś o nowy.",
  apiShareReadOnly: "Ten odnośnik pozwala tylko czytać, więc zmiany nie zostały zapisane.",
  apiSharedByName:
    "Ta notatka jest udostępniona imiennie. Zaloguj się adresem, na który przyszła wiadomość.",
  apiSharedToSomeoneElse:
    "Ta notatka jest udostępniona komuś innemu. Zaloguj się właściwym adresem.",
  apiSignInToOpen: "Żeby otworzyć tę notatkę, musisz się zalogować.",
  ownerWord: "Właściciel",
  guestWord: "Gość",
  unknownDeviceWord: "Nieznane urządzenie",
  apiChallengeGone: "Ten kod logowania nie istnieje albo już wygasł.",
  apiChallengeExpiredAskApp: "Ten kod logowania wygasł. Poproś aplikację o nowy.",
  apiChallengeDenied: "To logowanie zostało odrzucone.",
  apiChallengeOtherAccount: "Ten kod został już zatwierdzony na innym koncie.",
  apiChallengeExpired: "Ten kod logowania wygasł.",
  apiChallengeWrongAccount: "Ten kod należy do innego konta.",
  apiPreviewBelow: "Podgląd znajdziesz pod polem z kodem.",
  apiRunningOff: "Uruchamianie kodu jest na tym serwerze wyłączone.",
  apiRunFailed: "Nie udało się uruchomić programu.",
  apiRunnerBroken: "Uruchamianie kodu na tym serwerze nie działa. Szczegóły są w dzienniku serwera.",
  apiInstallDocker: "Zainstaluj Dockera albo wyłącz uruchamianie w ustawieniach serwera.",
  apiNoDockerRights: "Konto, na którym działa Kajet, nie ma uprawnień do Dockera. ",
  apiNoDocker:
    "Na tym serwerze nie ma Dockera, a bez niego nie uruchamiamy kodu innych " +
    "użytkowników. ",
  apiAddToDockerGroup: "Dodaj to konto do grupy docker i uruchom serwer ponownie.",
  apiOffInServerSettings: "Wyłączone w ustawieniach serwera.",
  apiRunnerReady: "Gotowe do uruchamiania kodu.",
  apiConflict:
    "Ta notatka zmieniła się w innym miejscu. Twoja zmiana nie została zapisana, żeby nic " +
    "nie przepadło.",
  apiNoteWithoutBody:
    "Serwer nie dostał treści tej notatki. Zaktualizuj aplikację i spróbuj zsynchronizować " +
    "jeszcze raz.",
  apiTrashFirst: "Najpierw przenieś notatkę do kosza, potem możesz ją usunąć na stałe.",
  apiGiveAttachmentName: "Podaj nazwę załącznika.",
  apiNoSuchAttachment: "Nie ma takiego załącznika.",
  apiNoSuchAccount: "Nie ma takiego konta.",
  apiFileGoneFromDisk: "Tego pliku już nie ma. Napisz do administratora.",
  apiNoSuchCode: "Nie ma takiego kodu. Przepisz go jeszcze raz, co do znaku.",
  apiCodeExpired: "Ten kod już wygasł. Poproś administratora o nowy.",
  apiCodeUsedUp: "Ten kod został już wykorzystany. Poproś administratora o nowy.",
  apiBadRequest: "Nie udało się przetworzyć żądania. Spróbuj jeszcze raz.",
  apiGiveDeviceName: "Podaj nazwę urządzenia.",
  apiSignInDenied:
    "To logowanie zostało odrzucone w przeglądarce. Jeśli chcesz się zalogować, zacznij " +
    "od nowa.",
  apiCodeExpiredOrUsed:
    "Kod logowania wygasł albo został już użyty. Spróbuj jeszcze raz w aplikacji.",
  apiGiveEmailAndPassword: "Podaj adres e-mail i hasło.",
  apiWrongCredentials: "Nieprawidłowy adres e-mail lub hasło.",
  apiUploadUnreadable: "Nie udało się odczytać wysyłanego pliku.",
  apiFileKindRefused: "Takiego pliku nie przyjmujemy. Wyślij zdjęcie albo rysunek.",
  apiFileContentMismatch:
    "Zawartość pliku nie zgadza się z jego rodzajem. Wyślij zdjęcie albo rysunek.",
  apiFileSaveFailed: "Nie udało się zapisać pliku.",
  apiGiveAttachmentToDelete: "Podaj nazwę załącznika do usunięcia.",
  apiUnknownShape:
    "Ta wersja aplikacji jest nowsza niż serwer. Poproś administratora o aktualizację serwera.",
  apiNoteUnknownShape:
    "Serwer nie umie jeszcze zapisać takiej notatki. Poproś administratora o aktualizację " +
    "serwera.",
  apiFolderUnknownShape:
    "Serwer nie umie jeszcze zapisać takiego folderu. Poproś administratora o aktualizację " +
    "serwera.",
  apiNoteNotOnServer:
    "Tej notatki nie ma jeszcze na serwerze. Zsynchronizuj ją i spróbuj jeszcze raz.",
  apiLoginCodeMissing: "Brakuje kodu logowania.",
  actGiveInviteCode: "Wpisz kod zaproszenia.",
  apiFileEmpty: "Plik jest pusty.",
  apiNoSuchNoteOnServer: "Nie ma takiej notatki na serwerze.",
  apiFileOrNameMissing: "Brakuje pliku albo jego nazwy.",
  apiCodeRunningOffForAccount: "Administrator wyłączył uruchamianie kodu na tym koncie.",
  apiCodeRunningOffKeepWriting:
    "Administrator wyłączył uruchamianie kodu na tym koncie. Kod nadal możesz pisać i zapisywać.",
  apiGiveLanguageAndCode: "Podaj język i kod do uruchomienia.",
  apiNothingToRun: "Nie ma czego uruchomić.",
  apiUnknownAddress:
    "Ten serwer nie ma tej funkcji. Zaktualizuj aplikację albo sprawdź adres serwera " +
    "w ustawieniach.",
  apiAiNoConsent:
    "KajetAI wysyła treść notatki do Google i wymaga Twojej zgody. Potwierdzisz ją " +
    "w ustawieniach konta.",
  apiAiWrongKind:
    "KajetAI pracuje przy notatkach tekstowych, mapach myśli i kodzie. Przy odręcznej nie " +
    "ma czego czytać.",
  apiAiNoInstruction: "Napisz, co KajetAI ma zmienić w notatce.",
  apiAiTimeout:
    "KajetAI nie odpowiedział na czas. Notatka została nietknięta – spróbuj jeszcze raz.",
  apiAiBusy:
    "Google nie przyjmuje dziś więcej zapytań od KajetAI. Spróbuj później – notatka " +
    "została nietknięta.",
  apiAiOverloaded:
    "Google jest teraz przeciążony i nie odpowiedział KajetAI. Spróbuj za kilka minut – " +
    "notatka została nietknięta.",
  apiAiBroken: "KajetAI nie połączył się z Google. Notatka została nietknięta.",
  apiAiNoAnswer: "KajetAI nie zaproponował żadnej zmiany. Napisz polecenie inaczej.",
  apiAiHistoryCleared: "Rozmowa z KajetAI przy tej notatce została wyczyszczona.",
  // Napisy przepisane znak w znak z aplikacji (Words.kt), żeby obie strony
  // mówiły w tej sprawie jednym zdaniem.
  aiTitle: "KajetAI",
  aiHint: "Co zmienić w tej notatce?",
  aiAsk: "Poproś",
  aiWorking: "KajetAI pracuje nad notatką…",
  aiUndo: "Cofnij zmianę",
  aiUndone: "Zmiana cofnięta.",
  aiUndoFailed: "Nie udało się cofnąć. Notatka została taka, jak ją zmienił KajetAI.",
  aiNoteNotSavedYet:
    "Nie udało się zapisać tej notatki, więc KajetAI nie ma jeszcze czego przeczytać. "
    + "Zapisz ją i spróbuj jeszcze raz.",
  aiQuestionLabel: "KajetAI pyta",
  aiHistoryTitle: "Wcześniejsze polecenia",
  aiHistoryEmpty: "Przy tej notatce jeszcze o nic nie proszono.",
  aiForgetHistory: "Wyczyść rozmowę",
  aiNeedsConsent:
    "KajetAI wysyła treść notatki do Google i wymaga Twojej zgody. Model jest darmowy, " +
    "więc Google może wykorzystać wysłaną treść do uczenia swoich modeli.",
  aiGoToAccount: "Przejdź do ustawień konta",
  aiConsentSection: "Asystent KajetAI",
  aiConsentWhatHappens:
    "Kiedy poprosisz KajetAI o zmianę, treść notatki – cały tekst, kod albo napisy " +
    "w węzłach mapy – zostanie wysłana do Google, bo to jego model wprowadza zmiany. " +
    "Pismo odręczne i zdjęcia nie są wysyłane.",
  aiConsentTraining:
    "Model jest darmowy, więc Google może wykorzystać wysłaną treść do uczenia swoich " +
    "modeli, a jego pracownik może ją przeczytać. Nie wysyłaj notatek, które mają " +
    "zostać prywatne.",
  aiConsentVoluntary:
    "Zgoda jest dobrowolna i wycofasz ją w każdej chwili. Bez niej KajetAI nie działa, " +
    "a reszta Kajetu działa tak samo jak dotąd.",
  aiConsentGiven: "Zgoda na wysyłanie treści notatek do Google jest udzielona.",
  aiConsentAgree: "Zgadzam się",
  aiConsentWithdraw: "Wycofaj zgodę",
  aiConsentWithdrawn: "Zgoda wycofana. Rozmowy z KajetAI zostały usunięte.",
  aiNoQuestionAsked: "KajetAI chciał o coś dopytać, ale nie podał pytania.",
  aiUnknownTool: "KajetAI użył narzędzia, które nie jest dostępne dla tej notatki.",
  aiTextUnsavable: "KajetAI zwrócił treść w formacie, którego nie da się zapisać.",
  aiTextUnchanged: "KajetAI nie zmienił w notatce niczego.",
  aiCodeUnsavable: "KajetAI zwrócił kod w formacie, którego nie da się zapisać.",
  aiCodeUnchanged: "KajetAI nie zmienił w kodzie niczego.",
  aiMapUnsavable: "KajetAI zwrócił zmiany w mapie w formacie, którego nie da się zapisać.",
  aiCodeNoteUnreadable: "Nie udało się odczytać notatki z kodem.",
  aiMindMapUnreadable: "Nie udało się odczytać mapy myśli.",
  aiMapNoOperations: "KajetAI nie podał żadnej zmiany do wykonania.",
  aiMapNodeUnnamed: "KajetAI nie nazwał dodawanego węzła.",
  aiMapNewNodeLoose: "KajetAI chciał dodać węzeł, który do niczego nie jest podłączony.",
  aiMapNodeUnderItself: "KajetAI chciał dołączyć węzeł do niego samego.",
  aiMapNodeUnderOwnBranch: "KajetAI chciał przenieść węzeł pod jego własną gałąź.",
  aiMapAddedNodeLoose: "KajetAI zostawił dodany węzeł bez połączenia z resztą mapy.",
  aiMapNodeWithoutName: "Po tej zmianie w mapie zostałby węzeł bez identyfikatora.",
  aiMapTwoSameLinks: "Po tej zmianie mapa miałaby dwa identyczne połączenia.",
  aiMapLinkToNowhere: "Po tej zmianie w mapie zostałoby połączenie do węzła, którego już nie ma.",
  aiMapSelfLink: "Po tej zmianie w mapie byłby węzeł połączony sam ze sobą.",

  apiServerBusy: "Serwer jest w tej chwili zajęty uruchamianiem kodu innych użytkowników.",
  apiTryInSeconds: "Spróbuj za kilka sekund.",
  apiNotAnApk: "To nie wygląda na plik APK. Wskaż plik z aplikacją.",
  apiUploadFailed: "Nie udało się odebrać pliku. Spróbuj jeszcze raz.",
  apiCannotRunLanguage: "Tego języka Kajet nie uruchomi na tym serwerze.",
  apiNotAProgram: "to nie jest program do uruchomienia, tylko strona do obejrzenia.",
  apiGoogleNoEmail: "Google nie zwróciło adresu e-mail.",
  apiNoInviteForGoogle: "Brak ważnego kodu zaproszenia dla nowego konta Google.",

  actTokenRevoked:
    "Token unieważniony. Aplikacja na tym urządzeniu poprosi o ponowne zalogowanie.",
  actNoSuchToken: "Nie ma już takiego tokenu.",
  actGiveDeviceName: "Wpisz nazwę urządzenia.",
  actNoTokensToRevoke: "Nie ma żadnych tokenów do unieważnienia.",
  actSavedAutosaveOn: "Zapisane. Autozapis jest włączony.",
  actSavedAutosaveOff: "Zapisane. Autozapis jest wyłączony.",
  actPasswordTooShort: "Nowe hasło musi mieć co najmniej osiem znaków.",
  actCheckWhatYouTyped: "Sprawdź wpisane dane.",
  actPasswordsDiffer: "Nowe hasła się różnią.",
  actGiveCurrentPassword: "Podaj dotychczasowe hasło.",
  actCurrentPasswordWrong: "Dotychczasowe hasło się nie zgadza.",
  actLoginRules:
    "Login może mieć od 3 do 24 znaków: małe litery, cyfry, kropka, kreska i podkreślenie.",
  actLoginTaken: "Ten login jest już zajęty.",
  actRestored: "Przywrócono.",
  actDeletedForGood: "Usunięto na stałe.",
  actMovedToFolder: "Przeniesiono do folderu.",
  actTakenOutOfFolder: "Przeniesiono poza folder.",
  actGiveFolderName: "Podaj nazwę folderu.",
  actFolderNameTooLong: "Nazwa folderu jest za długa.",
  actLookChanged: "Wygląd zmieniony.",
  actMissingId: "Brak identyfikatora.",
  actNoteInTrash: "Notatka w koszu.",
  actTrashEmpty: "Kosz jest pusty.",
  actNoSuchNote: "Nie ma takiej notatki.",
  actNotYourNote: "To nie jest Twoja notatka.",
  actNoSuchFolder: "Nie ma takiego folderu.",
  actUnknownAction: "Nieznane działanie.",
  actNotAnEmail: "To nie wygląda na adres e-mail.",
  actPasswordMinEight: "Hasło musi mieć co najmniej osiem znaków.",
  actPasswordsDifferTwice: "Hasła się różnią. Wpisz to samo hasło dwa razy.",
  actEmailTaken: "Na ten adres jest już założone konto. Zaloguj się albo odzyskaj hasło.",
  actLoginTakenPickAnother: "Ten login jest już zajęty. Wybierz inny.",
  actAccountCreated:
    "Konto założone. Wysłaliśmy wiadomość z potwierdzeniem adresu. Możesz się już zalogować.",
  actResetLinkSent:
    "Jeśli na ten adres jest założone konto, wysłaliśmy wiadomość z odnośnikiem. Sprawdź " +
    "skrzynkę, także folder ze spamem.",
  actLinkDeadAskNew: "Ten odnośnik już nie działa. Poproś o nowy.",
  actLinkExpiredHour: "Odnośnik był ważny przez godzinę i właśnie wygasł. Poproś o nowy.",
  actNoAccountOnAddress: "Nie ma już konta na ten adres.",
  actPasswordChangedEverywhere:
    "Hasło zmienione. Dla bezpieczeństwa wylogowaliśmy wszystkie urządzenia, więc zaloguj " +
    "się na nowo także w aplikacji.",
  actSignInDenied: "Logowanie odrzucone. Aplikacja dowie się o tym w ciągu kilku sekund.",
  actNoFileArrived: "Nie przyszedł żaden plik.",
  actAdminOnly: "Ta czynność jest tylko dla administratora.",
  actAdminAccountFromServer: "To konto administratora. Zmienia się je tylko na serwerze.",
  actCheckNumbers: "Sprawdź wpisane liczby.",
  actCopyRegistrationLink: "Skopiuj odnośnik do rejestracji",
  actUnlimitedGiven: "Konto dostało miejsce bez limitu.",
  actNoSpaceGiven: "Konto zostało bez miejsca – nic się na serwerze nie zapisze.",
  actLoginRulesAdmin:
    "Login może mieć od 3 do 24 znaków: małe litery, cyfry, kropka, kreska i podkreślenie.",
  actBadLogin: "Ten login nie spełnia zasad wypisanych pod polem.",
  actAccountHasAddress: "Konto ma już ten adres.",
  actAddressOnAnother: "Na ten adres jest już inne konto.",
  actConfirmationSent: " Wiadomość z prośbą o potwierdzenie została wysłana na nowy adres.",
  actConfirmationFailed:
    " Nie udało się wysłać wiadomości z potwierdzeniem – przekaż odnośnik samodzielnie.",

  actOnlyTextNotes: "Na stronie da się na razie poprawiać tylko notatki tekstowe.",
  actRefreshAfterConflict: " Odśwież stronę i zapisz jeszcze raz.",
  actNothingChanged: "Notatka jest już zapisana.",
  actMindMapUnreadable: "Nie udało się odczytać mapy myśli.",
  actNotAMindMap: "To nie jest mapa myśli.",
  actHandwritingNeedsPage: "Notatka odręczna musi mieć przynajmniej jedną stronę.",
  actHandwritingUnreadable: "Nie udało się odczytać notatki odręcznej.",
  actNotHandwriting: "To nie jest notatka odręczna.",
  actLanguageUnsupported: "Ten język nie jest obsługiwany na serwerze.",
  actPickLanguage: "Wybierz język.",
  actNoteDeletedForGood: "Notatka usunięta na stałe.",
  actAddedToFavorites: "Dodano do ulubionych.",
  actRemovedFromFavorites: "Usunięto z ulubionych.",
  actAttachmentDataMissing: "Nie wiadomo, o który plik chodzi. Odśwież stronę i spróbuj jeszcze raz.",
  actAttachmentGone: "Tego załącznika już nie ma.",
  actOnlyOwnNote: "Udostępnić można tylko własną notatkę.",
  actShareMailFailed:
    "Udostępnienie jest gotowe, ale nie udało się wysłać wiadomości. Przekaż " +
    "odnośnik samodzielnie:",
  actLinkReady: "Odnośnik gotowy:",
  actShareGone: "Tego udostępnienia już nie ma.",
  actShareRevoked: "Udostępnienie cofnięte. Ten odnośnik przestał działać.",
  actSavedNote: "Zapisane.",
  actNoteGone: "Tej notatki już nie ma. Mogła zostać usunięta albo leży w koszu.",
  actWhichNote: "Nie wiadomo, o którą notatkę chodzi. Odśwież stronę i spróbuj jeszcze raz.",
  actPickFileFirst: "Najpierw wskaż plik do wysłania.",
  actNotACodeFile: "Ta notatka nie jest plikiem z kodem.",

  actCopyConfirmLink: "Skopiuj odnośnik do potwierdzenia",
  actResetMailFailed:
    "Nie udało się wysłać wiadomości. Przekaż odnośnik samodzielnie – jest ważny przez godzinę.",
  actStorageRecomputed: "Zajęte miejsce przeliczone od nowa.",
  actVersionExample: "Wersja to na przykład 1.4.2 albo 2.0-beta.",
  actPickApkFirst: "Najpierw wskaż plik APK.",
  actUploadLost: "Wysłany plik zaginął. Wskaż go jeszcze raz i wyślij od nowa.",
  actCopyDownloadLink: "Skopiuj odnośnik do pobierania",
  actNoReleaseLeft: " Nie ma już żadnego wydania, strona pobierania informuje o tym wprost.",
  actDeviceWillSignIn: "powinna się zalogować sama w ciągu kilku sekund.",
  actNoReleaseForDownload:
    "Nie ma jeszcze żadnego wydania aplikacji. Zajrzyj na stronę /download.",
  actReleaseFileGone:
    "Tego wydania nie da się już pobrać. Napisz do administratora.",
  actWhichAccount: "Nie wiadomo, o które konto chodzi. Odśwież stronę i spróbuj jeszcze raz.",
  actWhichCode: "Nie wiadomo, który kod usunąć. Odśwież stronę i spróbuj jeszcze raz.",
  actCodeDeleted: "Kod usunięty.",
  actInviteMailFailed: "Nie udało się wysłać wiadomości – przekaż odnośnik samodzielnie.",
  actNoSuchRelease: "Tego wydania już nie ma.",
  daysWord: "dni",

  strokeOpacity: "Krycie kreski",
  fontLabel: "Krój pisma",
  tableWord: "Tabela",
  dividerWord: "Linia oddzielająca",
  clearColourHint: "Usuń kolor – tekst wraca do koloru kartki",
  themeLabel: "Motyw strony",
  themeSystem: "Taki jak w systemie",
  themeLight: "Jasny",
  themeDark: "Ciemny",

  signInTitle: "Zaloguj się",
  emailAddress: "Adres e-mail",
  password: "Hasło",
  wrongCredentials: "Nieprawidłowy adres e-mail lub hasło.",
  tooManyAttempts:
    "Za dużo nieudanych prób logowania. Ze względów bezpieczeństwa odczekaj chwilę " +
    "i spróbuj jeszcze raz. Jeśli nie pamiętasz hasła, ustaw nowe przez „Nie pamiętam hasła”.",
  forgotPassword: "Nie pamiętam hasła",

  footerTerms: "Regulamin",
  footerPrivacy: "Polityka prywatności",
  metaTerms: "Regulamin – Kajet",
  metaPrivacy: "Polityka prywatności – Kajet",
  acceptTerms: "Akceptuję regulamin i politykę prywatności.",
  mustAcceptTerms: "Żeby założyć konto, trzeba przyjąć regulamin i politykę prywatności.",

  footerContact: "Kontakt",
  metaContact: "Kontakt – Kajet",
  contactEyebrow: "Kontakt",
  contactHeading: "Napisz do nas",
  contactLead:
    "Pytanie, pomysł, coś nie działa? Wypełnij formularz, a wiadomość trafi " +
    "prosto do nas. Odpowiadamy na adres, który podasz.",
  contactNameLabel: "Imię lub nick",
  contactSubjectLabel: "Temat",
  contactMessageLabel: "Treść wiadomości",
  contactSendButton: "Wyślij wiadomość",
  contactSendingWord: "Wysyłam…",
  contactSent: "Wiadomość została wysłana. Dziękujemy – odpowiemy na podany adres.",
  contactFillEverything: "Wypełnij wszystkie pola i sprawdź adres e-mail.",
  contactTooMany: "Za dużo wiadomości w krótkim czasie. Odczekaj chwilę i spróbuj jeszcze raz.",
  contactFailed:
    "Nie udało się wysłać wiadomości. Spróbuj za chwilę albo napisz do nas zwykłym " +
    "e-mailem.",
  contactNotSet: "Formularz nie jest tu jeszcze dostępny. Napisz do nas zwykłym e-mailem.",
  contactMailInstead: "Wolisz e-mail? Napisz na",
  contactCaptchaMissing: "Potwierdź najpierw w okienku, że nie jesteś robotem.",
  contactCaptchaFailed:
    "Nie udało się potwierdzić, że nie jesteś robotem. Spróbuj jeszcze raz.",
  contactCaptchaUnavailable:
    "Okienko sprawdzające, że nie jesteś robotem, nie mogło się wczytać. Odśwież " +
    "stronę i spróbuj jeszcze raz albo napisz do nas zwykłym e-mailem.",

  deleteAccountEyebrow: "Usunięcie konta",
  deleteAccountLead:
    "Konto usuwa się w dwóch krokach: najpierw wysyłamy kod na Twój adres, potem " +
    "przepisujesz go tutaj. Po wpisaniu kodu wszystko znika natychmiast.",
  deleteAccountWhatGoes:
    "Znikają: wszystkie notatki razem z treścią, wszystkie załączniki, foldery, " +
    "udostępnione odnośniki (przestają działać od razu) i zalogowane urządzenia. " +
    "Tego nie da się cofnąć. Zanim usuniesz konto, wyeksportuj to, co chcesz " +
    "zachować.",
  sendDeletionCodeButton: "Wyślij kod na e-mail",
  sendingDeletionCode: "Wysyłam kod…",
  deletionCodeSent:
    "Kod został wysłany na adres Twojego konta. Jest ważny godzinę i działa jeden " +
    "raz.",
  deletionCodeLabel: "Kod z wiadomości",
  deletionCodeHint: "Osiem znaków, na przykład ABCD-EFGH. Wielkość liter nie ma znaczenia.",
  deleteAccountForever: "Usuń konto na zawsze",
  deletingAccount: "Usuwam konto…",
  confirmDeleteAccount:
    "Usunąć konto razem ze wszystkimi notatkami? Tej operacji nie można cofnąć.",
  deletionGiveCode: "Wpisz kod z wiadomości.",
  deletionCodeWrong: "Nieprawidłowy kod. Sprawdź wiadomość albo wyślij nowy kod.",
  deletionCodeExpired: "Ten kod jest już nieważny. Wyślij nowy.",
  deletionTooManyTries:
    "Za dużo nieudanych prób. Odczekaj kwadrans i spróbuj jeszcze raz.",
  deletionMailFailed:
    "Nie udało się wysłać wiadomości z kodem. Spróbuj za chwilę – konto zostaje bez zmian.",
  byeAccountDeleted:
    "Konto zostało usunięte razem ze wszystkimi notatkami. Dziękujemy i do " +
    "zobaczenia.",
};

const en: Words = {
  save: "Save",
  cancel: "Cancel",
  close: "Close",
  back: "Back",
  delete: "Delete",
  rename: "Rename",
  create: "Create",
  open: "Open",
  search: "Search",
  settings: "Settings",
  account: "My account",
  signIn: "Sign in",
  signOut: "Sign out",
  untitled: "Untitled",
  language: "Language",

  saved: "Saved",
  saving: "Saving…",
  unsavedWillSave: "Saving in a moment",
  unsavedPressSave: "Not saved – click Save (Ctrl+S)",
  autosaveOn: "Autosave is on",
  autosaveOff: "Autosave is off",
  saveFailed: "Could not save",
  saveLost:
    "The save did not reach the server. Your text is still on the screen – if this " +
    "happens again, copy it and refresh the page.",
  saveOutdated:
    "This page is older than the server – a save from here will not go through. Copy " +
    "your text and refresh the page.",
  requestLost: "The server did not answer. Refresh the page and try again.",
  requestOutdated: "This page is older than the server. Refresh it and try again.",
  willSaveWhenYouType: "It saves itself",

  library: "Library",
  folders: "Folders",
  allNotes: "All",
  favorites: "Favourites",
  noFolder: "No folder",
  newFolder: "New folder",
  folderName: "Folder name",
  trash: "Bin",
  moveNoteToFolder: "Move the note to a folder",

  noteTitle: "Title",
  noteContent: "Note content",
  writeHere: "Write here…",
  bold: "Bold",
  italic: "Italic",
  strike: "Strikethrough",
  underline: "Underline",
  highlight: "Highlight",
  textColourOfSelection: "Colour of the selected piece",
  noColour: "No colour",
  colourWord: "Colour",
  collapse: "Collapse",
  linkAddress: "Link address",
  insertWord: "Insert",

  codeRun: "Run",
  codeRunning: "Running…",
  codeLanguage: "Language",
  codeTitle: "Title / file name",
  codePreview: "This is what the page looks like",
  codePreviewAbout: "The preview refreshes as you type.",
  htmlConsole: "Console",
  htmlConsoleAbout:
    "Whatever the page prints with console.log, plus script errors. It sits where " +
    "the run output appears for other languages.",
  htmlConsoleEmpty: "The page has not printed anything yet.",
  htmlConsoleClear: "Clear",
  htmlConsoleScriptError: "Error in the script",
  htmlConsoleUnhandledPromise: "Unhandled promise rejection: ",
  htmlConsoleLineWord: "line",

  locale: "en-GB",

  myNotes: "My notes",
  libraryTitle: "My notes – Kajet",
  nothingMatchesFilters: "Nothing matches these filters.",
  noFavoritesYet: "You have no favourites yet.",
  nothingHereYet: "Nothing here yet.",
  inTrash: "in the bin",
  noLimit: "no limit",
  until: "until",
  newText: "New text note",
  mindMap: "Mind map",
  handwritten: "Handwritten",
  newCode: "New code file",
  app: "App",
  admin: "Admin",
  searchPlaceholder: "Title or tag…",
  folder: "Folder",
  all: "All",
  kind: "Kind",
  kindText: "Text",
  kindCode: "Code",
  kindHandwritten: "Handwritten",
  kindMindMaps: "Mind maps",
  filterButton: "Filter",
  filtersLabel: "Filters",
  emptyPageTitle: "Empty page",
  emptyPageHeading: "You have gone past the last page",
  backToStart: "Back to the beginning",
  favoritesEmptyHeading: "No favourites yet",
  favoritesEmptyAbout:
    "Press the star next to any note and a shortcut to it appears here. The note " +
    "itself stays where it was.",
  emptyEyebrow: "Empty",
  emptyHeading: "Nothing here yet",
  emptyAbout:
    "Write a text note or a code file on your computer. You can also sync notes " +
    "from the app on your phone or tablet – all you need is the same account.",
  textNote: "Text note",
  codeFile: "Code file",
  columnNote: "Note",
  columnKind: "Kind",
  columnFolder: "Folder",
  columnSize: "Size",
  columnChanged: "Changed",
  columnActions: "Actions",
  tagFavorite: "favourite",
  tagShared: "shared",
  openNote: "Open the note",
  starIt: "Add a star",
  unstarIt: "Remove the star",
  moveToTrash: "Move to bin",
  confirmTrash: "Move it to the bin?",
  bulkBarLabel: "Actions on the selected notes",
  bulkRowLabel: "Select the note",
  bulkSelectAll: "Select all",
  bulkClear: "Deselect",
  bulkMove: "Move",
  bulkPickTarget: "To folder",
  bulkNothingPicked: "No note is selected.",
  bulkConfirmTrash: "Move the selected notes to the bin?",
  pagerLabel: "Note list pages",
  earlier: "Earlier",
  next: "Next",
  pageWord: "Page",
  ofWord: "of",

  trashTitle: "Bin – Kajet",
  trashAbout:
    "Notes in the bin stay here until you restore them or delete them permanently. " +
    "The app on your phone and tablet removes them on the next sync.",
  backToList: "Back to the list",
  emptyTrashButton: "Empty the bin",
  confirmEmptyTrash: "Permanently delete every note in the bin?",
  trashEmptyHeading: "The bin is empty",
  trashEmptyAbout: "Notes you move to the bin will appear here.",
  columnTrashed: "Moved to bin",
  restore: "Restore",
  forGood: "Permanently",
  confirmPurge: "Delete permanently? This cannot be undone.",
  trashPagerLabel: "Bin pages",
  deleteFolder: "Delete the folder",
  saveLook: "Save appearance",
  createFolderButton: "Create the folder",
  folderColourGroup: "Folder colour",
  folderIconGroup: "Folder icon",

  newNoteEyebrow: "New note",
  newTextNoteTitle: "Text note",
  newTextNoteAbout: "Once you save it, the note appears on your phone and tablet too.",
  newCodeNoteTitle: "Code file",
  newCodeNoteAbout: "You can open the file here and in the app. One button runs the code.",
  newMindMapTitle: "Mind map",
  newMindMapAbout: "Once saved, the map opens on your phone and tablet.",
  newHandwritingTitle: "Handwritten note",
  newHandwritingAbout:
    "Write with a mouse or a stylus. Once saved, the note appears on your phone " +
    "and tablet.",
  createNoteButton: "Create the note",
  createFileButton: "Create the file",
  createMapButton: "Create the map",
  metaNewText: "New text note – Kajet",
  metaNewCode: "New code file – Kajet",
  metaNewMindMap: "New mind map – Kajet",
  metaNewHandwriting: "New handwritten note – Kajet",
  codeDisabledHere: "Running code is disabled here. Saving works as usual.",
  codeDisabledForAccount: "An administrator disabled running code on your account.",

  metaNoteNotFound: "No such note – Kajet",
  metaPageNotFound: "No such page – Kajet",
  error404: "Error 404",
  noteNotFoundHeading: "No such note",
  noteNotFoundAbout:
    "There is no note at this address. It may belong to someone else, the link may " +
    "have expired, or the note may be in the bin.",
  lookInTrash: "Look in the bin",
  pageNotFoundHeading: "No such page",
  pageNotFoundLead:
    "Maybe the address has a typo, maybe the page has moved, or maybe the dog ate " +
    "it, just like homework once did. Your notes are fine: they are right where " +
    "they always were.",
  pageNotFoundWrite: "And if this page should exist,",
  pageNotFoundWriteLink: "contact us",
  homePage: "Home page",
  sharedLinkNote:
    "If a link to a shared note brought you here, ask for a new one – old ones stop working.",

  errorWord: "Error",
  errorHeading: "Something went wrong",
  errorLead:
    "The page stopped halfway. Trying again usually helps. Your saved notes are " +
    "fine: they are right where they always were.",
  errorTryAgain: "Try again",
  errorWriteUs: "And if it comes back every time,",

  noteHandwritten: "Handwritten note",
  noteTextKind: "Text note",
  noteCodeKind: "Code file",
  changedWord: "Changed",
  favoriteWord: "favourite",
  editing: "Editing",
  editingMindMap: "Editing the mind map",
  editingHandwriting: "Editing the handwriting",
  handwritingUnreadable:
    "This note could not be opened. Do not save it, or you will lose what is inside.",
  codeUnreadable: "Kajet could not read the contents of this code file.",
  largeNoteEyebrow: "Large file",
  largeNoteHeading: "This file is too large for the browser editor",
  downloadNote: "Download the file",
  sharingEyebrow: "Sharing",
  shareThisNote: "Share this note",
  shareAbout:
    "A link works for anyone who gets it, even without an account. A share sent to " +
    "an email address opens only for the person signed in with that address.",
  shareButton: "Share",
  sharePreparing: "Preparing…",
  whatTheyMayDo: "What they can do",
  readOnly: "Read only",
  readAndEdit: "Read and edit",
  emailOptional: "Email address (you can leave this empty)",
  orJustTheLink: "or just the link",
  mailNotSet:
    "Email is not set up, so no message will be sent. You can copy the link from " +
    "the list below.",
  validForDays: "Valid for (days)",
  zeroMeansForever: "Zero means no deadline.",
  allowWithoutAccount: "Let people open it without an account",
  alreadyShared: "Already shared",
  columnWho: "With whom",
  columnRights: "Rights",
  columnValidUntil: "Valid until",
  byNameNeedsSignIn: "by name, requires signing in",
  linkWord: "link",
  rightEdit: "editing",
  rightRead: "reading",
  expiredMark: " (expired)",
  noDeadline: "no deadline",
  openedWord: "opened",
  revoke: "Revoke access",
  confirmRevoke: "Revoke access? The link will stop working.",
  inTrashWord: "In the bin",
  trashedWord: "Moved to bin",
  noteInTrashAbout:
    "This note is in the bin. Restore it to edit it again, or delete it " +
    "permanently.",

  copyWord: "Copy",
  copiedWord: "Copied",
  copyLink: "Copy the link",
  linkCopied: "Copied",
  justAMoment: "One moment…",
  confirmationLabel: "Confirmation",
  areYouSure: "Are you sure?",
  emptyNoteText: "This note is empty.",
  deleteForGood: "Delete permanently",
  confirmPurgeNote: "Delete the note permanently? This cannot be undone.",
  confirmTrashNote: "Move the note to the bin? You can restore it later.",
  addToFavorites: "Add to favourites",
  removeFromFavorites: "Remove from favourites",
  attachmentsEyebrow: "Attachments",
  filesWithNote: "Files with this note",
  sendFile: "Upload a file",
  sendingFile: "Uploading…",
  fileLabel: "File",
  nameInNote: "Name in the note (optional)",
  namePlaceholder: "e.g. photo-1.png",
  columnName: "Name",
  previewWord: "Preview",
  openInNewTab: "Open in a new tab",
  removeAttachment: "Remove the attachment",
  mindMapLabel: "Mind map",
  noteUnreadableHere:
    "This note could not be opened on the website. Try the app – it should open " +
    "there.",

  codeFileNamePlaceholder: "e.g. task1.py",
  codeWord: "Code",
  savingWord: "Saving…",
  previewEyebrow: "Preview",
  htmlPreviewFrame: "Preview of the HTML page",
  runningEyebrow: "Running",
  runOnServer: "Run it on the server",
  cannotRunHere: "You cannot run this code on the website. Saving works as usual.",
  codeLineNumbersHidden:
    "Line numbers are hidden for this large file so that typing and scrolling stay responsive.",
  standardInput: "Standard input (optional)",
  stdinPlaceholder: "What the program should read…",
  exitCodeWord: "exit code",
  interruptedByTimeout: "interrupted (time limit)",

  inkColour: "Ink",
  greyColour: "Grey",
  blueColour: "Blue",
  redColour: "Red",
  greenColour: "Green",
  brownColour: "Brown",
  photoAlt: "photo",
  textLookToolbar: "Text formatting",
  heading1: "Heading 1",
  heading2: "Heading 2",
  heading3: "Heading 3",
  bulletListHint: "List – Enter starts the next item",
  numberedListHint: "Numbered list – Enter carries the numbering on",
  taskListHint: "Task list – click the box to mark a task as done",
  quoteWord: "Quote",
  codeInText: "Inline code",
  codeBlockWord: "Code block",
  linkWord2: "Link",
  sendingPhoto: "Uploading the photo…",
  insertPhotoInNote: "Insert a photo into the note",
  writeSomethingFirst: "Write something first – you can add a photo once the note is saved.",
  saveNoteFirst: "Save the note first – then you can add a photo.",
  formulaWord: "Formula",
  wholeNoteFont: "Typeface for the whole note",
  wholeNoteSize: "Text size for the whole note",
  wholeNoteColour: "Text colour for the whole note",
  defaultSize: "Default",
  defaultColour: "Default colour",
  alignLeft: "Align left",
  alignCentre: "Align centre",
  alignRight: "Align right",
  ownTextColour: "Your own text colour",
  photoInNote: "Photo in the note",
  shrinkPhoto: "Make the photo smaller",
  growPhoto: "Make the photo bigger",
  removePhotoFromNote: "Remove the photo from the note",
  photoPlacement: "Placement of the photo row",
  photoBeside: "Next to the one above",
  photoOwnLine: "On a new line",
  photoChoose: "Choose the photo",
  photoUnchoose: "Deselect the photo",
  photoMove: "Drag to move the photo",
  photoLeft: "Move the photo left",
  photoRight: "Move the photo right",
  photoUp: "Move the photo up",
  photoDown: "Move the photo down",
  autosaveHint: "The note saves itself when you stop writing.",
  autosaveOffHint: "Autosave is off. Save with the button or Ctrl+S.",

  penInk: "Ink",
  penTeal: "Teal",
  penBurgundy: "Burgundy",
  penBlue: "Blue",
  penHighlighter: "Highlighter",
  handwritingToolbar: "Handwriting",
  toolPen: "Fountain pen",
  toolFineliner: "Fineliner",
  toolHighlighter: "Highlighter",
  toolEraser: "Eraser",
  toolPointer: "Pointer – moves photos",
  toolShapes: "Shapes – drag to place one",
  undoLastThing: "Undo the last change",
  shapeLine: "Line",
  shapeArrow: "Arrow",
  shapeRect: "Rectangle",
  shapeRoundRect: "Rounded rectangle",
  shapeEllipse: "Ellipse",
  shapeTriangle: "Triangle",
  shapeDiamond: "Diamond",
  shapeStar: "Star",
  shapeFillOn: "Fill with the outline colour",
  shapeFillOff: "No fill",
  shapeSquareLock: "Equal sides – circle and square",
  shapeRemove: "Remove the shape",
  addOwnColour: "Add your own colour",
  pickOwnColourNewSlot: "Pick your own colour – it is added to the palette",
  ownInkColour: "Your own ink colour",
  backgroundWord: "Background",
  bgPlain: "Blank",
  bgLined: "Ruled",
  bgGrid: "Squared",
  bgDots: "Dotted",
  bgStave: "Music staves",
  clearPage: "Clear the page",
  confirmClearPage:
    "Clear every stroke on this page? Text boxes and pictures stay.",
  uploadAndPlace: "Upload a photo and place it on this page",
  drawSomethingFirst: "Draw something first – you can add a photo once the note is saved.",
  uploadingWord: "Uploading…",
  photoWord: "Photo",
  insertAgain: "Insert it again",
  removeSelectedPhoto: "Remove the selected photo from the page",
  previousPage: "Previous page",
  nextPage: "Next page",
  pageGrowsHint: "the page grows as you write near the bottom",
  pageAddsHint: "a new page is added as you write near the bottom",
  toolHand: "Move the sheet (or hold Space)",
  fingerPans: "Finger moves the sheet - tap to write with your finger",
  fingerDraws: "Finger writes - tap to move the sheet with your finger",
  fullscreenOn: "Full screen",
  fullscreenOff: "Exit full screen",
  zoomActualSize: "Actual size (100%)",
  zoomFitWidth: "Fit to width",
  deskHint:
    "Ctrl + wheel zooms, the wheel scrolls, Space or the middle button moves the sheet. Shortcuts: ?",
  closeWord: "Close",
  toolOptions: "Tool settings",
  photoMenu: "Photo: upload a new one or insert one again",
  photoFromDisk: "Upload from this computer…",
  pageMenu: "Page: background, new page, clearing",
  addPageWord: "Add a page",
  lassoShortHint: "Draw around something to select it",
  inkColourGroup: "Colour",
  colourMenu: "Own colour and opacity",
  textShortHint: "Click the page to add a text box",
  styleMenu: "Paragraph style",
  plainText: "Normal text",
  insertMenu: "Insert: link, photo, table, formula, line",
  noteLookMenu: "Whole note: font, size, colour",
  noteLookWord: "Note",
  alignMenu: "Alignment",
  toolMarker: "Pen",
  toolPencil: "Pencil",
  toolDashed: "Dashed",
  widthWord: "Width",
  sizeWord: "Size",
  eraserPart: "Rub out",
  eraserPartHint: "The eraser rubs out only what you run over",
  eraserWhole: "Whole strokes",
  eraserWholeHint: "The eraser removes the whole stroke (and shape) it touches",
  removePage: "Delete page",
  confirmRemovePage: "Delete page {n} with everything on it? You can undo this (Ctrl+Z).",
  addPageHint: "Add a blank page at the end",
  scPens: "Pen: fountain pen, fineliner, pencil, dashed line",
  scEraserMode: "Eraser: switch between rubbing out and whole strokes",
  toolLasso: "Lasso – draw around to select",
  lassoHint: "Draw around an area. Drag the selection, or cut, copy, paste or delete it from here.",
  selectedCount: "Selected: {n}. Drag to move it (onto another page too).",
  cutWord: "Cut",
  pasteWord: "Paste",
  deleteWord: "Delete",
  scClipboard: "Copy / cut / paste the selection",
  scSelectAll: "Select everything on the page",
  scNudge: "Nudge the selection by a point (10 with Shift)",
  toolText: "Text box – click on the sheet",
  textHint: "Click on the sheet to add a box, or in a box to edit it. Drag a box to move it, its corner to resize.",
  textBackground: "Box background",
  removeTextBox: "Delete the text box",
  keyWheel: "wheel",
  keySpace: "Space",
  keyMiddleButton: "middle button",
  shortcutsWord: "Keyboard shortcuts",
  scTools: "Highlighter (marker), eraser, lasso, text, shapes, pointer, hand",
  scSize: "Thinner / thicker line",
  scDelete: "Delete the selected shape or photo",
  scEscape: "Deselect, then leave full screen",
  scZoom: "Zoom in or out around the cursor (trackpad pinch too)",
  scZoomKeys: "Zoom in / zoom out / fit to width",
  scPan: "Hold Space or the middle mouse button and drag the sheet",
  scPages: "Previous / next page",
  handwritingCanvas: "Handwriting editor",

  fontBody: "Body",
  fontHeading: "Display",
  fontMono: "Typewriter",
  newNodeText: "New node",
  mindMapToolbar: "Mind map",
  nodeWord: "Node",
  childWord: "Branch",
  besideWord: "Beside",
  connectWord: "Connect",
  connectFinish: "Finish connecting",
  connectHint:
    "Click the nodes you want joined to the selected one. The same button or " +
    "the Esc key finishes.",
  deleteNode: "Delete the node",
  undoWord: "Undo",
  redoWord: "Redo",
  arrangeWord: "Arrange",
  zoomOutWord: "Zoom out",
  zoomInWord: "Zoom in",
  fitAll: "Fit to window",
  mapViewControls: "Board view",
  smallerTextWord: "Smaller text",
  largerTextWord: "Larger text",
  ownFrameColour: "Your own node frame colour",
  ownNodeTextColour: "Your own text colour in the node",
  expandBranch: "Expand the branch",
  collapseBranch: "Collapse the branch",
  nodeTextLabel: "Node text",
  mindMapCanvas: "Mind map editor",
  selectedNode: "Selected node",
  editNodeText: "Edit the node text",
  moreMenu: "More",
  mmKeyDoubleClick: "double-click",
  mmKeyDrag: "drag the background",
  mmScDoubleClick: "On empty space a new node, on a node - edit its text",
  mmScEnter: "Edit the text of the selected node",
  mmScTab: "Add a branch to the selected node",
  mmScDelete: "Delete the selected node or line",
  mmScPan: "Pan the board (Shift + wheel - sideways)",
  mmScEscape: "Deselect, finish connecting, leave full screen",
  nodeFontLabel: "Text",
  nodeColourLabel: "Node colour",
  nodeTextColourLabel: "Text colour",
  colourFromTheme: "follows the theme",
  colourOwnWord: "your own",
  themeColourButton: "From the theme",
  shapeRectangle: "Rectangle",
  shapeOval: "Oval",
  connectionsLabel: "Connections",
  connectionsAbout: "You can also click a line on the board and disconnect it there.",
  nodeWithoutName: "unnamed node",
  disconnectWord: "Disconnect",
  keepConnection: "Keep the connection",
  dragToConnect: "Drag onto another node to connect them, or onto empty space to add a new one",
  dragToResize: "Drag to resize the node",
  releaseToConnect: "Release to connect.",
  releaseOnEmpty: "Release on empty space to add a new node there.",
  emptyMap: "Empty map",
  emptyMapAbout:
    "Add the first node with the Node button, or double-click the board, then " +
    "add branches.",
  nodePlaceholder: "Double-click to type",
  inkLabelWord: "Label",
  inkLabelTitle: "Label with the stylus",
  inkLabelAbout:
    "Write the label with the mouse, a stylus or a finger. It will fit the node frame.",
  inkLabelSheet: "Writing area",
  inkLabelClear: "Clear",
  inkLabelDone: "Done",
  inkLabelRemove: "Remove the label",

  homeEyebrow: "Notebook",
  homeTitleBefore: "One ",
  homeTitleWord: "Kajet",
  homeTitleAfter: " for your phone, tablet and browser.",
  homeLead:
    "Handwriting, text, mind maps and code in one notebook. You write in the app " +
    "and do the same in the browser, on the same account.",
  haveInviteCode: "I have an invite code",
  downloadForAndroid: "Get it for Android",
  latestRelease: "Latest release of the app",
  skipToContent: "Skip to content",
  homeKindsTitle: "Four kinds of notes",
  homeKindsIntro: "You open every kind in the app and on the website. They all sit in one library.",
  homeKindHandTitle: "Handwriting",
  homeKindHandBody:
    "Pen, fineliner, highlighter, eraser and shapes. On a tablet you write with a " +
    "stylus, and on the website you can edit a note with a mouse or a finger. The " +
    "ink colours are the same in both.",
  homeHandPicture:
    "A little house drawn crookedly in ink on a sheet of paper; the top of the roof with " +
    "its chimney and the smoke reach past the edge of the sheet",
  homeKindTextTitle: "Text",
  homeKindTextBody:
    "Headings, task lists, quotes, tables and photos inside the note. All from a single " +
    "bar above the writing area.",
  homeTextPicture:
    "Three lines of handwriting in ink, with a sweeping underline below the last word",
  homeKindMapTitle: "Mind map",
  homeKindMapBody:
    "You join nodes into branches and spread them over the page. Tab adds a branch, " +
    "Delete removes a node.",
  homeKindCodeTitle: "Code",
  homeKindCodeBody:
    "A code file lives in a note and you run it on the server. More than ten " +
    "languages, from Python to SQL.",
  homeCodePicture:
    "A sheet lying askew with a Python console on it: a print command with the words " +
    "Hello World, and the same Hello World printed below",
  homeWhereTitle: "Where should your notes live?",
  homeNoAccountTitle: "Without an account",
  homeNoAccountBody:
    "The app works without signing in. Notes stay on the device, in a folder you " +
    "pick, as plain files. None of them is sent to the server.",
  homeWithAccountTitle: "With an account",
  homeWithAccountBody:
    "Notes go to the server. You open them on the website and in the app, and " +
    "after a change of phone or tablet they come back on their own. The bin, " +
    "folders and favourites are shared too.",
  homeAiTitle: "The KajetAI assistant",
  homeAiBody:
    "Write in a plain sentence what should change in the note. KajetAI shortens a " +
    "lecture, tidies up a list, writes the missing paragraph, fixes a bug in the code or " +
    "adds a branch to a mind map. If it does not understand something, it asks instead " +
    "of guessing. You undo the result with one button.",
  homeAiConsent:
    "The assistant is not available to everyone yet – your account must be given " +
    "access. You must also agree to let a Google language model read your note. " +
    "Without that agreement KajetAI does nothing, and it never looks at " +
    "handwritten notes.",
  homeAiPrivacy: "See what exactly gets sent",
  homeAiPicture:
    "A drawing: a page with three lines of writing, one of them crossed out with a new " +
    "one written above it; three sparks beside the page",
  homeShareTitle: "Sharing",
  homeShareBody:
    "You share a note with a link or send it to an email address. Anyone can read " +
    "an open link in a browser, with no account and no app. The recipient gets a " +
    "read-only preview, and email sharing goes to a person with an account on this " +
    "server.",
  homeDownloadTitle: "The app for Android",
  homeStepOne: "Download the file to your phone.",
  homeStepTwo: "Allow installing from outside the Play Store. The phone will ask on its own.",
  homeStepThree: "Open the downloaded file and you are done.",
  homeDownloadFacts:
    "Works from Android 8.0 upwards. The download page lists the release notes " +
    "and older releases.",
  homeDownloadPage: "Open the download page",
  homeDownloadFile: "Download the file",
  homeInviteTitle: "An account by invitation",
  homeInviteBody:
    "You create an account only with an invite code. You get the code from whoever runs " +
    "the server.",

  metaSharedNote: "Shared note – Kajet",
  linkEyebrow: "Link",
  cannotShowNote: "This note cannot be shown",
  sharedNoteCaption: "shared note",
  mayChangeIt: "you may make changes",
  readOnlyMark: "read only",
  openAsOwner: "Open it as the owner",
  printNote: "Print",
  printClose: "Close",
  printTooLarge: "This note is too large to print from the website. Download the file and print it on your own computer.",
  codeRunOwnerOnly:
    "Only the person the note belongs to can run the code. Saving works as usual.",
  thisIsAKajetNote: "This is a note from Kajet.",
  liveNow: "Connected",
  liveNowHint: "Other people’s changes show up here right away, without reloading.",
  liveConnecting: "Connecting…",
  liveOffline: "Offline – other people’s changes will arrive once you are back online",
  liveAlsoHere: "In this note now:",
  liveChangeFrom: "Change from:",
  liveGone: "This note is gone or your access was taken back. What you see here will not be saved.",
  liveAppMark: "app",
  sharedFolderCaption: "shared folder",
  sharedFolderEmpty: "There is nothing in this folder yet.",
  sharedByWord: "Shared by:",
  openInApp: "Open in the Kajet app",
  addedToLibrary: "This is now in your library – you will also find it in the Kajet app.",
  backToSharedFolder: "Back to the folder",
  sharedWithMe: "Shared with me",
  sharedWithMeAbout:
    "Notes and folders shared with you by name. They appear here once you open the " +
    "link from the invitation.",
  sharedMark: "shared",
  removeFromShared: "Remove from Shared with me",
  removedFromShared: "Removed from your list. The link still works – open it again to bring it back.",
  shareThisFolder: "Share folder",
  shareFolderAbout:
    "They will see the folder with its subfolders and everything in it – including " +
    "notes added later. With editing rights they can also add and delete notes " +
    "(deleted ones go to your bin).",
  folderSharingHeading: "Sharing a folder",
  newTextNoteHere: "New text note",
  acceptedMark: "accepted",
  seeWhatItIs: "See what it is about",

  metaConfirm: "Address confirmation – Kajet",
  emailAddressEyebrow: "Email address",
  goToSignIn: "Go to sign-in",
  backToRegister: "Back to registration",
  noLinkHeading: "No link",
  noLinkBody:
    "This address is incomplete. Open the whole link straight from the email you " +
    "were sent.",
  linkDeadHeading: "The link no longer works",
  linkDeadBody:
    "This link has already been used, or it is not valid. If your account works, just " +
    "sign in.",
  linkExpiredHeading: "The link has expired",
  linkExpiredBody:
    "The link was valid for a day. Sign in and ask for a new confirmation in your " +
    "account settings.",
  addressConfirmed: "Address confirmed",

  metaDownload: "Kajet for Android – download",
  toDownload: "Download",
  downloadLead:
    "A notebook for phone and tablet: handwriting, text, mind maps and code. Sign in with " +
    "the same account and the notes are the same here and in the app.",
  downloadWord: "Download",
  publishedWord: "published",
  whatChanged: "What changed",
  noAppYet: "The app is not here yet",
  noAppYetBody:
    "The administrator of this server has not published a release yet. The website works " +
    "as usual – you can open your notes in the browser.",
  howToInstall: "How to install it",
  howToInstallBody:
    "The file does not come from Google Play, so your phone will ask for " +
    "permission. After downloading, open the file and let the browser install apps " +
    "from this source – Android calls this “installing unknown apps”. For later " +
    "versions, download and open them the same way; your notes stay where they are.",
  olderVersions: "Older versions",

  metaRegister: "Create an account – Kajet",
  newAccountEyebrow: "New account",
  createAccountHeading: "Create your Kajet account",
  registerLead:
    "Accounts are created with a code from an administrator. If you do not have " +
    "one, ask the person who runs this server. Without an account you can still " +
    "write in the app – your notes then stay on the device.",
  haveAccountAlready: "Already have an account?",
  inviteCode: "Invite code",
  inviteCodePlaceholder: "e.g. KAJET-7QX2-9MB4",
  codeCameFromLink: "The code was filled in from your link.",
  loginOptional: "Login (you may leave this empty)",
  loginPlaceholder: "we will create one from your email address",
  loginIsVisible: "Your login is visible to people you share notes with.",
  atLeastEightChars: "At least eight characters.",
  repeatPassword: "Repeat the password",
  creatingAccount: "Creating the account…",
  createAccountButton: "Create the account",
  preferGoogle: "I would rather use a Google account",
  googleAccountEyebrow: "Google account",
  googleAccountAbout:
    "Enter the invite code. We will check it and then send you to Google. The " +
    "account is created for whichever address you sign in with there – you do not " +
    "need to enter it here.",
  checkingCode: "Checking the code…",
  onWithGoogle: "Continue with Google",

  metaNewPassword: "New password – Kajet",
  newPasswordEyebrow: "New password",
  setNewPasswordHeading: "Set a new password",
  newPasswordAbout:
    "After the change every device is signed out, so sign in again in the app on your " +
    "phone and tablet too.",
  saveNewPassword: "Save the new password",
  newPasswordLabel: "New password",
  linkDeadHeading2: "This link no longer works",
  linkOneHourAbout:
    "The link is valid for an hour and works once. Ask for a new one with the form below.",
  passwordEyebrow: "Password",
  forgotPasswordHeading: "I forgot my password",
  forgotPasswordAbout:
    "Enter the email address of your account. We will send you a link to set a new " +
    "password.",
  mailNotSetHere:
    "Email is not set up on this server, so no message will be sent. Ask an " +
    "administrator for help.",
  sendLinkButton: "Send the link",
  sendingWord: "Sending…",
  backToSignIn: "Back to sign-in",

  metaConnectDevice: "Connect a device – Kajet",
  appEyebrow: "App",
  noCodeHeading: "No code",
  noCodeAbout:
    "Open this page from the Kajet app with the “Sign in with Google” button. Without a " +
    "code from the app there is no way to connect the device.",
  ordinarySignIn: "Ordinary sign-in to the panel",
  mobileAppEyebrow: "Mobile app",
  connectDeviceHeading: "Connect a device",
  codeExpiredAbout:
    "This sign-in code has expired or has already been used. Go back to the app and start " +
    "signing in again.",
  signInDenied: "This sign-in was denied earlier.",
  openTheApp: "Open the app",
  orStayInPanel: "Or stay in the panel",
  deviceFallback: "Device",
  connecting: "Connecting…",
  denying: "Denying…",
  notMeDeny: "That was not me – deny it",
  afterApprovalAbout:
    "Once approved, the app signs itself in within a few seconds. You can also go " +
    "back to it with the “Open the app” button when it appears.",

  adminPanelLink: "Admin panel",
  profileEyebrow: "Profile",
  roleWord: "Role",
  roleAdmin: "Administrator",
  roleUser: "User",
  signInOnSite: "Sign-in on the website",
  viaPassword: "password",
  viaSession: "session (no password)",
  lastSignIn: "Last sign-in",
  notedNever: "not noted yet",
  accountSince: "Account since",
  noteList: "Note list",
  spaceEyebrow: "Storage",
  limitValidUntil: "limit valid until",
  spaceRunningOut:
    "You are running out of storage. Empty the bin, or ask an administrator for a " +
    "larger limit.",
  writingEyebrow: "Writing",
  howIWriteHere: "Writing on the website",
  writingLead:
    "These settings are saved with your account, so they apply in every browser. " +
    "Typeface, size and alignment apply to new notes. To change a note that is " +
    "already open, use the bar above the text.",
  saveSettings: "Save the settings",
  autoSaveTitle: "Autosave",
  autoSaveAbout:
    "On: the note saves itself when you stop writing. Off: you save it yourself, with the " +
    "“Save” button or Ctrl+S.",
  boldFontTitle: "Bolder text",
  boldFontAbout:
    "Heavier text in the writing area – easier to read. The note itself stays as it is.",
  fontOfNewNote: "Typeface of a new note",
  textSizeLabel: "Text size",
  zeroMeansDefault: "Zero means the default",
  alignmentLabel: "Alignment",
  deviceTokensEyebrow: "Device tokens",
  tokenSignIn: "Signing in with a token",
  tokenSignInAbout:
    "In the app an email address and a password are usually enough. A token helps " +
    "when the account was created through Google and has no password yet – or when " +
    "you would rather not type your password on someone else’s device.",
  issueToken: "Issue a token",
  issuingToken: "Issuing…",
  deviceName: "Device name",
  deviceNamePlaceholder: "e.g. phone, tablet, laptop",
  lastUseWord: "last used",
  saveName: "Save the name",
  issuedWord: "issued",
  neverUsed: "never used",
  revokeToken: "Revoke",
  confirmRevokeToken:
    "Revoke this token? The app on that device will ask you to sign in again.",
  revokeAllTokens: "Revoke every token",
  confirmRevokeAll: "Revoke every token? Each device will have to sign in again.",
  noTokensYet:
    "No tokens yet. Issue one if you sign in to the app without a password.",
  loginEyebrow: "Login",
  accessEyebrow: "Access",
  saveLogin: "Save the login",
  passwordChangeAbout:
    "Changing your password signs the account out everywhere: this browser, other " +
    "browsers, and every device with the app. Right after the change you sign in with the " +
    "new password.",
  passwordSetAbout:
    "This account has no password yet (it was created through Google). Set one if you want " +
    "to sign in to the mobile app with an address and password instead of a token. Setting " +
    "a password signs the account out everywhere.",
  changePasswordButton: "Change the password",
  setPasswordButton: "Set a password",
  currentPassword: "Current password",
  repeatNewPassword: "Repeat the new password",
  signOutEyebrow: "Signing out",
  signOutAbout:
    "An ordinary sign-out affects only this browser – other browsers and the apps " +
    "on your devices stay signed in.",
  signOutThisBrowser: "Sign out of this browser",
  signOutEverywhere: "Sign out everywhere",
  signOutEverywhereTitle: "Signs out of every device at once",
  signOutEverywhereAbout:
    "“Sign out everywhere” signs you out of every browser and revokes every app " +
    "token – exactly what happens when you change your password. Notes saved on " +
    "your devices stay where they are.",

  metaAdmin: "Admin panel – Kajet",
  adminCaption: "admin panel",
  adminOverview: "Overview",
  adminAccounts: "Accounts",
  adminCodes: "Invite codes",
  adminApp: "App",
  adminLog: "Log",
  serverState: "Server state",
  statAccounts: "Accounts",
  statNotes: "Notes",
  statNotesNote: "outside the bin",
  statSpace: "Space used",
  statSpaceNote: "across all accounts",
  statFreeCodes: "Unused codes",
  statFreeCodesNote: "still valid",
  lastWeekEyebrow: "Last seven days",
  statNewAccounts: "New accounts",
  statNotesToday: "Notes today",
  statCrashes: "App crashes",
  statFreeSpace: "Free space",
  statFreeSpaceNote: "on the server disk",
  unknownWord: "unknown",
  worthCheckingEyebrow: "Worth checking",
  serverNearlyFullTitle: "The server is nearly full",
  diskUnderLimitTitle: "The disk has less room than the server limit",
  mailOffTitle: "Outgoing mail is not set up",
  noSmtpHint:
    "Without SMTP, invitations, confirmations and sharing notifications do not go out. " +
    "Links can still be copied from the website.",
  googleOffTitle: "Google sign-in is disabled",
  googleEnvHint: "Fill in AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET in the .env file.",
  noReleaseTitle: "The app is not published",
  noReleaseHint:
    "Until something is here, the /download page tells visitors the app is not available " +
    "yet. You publish it under the “App” tab.",
  codeOffTitle: "Running code does not work",
  codeOffHint:
    "While this does not work, the app tells users that running is unavailable. Code can " +
    "still be written and saved.",
  issueInviteCode: "Issue an invite code",
  manageAccounts: "Manage accounts",
  publishApp: "Publish the app",

  accountsLead:
    "A quota of zero means unlimited space. A quota set for a number of days " +
    "reverts to the previous value when the time is up.",
  searchAccountPlaceholder: "Login or email…",
  clearWord: "Clear",
  tagAdministrator: "administrator",
  tagBlocked: "blocked",
  tagNoCodeRunning: "no code running",
  tagAiAllowed: "KajetAI",
  accountSinceShort: "account from",
  blockReasonLabel: "Reason for the block",
  quotaSection: "Space quota",
  setQuota: "Set the quota",
  quotaInMb: "Quota in MB",
  forHowManyDays: "For how many days",
  quotaHint:
    "The same rule as on an invite code: 0 is “nothing”, −1 is “no limit”. So 0 MB " +
    "is an account with no space, −1 MB is space without a limit, and −1 days is a " +
    "permanent limit.",
  changeLogin: "Change the login",
  newLogin: "New login",
  changeEmail: "Change the email",
  newEmail: "New email address",
  sendPasswordLink: "Send a password-change link",
  setPasswordForUser: "Set a password",
  atLeast8Placeholder: "At least 8 characters",
  unblockAccount: "Unblock the account",
  blockAccount: "Block the account",
  blockReasonPlaceholder: "Reason (optional)",
  blockReasonAria: "Reason for the block",
  adminAccountEyebrow: "Administrator account",
  adminAccountFromServer:
    "The panel does not change this account. An administrator’s rights, password " +
    "and address are set on the server only.",
  takeCodeRunning: "Disable code running",
  allowCodeRunning: "Enable code running",
  takeAiAccess: "Revoke KajetAI access",
  allowAiAccess: "Grant KajetAI access",
  aiSection: "KajetAI",
  aiDailyLimitLabel: "Requests per day",
  setAiLimit: "Set the limit",
  aiLimitHint: "Zero means the default limit.",
  aiNoUsageYet: "This account has not asked for anything yet.",
  recomputeStorage: "Recalculate used storage",
  deleteAccount: "Delete the account",

  newCodeEyebrow: "New code",
  issueInviteCodeHeading: "Issue an invite code",
  codesLead:
    "A one-seat code is an ordinary invitation for one person. More seats help when you " +
    "invite a whole class with a single code.",
  issueCode: "Issue the code",
  issuingCode: "Issuing…",
  howManyAccounts: "How many accounts",
  codeNumbersRule:
    "In every field below these two numbers mean the same thing: 0 is “nothing”, −1 is " +
    "“no limit”. Anything else is an ordinary number.",
  seatsHint: "−1: any number of times",
  quotaMbLabel: "Space quota in MB",
  codeQuotaHint: "0: no space · −1: no limit",
  validDaysHint: "−1: no deadline",
  codeAiPerDayLabel: "KajetAI: requests a day",
  codeAiPerDayHint: "0: no assistant. You can change the number later in the list of accounts.",
  columnCodeGrants: "Grants",
  noSpaceAtAll:
    "This account has no space granted yet, so nothing will be saved on the server. " +
    "Ask whoever runs the server for some.",
  validForDaysLabel: "Valid for (days)",
  mailNotSetCodes:
    "Email is not set up, so no message will be sent. You can copy the link from " +
    "the list below.",
  descriptionForYou: "Description (for you)",
  descriptionPlaceholder: "e.g. class 2B, September",
  issuedCodes: "Issued codes",
  noCodesYet: "No codes yet. Issue the first one with the form above.",
  columnCode: "Code",
  columnUse: "Use",
  columnValidTo: "Valid until",
  columnDescription: "Description",
  copyCode: "Copy the code",
  tagSpent: "used up",
  tagExpired: "expired",
  tagFree: "unused",
  usedByWord: "used by",
  defaultWord: "default",
  confirmDeleteCode:
    "Delete this code? Anyone who has not used it yet will not get an account.",

  logLead: "The last two hundred administrator actions.",
  logEmpty: "The log is empty. Entries appear after the first action in the panel.",
  columnWhen: "When",
  columnWho2: "Who",
  columnAction: "Action",
  columnDetails: "Details",
  deletedAccount: "account deleted",

  adminCrashes: "Crashes",
  metaAdminCrashes: "App crashes – Kajet",
  crashesLead:
    "Reports from the Android app. The same crash reported many times appears in " +
    "one row.",
  crashesEmpty: "No crash report has arrived yet.",
  columnHowMany: "How many",
  columnDevice: "Device",
  crashShowReport: "Show the whole report",
  crashNoAccount: "no account",

  metaAdminApp: "Android app – Kajet",
  newReleaseEyebrow: "New release",
  publishAppHeading: "Publish the app for download",
  publishAppLead:
    "The uploaded file goes to the download page, where anyone who wants Kajet on their " +
    "phone can get it. The app checks the release number on the server and tells the user " +
    "when an update is available.",
  publishedReleases: "Published releases",
  noReleasesYet:
    "No releases yet. The download page tells visitors that the app is not available for " +
    "download yet.",
  columnVersion: "Version",
  columnFile: "File",
  columnDownloads: "Downloads",
  columnPublished: "Published",
  releaseNumberWord: "release number",
  tagDownloadable: "downloadable",
  publishedByWord: "published by",
  makeCurrent: "Publish",
  confirmDeleteRelease: "Delete this release? The file will disappear from the server disk.",
  apkFileLabel: "App file (APK)",
  versionLabel: "Version",
  versionPlaceholder: "e.g. 1.4.2",
  versionHint: "The number people see – the same as versionName in the app.",
  releaseNumberLabel: "Release number",
  releaseNumberHint:
    "The number read from the file. The app uses it to tell that it is out of date, so it " +
    "cannot be changed here.",
  readFromFile: "read from the file",
  couldNotReadRelease:
    "The version could not be read from this file. Type the release number and the version " +
    "by hand, exactly as they are in the app – otherwise nobody gets an update notice.",
  whatChangedLabel: "What changed",
  releaseNotesPlaceholder: "You may leave this empty. People downloading see this text.",
  replacePreviousHint:
    "Only this one release then remains. Untick it if you want to be able to go back to " +
    "the previous one.",
  publishRelease: "Publish the release",
  nginxTooBig:
    "Nginx rejected the file as too big. Raise client_max_body_size in its settings.",
  connectionDropped2: "The connection dropped while uploading.",
  uploadAborted: "Upload cancelled.",
  pickApkFile: "Choose the APK file with the app.",
  sendingFileStage: "Uploading the file…",
  savingReleaseStage: "Saving the release…",
  uploadFailed: "The upload failed.",

  metaSignIn: "Sign in – Kajet",
  signInEntrance: "Sign-in",
  signInLead:
    "Once you sign in you will see your notes, and you can read and edit them here.",
  signInWithGoogleButton: "Sign in with Google",
  googleInAppHint:
    "In the app you can sign in with Google, with a password, or with a token from your " +
    "account page.",
  noAccountAsk: "No account yet?",
  registerOnCode: "Create one with an invite code",
  signInBlocked: "This account has been blocked. Contact an administrator.",
  signInCodeRequired:
    "There is no account for this address yet. A new Google account is created on " +
    "the registration page: enter the code from your administrator there, and we " +
    "will take you to Google as soon as it has been verified.",
  signInNotLinked:
    "This address is already used for password sign-in. Sign in with your password, and " +
    "you can link Google afterwards.",
  signInConfiguration:
    "Google sign-in does not work on this server. Sign in with a password, or " +
    "contact an administrator.",
  signInAccessDenied: "Google did not allow the sign-in, or this account has no access.",
  signInOAuthStart: "Google sign-in could not be started. Try again.",
  signInOAuthCallback:
    "Google did not finish the sign-in. Try again. If it keeps happening, contact " +
    "an administrator – this is a setting on the server side.",
  signInOAuthCreate:
    "The account could not be created through Google. Try again, or create one with a " +
    "password on an invite code.",
  signInInterrupted: "The sign-in was interrupted. Try again.",
  signInVerification: "The sign-in link has expired or has already been used.",
  signInDefault: "Could not sign in. Try again.",
  byeEverywhere:
    "Signed out on every device. The apps on your phone and tablet will ask you to sign " +
    "in again. Notes saved on those devices stayed where they were.",
  byePasswordChanged:
    "Password changed. For safety the account was signed out everywhere – sign in with the " +
    "new password.",
  byePasswordSet:
    "Password set. Sign in with it now; you will use the same password in the phone app.",
  siteDescription:
    "A notebook for your phone, tablet and browser. Handwriting, text, mind maps " +
    "and code – all in one place.",
  sendStraightTo: "Send it straight to an address",
  searchAccountLabel: "Search accounts",
  deleteOlderReleases: "Delete older releases – from the database and the disk",

  apiDbBehind:
    "The server is being updated and is not taking notes right now. Your notes on " +
    "the device are safe. If it lasts, contact an administrator.",
  apiNoDatabase: "The server cannot reach its database. Try again in a moment.",
  apiUnexpected: "Unexpected server error.",
  apiCrashTooOften: "Too many crash reports at once. Try again in a few minutes.",
  apiCrashTooBig: "The crash report is too big.",
  apiCrashUnreadable: "The crash report cannot be read.",
  apiVersionTooOften: "Too many update checks at once. Try again in a few minutes.",
  apiNotSignedIn: "You are not signed in. Sign in from the app settings.",
  apiTokenDead: "This token no longer works. Sign in again.",
  apiTokenExpired: "The token has expired. Sign in again.",
  apiAccountBlocked: "This account has been blocked. Contact an administrator.",
  apiIdentityFailed: "Your identity could not be confirmed.",
  apiMustSignIn: "You have to sign in.",
  apiNoteNotYours: "This note belongs to someone else.",
  apiFolderNotYours: "This folder belongs to someone else.",
  apiLinkDead: "This link no longer works, or the note has been deleted.",
  apiLinkExpired: "This link has expired. Ask for a new one.",
  apiShareReadOnly: "This link allows reading only, so the changes have not been saved.",
  apiSharedByName:
    "This note is shared by name. Sign in with the address the message was sent to.",
  apiSharedToSomeoneElse: "This note is shared with someone else. Sign in with the right address.",
  apiSignInToOpen: "You have to sign in to open this note.",
  ownerWord: "Owner",
  guestWord: "Guest",
  unknownDeviceWord: "Unknown device",
  apiChallengeGone: "This sign-in code does not exist, or it has expired.",
  apiChallengeExpiredAskApp: "This sign-in code has expired. Ask the app for a new one.",
  apiChallengeDenied: "This sign-in was denied.",
  apiChallengeOtherAccount: "This code has already been approved on another account.",
  apiChallengeExpired: "This sign-in code has expired.",
  apiChallengeWrongAccount: "This code belongs to another account.",
  apiPreviewBelow: "The preview is below the code area.",
  apiRunningOff: "Running code is disabled on this server.",
  apiRunFailed: "The program could not be started.",
  apiRunnerBroken: "Running code does not work on this server. The details are in the server log.",
  apiInstallDocker: "Install Docker, or disable running in the server settings.",
  apiNoDockerRights: "The account Kajet runs as has no permission to use Docker. ",
  apiNoDocker:
    "Docker is not installed on this server, and without it Kajet does not run " +
    "other users’ code. ",
  apiAddToDockerGroup: "Add it to the docker group and restart the server.",
  apiOffInServerSettings: "Disabled in the server settings.",
  apiRunnerReady: "Ready to run code.",
  apiConflict:
    "This note changed somewhere else. Your change was not saved, so nothing is lost.",
  apiNoteWithoutBody:
    "The server did not get the content of this note. Update the app and sync again.",
  apiTrashFirst: "Move the note to the bin first, then you can delete it permanently.",
  apiGiveAttachmentName: "Enter the attachment name.",
  apiNoSuchAttachment: "There is no such attachment.",
  apiNoSuchAccount: "There is no such account.",
  apiFileGoneFromDisk: "That file is gone. Contact an administrator.",
  apiNoSuchCode: "There is no such code. Copy it again, character for character.",
  apiCodeExpired: "This code has expired. Ask an administrator for a new one.",
  apiCodeUsedUp: "This code has already been used up. Ask an administrator for a new one.",
  apiBadRequest: "The request could not be processed. Try again.",
  apiGiveDeviceName: "Enter a device name.",
  apiSignInDenied: "This sign-in was denied in the browser. If you want to sign in, start again.",
  apiCodeExpiredOrUsed:
    "The sign-in code has expired or has already been used. Try again from the app.",
  apiGiveEmailAndPassword: "Enter an email address and a password.",
  apiWrongCredentials: "Incorrect email address or password.",
  apiUploadUnreadable: "The uploaded file could not be read.",
  apiFileKindRefused: "That kind of file is not accepted. Send a photo or a drawing.",
  apiFileContentMismatch:
    "The file content does not match its kind. Send a photo or a drawing.",
  apiFileSaveFailed: "The file could not be saved.",
  apiGiveAttachmentToDelete: "Enter the name of the attachment to delete.",
  apiUnknownShape:
    "This version of the app is newer than the server. Ask an administrator to update the server.",
  apiNoteUnknownShape:
    "The server cannot save a note like this yet. Ask an administrator to update the server.",
  apiFolderUnknownShape:
    "The server cannot save a folder like this yet. Ask an administrator to update the server.",
  apiNoteNotOnServer: "This note is not on the server yet. Sync it and try again.",
  apiLoginCodeMissing: "The sign-in code is missing.",
  actGiveInviteCode: "Enter the invite code.",
  apiFileEmpty: "The file is empty.",
  apiNoSuchNoteOnServer: "There is no such note on the server.",
  apiFileOrNameMissing: "The file or its name is missing.",
  apiCodeRunningOffForAccount: "An administrator disabled code running on this account.",
  apiCodeRunningOffKeepWriting:
    "An administrator disabled code running on this account. You can still write " +
    "and save code.",
  apiGiveLanguageAndCode: "Choose a language and enter the code to run.",
  apiNothingToRun: "There is nothing to run.",
  apiUnknownAddress:
    "This server does not have that feature. Update the app, or check the server address " +
    "in settings.",
  apiAiNoConsent:
    "KajetAI sends the content of the note to Google and needs your consent. You confirm " +
    "it in account settings.",
  apiAiWrongKind:
    "KajetAI works on text notes, mind maps and code. There is nothing to read in a " +
    "handwritten one.",
  apiAiNoInstruction: "Write what KajetAI should change in the note.",
  apiAiTimeout: "KajetAI did not answer in time. The note was left untouched – try again.",
  apiAiBusy:
    "Google is not taking any more requests from KajetAI today. Try later – the note was " +
    "left untouched.",
  apiAiOverloaded:
    "Google is overloaded right now and did not answer KajetAI. Try again in a few " +
    "minutes – the note was left untouched.",
  apiAiBroken: "KajetAI could not reach Google. The note was left untouched.",
  apiAiNoAnswer: "KajetAI proposed no change. Try writing the instruction differently.",
  apiAiHistoryCleared: "The conversation with KajetAI about this note has been cleared.",
  // Napisy przepisane znak w znak z aplikacji (Words.kt), żeby obie strony
  // mówiły w tej sprawie jednym zdaniem.
  aiTitle: "KajetAI",
  aiHint: "What should change in this note?",
  aiAsk: "Ask",
  aiWorking: "KajetAI is working on the note…",
  aiUndo: "Undo the change",
  aiUndone: "Change undone.",
  aiUndoFailed: "Could not undo it. The note stayed as KajetAI left it.",
  aiNoteNotSavedYet:
    "This note could not be saved, so KajetAI has nothing to read yet. Save it and try again.",
  aiQuestionLabel: "KajetAI asks",
  aiHistoryTitle: "Earlier instructions",
  aiHistoryEmpty: "Nothing has been asked about this note yet.",
  aiForgetHistory: "Clear the conversation",
  aiNeedsConsent:
    "KajetAI sends the content of the note to Google and needs your consent. The model is " +
    "free, so Google may use what is sent to train its models.",
  aiGoToAccount: "Go to account settings",
  aiConsentSection: "KajetAI assistant",
  aiConsentWhatHappens:
    "When you ask KajetAI for a change, the content of the note – all the text, the code, " +
    "or the labels in the map nodes – will be sent to Google, because it is their model " +
    "that makes the change. Handwriting and photographs are not sent.",
  aiConsentTraining:
    "The model is free, so Google may use what is sent to train its models, and a Google " +
    "employee may read it. Do not send notes that are meant to stay private.",
  aiConsentVoluntary:
    "The consent is voluntary and you can withdraw it at any time. Without it KajetAI does " +
    "not work, and the rest of Kajet works as before.",
  aiConsentGiven: "Consent to sending note content to Google has been given.",
  aiConsentAgree: "I agree",
  aiConsentWithdraw: "Withdraw consent",
  aiConsentWithdrawn: "Consent withdrawn. Your conversations with KajetAI have been deleted.",
  aiNoQuestionAsked: "KajetAI wanted to ask something but gave no question.",
  aiUnknownTool: "KajetAI tried to use a tool that is not available for this note.",
  aiTextUnsavable: "KajetAI returned the content in a format that cannot be saved.",
  aiTextUnchanged: "KajetAI changed nothing in the note.",
  aiCodeUnsavable: "KajetAI returned the code in a format that cannot be saved.",
  aiCodeUnchanged: "KajetAI changed nothing in the code.",
  aiMapUnsavable: "KajetAI returned the map changes in a format that cannot be saved.",
  aiCodeNoteUnreadable: "The code note could not be read.",
  aiMindMapUnreadable: "The mind map could not be read.",
  aiMapNoOperations: "KajetAI gave no change to make.",
  aiMapNodeUnnamed: "KajetAI did not name the node it was adding.",
  aiMapNewNodeLoose: "KajetAI wanted to add a node connected to nothing.",
  aiMapNodeUnderItself: "KajetAI wanted to attach a node to itself.",
  aiMapNodeUnderOwnBranch: "KajetAI wanted to move a node under its own branch.",
  aiMapAddedNodeLoose: "KajetAI left the node it added with no link to the rest of the map.",
  aiMapNodeWithoutName: "After this change the map would hold a node without an identifier.",
  aiMapTwoSameLinks: "After this change the map would have two identical links.",
  aiMapLinkToNowhere: "After this change the map would keep a link to a node that is gone.",
  aiMapSelfLink: "After this change the map would have a node linked to itself.",

  apiServerBusy: "The server is busy running other users' code right now.",
  apiTryInSeconds: "Try again in a few seconds.",
  apiNotAnApk: "That does not look like an APK. Choose the file with the app.",
  apiUploadFailed: "The file could not be received. Try again.",
  apiCannotRunLanguage: "Kajet cannot run this language on this server.",
  apiNotAProgram: "is not a program to run, but a page to look at.",
  apiGoogleNoEmail: "Google did not return an email address.",
  apiNoInviteForGoogle: "No valid invite code for a new Google account.",

  actTokenRevoked: "Token revoked. The app on that device will ask you to sign in again.",
  actNoSuchToken: "There is no such token any more.",
  actGiveDeviceName: "Enter a device name.",
  actNoTokensToRevoke: "There are no tokens to revoke.",
  actSavedAutosaveOn: "Saved. Autosave is on.",
  actSavedAutosaveOff: "Saved. Autosave is off.",
  actPasswordTooShort: "The new password must be at least eight characters.",
  actCheckWhatYouTyped: "Check what you typed.",
  actPasswordsDiffer: "The new passwords do not match.",
  actGiveCurrentPassword: "Enter your current password.",
  actCurrentPasswordWrong: "The current password does not match.",
  actLoginRules:
    "A login can be 3 to 24 characters: lowercase letters, digits, dot, dash and underscore.",
  actLoginTaken: "That login is already taken.",
  actRestored: "Restored.",
  actDeletedForGood: "Deleted permanently.",
  actMovedToFolder: "Moved into the folder.",
  actTakenOutOfFolder: "Removed from the folder.",
  actGiveFolderName: "Enter a folder name.",
  actFolderNameTooLong: "The folder name is too long.",
  actLookChanged: "Appearance updated.",
  actMissingId: "No identifier.",
  actNoteInTrash: "The note is in the bin.",
  actTrashEmpty: "The bin is empty.",
  actNoSuchNote: "There is no such note.",
  actNotYourNote: "That is not your note.",
  actNoSuchFolder: "There is no such folder.",
  actUnknownAction: "Unknown action.",
  actNotAnEmail: "That does not look like an email address.",
  actPasswordMinEight: "The password must be at least eight characters.",
  actPasswordsDifferTwice: "The passwords do not match. Type the same password twice.",
  actEmailTaken: "There is already an account on this address. Sign in, or recover the password.",
  actLoginTakenPickAnother: "That login is already taken. Pick another.",
  actAccountCreated:
    "Account created. We sent a message to confirm the address. You can sign in " +
    "now.",
  actResetLinkSent:
    "If there is an account on this address, we sent a message with a link. Check your " +
    "inbox, and the spam folder too.",
  actLinkDeadAskNew: "This link no longer works. Ask for a new one.",
  actLinkExpiredHour: "The link was valid for an hour and has just expired. Ask for a new one.",
  actNoAccountOnAddress: "There is no account on this address any more.",
  actPasswordChangedEverywhere:
    "Password changed. For safety we signed out every device, so sign in again in the app too.",
  actSignInDenied: "Sign-in denied. The app will find out within a few seconds.",
  actNoFileArrived: "No file arrived.",
  actAdminOnly: "This action is for administrators only.",
  actAdminAccountFromServer: "This is an administrator account. It is changed on the server only.",
  actCheckNumbers: "Check the numbers you typed.",
  actCopyRegistrationLink: "Copy the registration link",
  actUnlimitedGiven: "The account was given unlimited space.",
  actNoSpaceGiven: "The account was left with no space – nothing will be saved on the server.",
  actLoginRulesAdmin:
    "A login can be 3 to 24 characters: lowercase letters, digits, dot, dash and underscore.",
  actBadLogin: "That login does not follow the rules listed under the field.",
  actAccountHasAddress: "The account already has this address.",
  actAddressOnAnother: "Another account already uses this address.",
  actConfirmationSent: " A confirmation request was sent to the new address.",
  actConfirmationFailed:
    "The confirmation email could not be sent – please pass the link on yourself.",

  actOnlyTextNotes: "On the website only text notes can be edited for now.",
  actRefreshAfterConflict: " Refresh the page and save again.",
  actNothingChanged: "The note is already saved.",
  actMindMapUnreadable: "The mind map could not be read.",
  actNotAMindMap: "That is not a mind map.",
  actHandwritingNeedsPage: "A handwritten note needs at least one page.",
  actHandwritingUnreadable: "The handwritten note could not be read.",
  actNotHandwriting: "That is not a handwritten note.",
  actLanguageUnsupported: "This language is not supported on the server.",
  actPickLanguage: "Choose a language.",
  actNoteDeletedForGood: "The note has been permanently deleted.",
  actAddedToFavorites: "Added to favourites.",
  actRemovedFromFavorites: "Removed from favourites.",
  actAttachmentDataMissing: "Kajet cannot tell which file this is. Refresh the page and try again.",
  actAttachmentGone: "That attachment is gone already.",
  actOnlyOwnNote: "You can only share a note of your own.",
  actShareMailFailed:
    "The share is ready, but the email could not be sent. Pass the link on " +
    "yourself:",
  actLinkReady: "The link is ready:",
  actShareGone: "That share is gone already.",
  actShareRevoked: "The share has been revoked. That link has stopped working.",
  actSavedNote: "Saved.",
  actNoteGone: "That note is gone. It may have been deleted, or it is in the bin.",
  actWhichNote: "Kajet cannot tell which note this is. Refresh the page and try again.",
  actPickFileFirst: "Choose a file to upload first.",
  actNotACodeFile: "This note is not a code file.",

  actCopyConfirmLink: "Copy the confirmation link",
  actResetMailFailed:
    "The email could not be sent. Pass the link on yourself – it is valid for an " +
    "hour.",
  actStorageRecomputed: "The used space has been recalculated.",
  actVersionExample: "A version looks like 1.4.2 or 2.0-beta.",
  actPickApkFirst: "Choose the APK file first.",
  actUploadLost: "The uploaded file was lost. Choose it again and upload it once more.",
  actCopyDownloadLink: "Copy the download link",
  actNoReleaseLeft: " There is no release left; the download page says so.",
  actDeviceWillSignIn: "should sign itself in within a few seconds.",
  actNoReleaseForDownload: "There is no release of the app yet. Look at the /download page.",
  actReleaseFileGone: "This release cannot be downloaded any more. Contact an administrator.",
  actWhichAccount: "Kajet cannot tell which account this is. Refresh the page and try again.",
  actWhichCode: "Kajet cannot tell which code to delete. Refresh the page and try again.",
  actCodeDeleted: "The code has been deleted.",
  actInviteMailFailed: "The message could not be sent – pass the link on yourself.",
  actNoSuchRelease: "That release is gone.",
  daysWord: "days",

  strokeOpacity: "Stroke opacity",
  fontLabel: "Typeface",
  tableWord: "Table",
  dividerWord: "Dividing line",
  clearColourHint: "Remove the colour – the text goes back to the page colour",
  themeLabel: "Page theme",
  themeSystem: "Same as the system",
  themeLight: "Light",
  themeDark: "Dark",

  signInTitle: "Sign in",
  emailAddress: "Email address",
  password: "Password",
  wrongCredentials: "Incorrect email address or password.",
  tooManyAttempts:
    "Too many failed sign-in attempts. For safety, wait a while and try again. " +
    "If you have forgotten your password, set a new one through “I forgot my password”.",
  forgotPassword: "I forgot my password",

  footerTerms: "Terms of service",
  footerPrivacy: "Privacy policy",
  metaTerms: "Terms of service – Kajet",
  metaPrivacy: "Privacy policy – Kajet",
  acceptTerms: "I accept the terms of service and the privacy policy.",
  mustAcceptTerms:
    "To create an account you have to accept the terms of service and the privacy policy.",

  footerContact: "Contact",
  metaContact: "Contact – Kajet",
  contactEyebrow: "Contact",
  contactHeading: "Write to us",
  contactLead:
    "A question, an idea, something not working? Fill in the form and your message " +
    "comes straight to us. We reply to the address you give.",
  contactNameLabel: "Name or nickname",
  contactSubjectLabel: "Subject",
  contactMessageLabel: "Your message",
  contactSendButton: "Send the message",
  contactSendingWord: "Sending…",
  contactSent: "Your message has been sent. Thank you – we will reply to the address you gave.",
  contactFillEverything: "Fill in every field and check the email address.",
  contactTooMany: "Too many messages in a short time. Wait a moment and try again.",
  contactFailed:
    "The message could not be sent. Try again in a moment or send us an email " +
    "instead.",
  contactNotSet: "The form is not available here yet. Please send us an email instead.",
  contactMailInstead: "Prefer plain email? Write to",
  contactCaptchaMissing: "First confirm in the box that you are not a robot.",
  contactCaptchaFailed: "We could not confirm that you are not a robot. Try again.",
  contactCaptchaUnavailable:
    "The box that checks you are not a robot could not load. Refresh the page and " +
    "try again, or send us an email instead.",

  deleteAccountEyebrow: "Delete account",
  deleteAccountLead:
    "Deleting an account takes two steps: first we send a code to your address, " +
    "then you type it in here. Once the code is entered, everything is deleted " +
    "immediately.",
  deleteAccountWhatGoes:
    "What will be deleted: every note with its contents, every attachment, " +
    "folders, shared links (they stop working immediately) and signed-in devices. " +
    "This cannot be undone. Export whatever you want to keep before you delete the " +
    "account.",
  sendDeletionCodeButton: "Send the code by email",
  sendingDeletionCode: "Sending the code…",
  deletionCodeSent:
    "The code has been sent to your account’s email address. It is valid for an " +
    "hour and works once.",
  deletionCodeLabel: "Code from the message",
  deletionCodeHint: "Eight characters, for example ABCD-EFGH. Letter case does not matter.",
  deleteAccountForever: "Delete account permanently",
  deletingAccount: "Deleting the account…",
  confirmDeleteAccount: "Delete the account with all your notes? This cannot be undone.",
  deletionGiveCode: "Type in the code from the message.",
  deletionCodeWrong: "Incorrect code. Check the message or send a new code.",
  deletionCodeExpired: "This code is no longer valid. Send a new one.",
  deletionTooManyTries: "Too many failed attempts. Wait fifteen minutes and try again.",
  deletionMailFailed:
    "The message with the code could not be sent. Try again in a moment – the account stays as it is.",
  byeAccountDeleted:
    "The account has been deleted together with all its notes. Thank you and see you around.",
};

/*
  Zdania z liczbą w środku.

  Polska liczba mnoga ma trzy postacie („1 notatka", „2 notatki", „5 notatek"),
  a 12-14 idzie inaczej niż 22-24. Sklejanie rzeczownika z końcówką w widoku
  daje zdania, których nikt by nie napisał - stoją więc tu, całe.
*/
function polishPlural(count: number, one: string, few: string, many: string): string {
  if (count === 1) return one;
  const last = count % 10;
  const twoDigits = count % 100;
  return last >= 2 && last <= 4 && (twoDigits < 12 || twoDigits > 14) ? few : many;
}

export function notesCount(words: Words, count: number): string {
  if (words.locale === "en-GB") return `${count} ${count === 1 ? "note" : "notes"}`;
  return `${count} ${polishPlural(count, "notatka", "notatki", "notatek")}`;
}

/** Zdanie o tym, że kosz opróżnia się sam - liczbę dni bierzemy z ustawień. */
export function trashKeptFor(words: Words, days: number): string {
  if (words.locale === "en-GB") {
    return `The bin empties itself: a note that has been here for more than ${days} ${days === 1 ? "day" : "days"} is permanently deleted, together with its files.`;
  }
  return `Kosz opróżnia się sam: notatka, która leży tu dłużej niż ${days} ${polishPlural(days, "dzień", "dni", "dni")}, znika na zawsze razem z plikami.`;
}

/**
 * Odliczanie przy wpisie kosza - te same zdania co w koszu aplikacji.
 * „Dziś" i „jutro" osobno; po polsku każda liczba od dwóch bierze „dni".
 */
export function disappearsIn(words: Words, days: number): string {
  if (days <= 0) return words.locale === "en-GB" ? "Disappears today" : "Zniknie dziś";
  if (days === 1) return words.locale === "en-GB" ? "Disappears tomorrow" : "Zniknie jutro";
  return words.locale === "en-GB" ? `Disappears in ${days} days` : `Zniknie za ${days} dni`;
}

/**
 * Rachunek pod notatką tekstową: „212 słów · 1177 znaków".
 *
 * Liczby idą przez toLocaleString z językiem strony, więc po polsku jest
 * „1 177", a po angielsku „1,177" - wcześniej licznik miał wpisane „pl-PL"
 * na sztywno i Anglik dostawał polski format razem z polskim słowem.
 */
export function noteTally(words: Words, wordCount: number, chars: number): string {
  const w = wordCount.toLocaleString(words.locale);
  const c = chars.toLocaleString(words.locale);
  if (words.locale === "en-GB") {
    return `${w} ${wordCount === 1 ? "word" : "words"} · ${c} ${chars === 1 ? "character" : "characters"}`;
  }
  return (
    `${w} ${polishPlural(wordCount, "słowo", "słowa", "słów")} · ` +
    `${c} ${polishPlural(chars, "znak", "znaki", "znaków")}`
  );
}

/* Zdania paska zaznaczania w spisie notatek. */

export function selectedNotes(words: Words, count: number): string {
  if (words.locale === "en-GB") {
    if (count === 0) return "Nothing selected";
    return `${count} ${count === 1 ? "note" : "notes"} selected`;
  }
  // „Zaznaczono: 0 notatek" brzmi jak usterka licznika, a nie jak stan.
  if (count === 0) return "Nic nie zaznaczono";
  const noun = polishPlural(count, "notatka", "notatki", "notatek");
  return `Zaznaczono: ${count} ${noun}`;
}

export function bulkTrashedMsg(words: Words, count: number): string {
  if (words.locale === "en-GB") {
    return `${notesCount(words, count)} moved to the bin. You can restore them from there.`;
  }
  const went = polishPlural(count, "trafiła", "trafiły", "trafiło");
  return `${notesCount(words, count)} ${went} do kosza. Możesz je stamtąd przywrócić.`;
}

export function bulkMovedMsg(words: Words, count: number, folder: string | null): string {
  if (words.locale === "en-GB") {
    return folder
      ? `${notesCount(words, count)} moved to “${folder}”.`
      : `${notesCount(words, count)} removed from their folders.`;
  }
  const went = polishPlural(count, "trafiła", "trafiły", "trafiło");
  return folder
    ? `${notesCount(words, count)} ${went} do folderu „${folder}”.`
    : `${notesCount(words, count)} ${went} poza foldery.`;
}

/** Ile z zaznaczonych nie dało się ruszyć. Reszta poszła. */
export function bulkPartlyFailedMsg(words: Words, failed: number, total: number): string {
  if (words.locale === "en-GB") {
    return `${total - failed} of ${total} done, ${failed} failed.`;
  }
  return `Wykonano ${total - failed} z ${total}, ${failed} się nie udało.`;
}

export function trashEmptiedMsg(words: Words, count: number): string {
  if (words.locale === "en-GB") {
    return `Bin emptied (${count}).`;
  }
  return `Opróżniono kosz (${count}).`;
}

export function trashEmptiedPartlyMsg(words: Words, deleted: number, failed: number): string {
  if (words.locale === "en-GB") {
    return `Bin partly emptied: ${deleted} deleted, ${failed} failed.`;
  }
  return `Kosz opróżniono częściowo: usunięto ${deleted}, nie udało się usunąć ${failed}.`;
}

export function folderCreatedMsg(words: Words, name: string): string {
  if (words.locale === "en-GB") {
    return `Folder “${name}” created.`;
  }
  return `Folder „${name}” utworzony.`;
}

export function folderRenamedMsg(words: Words, name: string): string {
  if (words.locale === "en-GB") {
    return `Name changed to “${name}”.`;
  }
  return `Nazwa zmieniona na „${name}”.`;
}

export function attachmentsCount(words: Words, count: number): string {
  if (words.locale === "en-GB") {
    return `${count} ${count === 1 ? "attachment" : "attachments"}`;
  }
  return `${count} ${polishPlural(count, "załącznik", "załączniki", "załączników")}`;
}

/**
 * Ile razy użyto kodu zaproszenia. Kod bez ograniczeń nie ma „z ilu", więc
 * mówi tylko o użyciach - „0 z bez limitu" nie jest zdaniem.
 */
export function seatsUsed(words: Words, used: number, seats: number): string {
  if (seats < 0) {
    return words.locale === "en-GB"
      ? `used ${used} times, no limit`
      : `użyto ${used} razy, bez ograniczeń`;
  }
  return `${used} ${words.ofWord} ${seats}`;
}

/** Znacznik przy kodzie zaproszenia: „KajetAI, 20 dziennie". */
export function aiPerDayTag(words: Words, perDay: number): string {
  return words.locale === "en-GB"
    ? `KajetAI, ${perDay} a day`
    : `KajetAI, ${perDay} dziennie`;
}

export function foldersCount(words: Words, count: number): string {
  if (words.locale === "en-GB") return `${count} ${count === 1 ? "folder" : "folders"}`;
  return `${count} ${polishPlural(count, "folder", "foldery", "folderów")}`;
}

export function devicesCount(words: Words, count: number): string {
  if (words.locale === "en-GB") return `${count} ${count === 1 ? "device" : "devices"}`;
  return `${count} ${polishPlural(count, "urządzenie", "urządzenia", "urządzeń")}`;
}


export function folderDeleteWarning(words: Words, name: string, count: number): string {
  if (count === 0) {
    return words.locale === "en-GB"
      ? `Delete the folder \u201c${name}\u201d?`
      : `Usunąć folder \u201e${name}\u201d?`;
  }
  return words.locale === "en-GB"
    ? `Delete the folder \u201c${name}\u201d? ${notesCount(words, count)} will be left ` +
        "without a folder – nothing is lost."
    : `Usunąć folder \u201e${name}\u201d? ${notesCount(words, count)} ` +
        `${polishPlural(count, "zostanie", "zostaną", "zostanie")} bez folderu – ` +
        "nic nie przepadnie.";
}

/** Blokada konta z powodem wpisanym przez administratora. */
export function accountBlockedWith(words: Words, reason: string): string {
  return words.locale === "en-GB"
    ? `This account has been blocked: ${reason}`
    : `To konto zostało zablokowane: ${reason}`;
}

/** Podpowiedź przy przycisku motywu: „Motyw: jasny". */
export function themeOf(words: Words, name: string): string {
  return words.locale === "en-GB"
    ? `Theme: ${name.toLowerCase()}`
    : `Motyw: ${name.toLowerCase()}`;
}

/** Brakuje miejsca na koncie: ile zajęte z ilu. */
export function outOfSpaceReason(words: Words, used: string, quota: string): string {
  return words.locale === "en-GB"
    ? `Your account is out of space. ${used} of ${quota} used. Empty the bin, or ask an ` +
        "administrator for a larger limit."
    : `Brakuje miejsca na koncie. Zajęte ${used} z ${quota}. Opróżnij kosz albo poproś ` +
        "administratora o większy limit.";
}

/*
  Miejsce skończyło się na całym serwerze, nie na koncie.

  Osobne zdanie od `outOfSpaceReason`, bo rada jest inna: kasowanie własnych
  notatek tu nie pomoże i szkoda, żeby ktoś je kasował na darmo. Notatki na
  urządzeniu piszą się dalej, więc mówimy o tym wprost - to jedyne, co
  człowieka w tej chwili obchodzi.
*/
export function serverOutOfSpaceReason(words: Words, used: string, limit: string): string {
  return words.locale === "en-GB"
    ? `The server has run out of space (${used} of ${limit} used), so it is not taking new ` +
        "notes right now. Nothing has been lost, and writing on your device works as usual. " +
        "Let the administrator know."
    : `Na serwerze skończyło się miejsce (zajęte ${used} z ${limit}) i nowe notatki na razie ` +
        "się na nim nie zapiszą. Nic nie przepadło, a pisanie na urządzeniu działa jak zawsze. " +
        "Daj znać administratorowi.";
}

/** Podpis pod zajętym miejscem w panelu: ile z tego, co serwer w ogóle przyjmie. */
export function spaceOfServerLimit(words: Words, limit: string): string {
  return words.locale === "en-GB" ? `of the server’s ${limit}` : `z ${limit} dla serwera`;
}

/** Podpis pod wolnym miejscem w panelu: ile z granicy serwera jeszcze zostało. */
export function freeOfServerLimit(words: Words, limit: string): string {
  return words.locale === "en-GB" ? `still free of the server’s ${limit}` : `jeszcze wolne z ${limit}`;
}

/**
 * Ostrzeżenie, gdy na dysku zostało mniej miejsca, niż granica serwera jeszcze
 * pozwala zapisać. Panel pokazuje wtedy w kafelku liczbę z granicy, a zapisy
 * i tak zatrzyma wcześniej dysk - o tym trzeba powiedzieć wprost.
 */
export function diskUnderLimitHint(words: Words, disk: string, limit: string): string {
  return words.locale === "en-GB"
    ? `The disk has ${disk} left, while the server limit still allows ${limit}. Writing will ` +
        "stop when the disk fills up, before the limit is reached. Free up space on the disk, " +
        "or lower SERVER_QUOTA_BYTES in the .env file."
    : `Na dysku zostało ${disk}, a granica serwera pozwala zapisać jeszcze ${limit}. Zapisywanie ` +
        "zatrzyma się na dysku, zanim dojdzie do granicy. Zwolnij miejsce na dysku albo obniż " +
        "SERVER_QUOTA_BYTES w pliku .env.";
}

/** Ostrzeżenie w panelu, zanim granica serwera zacznie odrzucać zapisy. */
export function serverNearlyFullHint(words: Words, used: string, limit: string): string {
  return words.locale === "en-GB"
    ? `${used} of ${limit} used. Once the limit is reached, the server stops taking new notes ` +
        "from everyone. Free some space, or raise SERVER_QUOTA_BYTES in the .env file."
    : `Zajęte ${used} z ${limit}. Po przekroczeniu granicy serwer przestanie przyjmować nowe ` +
        "notatki od wszystkich. Zwolnij miejsce albo podnieś SERVER_QUOTA_BYTES w pliku .env.";
}

/** Za dużo uruchomień kodu w ciągu minuty. */
export function tooManyRuns(words: Words, limit: number, retryInSeconds: number): string {
  if (words.locale === "en-GB") {
    const times = limit === 1 ? "once" : `${limit} times`;
    return `The code has already run ${times} in the past minute. Wait ${retryInSeconds} s and try again.`;
  }
  const times = limit === 1 ? "raz" : `${limit} razy`;
  return `Kod uruchomił się już ${times} w ciągu minuty. Odczekaj ${retryInSeconds} s i spróbuj jeszcze raz.`;
}

/** Wynik programu dłuższy niż granica - dopisek po ucięciu. */
export function outputTruncated(words: Words, limit: number): string {
  return words.locale === "en-GB"
    ? `[...] The output was longer than ${limit} characters and the rest was cut off.`
    : `[...] Wynik był dłuższy niż ${limit} znaków i reszta została ucięta.`;
}

/** Program przerwany po przekroczeniu limitu czasu. */
export function programTimedOut(words: Words, seconds: number): string {
  return words.locale === "en-GB"
    ? `The program ran for longer than ${seconds} s and was stopped.`
    : `Program działał dłużej niż ${seconds} s i został przerwany.`;
}

/** Brak obrazu Dockera, w którym uruchamia się kod. */
export function runnerImageMissing(words: Words, image: string): string {
  return words.locale === "en-GB"
    ? `The image ${image} does not exist. Build it with: docker build -t ${image} docker/`
    : `Nie ma obrazu ${image}. Zbuduj go poleceniem: docker build -t ${image} docker/`;
}

/** Wyczerpany limit wywołań KajetAI - dobowy albo godzinowy. */
/**
 * Limit asystenta wyczerpany.
 *
 * Zdanie mówi trzy rzeczy w tej kolejności: że na teraz koniec, ile wynosi
 * miara i KIEDY wróci. To ostatnie ma sens dopiero od chwili, gdy doba liczy
 * się od północy (patrz ai/limits.ts) - przy przesuwanym oknie jedyną
 * uczciwą odpowiedzią było „później", co nikomu nic nie mówiło.
 *
 * Poprzednie brzmienie, „KajetAI był już proszony o zmianę raz w ciągu doby",
 * czytało się jak zapis w regulaminie: strona bierna, a miara („raz w ciągu
 * doby") wyglądała na opis tego, co się właśnie stało, a nie na granicę.
 */
export function aiLimitReached(
  words: Words,
  limit: number,
  window: "doba" | "godzina",
): string {
  if (words.locale === "en-GB") {
    const times = limit === 1 ? "once" : `${limit} times`;
    return window === "doba"
      ? `That is all for today – KajetAI answers ${times} a day here. The count starts again at midnight.`
      : `Too many requests in a row – KajetAI answers ${times} an hour here. Try again in a while.`;
  }
  const razy = limit === 1 ? "raz" : `${limit} razy`;
  return window === "doba"
    ? `Na dziś koniec – KajetAI odpowiada tu ${razy} dziennie. Licznik rusza od nowa o północy.`
    : `Za dużo pytań pod rząd – KajetAI odpowiada tu ${razy} na godzinę. Spróbuj za jakiś czas.`;
}

/**
 * Notatka za duża dla KajetAI. Nigdy nie obcinamy jej po cichu - notatka
 * wróciłaby wtedy skrócona o połowę, a człowiek dowiedziałby się o tym dopiero
 * przy czytaniu.
 */
export function aiNoteTooBig(words: Words, chars: number, most: number): string {
  const has = chars.toLocaleString(words.locale);
  const limit = most.toLocaleString(words.locale);
  return words.locale === "en-GB"
    ? `This note has ${has} characters and KajetAI takes at most ${limit}. ` +
        `Split it into smaller notes, or change the part you need by hand.`
    : `Ta notatka ma ${has} znaków, a KajetAI przyjmuje najwyżej ${limit}. ` +
        `Podziel ją na mniejsze albo popraw ten fragment ręcznie.`;
}

/** Ostrzeżenie przed zamontowaniem ciężkiego edytora lub podglądu. */
export function largeNoteDisplayWarning(
  words: Words,
  size: string,
  limit: string,
): string {
  return words.locale === "en-GB"
    ? `The file is ${size}; the safe inline limit for this kind is ${limit}. ` +
        `To keep this page responsive, Kajet has not started the editor or preview. ` +
        `Download the complete file instead – nothing will be truncated.`
    : `Plik ma ${size}, a bezpieczny limit wyświetlania tego rodzaju to ${limit}. ` +
        `Żeby strona pozostała płynna, Kajet nie uruchomił edytora ani podglądu. ` +
        `Zamiast tego pobierz cały plik – nic nie zostanie obcięte.`;
}

/** Załącznik cięższy, niż serwer przyjmuje. */
export function fileTooBig(words: Words, size: string): string {
  return words.locale === "en-GB"
    ? `The file is too big. The largest one accepted is ${size}.`
    : `Plik jest za duży. Największy przyjmowany rozmiar to ${size}.`;
}

/** Napisy i odmowy przy wgrywaniu samodzielnego pliku do biblioteki. */
export function libraryFileUploadLabel(words: Words): string {
  return words.locale === "en-GB" ? "Upload file" : "Wgraj plik";
}

export function libraryFileUploadingLabel(words: Words): string {
  return words.locale === "en-GB" ? "Uploading…" : "Wgrywam…";
}

export function libraryFileUploadHint(words: Words): string {
  return words.locale === "en-GB"
    ? "Upload a text or source-code file supported by the Kajet app"
    : "Wgraj plik tekstowy albo z kodem obsługiwany przez aplikację Kajet";
}

export function libraryFileKindRefused(words: Words): string {
  return words.locale === "en-GB"
    ? "Kajet does not support that file extension. Choose a text or source-code file supported by the app."
    : "Kajet nie obsługuje tego rozszerzenia. Wybierz plik tekstowy albo z kodem obsługiwany przez aplikację.";
}

export function libraryFileMimeRefused(words: Words): string {
  return words.locale === "en-GB"
    ? "The file type does not match a text or source-code file."
    : "Rodzaj pliku nie zgadza się z plikiem tekstowym ani z kodem.";
}

export function libraryFileEncodingRefused(words: Words): string {
  return words.locale === "en-GB"
    ? "Kajet could not read this as a UTF-8 text file."
    : "Kajet nie może odczytać tego jako pliku tekstowego UTF-8.";
}

export function libraryFileUploaded(words: Words, name: string): string {
  return words.locale === "en-GB" ? `Uploaded “${name}”.` : `Wgrano „${name}”.`;
}

/** To samo o pliku wydania - zdanie dla administratora, więc z nazwą ustawienia. */
export function releaseTooBig(words: Words, size: string): string {
  return words.locale === "en-GB"
    ? `The file is too big. The largest one accepted is ${size}. Change it with MAX_APP_BYTES in the .env file.`
    : `Plik jest za duży. Największy przyjmowany rozmiar to ${size}. Zmienisz to w MAX_APP_BYTES w pliku .env.`;
}

/** Limity uruchamiania kodu - wiersz w przeglądzie serwera. */

export function folderSettingsLabel(words: Words, name: string): string {
  return words.locale === "en-GB"
    ? `Settings for the folder \u201c${name}\u201d`
    : `Ustawienia folderu \u201e${name}\u201d`;
}


export function ownColourSlot(words: Words, index: number): string {
  return words.locale === "en-GB" ? `Your colour ${index}` : `Twój kolor ${index}`;
}

export function ownColourSlotHint(words: Words, index: number): string {
  return words.locale === "en-GB"
    ? `Your colour ${index} – select it to change it with the picker`
    : `Twój kolor ${index} – wybierz go, żeby zmienić go paletą`;
}

export function changeOwnColour(words: Words, index: number): string {
  return words.locale === "en-GB" ? `Change your colour ${index}` : `Zmień swój kolor ${index}`;
}

export function tooManyOwnColours(words: Words, limit: number): string {
  return words.locale === "en-GB"
    ? `More than ${limit} colours of your own will not fit`
    : `Więcej niż ${limit} własnych kolorów się nie zmieści`;
}

export function mapTally(words: Words, nodes: number, edges: number): string {
  if (words.locale === "en-GB") {
    return `${nodes} ${nodes === 1 ? "node" : "nodes"} · ` +
      `${edges} ${edges === 1 ? "connection" : "connections"}`;
  }
  const nodeWord = polishPlural(nodes, "węzeł", "węzły", "węzłów");
  const edgeWord = polishPlural(edges, "połączenie", "połączenia", "połączeń");
  return `${nodes} ${nodeWord} · ${edges} ${edgeWord}`;
}


export function addressConfirmedBody(words: Words, email: string): string {
  return words.locale === "en-GB"
    ? `The address ${email} is now confirmed. You can sign in here and in the tablet app.`
    : `Adres ${email} jest już potwierdzony. Możesz się zalogować tutaj i w aplikacji na tablecie.`;
}

export function deviceAsksForAccess(
  words: Words,
  device: string,
  login: string,
  email: string,
): string {
  return words.locale === "en-GB"
    ? `The Kajet app on “${device}” is asking for access to your account ${login} (${email}). ` +
        "Confirm if it was you who started the sign-in."
    : `Aplikacja Kajet na urządzeniu „${device}” prosi o dostęp do Twojego konta ${login} ` +
        `(${email}). Potwierdź, jeśli to Ty próbujesz się zalogować.`;
}


export function deviceAlreadyApproved(words: Words, device: string): string {
  return words.locale === "en-GB"
    ? `The device \u201c${device}\u201d is already approved. Go back to the Kajet app – ` +
        "it should sign itself in."
    : `Urządzenie \u201e${device}\u201d jest już zatwierdzone. Wróć do aplikacji Kajet – ` +
        "powinna się zalogować sama.";
}

export function approveButtonLabel(words: Words, device: string): string {
  return words.locale === "en-GB"
    ? `Approve \u201c${device}\u201d`
    : `Zatwierdź \u201e${device}\u201d`;
}


export function deviceNameLabel(words: Words, device: string): string {
  return words.locale === "en-GB"
    ? `Name of the device \u201c${device}\u201d`
    : `Nazwa urządzenia \u201e${device}\u201d`;
}


export function blockedOfWhich(words: Words, count: number): string {
  if (words.locale === "en-GB") return `${count} of them blocked`;
  return `w tym ${count} ${polishPlural(count, "zablokowane", "zablokowane", "zablokowanych")}`;
}

/** „ostatnie 7.08.2026” pod liczbą nowych kont; bez żadnego konta - inaczej. */
export function lastAccountOn(words: Words, when: Date | null): string {
  if (!when) return words.locale === "en-GB" ? "none yet" : "jeszcze żadnego";
  const date = when.toLocaleDateString(words.locale);
  return words.locale === "en-GB" ? `latest ${date}` : `ostatnie ${date}`;
}

/** „ostatnia 4.08.2026” pod liczbą awarii; przy pustym dzienniku - cisza. */
export function lastCrashOn(words: Words, when: Date | null): string {
  if (!when) return words.locale === "en-GB" ? "none ever reported" : "nigdy żadnej";
  const date = when.toLocaleDateString(words.locale);
  return words.locale === "en-GB" ? `latest ${date}` : `ostatnia ${date}`;
}

/** Notatki z całego tygodnia, pod liczbą dzisiejszych. */
export function notesThisWeek(words: Words, count: number): string {
  return words.locale === "en-GB" ? `${count} this week` : `w tym tygodniu ${count}`;
}




/**
 * Wiersz pod nazwą konta w panelu.
 *
 * Zajęte miejsce idzie tu gotowym napisem, a nie liczbą bajtów: `humanSize`
 * siedzi w quota.ts, a ten plik importuje quota.ts do własnych komunikatów
 * o braku miejsca - sięgnięcie w drugą stronę zamknęłoby koło.
 */
export function accountSummary(
  words: Words,
  email: string,
  notes: number,
  devices: number,
  used: string,
  since: string,
): string {
  return `${email} · ${notesCount(words, notes)} · ${used} · ` +
    `${devicesCount(words, devices)} · ${words.accountSinceShort} ${since}`;
}

export function tooManySignInsIn(words: Words, minutes: number): string {
  if (words.locale === "en-GB") {
    const wait = minutes === 1 ? "a minute" : `${minutes} minutes`;
    return (
      `Too many failed sign-in attempts. For safety, wait ${wait} and try again. ` +
      "If you have forgotten your password, set a new one through “I forgot my password”."
    );
  }
  const wait = minutes === 1 ? "minutę" : `${minutes} min`;
  return (
    `Za dużo nieudanych prób logowania. Ze względów bezpieczeństwa odczekaj ${wait} ` +
    "i spróbuj jeszcze raz. Jeśli nie pamiętasz hasła, ustaw nowe przez " +
    "„Nie pamiętam hasła”."
  );
}

export function tokensRevokedMsg(words: Words, count: number): string {
  if (words.locale === "en-GB") {
    return `${count} ${count === 1 ? "token" : "tokens"} revoked. Sign the devices in again.`;
  }
  const noun = polishPlural(count, "token", "tokeny", "tokenów");
  return `Unieważniono ${count} ${noun}. Zaloguj urządzenia od nowa.`;
}

export function folderDeletedMsg(
  words: Words,
  name: string,
  inside: number,
  subfolders: number,
): string {
  if (words.locale === "en-GB") {
    return (
      `The folder “${name}” has been deleted.` +
      (inside > 0
        ? ` ${notesCount(words, inside)} left without a folder – nothing was lost.`
        : "") +
      (subfolders > 0 ? ` Folders inside it have been deleted too (${subfolders}).` : "")
    );
  }
  const left = polishPlural(inside, "notatka została", "notatki zostały", "notatek zostało");
  return (
    `Folder „${name}” usunięty.` +
    (inside > 0 ? ` ${inside} ${left} bez folderu – nic nie przepadło.` : "") +
    (subfolders > 0 ? ` Zniknęły też foldery w środku (${subfolders}).` : "")
  );
}

export function deviceConnectedMsg(words: Words, device: string): string {
  return words.locale === "en-GB"
    ? `Device “${device}” connected. Go back to the Kajet app – ` +
        words.actDeviceWillSignIn
    : `Połączono urządzenie „${device}”. Wróć do aplikacji Kajet – ` +
        words.actDeviceWillSignIn;
}

/*
  Odmowy KajetAI z nazwą węzła w środku.

  Nazwa jest w cudzysłowie, bo bierze się wprost z tego, co przysłał model -
  bez niej zdanie „takiego węzła nie ma" nie mówi, którego.
*/
export function aiMapTwoNodesSameName(words: Words, name: string): string {
  return words.locale === "en-GB"
    ? `KajetAI used the name “${name}” for two new nodes.`
    : `KajetAI użył nazwy „${name}” dla dwóch nowych węzłów.`;
}

export function aiMapNoParentForNew(words: Words, parent: string): string {
  return words.locale === "en-GB"
    ? `KajetAI wanted to add a new node under “${parent}”, and there is no such node.`
    : `KajetAI chciał dodać nowy węzeł pod „${parent}”, a takiego węzła nie ma.`;
}

export function aiMapNoSuchNode(words: Words, name: string): string {
  return words.locale === "en-GB"
    ? `KajetAI pointed at the node “${name}”, and the map has no such node.`
    : `KajetAI wskazał węzeł „${name}”, a takiego w mapie nie ma.`;
}

export function aiMapNoParentForMove(words: Words, parent: string): string {
  return words.locale === "en-GB"
    ? `KajetAI wanted to move a node under “${parent}”, and there is no such node.`
    : `KajetAI chciał przenieść węzeł pod „${parent}”, a takiego węzła nie ma.`;
}

export function aiMapUnknownChange(words: Words, kind: string): string {
  return words.locale === "en-GB"
    ? `KajetAI asked for an unknown change “${kind}”.`
    : `KajetAI poprosił o nieznaną zmianę „${kind}”.`;
}

export function aiMapNodeTwice(words: Words, name: string): string {
  return words.locale === "en-GB"
    ? `After this change the map would hold the node “${name}” twice.`
    : `Po tej zmianie węzeł „${name}” byłby w mapie dwa razy.`;
}

/** Zużycie KajetAI na jednym koncie - wiersz w panelu administratora. */
export function aiUsageLine(
  words: Words,
  today: number,
  limit: number,
  week: number,
  tokens: number,
): string {
  const counted = tokens.toLocaleString(words.locale);
  if (words.locale === "en-GB") {
    return `Today: ${today} of ${limit}. This week: ${week} ${week === 1 ? "request" : "requests"}, ${counted} tokens.`;
  }
  const calls = polishPlural(week, "zapytanie", "zapytania", "zapytań");
  // „Dziś", nie „Doba": ta liczba idzie od północy, a nie z ostatnich
  // dwudziestu czterech godzin - patrz ai/limits.ts.
  return `Dziś: ${today} z ${limit}. Tydzień: ${week} ${calls}, ${counted} tokenów.`;
}

/* --- Panel administratora: spis kont --- */

export function accountsFound(
  words: Words,
  matching: number,
  shown: number,
  searching: boolean,
): string {
  if (words.locale === "en-GB") {
    const head = searching
      ? `Accounts matching the search: ${matching}.`
      : `All accounts: ${matching}.`;
    return matching > shown
      ? `${head} The first ${shown} are shown – narrow the search to see the rest.`
      : head;
  }
  const head = searching
    ? `Kont pasujących do wyszukiwania: ${matching}.`
    : `Wszystkich kont: ${matching}.`;
  return matching > shown
    ? `${head} Widać pierwszych ${shown} – zawęź wyszukiwanie, żeby zobaczyć resztę.`
    : head;
}

export function noAccountMatches(words: Words, query: string): string {
  return words.locale === "en-GB"
    ? `No account matches “${query}”.`
    : `Żadne konto nie pasuje do „${query}”.`;
}

/* --- Panel administratora: okna potwierdzenia --- */

export function confirmChangeEmail(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `Change the address of ${login}? Links sent to the old address will stop working.`
    : `Zmienić adres konta ${login}? Odnośniki wysłane na stary adres przestaną działać.`;
}

export function confirmSetPassword(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `Set a new password for ${login}? The account will be signed out on every device.`
    : `Ustawić nowe hasło dla ${login}? Konto zostanie wylogowane ze wszystkich urządzeń.`;
}

export function confirmBlockAccount(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `Block the account ${login}? It will be signed out on every device.`
    : `Zablokować konto ${login}? Zostanie wylogowane ze wszystkich urządzeń.`;
}

/**
 * Nadanie KajetAI cudzemu kontu. Jedyne miejsce, w którym o wysyłaniu treści
 * do Google decyduje ktoś inny niż właściciel notatek - dlatego zdanie o
 * uczeniu modeli pada TU, przed nadaniem, a nie dopiero na ekranie zgody.
 */
export function confirmAllowAi(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `Grant ${login} access to KajetAI? The content of the notes they use it on will be ` +
        `sent to Google. The model is free, so Google may use it to train its models.`
    : `Przyznać użytkownikowi ${login} dostęp do KajetAI? Treść notatek, przy których go użyje, ` +
        `zostanie wysłana do Google. Model jest darmowy, więc Google może wykorzystać ją ` +
        `do uczenia swoich modeli.`;
}

export function confirmDeleteUser(words: Words, login: string, notes: number): string {
  return words.locale === "en-GB"
    ? `Delete the account ${login} together with ${notesCount(words, notes)}? This cannot be undone.`
    : `Usunąć konto ${login} razem z ${notesCount(words, notes)}? Tej operacji nie można cofnąć.`;
}

/* --- Panel administratora: odpowiedzi akcji --- */

export function inviteCodeReady(words: Words, code: string): string {
  return words.locale === "en-GB" ? `The code ${code} is ready.` : `Kod ${code} jest gotowy.`;
}

export function inviteSentTo(words: Words, email: string): string {
  return words.locale === "en-GB"
    ? `The invitation has been sent to ${email}.`
    : `Zaproszenie zostało wysłane na ${email}.`;
}

export function quotaSetTo(words: Words, megabytes: number, forDays: number): string {
  if (words.locale === "en-GB") {
    const period = forDays > 0 ? ` for ${forDays} ${forDays === 1 ? "day" : "days"}` : "";
    return `The limit is now ${megabytes} MB${period}.`;
  }
  const period = forDays > 0 ? ` na ${forDays} ${polishPlural(forDays, "dzień", "dni", "dni")}` : "";
  return `Limit ustawiony na ${megabytes} MB${period}.`;
}

export function accountBlockedMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `The account ${login} is blocked and signed out on every device.`
    : `Konto ${login} zablokowane i wylogowane ze wszystkich urządzeń.`;
}

export function accountUnblockedMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `The account ${login} is unblocked.`
    : `Konto ${login} odblokowane.`;
}

export function accountLoginNowMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `The account’s login is now ${login}.`
    : `Konto ma teraz login ${login}.`;
}

export function accountEmailNowMsg(words: Words, email: string): string {
  return words.locale === "en-GB"
    ? `The account’s address is now ${email}.`
    : `Konto ma teraz adres ${email}.`;
}

export function passwordLinkSentMsg(words: Words, email: string): string {
  return words.locale === "en-GB"
    ? `The link for setting a new password has been sent to ${email}. It is valid for an hour.`
    : `Odnośnik do zmiany hasła został wysłany na ${email}. Jest ważny przez godzinę.`;
}

export function passwordSetForMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `Password set for ${login}. The account was signed out on every device.`
    : `Hasło dla ${login} ustawione. Konto zostało wylogowane ze wszystkich urządzeń.`;
}

export function codeRunningAllowedMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `${login} can run code on the server again.`
    : `${login} może znowu uruchamiać kod na serwerze.`;
}

export function codeRunningTakenMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `${login} can no longer run code on the server. Writing and saving still work.`
    : `${login} nie może już uruchamiać kodu na serwerze. Pisanie i zapisywanie nadal działa.`;
}

export function aiAccessGivenMsg(words: Words, login: string, needsConsent: boolean): string {
  if (words.locale === "en-GB") {
    return (
      `${login} can now ask KajetAI for changes to notes.` +
      (needsConsent ? " They confirm consent to sending content to Google in their own settings." : "")
    );
  }
  return (
    `${login} może teraz prosić KajetAI o zmiany w notatkach.` +
    (needsConsent ? " Zgodę na wysyłanie treści do Google potwierdzi u siebie w ustawieniach." : "")
  );
}

export function aiAccessTakenMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `${login} no longer has access to KajetAI. The notes stay untouched.`
    : `${login} nie ma już dostępu do KajetAI. Notatki zostają nietknięte.`;
}

export function aiLimitDefaultMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `${login} goes back to the default KajetAI limit.`
    : `${login} wraca do domyślnego limitu zapytań do KajetAI.`;
}

export function aiLimitSetMsg(words: Words, login: string, perDay: number): string {
  if (words.locale === "en-GB") {
    return `${login} now has ${perDay} KajetAI ${perDay === 1 ? "request" : "requests"} a day.`;
  }
  const calls = polishPlural(perDay, "zapytanie", "zapytania", "zapytań");
  return `${login} ma teraz ${perDay} ${calls} do KajetAI na dobę.`;
}

export function accountDeletedMsg(words: Words, login: string): string {
  return words.locale === "en-GB"
    ? `The account ${login} is deleted, with everything that was on it.`
    : `Konto ${login} usunięte razem ze wszystkim, co na nim było.`;
}

export function releaseNumberTaken(words: Words, number: number, version: string): string {
  return words.locale === "en-GB"
    ? `The release number ${number} already belongs to version ${version}. Raise the number, or delete that release.`
    : `Numer wydania ${number} ma już wersja ${version}. Podnieś numer albo usuń tamto wydanie.`;
}

export function olderReleasesGone(words: Words, count: number): string {
  if (words.locale === "en-GB") {
    return `Older releases (${count}) have been removed from the database and from the disk.`;
  }
  return `Starsze wydania (${count}) zostały usunięte z bazy i z dysku.`;
}

export function releaseReadyMsg(words: Words, version: string): string {
  return words.locale === "en-GB"
    ? `Version ${version} is ready to download.`
    : `Wersja ${version} jest już do pobrania.`;
}

export function releaseNowCurrentMsg(words: Words, version: string): string {
  return words.locale === "en-GB"
    ? `Version ${version} is now the one available for download.`
    : `Do pobrania jest teraz wersja ${version}.`;
}

export function releaseDeletedMsg(words: Words, version: string): string {
  return words.locale === "en-GB"
    ? `Release ${version} has been removed from the database and from the disk.`
    : `Wydanie ${version} zostało usunięte z bazy i z dysku.`;
}

/* --- Notatka --- */

export function attachmentAddedMsg(words: Words, name: string): string {
  return words.locale === "en-GB"
    ? `The file “${name}” has been added to the note.`
    : `Plik „${name}” został dodany do notatki.`;
}

export function attachmentRemovedMsg(words: Words, name: string): string {
  return words.locale === "en-GB"
    ? `The file “${name}” has been removed from the note.`
    : `Plik „${name}” został usunięty z notatki.`;
}

export function shareMailSentMsg(words: Words, email: string): string {
  return words.locale === "en-GB"
    ? `We sent a message to ${email}.`
    : `Wysłaliśmy wiadomość na ${email}.`;
}

const DICTIONARIES: Record<Language, Words> = { pl, en };

export function words(language: Language): Words {
  return DICTIONARIES[language] ?? pl;
}

/** Wybór z ciasteczka, jak zapisuje go przeglądarka. */
export function languageFromCookies(jar: string | null | undefined): Language {
  if (!jar) return DEFAULT_LANGUAGE;
  for (const piece of jar.split(";")) {
    const at = piece.indexOf("=");
    if (at < 0) continue;
    if (piece.slice(0, at).trim() !== LANGUAGE_COOKIE) continue;
    return knownLanguage(decodeURIComponent(piece.slice(at + 1).trim()));
  }
  return DEFAULT_LANGUAGE;
}
