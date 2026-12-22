export interface CrewAssignment {
  role: string;
  crewSize: string;
  daysOnSite: string;
  scope: string;
}

export interface ScopeLineItem {
  line: string;
  service: string;
  unit: string;
  annualQty: string;
  serviceClass: 'Class A' | 'Class B' | 'Class C' | 'Class D' | 'All Classes';
  notes: string;
}

export interface TransitionPhase {
  id: string;
  window: string;
  title: string;
  actions: string[];
}

export const CREW_ROSTER: CrewAssignment[] = [
  {
    role: 'Service Crew (Crew Lead + 4)',
    crewSize: 'Crew Lead + 4',
    daysOnSite: '4 days per full service cycle',
    scope:
      'Classes A, B, C, and Class D mowed buffer: mow/edge/trim/blow, bed detail, litter policing, and hardscape weed control.',
  },
  {
    role: 'Chemical Applicator',
    crewSize: '1 scheduled role',
    daysOnSite: 'Scheduled application days within the 4-day cycle',
    scope:
      'Chemical applications by a TDA-licensed pesticide applicator; irrigation overseen by a Texas Licensed Irrigator. Licence copies available on request.',
  },
  {
    role: 'Detail / Seasonal Work (Crew Lead + 4)',
    crewSize: 'Crew Lead + 4',
    daysOnSite: 'Within 4-day cycle; seasonal events as scheduled',
    scope:
      'Class C monthly, Class D natural interior (Apr/Sep), pruning (8 events), annual mulch, leaf removal, and seasonal color if awarded.',
  },
];

export const SCOPE_MATRIX: ScopeLineItem[] = [
  {
    line: 'A1',
    service: 'Mow / edge / trim / blow — Class A',
    unit: 'per cycle',
    annualQty: '36',
    serviceClass: 'Class A',
    notes: 'High-visibility entries, monuments, amenity core; mulch-mow unless clumping.',
  },
  {
    line: 'A2',
    service: 'Mow / edge / trim / blow — Class B',
    unit: 'per cycle',
    annualQty: '36',
    serviceClass: 'Class B',
    notes: 'Corridors, medians, and perimeter turf; clippings off hard surfaces same day.',
  },
  {
    line: 'A3',
    service: 'Mow / trim — Class C',
    unit: 'per cycle',
    annualQty: '11',
    serviceClass: 'Class C',
    notes: 'Monthly secondary common areas and open tracts.',
  },
  {
    line: 'A3a',
    service: 'Mow / trim — Class D natural interior',
    unit: 'per cycle',
    annualQty: '2',
    serviceClass: 'Class D',
    notes: 'Semi-annual natural interior cut (April & September), 4–6 in. height.',
  },
  {
    line: 'A3b',
    service: 'Mow / trim — Class D mowed buffer',
    unit: 'per cycle',
    annualQty: '36',
    serviceClass: 'Class D',
    notes: 'Maintained buffer strip adjacent to trails and residential fences.',
  },
  {
    line: 'A4',
    service: 'Bed weeding / detail — Class A',
    unit: 'per visit',
    annualQty: '36',
    serviceClass: 'Class A',
    notes: 'Hand-weeded/treated each visit; held at least 95% weed-free.',
  },
  {
    line: 'A5',
    service: 'Bed weeding / detail — Class B',
    unit: 'per visit',
    annualQty: '19',
    serviceClass: 'Class B',
    notes: 'Bi-weekly / scheduled detail visits; held at least 95% weed-free.',
  },
  {
    line: 'A6',
    service: 'Shrub and groundcover pruning',
    unit: 'per event',
    annualQty: '8',
    serviceClass: 'All Classes',
    notes: 'Feb, Apr, May, Jun, Aug, Sep, Oct, Nov — natural form, clear of signs/lights/sight lines.',
  },
  {
    line: 'A7',
    service: 'Turf fertilization & weed control (Sec. 4.2)',
    unit: 'per application',
    annualQty: '8',
    serviceClass: 'All Classes',
    notes:
      '8 scheduled events covering 2 pre-emergent, 3 post-emergent, and fert rounds (Class A: 3, Class B: 2) + spot treatment.',
  },
  {
    line: 'A8',
    service: 'Bed pre-emergent & ornamental grass cutback',
    unit: 'annual',
    annualQty: '1',
    serviceClass: 'All Classes',
    notes: 'Bed pre-emergent 2x/yr; grasses/perennials cut back late Feb; bed edges re-established 2x/yr.',
  },
  {
    line: 'A9',
    service: 'Annual tree pruning to 12 ft',
    unit: 'annual',
    annualQty: '1',
    serviceClass: 'All Classes',
    notes: '8 ft walks/trails, 14 ft streets clearance; hazard trees reported in 24 hrs w/ photos.',
  },
  {
    line: 'A10',
    service: 'Litter policing & hardscape weed control',
    unit: 'per month',
    annualQty: '12',
    serviceClass: 'All Classes',
    notes: '39 total litter policing visits/yr (36 mowing cycles + 3 off-season visits) across trails, pond edges & inlets; monthly hardscape weed control.',
  },
  {
    line: 'A11',
    service: 'Leaf removal',
    unit: 'seasonal',
    annualQty: '1',
    serviceClass: 'All Classes',
    notes: 'November–January as needed across turf, beds, walks, and drainage inlets.',
  },
  {
    line: 'A12',
    service: 'Annual mulch top-dress',
    unit: 'annual',
    annualQty: '1',
    serviceClass: 'All Classes',
    notes: 'One spring top-dress of shredded hardwood at 2 in. settled depth in Class A & B beds.',
  },
];

