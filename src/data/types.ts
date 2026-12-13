// Page-specific types
export interface AboutSection {
  heading: string;
  content: string | string[];
  cta?: {
    label: string;
    href: string;
  };
}

export interface PhotoItem {
  src: string;
  alt: string;
  title: string;
  category?: string;
  location?: string;
}

export interface Role {
  role: string;
  period: string;
  description: string;
}

export interface Company {
  name: string;
  location: string;
  department?: string;
  roles: Role[];
}

export interface ExperienceSection {
  heading: string;
  companies: Company[];
}

export interface CareerProfileExperience {
  companies: Company[];
}

export interface CareerProfileCertifications {
  items: CertificationItem[];
}

export interface EducationEntry {
  institution: string;
  qualification: string;
  period: string;
  description?: string;
}

export interface CareerProfileEducation {
  entries: EducationEntry[];
}

export interface EducationSection {
  heading: string;
  entries: EducationEntry[];
}

export interface CareerProfile {
  experience: CareerProfileExperience;
  certifications: CareerProfileCertifications;
  education: CareerProfileEducation;
}

export interface CertificationItem {
  name: string;
  issuer: string;
  issued: string;
  credentialUrl?: string;
}

export interface CertificationsSection {
  heading: string;
  items: CertificationItem[];
}

/** Home Role on the Claim — not career `Role`. */
export interface ClaimRole {
  id: string;
  question: string;
}

export type ProofMedia = 'loop' | 'photo';

export interface ProofDoor {
  id: string;
  label: string;
  href: string;
  media: ProofMedia;
  /** Still under `/loops/`. Untreated when `media` is `photo`. */
  src?: string;
}

export interface HomeClaim {
  lockup: string[];
  roles: ClaimRole[];
  landingLine: string;
  loopSrc: string;
  loopObjectPosition?: string;
}

export interface HomeStatement {
  headline: string;
  lines: string[];
  cta: {
    label: string;
    href: string;
  };
  continue: {
    label: string;
    href: string;
  };
  portrait: {
    src: string;
    alt: string;
  };
}

export interface HomeProof {
  doors: ProofDoor[];
}

export interface HomePageData {
  claim: HomeClaim;
  statement: HomeStatement;
  proof: HomeProof;
}

export interface PortfolioPageData {
  heading: string;
  description: string;
  images: PhotoItem[];
}

export interface AboutPageData {
  heading: string;
  lede: string[];
}

export interface BlogPageData {
  heading: string;
  description: string;
  emptyState: string;
  catalogueAriaLabel: string;
}

export interface LabIndexItem {
  title: string;
  /** Short first line under the lab title. */
  lede: string;
  description: string;
  href: string;
  ctaLabel: string;
}

export interface LabsPageData {
  heading: string;
  description: string;
  brandEyebrow: string;
  purposeLine: string;
  catalogueAriaLabel: string;
  labs: LabIndexItem[];
}

export interface JobOsNavItem {
  id: string;
  label: string;
  href: string;
}

