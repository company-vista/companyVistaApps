import axios from 'axios';
import { API_BASE_URL } from '../../../../config/api';

const COMPANIES_URL = `${API_BASE_URL}/api/companies`;
const COMPLIANCE_URL = `${API_BASE_URL}/api/company-compliance`;
const REQUEST_TIMEOUT_MS = 20000;

function buildHeaders(token) {
  if (!token) return {};
  return {
    Authorization: `Bearer ${token}`,
    'x-auth-token': token,
  };
}

function requireToken(token) {
  if (!token) {
    throw new Error('Auth token missing. Please login again.');
  }
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    'Something went wrong. Please try again.'
  );
}

async function request(config, token) {
  requireToken(token);
  try {
    const response = await axios({
      timeout: REQUEST_TIMEOUT_MS,
      ...config,
      headers: {
        ...buildHeaders(token),
        ...(config.headers || {}),
      },
    });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

export async function fetchCompaniesForBulkEdit({ token } = {}) {
  const data = await request({ method: 'get', url: COMPANIES_URL }, token);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.companies)) return data.companies;
  return [];
}

export async function updateCompanyCompliance({
  token,
  companyId,
  payload,
} = {}) {
  if (!companyId) throw new Error('Company id missing.');
  return request(
    {
      method: 'put',
      url: `${COMPLIANCE_URL}/${companyId}`,
      data: payload || {},
    },
    token,
  );
}
