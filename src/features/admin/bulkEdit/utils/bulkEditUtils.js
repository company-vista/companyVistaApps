export const STATUS_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Pending', value: 'pending' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'In Review', value: 'in review' },
  { label: 'Completed', value: 'completed' },
  { label: 'Closed', value: 'closed' },
];

export const YES_NO_OPTIONS = [
  { label: 'Yes', value: 'Yes' },
  { label: 'No', value: 'No' },
];

export const MONTH_OPTIONS = [
  { label: 'January', value: '1' },
  { label: 'February', value: '2' },
  { label: 'March', value: '3' },
  { label: 'April', value: '4' },
  { label: 'May', value: '5' },
  { label: 'June', value: '6' },
  { label: 'July', value: '7' },
  { label: 'August', value: '8' },
  { label: 'September', value: '9' },
  { label: 'October', value: '10' },
  { label: 'November', value: '11' },
  { label: 'December', value: '12' },
];

export const EMPTY_FILTERS = {
  search: '',
  country: '',
  state: '',
  registrationStatus: '',
  hasLocalAddress: '',
  hasLocalRepresentative: '',
  hasEin: '',
  companyType: '',
  ownershipType: '',
};

export const EMPTY_DATE_FILTERS = {
  federalMonth: '',
  federalYear: '',
  annualMonth: '',
  annualYear: '',
};

export const EMPTY_BULK_COMPANY = {
  companyName: '',
  alternateCompanyName: '',
  countryOfIncorporation: '',
  stateOfRegistration: '',
  companyWebsite: '',
  registrationStatus: '',
  companyType: '',
  ownershipType: '',
  principalActivity: '',
  companyIntroduction: '',
  hasLocalAddress: false,
  hasLocalRepresentative: false,
  registrationDate: '',
  incorporationDate: '',
  expiryDate: '',
};

export const EMPTY_BULK_COMPLIANCE = {
  federalApplicableYear: '',
  federalDueDate: '',
  annualApplicableYear: '',
  annualDueDate: '',
  residentApplicableYear: '',
  residentDueDate: '',
};

export function getCompanyId(company) {
  return company?._id || company?.id || '';
}

export function cloneCompanies(companies) {
  return JSON.parse(JSON.stringify(companies || []));
}