export interface WmwPageData {
  heading: string;
  description: string;
  unauthenticatedHeading: string;
  unauthenticatedDescription: string;
  signInLabel: string;
  checkingSessionLabel: string;
  shell: {
    heading: string;
    description: string;
    nav: {
      ariaLabel: string;
      mobileLabel: string;
      accountsGroupLabel: string;
      accountsEmptyLabel: string;
      inactiveAccountsGroupLabel: string;
      inactiveAccountsEmptyLabel: string;
      searchLabel: string;
      searchPlaceholder: string;
      noMatchLabel: string;
      mobileOpenLabel: string;
      mobileCloseLabel: string;
      previousAccountLabel: string;
      nextAccountLabel: string;
      breadcrumbOverviewLabel: string;
      items: Array<{ id: string; label: string; href: string }>;
    };
  };
  overview: {
    heading: string;
    description: string;
    loadingLabel: string;
    errorLabel: string;
    emptyHeading: string;
    emptyDescription: string;
    refreshLabel: string;
    refreshingLabel: string;
    asOfLabel: string;
    asOfUnknownLabel: string;
    refreshErrorLastGoodLabel: string;
    refreshErrorEmptyLabel: string;
    refreshErrorMissingTabLabel: string;
    warningsLabel: string;
    warningsDescription: string;
    netWorthHeading: string;
    netWorthEmptyLabel: string;
    kpiCashSavingsLabel: string;
    kpiGeneralInvestmentsLabel: string;
    kpiRetirementLabel: string;
    historyHeading: string;
    historyEmptyLabel: string;
    historyChartAriaLabel: string;
    classMixHeading: string;
    classMixChartAriaLabel: string;
    classHeading: string;
    accountHeading: string;
    monthSlicerLabel: string;
    accountSearchLabel: string;
    accountSearchPlaceholder: string;
    columnClass: string;
    columnAccount: string;
    columnCategory: string;
    columnContribution: string;
    columnBalance: string;
    columnPct: string;
    columnMom: string;
    basisAriaLabel: string;
    basisNetLabel: string;
    basisGrossLabel: string;
    pairAssetLabel: string;
    pairLiabilityLabel: string;
    pairLessLabel: string;
    negativeEquityLabel: string;
    mwrUnavailableLabel: string;
    periodYtd: string;
    period3m: string;
    period1y: string;
    periodMax: string;
    retryLabel: string;
    refreshedLabel: string;
    updatedLabel: string;
    periodSelectorAriaLabel: string;
    period3y: string;
    heroChangeLabel: string;
    allocationHeading: string;
    allocationAriaLabel: string;
    moversHeading: string;
    moversUpLabel: string;
    moversDownLabel: string;
    moversEmptyLabel: string;
    holdingsHeading: string;
    kpiPropertyLabel: string;
    warningsChipLabel: string;
    warningsChipOne: string;
    sortAriaLabel: string;
    sortByName: string;
    sortByValue: string;
    sortByPct: string;
    sortByMom: string;
    expandClassLabel: string;
    collapseClassLabel: string;
    noSearchResultsLabel: string;
    searchResultsLabel: string;
    chartTableToggleLabel: string;
    chartTablePeriodHeader: string;
    chartTableValueHeader: string;
    upLabel: string;
    downLabel: string;
    unchangedLabel: string;
    mwrReasons: {
      'not-investable': string;
      'account-not-found': string;
      'no-opening-balance': string;
      'no-closing-balance': string;
      'no-usable-cashflows': string;
      'invalid-period': string;
      'irr-failed': string;
    };
  };
  accountDetail: {
    heading: string;
    description: string;
    loadingLabel: string;
    errorLabel: string;
    notFoundHeading: string;
    notFoundDescription: string;
    backToOverviewLabel: string;
    metadataHeading: string;
    columnField: string;
    columnValue: string;
    fieldPlatform: string;
    fieldCategory: string;
    fieldClass: string;
    fieldType: string;
    fieldPair: string;
    pairNoneLabel: string;
    classUnknownLabel: string;
    typeUnknownLabel: string;
    latestBalanceLabel: string;
    balanceEmptyLabel: string;
    seriesHeading: string;
    seriesViewAriaLabel: string;
    seriesViewBalanceLabel: string;
    seriesViewPerformanceLabel: string;
    seriesEmptyLabel: string;
    balanceChartAriaLabel: string;
    performanceChartAriaLabel: string;
    cashflowsHeading: string;
    cashflowsEmptyLabel: string;
    cashflowsCountLabel: string;
    cashflowsNetLabel: string;
    cashflowsContributionsLabel: string;
    cashflowsWithdrawalsLabel: string;
    cashflowsRepaymentsLabel: string;
    cashflowsLastLabel: string;
    unitsHeading: string;
    unitsChartAriaLabel: string;
    mileageHeading: string;
    mileageChartAriaLabel: string;
    pairEquityLabel: string;
    pairEquityHistoryHeading: string;
    pairEquityChartAriaLabel: string;
    legAssetLabel: string;
    legLiabilityLabel: string;
    mwrHeading: string;
    mwrDescription: string;
    loanToValueLabel: string;
  };
  analysis: {
    heading: string;
    description: string;
    empty: string;
    flowsHeading: string;
    flowsDescription: string;
    flowsAria: string;
    dragNote: string;
    tableDriver: string;
    tableHolding: string;
    tableValue: string;
    heatmapHeading: string;
    heatmapDescription: string;
    heatmapAria: string;
    heatmapTotal: string;
    heatmapNet: string;
    multiplesHeading: string;
    multiplesDescription: string;
    multiplesChangeSuffix: string;
    totalName: string;
  };
  charts: {
    tableToggleLabel: string;
    filter: {
      heading: string;
      presetsAriaLabel: string;
      presets: Record<'all' | 'liquid' | 'exProperty' | 'exCrypto' | 'investable', string>;
      toggleAriaLabel: string;
      keepOneNote: string;
      summary: string;
    };
    waterfall: {
      heading: string;
      description: string;
      ariaLabel: string;
      unavailable: string;
      axisNote: string;
      netChange: string;
      tableDriver: string;
      tableValue: string;
      drivers: Record<'contributions' | 'market' | 'cash' | 'debt' | 'revaluation', string>;
    };
    treemap: {
      heading: string;
      description: string;
      ariaLabel: string;
      ofTotal: string;
      empty: string;
      tableHolding: string;
      tableValue: string;
      tableShare: string;
    };
    classArea: {
      ariaLabel: string;
      modeAriaLabel: string;
      modeClass: string;
      modeTotal: string;
      tableMonth: string;
      tableTotal: string;
    };
    pair: {
      seriesValue: string;
      seriesDebt: string;
      seriesMortgage: string;
      seriesEquity: string;
      seriesPaydown: string;
      seriesPrice: string;
      kpiLtv: string;
      kpiValueLost: string;
      kpiPerMile: string;
      kpiPerMileNote: string;
      kpiEquity12m: string;
      bandHeading: string;
      bandDescriptionLines: string;
      bandDescriptionStack: string;
      bandAriaLabel: string;
      retainedHeading: string;
      retainedDescription: string;
      retainedAriaLabel: string;
      mileageHeading: string;
      mileageDescription: string;
      mileageAriaLabel: string;
      mileageColumn: string;
      paydownHeading: string;
      paydownDescription: string;
      paydownAriaLabel: string;
      leftLabel: string;
      repaidLabel: string;
      pacingNote: string;
      ltvHeading: string;
      ltvDescription: string;
      ltvAriaLabel: string;
      attributionHeading: string;
      attributionDescription: string;
      attributionAriaLabel: string;
      attributionEmpty: string;
      milestonesHeading: string;
      milestonesEmpty: string;
      milestoneEquity: string;
      milestoneLtv: string;
      rawHeading: string;
    };
    invest: {
      kpiValue: string;
      kpiContributed: string;
      kpiContributedNote: string;
      kpiGrowth: string;
      kpiGrowthNote: string;
      kpiWorstFall: string;
      kpiWorstFallNote: string;
      kpiBelowPeak: string;
      kpiBelowPeakNote: string;
      kpiAtPeak: string;
      kpiNoFall: string;
      growthHeading: string;
      growthDescription: string;
      growthAriaLabel: string;
      seriesValue: string;
      seriesContributed: string;
      seriesGrowth: string;
      seriesBelow: string;
      drawdownHeading: string;
      drawdownDescription: string;
      drawdownAriaLabel: string;
      seriesDrawdown: string;
      paidHeading: string;
      paidDescription: string;
      paidAriaLabel: string;
      seriesContributions: string;
      seriesMarket: string;
      returnHeading: string;
      returnDescription: string;
      returnAriaLabel: string;
      sourcesHeading: string;
      sourcesDescription: string;
      sourcePersonal: string;
      sourceTaxRelief: string;
      sourceWithdrawn: string;
      recentHeading: string;
      recentEmpty: string;
      unitPriceHeading: string;
      unitPriceDescription: string;
      unitPriceAriaLabel: string;
      unitsHeld: string;
      unitPriceColumn: string;
      emptyLabel: string;
    };
    cash: {
      kpiBalance: string;
      kpiHigh: string;
      kpiLow: string;
      kpiAverage: string;
      kpiAverageNote: string;
      kpiShareCategory: string;
      kpiShareNetWorth: string;
      balanceHeading: string;
      balanceDescription: string;
      balanceAriaLabel: string;
      seriesBalance: string;
      highLabel: string;
      lowLabel: string;
      changeHeading: string;
      changeDescription: string;
      changeAriaLabel: string;
      seriesChange: string;
      splitHeading: string;
      splitDescription: string;
      splitAriaLabel: string;
      seriesOthers: string;
      splitAlone: string;
      shareHeading: string;
      shareDescription: string;
      shareAriaLabel: string;
      movesHeading: string;
      movesDescription: string;
      movesIn: string;
      movesOut: string;
      movesEmpty: string;
      emptyLabel: string;
    };
  };
}