export const ALTERNATES_SCOPE = [
  { item: 'Alt 1. Seasonal color (spring & fall rotations, Class A entries)', unit: '2 rotations / 4-in. flat installed' },
  { item: 'Alt 2. Fire ant control (Class A & playgrounds)', unit: 'Per application' },
  { item: 'Supplemental mulch installed', unit: 'Per cubic yard' },
  { item: 'Shrub replacement (3-gal / 5-gal)', unit: 'Each' },
  { item: 'Sod replacement (Bermuda / St. Augustine)', unit: 'Per sq ft' },
  { item: 'Crew member / supervisor storm & extra labor', unit: 'Per hour' },
  { item: 'Debris haul and disposal', unit: 'Per load' },
  { item: 'Arborist work above 12 ft (ISA Certified, crew & equipment)', unit: 'Per hour' },
];

export const PRUNING_MONTHS = ['Feb', 'Apr', 'May', 'Jun', 'Aug', 'Sep', 'Oct', 'Nov'];

export const TURF_STANDARDS = [
  { type: 'Bermuda', height: '2.0–2.5 in.', rule: 'Never remove > 1/3 blade' },
  { type: 'St. Augustine', height: '3.5–4.0 in.', rule: 'Mulch-mow unless clumping' },
  { type: 'Native / Open Space', height: '4–6 in.', rule: 'No scalping, rutting, or wet mowing' },
  { type: 'Pond Banks', height: 'To waterline', rule: 'Zero clippings allowed in water' },
];

export const SLA_CURE_TIMES = [
  { item: 'Safety hazards', secure: '4 hours', cure: 'Corrected in 24 hours', tone: 'red' as const },
  { item: 'Class A missed service', secure: 'Flagged on log', cure: '48 hours', tone: 'amber' as const },
  { item: 'Other deficiencies', secure: 'Logged in tracker', cure: '5 business days', tone: 'sky' as const },
  { item: 'Visit report delivery', secure: 'GPS check-in/out', cure: 'Within 24 hours', tone: 'emerald' as const },
  { item: 'Hazard tree / irrigation report', secure: 'Photos attached', cure: 'Within 24 hours', tone: 'amber' as const },
  { item: 'Storm clearing (walks/trails/streets)', secure: 'Crew hours & photos', cure: 'Within 24 hours', tone: 'red' as const },
];

export const TRANSITION_PLAN: TransitionPhase[] = [
  {
    id: 'pre-start',
    window: 'Pre-start (Feb 2027)',
    title: 'Baseline & Access Setup',
    actions: [
      'Joint walkthrough with Association designee',
      'Photo-document starting condition by class (A, B, C, D)',
      'Confirm staging, access points, and locked areas',
      'Order Year 1 soil test',
    ],
  },
  {
    id: 'days-1-30',
    window: 'Days 1–30 (Mar 2027)',
    title: 'Launch & Baseline Cleanup',
    actions: [
      'Complete first full cycles across all classes',
      'Apply late-February pre-emergent and ornamental grass cutback',
      'Re-establish bed edges across Class A & B',
      'Complete baseline litter & hardscape cleanup',
      'Activate Harrison job tracker live visit-log access for Association',
    ],
  },
  {
    id: 'days-31-60',
    window: 'Days 31–60 (Apr 2027)',
    title: 'Mulch, Pruning & First Review',
    actions: [
      'Install spring shredded hardwood mulch top-dress (2 in. settled depth)',
      'Execute April shrub & groundcover pruning event',
      'Begin annual tree clearance pass (8 ft walks/trails, 14 ft streets, max 12 ft)',
      'Deliver first monthly report and complete walkthrough',
      'Open deficiency log and track all items to SLA cure times',
    ],
  },
  {
    id: 'days-61-90',
    window: 'Days 61–90 (May 2027)',
    title: 'Full Weekly Rhythm & Decisions',
    actions: [
      'Operate full weekly in-season mowing & water-read rhythm',
      'Complete fertilization round per Year 1 soil test results',
      'Issue condition report with prioritized operational recommendations',
      'Confirm seasonal color & fire ant alternate decisions with Board',
    ],
  },
];
