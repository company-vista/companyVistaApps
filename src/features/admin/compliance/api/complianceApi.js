import axios from 'axios';
import { API_BASE_URL } from '../../../../config/api';

const REQUEST_TIMEOUT_MS = 20000;

const getHeaders = token => {
  if (!token) {
    throw new Error('Admin authentication is required to load compliance data.');
  }
  return {
    Authorization: `Bearer ${token}`,
    'x-auth-token': token,
  };
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const request = async (config, token) => {
  try {
    const response = await axios({
      timeout: REQUEST_TIMEOUT_MS,
      ...config,
      headers: { ...getHeaders(token), ...(config.headers || {}) },
    });
    if (response.data?.success === false) {
      throw new Error(response.data.message || 'The request failed.');
    }
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, fallbackMessage(config)));
  }
};

const fallbackMessage = config => {
  const url = String(config?.url || '');
  if (config?.method === 'put') return 'Unable to save compliance record.';
  return `Unable to load data from ${url || 'the server'}.`;
};

const compactParams = params =>
  Object.entries(params).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      acc[key] = value;
    }
    return acc;
  }, {});

/* ── USA-shaped company compliance (annual / federal / resident) ── */

export async function fetchCompanyComplianceRecords({
  token,
  complianceType,
  page = 1,
  limit = 200,
  search = '',
  status,
} = {}) {
  if (!complianceType) {
    throw new Error('A compliance type is required.');
  }
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/company-compliance/All`,
      params: compactParams({
        page,
        limit,
        complianceType,
        search,
        status: status && status !== 'all' ? status : undefined,
      }),
    },
    token,
  );

  return {
    records: Array.isArray(data?.data) ? data.data : [],
    pagination: data?.pagination || { total: 0, page, limit, pages: 1 },
    stats: data?.stats || null,
  };
}

export async function updateCompanyCompliance({ token, companyId, payload } = {}) {
  if (!companyId) {
    throw new Error('Company ID is missing.');
  }
  const data = await request(
    {
      method: 'put',
      url: `${API_BASE_URL}/api/company-compliance/${encodeURIComponent(companyId)}`,
      data: payload || {},
    },
    token,
  );
  return data?.data || data;
}

export async function fetchCompanyComplianceHistory({ token, companyId } = {}) {
  if (!companyId) {
    throw new Error('Company ID is missing.');
  }
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/company-compliance-history/${encodeURIComponent(
        companyId,
      )}/compliance-history`,
    },
    token,
  );
  return Array.isArray(data?.data?.history) ? data.data.history : [];
}

export async function searchCompanies({ token, keyword } = {}) {
  const query = String(keyword || '').trim();
  if (query.length < 2) {
    return [];
  }
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/companies/search`,
      params: { keyword: query },
    },
    token,
  );
  return Array.isArray(data?.companies) ? data.companies : [];
}

export async function fetchAllCompanies({ token } = {}) {
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/companies`,
    },
    token,
  );
  return Array.isArray(data?.data) ? data.data : [];
}

export async function sendComplianceEmailReminder({ token, companyIds } = {}) {
  const ids = (companyIds || []).filter(Boolean);
  if (!ids.length) {
    throw new Error('At least one company is required to send a reminder.');
  }
  const data = await request(
    {
      method: 'post',
      url: `${API_BASE_URL}/api/sendComplianceEmailReminder/send`,
      data: { companyIds: ids },
    },
    token,
  );
  return data || {};
}

/* ── UK compliance (separate model) ── */

export async function fetchUkComplianceRecords({
  token,
  complianceType,
  page = 1,
  limit = 200,
  search = '',
  status,
} = {}) {
  if (!complianceType) {
    throw new Error('A compliance type is required.');
  }
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/uk-compliance/core/all`,
      params: compactParams({
        page,
        limit,
        complianceType,
        search,
        status: status && status !== 'all' ? status : undefined,
      }),
    },
    token,
  );

  return {
    records: Array.isArray(data?.data) ? data.data : [],
    pagination: data?.pagination || { total: 0, page, limit, pages: 1 },
    stats: data?.stats || null,
  };
}

export async function updateUkCompliance({ token, companyId, payload } = {}) {
  if (!companyId) {
    throw new Error('Company ID is missing.');
  }
  const data = await request(
    {
      method: 'put',
      url: `${API_BASE_URL}/api/uk-compliance/core/${encodeURIComponent(companyId)}`,
      data: payload || {},
    },
    token,
  );
  return data?.data || data;
}

export async function fetchUkComplianceHistory({ token, companyId } = {}) {
  if (!companyId) {
    throw new Error('Company ID is missing.');
  }
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/uk-compliance/core/${encodeURIComponent(companyId)}/history`,
    },
    token,
  );
  return Array.isArray(data?.data) ? data.data : [];
}

/* ── Client filing submissions (annual / federal) ── */

const SUBMISSION_PATHS = {
  annual: '/api/annual-filing/admin/submissions',
  federal: '/api/federal-filing/admin/submissions',
};

const submissionBase = type => {
  const base = SUBMISSION_PATHS[type];
  if (!base) {
    throw new Error(`Unsupported filing submission type: ${type}`);
  }
  return `${API_BASE_URL}${base}`;
};

export async function fetchFilingSubmissions({ token, type } = {}) {
  const data = await request(
    {
      method: 'get',
      url: submissionBase(type),
    },
    token,
  );
  return Array.isArray(data?.data) ? data.data : [];
}

export async function fetchFilingSubmission({ token, type, id } = {}) {
  if (!id) {
    throw new Error('Submission ID is missing.');
  }
  const data = await request(
    {
      method: 'get',
      url: `${submissionBase(type)}/${encodeURIComponent(id)}`,
    },
    token,
  );
  return data?.data || null;
}

export async function updateFilingSubmissionStatus({
  token,
  type,
  id,
  status,
  reviewNotes,
} = {}) {
  if (!id) {
    throw new Error('Submission ID is missing.');
  }
  const data = await request(
    {
      method: 'patch',
      url: `${submissionBase(type)}/${encodeURIComponent(id)}/status`,
      data: { status, reviewNotes },
    },
    token,
  );
  return data?.data || null;
}

export function buildSubmissionDocumentUrl({
  type,
  submissionId,
  collection,
  index,
  mode = 'view',
} = {}) {
  return `${submissionBase(type)}/${encodeURIComponent(
    submissionId,
  )}/documents/${encodeURIComponent(collection)}/${index}/${mode}`;
}