export interface JobOsPageData {
  heading: string;
  description: string;
  unauthenticatedHeading: string;
  unauthenticatedDescription: string;
  signInLabel: string;
  checkingSessionLabel: string;
  shell: {
    heading: string;
    description: string;
    nav: {
      ariaLabel: string;
      mobileLabel: string;
      items: JobOsNavItem[];
    };
  };
  overview: {
    heading: string;
    description: string;
    loadingLabel: string;
    errorLabel: string;
    emptyList: string;
    emptyOpportunitiesCta: string;
    columnEmployer: string;
    columnOpportunity: string;
    columnStatus: string;
    columnTracking: string;
    noTrackingNoteLabel: string;
    untitledOpportunityLabel: string;
    statusOptions: {
      researching: string;
      applied: string;
      interviewing: string;
      offer: string;
    };
    statusHints: {
      researching: string;
    };
  };
  employers: Record<string, unknown> & {
    heading: string;
    description: string;
    loadingLabel: string;
    emptyList: string;
    errorLabel: string;
    createHeading: string;
    editHeading: string;
    addLabel: string;
    dismissCaptureLabel: string;
    moreFieldsLabel: string;
    columnName: string;
    columnSize: string;
    columnPrestige: string;
    columnSector: string;
    columnOpen: string;
    columnBody: string;
    columnActions: string;
    focusIdentityHeading: string;
    focusPresenceHeading: string;
    focusBodyHeading: string;
    hasBodyLabel: string;
    noBodyShortLabel: string;
    nameLabel: string;
    sizeTierLabel: string;
    prestigeTierLabel: string;
    sectorLabel: string;
    summaryLabel: string;
    websiteUrlLabel: string;
    linkedinUrlLabel: string;
    notesLabel: string;
    bodyLabel: string;
    bodyHint: string;
    saveLabel: string;
    savingLabel: string;
    createLabel: string;
    creatingLabel: string;
    ensureAnonLabel: string;
    ensuringAnonLabel: string;
    openLabel: string;
    backLabel: string;
    anonBadge: string;
    bodySavedLabel: string;
    savedLabel: string;
    createdLabel: string;
    anonReadyLabel: string;
    noBodyLabel: string;
  };
  lists: {
    heading: string;
    description: string;
    loadingLabel: string;
    errorLabel: string;
    kindTabsAriaLabel: string;
    columnValue: string;
    columnLabel: string;
    columnActive: string;
    columnActions: string;
    valueLabel: string;
    labelLabel: string;
    addLabel: string;
    addingLabel: string;
    saveLabel: string;
    savingLabel: string;
    activateLabel: string;
    deactivateLabel: string;
    emptyList: string;
    createdLabel: string;
    updatedLabel: string;
    inactiveBadge: string;
    kindLabels: Record<string, string>;
  };
  profile: {
    heading: string;
    description: string;
    loadingLabel: string;
    errorLabel: string;
    targetsHeading: string;
    constraintsHeading: string;
    motivationsHeading: string;
    bodyHeading: string;
    targetSeniorityLabel: string;
    targetRoleFamilyLabel: string;
    locationFlexibilityLabel: string;
    compensationFloorLabel: string;
    compensationCurrencyLabel: string;
    compensationPeriodLabel: string;
    mustHaveTagsLabel: string;
    dealBreakerTagsLabel: string;
    escapePainsLabel: string;
    seekDesiresLabel: string;
    bodyLabel: string;
    bodyHint: string;
    saveLabel: string;
    savingLabel: string;
    saveBodyLabel: string;
    savingBodyLabel: string;
    savedLabel: string;
    bodySavedLabel: string;
    noBodyLabel: string;
    emptyHint: string;
    compensationPeriodOptions: Record<string, string>;
  };
  opportunities: Record<string, unknown> & {
    heading: string;
    description: string;
    loadingLabel: string;
    emptyList: string;
    errorLabel: string;
    createHeading: string;
    editHeading: string;
    addLabel: string;
    dismissCaptureLabel: string;
    moreFieldsLabel: string;
    columnStatus: string;
    columnTitle: string;
    columnEmployer: string;
    columnNoticed: string;
    columnSignal: string;
    columnPursuit: string;
    columnActions: string;
    focusListingHeading: string;
    focusEvidenceHeading: string;
    focusBodyHeading: string;
    focusChecklistHeading: string;
    focusFitInsightHeading: string;
    checklistEmptyProfile: string;
    checklistVerdictPass: string;
    checklistVerdictFail: string;
    checklistVerdictUnknown: string;
    checklistDimensionLabels: Record<string, string>;
    analyseLabel: string;
    reanalyseLabel: string;
    analysingLabel: string;
    analyseBlockedLabel: string;
    fitInsightStaleLabel: string;
    fitInsightEmpty: string;
    fitInsightSummaryHeading: string;
    fitInsightAdvantagesHeading: string;
    fitInsightDisadvantagesHeading: string;
    fitInsightFitNotesHeading: string;
    fitInsightGapsHeading: string;
    analysedLabel: string;
    passShortLabel: string;
    pursueShortLabel: string;
    openApplicationLabel: string;
    pursuitPassedLabel: string;
    employerLabel: string;
    titleLabel: string;
    sourceLabel: string;
    noticedAtLabel: string;
    statusLabel: string;
    seniorityLabel: string;
    roleFamilyLabel: string;
    compensationDisclosureLabel: string;
    compensationCurrencyLabel: string;
    compensationMinLabel: string;
    compensationMaxLabel: string;
    compensationPeriodLabel: string;
    technologiesLabel: string;
    bodyLabel: string;
    bodyHint: string;
    editBodyLabel: string;
    previewBodyLabel: string;
    saveLabel: string;
    savingLabel: string;
    createLabel: string;
    creatingLabel: string;
    openLabel: string;
    backLabel: string;
    passLabel: string;
    passingLabel: string;
    pursueLabel: string;
    pursuingLabel: string;
    timelineHeading: string;
    timelineEmpty: string;
    untitledLabel: string;
    savedLabel: string;
    createdLabel: string;
    passedLabel: string;
    alreadyPassedLabel: string;
    reopenLabel: string;
    reopeningLabel: string;
    reopenedLabel: string;
    pursuedLabel: string;
    noBodyLabel: string;
    statusOptions: Record<string, string>;
    compensationDisclosureOptions: Record<string, string>;
    compensationPeriodOptions: Record<string, string>;
    eventKindLabels: Record<string, string>;
  };
  applications: Record<string, unknown> & {
    heading: string;
    description: string;
    loadingLabel: string;
    emptyList: string;
    errorLabel: string;
    columnStatus: string;
    columnRole: string;
    columnEmployer: string;
    columnTracking: string;
    columnBody: string;
    columnActions: string;
    hasBodyLabel: string;
    noBodyShortLabel: string;
    openLabel: string;
    backLabel: string;
    statusLabel: string;
    trackingNoteLabel: string;
    trackingNoteHint: string;
    bodyLabel: string;
    bodyHint: string;
    saveStatusLabel: string;
    savingStatusLabel: string;
    saveNoteLabel: string;
    savingNoteLabel: string;
    saveBodyLabel: string;
    savingBodyLabel: string;
    timelineHeading: string;
    timelineEmpty: string;
    untitledOpportunityLabel: string;
    statusUpdatedLabel: string;
    noteSavedLabel: string;
    bodySavedLabel: string;
    noBodyLabel: string;
    statusOptions: Record<string, string>;
  };
}

