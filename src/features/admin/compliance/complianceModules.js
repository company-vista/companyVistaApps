export const UK_REGION_VALUES = ['uk', 'united kingdom', 'gb', 'great britain'];

export const isUkCompany = company => {
  const region = String(
    company?.countryOfIncorporation || company?.country || '',
  )
    .trim()
    .toLowerCase();
  return UK_REGION_VALUES.includes(region);
};

export const COMPLIANCE_MODULES = {
  'annual-filing': {
    title: 'Annual Filing',
    subtitle: 'Manage yearly state filings',
    pageLabel: 'Annual State Filing',
    source: 'company',
    fieldKey: 'annualFiling',
    complianceType: 'annualFiling',
    supportsNotes: true,
    supportsFilingType: false,
    supportsStatus: true,
    supportsEmailReminder: true,
    autoDueDate: false,
    defaultFilingType: 'Annual State Filing',
    deleteLabel: 'annual filing',
  },
  'federal-filing': {
    title: 'Federal Filing',
    subtitle: 'Manage federal tax filings',
    pageLabel: 'Federal Filing',
    source: 'company',
    fieldKey: 'federalTaxFiling',
    complianceType: 'federalTaxFiling',
    supportsNotes: true,
    supportsFilingType: true,
    supportsStatus: true,
    autoDueDate: false,
    defaultFilingType: 'Federal Tax Filing',
    deleteLabel: 'federal filing',
  },
  'agent-address': {
    title: 'Registered Agent & Address',
    subtitle: 'Track registered agent renewals',
    pageLabel: 'Registered Agent & Address',
    source: 'company',
    fieldKey: 'resident',
    complianceType: 'resident',
    supportsNotes: false,
    supportsFilingType: false,
    supportsStatus: false,
    autoDueDate: true,
    deleteLabel: 'agent & address record',
  },
  'uk-compliance': {
    title: 'UK Compliance',
    subtitle: 'Companies House filings',
    pageLabel: 'UK Compliance',
    source: 'uk',
    supportsNotes: false,
    supportsFilingType: false,
    supportsStatus: false,
    autoDueDate: true,
    deleteLabel: 'UK compliance record',
    subTypes: [
      { key: 'AnnAccRegOff', label: 'Registered Office' },
      { key: 'AnnualAccounts', label: 'Annual Accounts' },
      { key: 'ConfStatement', label: 'Confirmation Statement' },
    ],
  },
};

export const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'client-managed', label: 'Client-Managed' },
];

export const STATUS_OPTIONS = STATUS_FILTERS.filter(item => item.key !== 'all');

export const normalizeStoredStatus = status => {
  const value = String(status || '')
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-');
  if (value === 'client-managed') return 'client-managed';
  if (value === 'completed' || value === 'active') return 'completed';
  return 'pending';
};

export const dueDateToApplicableYear = dueDate => {
  if (!dueDate) return '';
  const date = new Date(dueDate);
  if (Number.isNaN(date.getTime())) return '';
  return String(date.getFullYear() - 1);
};

export const applicableYearToDueDate = year => {
  const numeric = Number(year);
  if (!numeric) return '';
  return `${numeric + 1}-01-01`;
};

export const daysUntilDue = dueDate => {
  if (!dueDate) return null;
  const date = new Date(dueDate);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((date.getTime() - today.getTime()) / 86400000);
};

export const getDueUrgency = dueDate => {
  const days = daysUntilDue(dueDate);
  if (days === null) {
    return { key: 'not-set', label: 'No due date', tone: 'neutral' };
  }
  if (days < 0) {
    return { key: 'overdue', label: `Overdue ${Math.abs(days)}d`, tone: 'danger' };
  }
  if (days <= 15) {
    return { key: 'due-soon', label: `Due in ${days}d`, tone: 'warning' };
  }
  if (days <= 60) {
    return { key: 'expiring-soon', label: `Due in ${days}d`, tone: 'warning' };
  }
  return { key: 'on-track', label: `Due in ${days}d`, tone: 'success' };
};

export const formatDate = value => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = value => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const mapRecord = (item, fieldKey) => {
  const field = item?.[fieldKey] || {};
  const company = item?.companyId;
  const companyObject = company && typeof company === 'object' ? company : null;
  return {
    id: `${item?._id || item?.id || fieldKey}-${fieldKey}`,
    companyId: companyObject?._id || item?.companyId,
    companyName:
      companyObject?.companyName || item?.companyName || 'Unknown company',
    state:
      companyObject?.stateOfRegistration || item?.stateOfRegistration || '',
    applicableYear:
      field.applicableYear ?? dueDateToApplicableYear(field.dueDate),
    dueDate: field.dueDate || null,
    rawStatus: field.status || 'pending',
    status: normalizeStoredStatus(field.status),
    notes: field.notes || '',
    filingType: field.filingType || '',
  };
};