export function formatEinInput(raw) {
  const digits = String(raw ?? '')
    .replace(/\D/g, '')
    .slice(0, 9);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}-${digits.slice(2)}`;
}

export function isCompleteEin(value) {
  return String(value ?? '')
    .replace(/\D/g, '')
    .length === 9;
}

export function formatDateForInput(value) {
  if (!value) return '';
  return String(value).split('T')[0];
}

export function formatDisplayDate(value) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid Date';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function isPastDue(dueDate) {
  if (!dueDate) return false;
  const due = new Date(dueDate);
  return !Number.isNaN(due.getTime()) && due < new Date();
}

export function isDueSoon(dueDate) {
  if (!dueDate) return false;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return false;
  const diffDays = Math.ceil((due - new Date()) / (1000 * 60 * 60 * 24));
  return diffDays <= 15 && diffDays >= 0;
}

export function getDueDateInfo(dueDate) {
  if (!dueDate) return { label: 'Not set', tone: 'none' };
  if (isPastDue(dueDate)) return { label: 'Overdue', tone: 'danger' };
  if (isDueSoon(dueDate)) return { label: 'Due soon', tone: 'warning' };
  return { label: 'On track', tone: 'success' };
}

export function matchesDateFilter(dateString, month, year) {
  if (!dateString) return false;
  if (!month && !year) return true;
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return false;
  const monthMatch = !month || date.getMonth() + 1 === Number(month);
  const yearMatch = !year || date.getFullYear() === Number(year);
  return monthMatch && yearMatch;
}

function uniqueValues(list) {
  return Array.from(new Set((list || []).filter(Boolean)));
}

export function buildFilterOptions(companies) {
  const years = new Set();
  companies.forEach(company => {
    [company.compliance?.federalTaxFiling?.dueDate, company.compliance?.annualFiling?.dueDate].forEach(
      dueDate => {
        if (!dueDate) return;
        const year = new Date(dueDate).getFullYear();
        if (!Number.isNaN(year)) years.add(year);
      },
    );
  });

  return {
    countries: uniqueValues(companies.map(c => c.countryOfIncorporation)),
    states: uniqueValues(companies.map(c => c.stateOfRegistration)),
    companyTypes: uniqueValues(companies.map(c => c.companyType)),
    ownershipTypes: uniqueValues(companies.map(c => c.ownershipType)),
    years: Array.from(years).sort((a, b) => b - a),
  };
}

export function buildFilterStats(companies) {
  const countByStatus = status =>
    companies.filter(
      company =>
        String(company.registrationStatus || '').toLowerCase() === status,
    ).length;

  const isOverdue = company => {
    const federal = company.compliance?.federalTaxFiling?.dueDate;
    const annual = company.compliance?.annualFiling?.dueDate;
    return (
      (federal && isPastDue(federal)) || (annual && isPastDue(annual))
    );
  };

  return {
    total: companies.length,
    active: countByStatus('active'),
    pending: countByStatus('pending'),
    overdue: companies.filter(isOverdue).length,
  };
}

export function buildOriginalEinMap(originalCompanies) {
  const map = new Map();
  (originalCompanies || []).forEach(company => {
    map.set(getCompanyId(company), company.Ein);
  });
  return map;
}

export function filterCompanies({
  companies,
  filters,
  dateFilters,
  originalEinById,
}) {
  return (companies || []).filter(company => {
    if (filters.search) {
      const keyword = filters.search.toLowerCase();
      const matches = [
        company.companyName,
        company.alternateCompanyName,
        company.countryOfIncorporation,
        company.stateOfRegistration,
        company.companyWebsite,
        company.principalActivity,
      ].some(value => String(value || '').toLowerCase().includes(keyword));
      if (!matches) return false;
    }

    if (filters.country && company.countryOfIncorporation !== filters.country) return false;
    if (filters.state && company.stateOfRegistration !== filters.state) return false;
    if (filters.registrationStatus && company.registrationStatus !== filters.registrationStatus) return false;

    if (filters.hasLocalAddress !== '') {
      const value = company.hasLocalAddress ? 'Yes' : 'No';
      if (value !== filters.hasLocalAddress) return false;
    }

    if (filters.hasLocalRepresentative !== '') {
      const value = company.hasLocalRepresentative ? 'Yes' : 'No';
      if (value !== filters.hasLocalRepresentative) return false;
    }

    if (filters.hasEin !== '') {
      const id = getCompanyId(company);
      const savedEin = originalEinById.has(id) ? originalEinById.get(id) : company.Ein;
      const value = savedEin && String(savedEin).trim() ? 'Yes' : 'No';
      if (value !== filters.hasEin) return false;
    }

    if (filters.companyType && company.companyType !== filters.companyType) return false;
    if (filters.ownershipType && company.ownershipType !== filters.ownershipType) return false;

    const federalDueDate = company.compliance?.federalTaxFiling?.dueDate;
    const annualDueDate = company.compliance?.annualFiling?.dueDate;

    if (dateFilters.federalMonth || dateFilters.federalYear) {
      if (!matchesDateFilter(federalDueDate, dateFilters.federalMonth, dateFilters.federalYear)) {
        return false;
      }
    }

    if (dateFilters.annualMonth || dateFilters.annualYear) {
      if (!matchesDateFilter(annualDueDate, dateFilters.annualMonth, dateFilters.annualYear)) {
        return false;
      }
    }

    return true;
  });
}

export function applyBulkEdits({
  companies,
  selectedRows,
  bulkEditData,
  bulkComplianceData,
}) {
  return (companies || []).map(company => {
    if (!selectedRows.has(getCompanyId(company))) return company;

    const updated = { ...company };

    Object.entries(bulkEditData).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        updated[key] = value;
      }
    });

    if (!updated.compliance) updated.compliance = {};

    Object.entries(bulkComplianceData).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) return;

      switch (key) {
        case 'federalApplicableYear':
          updated.compliance.federalTaxFiling = {
            ...updated.compliance.federalTaxFiling,
            applicableYear: Number(value),
          };
          break;
        case 'federalDueDate':
          updated.compliance.federalTaxFiling = {
            ...updated.compliance.federalTaxFiling,
            dueDate: value,
          };
          break;
        case 'annualApplicableYear':
          updated.compliance.annualFiling = {
            ...updated.compliance.annualFiling,
            applicableYear: Number(value),
          };
          break;
        case 'annualDueDate':
          updated.compliance.annualFiling = {
            ...updated.compliance.annualFiling,
            dueDate: value,
          };
          break;
        case 'residentApplicableYear':
          updated.compliance.resident = {
            ...updated.compliance.resident,
            applicableYear: Number(value),
          };
          break;
        case 'residentDueDate':
          updated.compliance.resident = {
            ...updated.compliance.resident,
            dueDate: value,
          };
          break;
        default:
          break;
      }
    });

    return updated;
  });
}