export interface LoginPageErrors {
  generic: string;
  notConfigured: string;
  required: string;
}

export interface LoginPageData {
  heading: string;
  description: string;
  emailLabel: string;
  passwordLabel: string;
  submitLabel: string;
  signOutLabel: string;
  signedInHeading: string;
  signedInDescription: string;
  errors: LoginPageErrors;
}

export interface AdminPageData {
  heading: string;
  description: string;
  postsHeading: string;
  photosHeading: string;
  homePhotoHeading: string;
  signOutLabel: string;
  checkingSessionLabel: string;
  unauthenticatedHeading: string;
  unauthenticatedDescription: string;
  signInLabel: string;
  posts: {
    addLabel: string;
    saveLabel: string;
    deleteLabel: string;
    slugLabel: string;
    titleLabel: string;
    dateLabel: string;
    excerptLabel: string;
    categoryLabel: string;
    tagsLabel: string;
    authorLabel: string;
    markdownLabel: string;
    heroLabel: string;
    emptyLabel: string;
    savedLabel: string;
    deletedLabel: string;
    errorLabel: string;
  };
  photos: {
    addLabel: string;
    saveLabel: string;
    deleteLabel: string;
    titleLabel: string;
    altLabel: string;
    categoryLabel: string;
    locationLabel: string;
    imageLabel: string;
    emptyLabel: string;
    savedLabel: string;
    deletedLabel: string;
    reorderHint: string;
    moveUpLabel: string;
    moveDownLabel: string;
    errorLabel: string;
  };
  homePhoto: {
    description: string;
    titleLabel: string;
    altLabel: string;
    categoryLabel: string;
    locationLabel: string;
    imageLabel: string;
    saveLabel: string;
    clearLabel: string;
    emptyLabel: string;
    savedLabel: string;
    clearedLabel: string;
    errorLabel: string;
  };
  courtBoard: {
    heading: string;
    description: string;
    nameLabel: string;
    venueLabel: string;
    startLabel: string;
    endLabel: string;
    createLabel: string;
    creatingLabel: string;
    linkHeading: string;
    linkWarning: string;
    copyLabel: string;
    copiedLabel: string;
    copyFailedLabel: string;
    dismissLabel: string;
    errors: {
      invalid: string;
      unauthorised: string;
      'not-found': string;
      unavailable: string;
    };
    replace: {
      heading: string;
      description: string;
      signupLinkLabel: string;
      confirmLabel: string;
      replaceLabel: string;
      replacingLabel: string;
      /** `{club}` is replaced with the Club name. */
      linkHeading: string;
      errors: {
        invalid: string;
        'not-found': string;
        unauthorised: string;
        unavailable: string;
      };
    };
  };
}

// Common/shared types
export interface SocialLinks {
  github: string;
  linkedin: string;
}

export interface ContactInfo {
  email: string;
  social: SocialLinks;
  copyright: string;
  admin: NavLink;
}

export interface FooterData {
  contact: ContactInfo;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface NavigationData {
  links: NavLink[];
}

export interface SiteMetadata {
  title: string;
  description: string;
  author: string;
  siteUrl: string;
  socialHandle: string;
}

export interface SiteData {
  metadata: SiteMetadata;
  brandName: string;
  locale: string;
  person: {
    jobTitle: string;
    worksFor: string;
    alumniOf: string;
    knowsAbout: string[];
    profileDateCreated: string;
  };
}

export interface BlogPostFrontmatter {
  title: string;
  date: string;
  excerpt: string;
  category: string;
  tags: string[];
  image: string;
  author: string;
  aiGeneratedContent?: boolean;
}

export interface BlogPost {
  slug: string;
  frontmatter: BlogPostFrontmatter;
  content: string;
}


// Court Board (public Lab; docs/court-board/CONTEXT.md)

export type CourtBoardTierLabels = Record<'employee' | 'alumni' | 'external', string>;

/** Player-facing copy: Session page, signup form, Manage my place. */
export interface CourtBoardPlayerCopy {
  session: {
    placesTaken: string;
    progressLabel: string;
    cancelledNotice: string;
    closedNotice: string;
    startedNotice: string;
    beforeRelease: string;
    afterRelease: string;
    afterCutoff: string;
    topUpNote: string;
    playingHeading: string;
    playingEmpty: string;
    committeeHeading: string;
    committeeNote: string;
    waitlistHeading: string;
    waitlistBandHeading: string;
    guestLabel: string;
    manageToggle: string;
    signupClosedNote: string;
  };
  signup: {
    heading: string;
    nameLabel: string;
    phoneLabel: string;
    phoneHelp: string;
    phoneValid: string;
    pinLabel: string;
    pinHelp: string;
    pinFormat: string;
    tierLegend: string;
    tierHelp: string;
    /** Shown when the Player or any guest is External. */
    externalFeeNote: string;
    guestsHeading: string;
    guestsHelpLimited: string;
    guestsHelpUnlimited: string;
    guestNameLabel: string;
    guestTierLabel: string;
    removeGuest: string;
    addGuest: string;
    submit: string;
    submitting: string;
    successMain: string;
    successWaitlist: string;
    pinSetNote: string;
    manageHint: string;
    another: string;
    legalBefore: string;
    legalRules: string;
    legalMiddle: string;
    legalPrivacy: string;
    legalAfter: string;
  };
  manage: {
    heading: string;
    intro: string;
    phoneLabel: string;
    pinLabel: string;
    pinHelp: string;
    pinFormat: string;
    open: string;
    opening: string;
    forgotten: string;
    newPinSet: string;
    noPlace: string;
    statusPlaying: string;
    statusWaitlist: string;
    youLabel: string;
    guestLabel: string;
    holdNotice: string;
    edit: string;
    save: string;
    discard: string;
    nameLabel: string;
    saved: string;
    addGuestsHeading: string;
    guestsRemaining: string;
    guestsUnlimited: string;
    guestsFull: string;
    addGuests: string;
    guestsAdded: string;
    cancelPlace: string;
    cancelGuest: string;
    cancelHostNote: string;
    freeBeforeCutoff: string;
    freeGrace: string;
    freeWaitlist: string;
    freeGuest: string;
    penalty: string;
    weekUnit: { one: string; other: string };
    confirmCancel: string;
    confirmCancelPenalty: string;
    keepPlace: string;
    cancelled: string;
    cancelledPenalty: string;
    hide: string;
    closedNote: string;
  };
}

/** Organiser-facing copy: register, Sessions, holds, PIN resets, link. */
export interface CourtBoardOrganiserCopy {
  eyebrow: string;
  invalidHeading: string;
  invalidBody: string;
  /** Shown while an Organiser link's token is being exchanged. */
  opening: string;
  tabsAriaLabel: string;
  tabs: { current: string; holds: string; newSession: string };
  sessionPicker: {
    label: string;
    empty: string;
    open: string;
    cancelled: string;
    registerClosed: string;
  };
  current: {
    empty: string;
    createFirst: string;
    /** `{taken}`, `{capacity}`, `{waiting}` */
    status: string;
    cancelledNote: string;
    copyList: string;
    copySignup: string;
    copied: string;
    copyFailed: string;
    /** `{date}` */
    copyNext: string;
    cancelSession: string;
    cancelSessionTitle: string;
    cancelSessionBody: string;
    cancelSessionConfirm: string;
  };
  register: {
    heading: string;
    playingHeading: string;
    waitlistHeading: string;
    empty: string;
    /** `{host}` */
    guestOf: string;
    /** `{digits}` */
    phoneEnding: string;
    /** `{date}` */
    holdUntil: string;
    hereShort: string;
    /** `{name}` */
    hereLabel: string;
    /** `{name}` */
    tierLabel: string;
    remove: string;
    /** `{name}` */
    removeLabel: string;
    /** `{name}` */
    removeTitle: string;
    removeBody: string;
    removeConfirm: string;
    closeRegister: string;
    closeNotStarted: string;
    closedNote: string;
    cancelledNote: string;
    closeTitle: string;
    /** `{attended}`, `{noShows}` */
    closeSummary: string;
    closeNoHolds: string;
    closeHoldsHeading: string;
    /** `{name}`, `{reason}`, `{weeks}`, `{date}` */
    closeHoldLine: string;
    closeConfirm: string;
    /** `{count}` */
    closeDone: string;
  };
  /** Keyed by Penalty reason. */
  reasons: Record<string, string>;
  holds: {
    heading: string;
    empty: string;
    /** `{name}`, `{digits}` */
    player: string;
    weeksOne: string;
    /** `{count}` */
    weeksMany: string;
    /** `{date}` */
    until: string;
    clear: string;
    /** `{name}` */
    clearLabel: string;
    shorten: string;
    /** `{name}` */
    shortenLabel: string;
    shortenDate: string;
    shortenSave: string;
    shortenCancel: string;
    resetHeading: string;
    resetBody: string;
    resetPlayerLabel: string;
    resetPlaceholder: string;
    forgetHeading: string;
    forgetBody: string;
    forgetPlayerLabel: string;
    forgetPlaceholder: string;
    forgetButton: string;
    /** `{name}` */
    forgetTitle: string;
    forgetWarning: string;
    forgetConfirm: string;
    /** `{name}` */
    forgetDone: string;
    resetNoPin: string;
    resetButton: string;
    resetNoPlayers: string;
    /** `{name}` */
    resetTitle: string;
    resetConfirm: string;
    /** `{name}` */
    resetDone: string;
  };
  newSession: {
    heading: string;
    intro: string;
    copiedNote: string;
    fields: {
      localDate: string;
      startTime: string;
      endTime: string;
      venue: string;
      capacity: string;
    };
    submit: string;
    submitting: string;
  };
  committee: {
    heading: string;
    body: string;
    label: string;
    help: string;
    empty: string;
    save: string;
    saved: string;
  };
  link: {
    heading: string;
    body: string;
    rotate: string;
    rotateTitle: string;
    rotateBody: string;
    rotateConfirm: string;
    newHeading: string;
    newWarning: string;
    copyNew: string;
    dismiss: string;
  };
  dialog: { cancel: string; working: string };
}

export interface CourtBoardLegalSection {
  heading: string;
  paragraphs: string[];
  items?: string[];
}

export interface CourtBoardPluralUnit {
  one: string;
  other: string;
}

/** The public Club rules page; numbers are interpolated from the Club's settings. */
export interface CourtBoardRulesCopy {
  linkLabel: string;
  seeRulesLink: string;
  heading: string;
  lede: string;
  backToSession: string;
  units: {
    week: CourtBoardPluralUnit;
    guest: CourtBoardPluralUnit;
    hour: CourtBoardPluralUnit;
    minute: CourtBoardPluralUnit;
  };
  cutoffDays: CourtBoardPluralUnit;
  tiers: CourtBoardLegalSection;
  release: CourtBoardLegalSection;
  topUp: CourtBoardLegalSection;
  guests: CourtBoardLegalSection;
  cancelling: CourtBoardLegalSection;
  holds: {
    heading: string;
    intro: string;
    itemLateCancel: string;
    itemNoShowHost: string;
    itemNoShowHostAndGuest: string;
    itemNoShowGuest: string;
    itemGuestLateCancel: string;
    lengthNote: string;
    organiserNote: string;
  };
  fees: CourtBoardLegalSection;
  privacyBefore: string;
  privacyLinkLabel: string;
  privacyAfter: string;
}

/** The Court Board privacy notice (a draft for the committee to confirm). */
export interface CourtBoardPrivacyCopy {
  linkLabel: string;
  heading: string;
  lastUpdatedLabel: string;
  lastUpdated: string;
  lede: string;
  contact: {
    heading: string;
    paragraphs: string[];
    lead: string;
    linkLabel: string;
    trail: string;
  };
  sections: CourtBoardLegalSection[];
}

/** CFA Lab Module / Reading syllabus and copy (`src/data/pages/cfa.json`). */
export interface CfaCopyCommon {
  loadingLabel: string;
  errorLabel: string;
  retryLabel: string;
  notConfiguredLabel: string;
  aiDraftedBadge: string;
  flaggedBadge: string;
  cancelLabel: string;
  backToOverviewLabel: string;
  noReadingLabel: string;
}

export interface CfaCopyOverview {
  heading: string;
  description: string;
  daysToExamLabel: string;
  examTodayLabel: string;
  examPassedLabel: string;
  dueTodayLabel: string;
  dueStartLabel: string;
  nothingDueLabel: string;
  bankLabel: string;
  answeredLabel: string;
  accuracyLabel: string;
  recentHeading: string;
  recentDescription: string;
  recentStartLabel: string;
  practiceCtaLabel: string;
  captureCtaLabel: string;
  modulesHeading: string;
  columnModule: string;
  columnWeight: string;
  columnBank: string;
  columnAttempts: string;
  columnAccuracy: string;
  weakestHeading: string;
  weakestDescription: string;
  weakestEmptyLabel: string;
  practiseLosLabel: string;
  flaggedLabel: string;
  emptyHeading: string;
  emptyDescription: string;
}

export interface CfaCopyCapture {
  heading: string;
  description: string;
  moduleLabel: string;
  readingLabel: string;
  sourceLabel: string;
  sourcePlaceholder: string;
  sourceHelp: string;
  addScreenshotsLabel: string;
  pasteHint: string;
  maxScreenshotsLabel: string;
  removeScreenshotLabel: string;
  screenshotAlt: string;
  extractLabel: string;
  uploadingLabel: string;
  extractingLabel: string;
  extractErrorLabel: string;
  retryExtractLabel: string;
  manualEntryLabel: string;
  discardLabel: string;
  importLinkLabel: string;
  multipleFoundLabel: string;
  questionOfLabel: string;
  partOfLabel: string;
  skipLabel: string;
  savedLabel: string;
  warningsLabel: string;
  addPartHeading: string;
  addPartDescription: string;
  addPartTargetLabel: string;
  addPartNotFoundLabel: string;
  partOfGroupLabel: string;
  partRelabelledNote: string;
  backToQuestionLabel: string;
}

export interface CfaCopyForm {
  stemLabel: string;
  stemHelp: string;
  optionLabel: string;
  answerLegend: string;
  answerConfirmLabel: string;
  answerExtractedNote: string;
  answerMissingNote: string;
  explanationLabel: string;
  explanationHelp: string;
  draftExplanationLabel: string;
  draftingLabel: string;
  draftErrorLabel: string;
  draftNeedsAnswerLabel: string;
  aiDraftedToggleLabel: string;
  calculatorLabel: string;
  calculatorPlaceholder: string;
  losLabel: string;
  losOptionalLabel: string;
  losPlaceholder: string;
  previewHeading: string;
  screenshotHeading: string;
  openOriginalLabel: string;
  saveLabel: string;
  savingLabel: string;
  saveErrorLabel: string;
  duplicateHeading: string;
  duplicateDescription: string;
  duplicateOpenLabel: string;
  issueModule: string;
  issueReading: string;
  issueStem: string;
  issueOptions: string;
  issueAnswer: string;
  issueAnswerConfirmed: string;
}

export interface CfaCopyImport {
  heading: string;
  description: string;
  textareaLabel: string;
  schemaHeading: string;
  checkLabel: string;
  readyLabel: string;
  errorsHeading: string;
  errorItemLabel: string;
  duplicatesLabel: string;
  confirmAnswersLabel: string;
  importLabel: string;
  importingLabel: string;
  importedLabel: string;
  importErrorLabel: string;
}

export interface CfaCopyPractice {
  heading: string;
  description: string;
  modeLegend: string;
  modePracticeLabel: string;
  modePracticeHelp: string;
  modeTimedLabel: string;
  modeTimedHelp: string;
  scopeLegend: string;
  scopeMixedLabel: string;
  scopeChosenLabel: string;
  moduleLabel: string;
  readingLabel: string;
  losLabel: string;
  anyModuleLabel: string;
  anyReadingLabel: string;
  anyLosLabel: string;
  countLabel: string;
  availableLabel: string;
  startLabel: string;
  noQuestionsLabel: string;
  mistakesHeading: string;
  mistakesDescription: string;
  mistakesEmptyLabel: string;
  recentHeading: string;
  recentDescription: string;
  recentEmptyLabel: string;
}

export interface CfaCopyRunner {
  progressLabel: string;
  answerGroupLabel: string;
  correctLabel: string;
  wrongLabel: string;
  explanationHeading: string;
  noExplanationLabel: string;
  calculatorHeading: string;
  nextLabel: string;
  previousLabel: string;
  finishLabel: string;
  flagLabel: string;
  flagNoteLabel: string;
  flagNotePlaceholder: string;
  flagSaveLabel: string;
  flagSavedLabel: string;
  timeLeftLabel: string;
  submitLabel: string;
  submitUnansweredLabel: string;
  timeUpLabel: string;
  summaryHeading: string;
  scoreLabel: string;
  averageTimeLabel: string;
  reviewHeading: string;
  yourAnswerLabel: string;
  unansweredLabel: string;
  answerLabel: string;
  newSetLabel: string;
  openQuestionLabel: string;
  saveErrorLabel: string;
  emptyLabel: string;
  paletteLabel: string;
  questionLabel: string;
}

export interface CfaCopyBank {
  heading: string;
  description: string;
  searchLabel: string;
  searchPlaceholder: string;
  moduleFilterLabel: string;
  allModulesLabel: string;
  flaggedOnlyLabel: string;
  countLabel: string;
  emptyLabel: string;
  importLinkLabel: string;
  deckBadgeLabel: string;
  countWithPartsLabel: string;
  partsBadgeLabel: string;
  partChipLabel: string;
  partMatchedLabel: string;
  groupDeckBadgeLabel: string;
}

export interface CfaCopyQuestionDetail {
  heading: string;
  notFoundHeading: string;
  notFoundDescription: string;
  backLabel: string;
  editLabel: string;
  deleteLabel: string;
  deleteConfirmLabel: string;
  deleteConfirmButtonLabel: string;
  deletingLabel: string;
  deleteGroupNote: string;
  partsHeading: string;
  partLabel: string;
  thisPartLabel: string;
  screenshotsHeading: string;
  noScreenshotsLabel: string;
  openScreenshotLabel: string;
  historyHeading: string;
  historyEmptyLabel: string;
  historyRowLabel: string;
  historyCorrectLabel: string;
  historyWrongLabel: string;
  flagsHeading: string;
  flagsEmptyLabel: string;
  resolveFlagLabel: string;
  reviewHeading: string;
  reviewStateLabel: string;
  notInDeckLabel: string;
  sourceLabel: string;
  createdLabel: string;
  answerLabel: string;
  editHeading: string;
  modePracticeLabel: string;
  modeTimedLabel: string;
  modeMistakesLabel: string;
  modeRecentLabel: string;
  addPartLabel: string;
  moveUpLabel: string;
  moveDownLabel: string;
  partLabelInputLabel: string;
  savePartLabelLabel: string;
  partLabelTakenLabel: string;
  detachLabel: string;
  detachAriaLabel: string;
  detachLastNote: string;
  groupEditErrorLabel: string;
}

export interface CfaPageData {
  heading: string;
  description: string;
  unauthenticatedHeading: string;
  unauthenticatedDescription: string;
  signInLabel: string;
  checkingSessionLabel: string;
  exam: {
    /** ISO date (YYYY-MM-DD) of the exam. */
    date: string;
    label: string;
    isPlaceholder: boolean;
    placeholderNote: string;
  };
  weights: {
    year: number;
    sourceLabel: string;
  };
  syllabus: {
    modules: Array<{
      id: string;
      name: string;
      weight: { min: number; max: number };
      readings: Array<{ id: string; name: string }>;
    }>;
  };
  shell: {
    heading: string;
    description: string;
    nav: {
      ariaLabel: string;
      items: Array<{ id: string; label: string; href: string }>;
    };
  };
  common: CfaCopyCommon;
  overview: CfaCopyOverview;
  capture: CfaCopyCapture;
  form: CfaCopyForm;
  import: CfaCopyImport;
  practice: CfaCopyPractice;
  runner: CfaCopyRunner;
  bank: CfaCopyBank;
  questionDetail: CfaCopyQuestionDetail;
}

export interface CourtBoardPageData {
  heading: string;
  description: string;
  lab: {
    eyebrow: string;
    lede: string;
    intro: string;
    howItWorksHeading: string;
    howItWorks: string[];
    noLinkNote: string;
    demoHeading: string;
    demoNote: string;
  };
  tiers: CourtBoardTierLabels;
  errors: {
    generic: string;
    /** Keyed by the service's `ErrorCode`; `{minutes}` is replaced where present. */
    byCode: Record<string, string>;
    /** Keyed by the form field named in an `invalid-input` failure. */
    byField: Record<string, string>;
  };
  rules: CourtBoardRulesCopy;
  privacy: CourtBoardPrivacyCopy;
  player: CourtBoardPlayerCopy;
  organiser: CourtBoardOrganiserCopy;
}
