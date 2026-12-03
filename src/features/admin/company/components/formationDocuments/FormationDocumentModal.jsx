import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFetchBlob from 'react-native-blob-util';
import { useThemeColors } from '../../../../../theme/colors';
import { makeStyles } from './formationDocumentsStyles';

const DEFAULT_LETTER_BODY =
  'As part of the incorporation process we have emailed the official state documents in to your email ID. This will show you are registered to do business in your state. Also included are the Initial Resolutions which release all power to the officers and show the incorporation details of your company. Bylaws are also included which provides a guideline on how your corporation will operate. Other documents such as stock certificates and banking resolutions are included as well which will evidence who owns the company and who has authority to sign on behalf of the company. If you are opening a business bank account the bank may want to see all of these documents so it is a good idea to print them out and take them with you.';

const DEFAULT_LLC_LETTER_BODY =
  'As part of the formation process we have emailed the official state documents in to your email ID. This will show you are registered to do business in your state. Also included are the Initial Resolutions which release all power to the managers or members and show the formation details of your company. An Operating Agreement is also included which provides a guideline on how your LLC will operate. Other documents such as membership certificates and banking resolutions are included as well which will evidence who owns the company and who has authority to sign on behalf of the company. If you are opening a business bank account the bank may want to see all of these documents so it is a good idea to print them out and take them with you.';

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

const SS4_ENTITY_TYPES = [
  { value: '1', label: 'Sole proprietor' },
  { value: '2', label: 'Partnership' },
  { value: '3', label: 'Corporation' },
  { value: '4', label: 'Personal service corporation' },
  { value: '5', label: 'Church organization' },
  { value: '6', label: 'Other nonprofit' },
  { value: '7', label: 'Other' },
  { value: '8', label: 'Estate' },
  { value: '9', label: 'Plan administrator' },
  { value: '10', label: 'Trust' },
  { value: '11', label: 'Military/National Guard' },
  { value: '12', label: "Farmers' cooperative" },
  { value: '13', label: 'REMIC' },
  { value: '14', label: 'State/local government' },
  { value: '15', label: 'Federal government' },
  { value: '16', label: 'Indian tribal government' },
];

const SS4_REASONS = [
  { value: '1', label: 'Started new business' },
  { value: '2', label: 'Hired employees' },
  { value: '3', label: 'IRS withholding regulations' },
  { value: '4', label: 'Other' },
  { value: '5', label: 'Banking purpose' },
  { value: '6', label: 'Changed type of organization' },
  { value: '7', label: 'Purchased going business' },
  { value: '8', label: 'Created a trust' },
  { value: '9', label: 'Created a pension plan' },
];

const SS4_ACTIVITIES = [
  { value: '1', label: 'Construction' },
  { value: '2', label: 'Real estate' },
  { value: '3', label: 'Rental & leasing' },
  { value: '4', label: 'Manufacturing' },
  { value: '5', label: 'Transportation & warehousing' },
  { value: '6', label: 'Finance & insurance' },
  { value: '7', label: 'Health care' },
  { value: '8', label: 'Accommodation & food service' },
  { value: '9', label: 'Other' },
  { value: '10', label: 'Wholesale agent/broker' },
  { value: '11', label: 'Wholesale other' },
  { value: '12', label: 'Retail' },
];

const FORM_5472_PART_IV = [
  { key: 'salesStockReceived', label: '9 Sales of stock in trade' },
  { key: 'salesTangiblePropReceived', label: '10 Sales of tangible property' },
  { key: 'platformContribReceived', label: '11 Platform contribution payments received' },
  { key: 'costSharingReceived', label: '12 Cost sharing payments received' },
  { key: 'rentsReceived', label: '13a Rents received' },
  { key: 'royaltiesReceived', label: '13b Royalties received' },
  { key: 'intangiblePropReceived', label: '14 Sales/leases of intangible property' },
  { key: 'compensationReceived', label: '15 Consideration received for services' },
  { key: 'commissionsReceived', label: '16 Commissions received' },
  { key: 'amountsBorrowedBegin', label: '17a Amounts borrowed - beginning' },
  { key: 'amountsBorrowedEnd', label: '17b Amounts borrowed - ending' },
  { key: 'interestReceived', label: '18 Interest received' },
  { key: 'premiumsReceived', label: '19 Premiums received' },
  { key: 'loanGuaranteeFeesReceived', label: '20 Loan guarantee fees received' },
  { key: 'otherAmountsReceived', label: '21 Other amounts received' },
  { key: 'totalReceived', label: '22 Total received' },
  { key: 'purchasesStockPaid', label: '23 Purchases of stock in trade' },
  { key: 'purchasesTangiblePropPaid', label: '24 Purchases of tangible property' },
  { key: 'platformContribPaid', label: '25 Platform contribution payments paid' },
  { key: 'costSharingPaid', label: '26 Cost sharing payments paid' },
  { key: 'rentsPaid', label: '27a Rents paid' },
  { key: 'royaltiesPaid', label: '27b Royalties paid' },
  { key: 'intangiblePropPaid', label: '28 Intangible property paid' },
  { key: 'compensationPaid', label: '29 Consideration paid for services' },
  { key: 'commissionsPaid', label: '30 Commissions paid' },
  { key: 'amountsLoanedBegin', label: '31a Amounts loaned - beginning' },
  { key: 'amountsLoanedEnd', label: '31b Amounts loaned - ending' },
  { key: 'interestPaid', label: '32 Interest paid' },
  { key: 'premiumsPaid', label: '33 Premiums paid' },
  { key: 'loanGuaranteeFeesPaid', label: '34 Loan guarantee fees paid' },
  { key: 'otherAmountsPaid', label: '35 Other amounts paid' },
  { key: 'totalPaid', label: '36 Total paid' },
];

const FORM_5472_QUESTIONS = [
  { key: 'q37', label: '37 Imports from foreign related party', type: 'choice', options: YES_NO },
  { key: 'q38a', label: '38a Inventory cost above customs value', type: 'choice', options: YES_NO },
  { key: 'q38c', label: '38c Supporting documents available in the U.S.', type: 'choice', options: YES_NO },
  { key: 'q39', label: '39 Foreign parent in a cost sharing arrangement', type: 'choice', options: YES_NO },
  { key: 'q40a', label: '40a Disallowed interest or royalty deduction', type: 'choice', options: YES_NO },
  { key: 'q40b', label: '40b Total disallowed deductions', placeholder: '$' },
  { key: 'q41a', label: '41a FDII deduction claimed', type: 'choice', options: YES_NO },
  { key: 'q41b', label: '41b Gross receipts from general property', placeholder: '$' },
  { key: 'q41c', label: '41c Gross receipts from intangible property', placeholder: '$' },
  { key: 'q41d', label: '41d Gross receipts from services', placeholder: '$' },
  { key: 'q42a', label: '42a Related-party loan within safe-haven range', type: 'choice', options: YES_NO },
  { key: 'q42b', label: '42b Related-party loan outside safe-haven range', type: 'choice', options: YES_NO },
  { key: 'q43a', label: '43a Covered debt issued or refinanced', type: 'choice', options: YES_NO },
  { key: 'q43b1', label: '43b(1) Amount of transactions', placeholder: '$' },
  { key: 'q43b2', label: '43b(2) Related party indebtedness', placeholder: '$' },
  { key: 'q45', label: '45 Became a CSA participant this year', type: 'choice', options: YES_NO },
  { key: 'q46', label: '46 CSA in effect before January 5, 2009', type: 'choice', options: YES_NO },
  { key: 'q47', label: '47 Share of reasonably anticipated CSA benefits', placeholder: '%' },
  { key: 'q48a', label: '48a Stock-based compensation deductions', placeholder: '$' },
  { key: 'q48b', label: '48b Identified stock-based compensation', placeholder: '$' },
  { key: 'q48c', label: '48c Unidentified stock-based compensation', type: 'choice', options: YES_NO },
  { key: 'q49a', label: '49a Total CSA intangible development costs', placeholder: '$' },
  { key: 'q49b', label: '49b Allocable CSA development costs', placeholder: '$' },
  { key: 'q50', label: '50 Base erosion payments', placeholder: '$' },
  { key: 'q51', label: '51 Base erosion tax benefits', placeholder: '$' },
  { key: 'q52', label: '52 Qualified derivative payments', placeholder: '$' },
];

const makeId = () => Math.random().toString(36).slice(2);

const getClientDisplayName = client => {
  if (!client || typeof client !== 'object') return '';
  const fullName = ((client.firstName || '') + ' ' + (client.lastName || '')).trim();
  return fullName || client.email || '';
};

const toDateInputValue = date => {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

const today = () => toDateInputValue(new Date());

const registrationDateOf = company =>
  toDateInputValue(company?.registrationDate || company?.approvedAt) || today();

const namedShareholders = company =>
  (company?.shareholders || [])
    .map((s, idx) => ({
      idx,
      name: getClientDisplayName(s.clientId),
      pct: s.sharePercentage,
      designation: s.designation || '',
      raw: s,
    }))
    .filter(s => s.name);

const usAddressText = company => {
  const addr = company?.usAddress || {};
  const line1 = [addr.street, addr.suite].filter(Boolean).join(' ');
  const line2 = [addr.city, company?.stateOfRegistration, addr.zip].filter(Boolean).join(', ');
  return { line1, line2, line1Comma: [addr.street, addr.suite ? `Suite ${addr.suite}` : ''].filter(Boolean).join(', ') };
};

const buildFormationFields = company => {
  const rd = company?.registrationRequestData || {};
  const directors = (company?.shareholders || [])
    .filter(s => s?.designation === 'Director')
    .map(s => ({ id: makeId(), name: getClientDisplayName(s.clientId) }))
    .filter(d => d.name);

  return {
    companyName: company?.companyName || '',
    stateOfFormation: company?.stateOfRegistration || '',
    filingDate: registrationDateOf(company),
    filingNumber: company?.registrationNumber || '',
    resolutionDate: today(),
    incorporatorName: '',
    filingAgentName: 'Company Vista INC',
    filingAgentState: 'Wyoming',
    sealYear: String(new Date().getFullYear()),
    letterBody: DEFAULT_LETTER_BODY,
    officers: [
      { id: makeId(), role: 'President', name: rd.presidentName || '' },
      { id: makeId(), role: 'Secretary', name: rd.secretaryName || '' },
      { id: makeId(), role: 'Treasurer', name: rd.treasurerName || '' },
    ],
    directors: directors.length ? directors : [{ id: makeId(), name: '' }],
  };
};

const buildInitialResolutionLLCFields = company => {
  const members = namedShareholders(company).map(s => ({ id: makeId(), name: s.name }));
  return {
    companyName: company?.companyName || '',
    stateOfFormation: company?.stateOfRegistration || '',
    filingDate: registrationDateOf(company),
    filingNumber: company?.registrationNumber || '',
    resolutionDate: today(),
    organizerName: '',
    filingAgentName: 'Company Vista INC',
    letterBody: DEFAULT_LLC_LETTER_BODY,
    members: members.length ? members : [{ id: makeId(), name: '' }],
  };
};

const buildMembershipFields = company => {
  const everyone = namedShareholders(company);
  const namedDirector = everyone.find(s => s.designation === 'Director') || everyone[1];
  return {
    companyName: company?.companyName || '',
    stateOfFormation: company?.stateOfRegistration || '',
    totalMembers: everyone.length ? String(everyone.length) : '',
    membersDate: registrationDateOf(company),
    executionDate: registrationDateOf(company),
    memberName: everyone[0]?.name || '',
    percentageInterest: everyone[0]?.pct != null ? String(everyone[0].pct) : '',
    namedMemberSignatory: namedDirector?.name || '',
    witnessMember: '',
  };
};

const buildBylawsFields = company => {
  const rd = company?.registrationRequestData || {};
  const everyone = namedShareholders(company);
  const secretary = everyone.find(s => s.designation === 'Director') || everyone[0];
  return {
    companyName: company?.companyName || '',
    stateOfFormation: company?.stateOfRegistration || '',
    effectiveDate: registrationDateOf(company),
    adoptionDate: registrationDateOf(company),
    secretaryName: rd.secretaryName || secretary?.name || '',
    shareholders: everyone.length
      ? everyone.map(s => ({ id: makeId(), name: s.name, shares: s.pct != null ? String(s.pct) : '' }))
      : [{ id: makeId(), name: '', shares: '' }],
  };
};

const buildStockFields = company => {
  const rd = company?.registrationRequestData || {};
  const everyone = namedShareholders(company);
  const officer = everyone.find(s => s.designation === 'Director') || everyone[1] || everyone[0];
  return {
    companyName: company?.companyName || '',
    stateOfFormation: company?.stateOfRegistration || '',
    certificateNumber: '01',
    totalAuthorizedShares: '',
    parValue: '$1.00',
    shareholderName: everyone[0]?.name || '',
    sharesOwned: '',
    percentageOwned: everyone[0]?.pct != null ? String(everyone[0].pct) : '',
    presidentName: rd.presidentName || officer?.name || '',
    secretaryName: rd.secretaryName || officer?.name || '',
    treasurerName: rd.treasurerName || officer?.name || '',
  };
};

const buildFormsFields = company => {
  const everyone = namedShareholders(company);
  const members = everyone.length
    ? everyone.map((s, idx) => ({
        id: makeId(),
        name: s.name,
        title: idx === 0 ? 'Chief Executive Member' : 'Member',
        percent: s.pct != null ? String(s.pct) : '',
        addressLine1: '',
        addressLine2: '',
      }))
    : [{ id: makeId(), name: '', title: 'Chief Executive Member', percent: '', addressLine1: '', addressLine2: '' }];
  const signedDate = registrationDateOf(company);
  return {
    companyName: company?.companyName || '',
    stateOfFormation: company?.stateOfRegistration || '',
    signedDate,
    members,
    certificateMemberName: members[0]?.name || '',
    certificateMemberPercent: members[0]?.percent || '',
    namedMemberSignatory: members[1]?.name || '',
    witnessMember: members[2]?.name || '',
    accountHolder: company?.companyName || '',
    bankName: '',
    bankAddress: '',
    acctNumber: '',
    principalOfficeAddress: '',
    meetingDate: signedDate,
    certifiedDate: signedDate,
    llcMemberName: members[0]?.name || '',
  };
};

const buildSS4Fields = company => {
  const everyone = namedShareholders(company);
  const responsible = everyone.find(s => s.designation === 'Director') || everyone[0];
  const address = usAddressText(company);
  return {
    legalName: company?.companyName || '',
    tradeName: '',
    careOfName: '',
    mailingAddress: address.line1Comma,
    mailingCityStateZip: address.line2,
    streetAddress: address.line1Comma,
    streetCityStateZip: address.line2,
    countyState: company?.stateOfRegistration || '',
    responsiblePartyName: responsible?.name || '',
    responsiblePartySSN: '',
    isLLC: 'yes',
    llcMembersCount: everyone.length ? String(everyone.length) : '',
    llcOrganizedInUS: 'yes',
    entityType: '',
    entityTypeDetail: '',
    groupExemptionNumber: '',
    incorporatedState: company?.stateOfRegistration || '',
    incorporatedForeignCountry: '',
    reason: '1',
    reasonDetail: '',
    dateBusinessStarted: toDateInputValue(company?.registrationDate),
    closingMonth: 'December',
    employeesAgricultural: '0',
    employeesHousehold: '0',
    employeesOther: '0',
    form944Election: false,
    firstWageDate: '',
    principalActivity: '',
    principalActivityDetail: '',
    principalMerchandise: '',
    everAppliedForEIN: 'no',
    previousEIN: '',
    designeeName: '',
    designeePhone: '',
    designeeAddress: '',
    designeeFax: '',
    applicantNameTitle: responsible?.name || '',
    applicantPhone: '',
    applicantFax: '',
  };
};

const emptyForeignShareholder = () => ({
  nameAndAddress: '',
  usIdNumber: '',
  refId: '',
  ftin: '',
  countryBusiness: '',
  countryCitizenship: '',
  countryTaxResidence: '',
});

const buildForm5472Fields = company => {
  const everyone = namedShareholders(company);
  const address = usAddressText(company);
  const partIV = {};
  FORM_5472_PART_IV.forEach(line => {
    partIV[line.key] = '';
  });
  const questions = {};
  FORM_5472_QUESTIONS.forEach(q => {
    questions[q.key] = q.options && !['q38a', 'q38c'].includes(q.key) ? 'no' : '';
  });
  const foreignShareholders = [0, 1, 2, 3].map(i => ({
    ...emptyForeignShareholder(),
    nameAndAddress: everyone[i]?.name || '',
  }));

  return {
    taxYearBegin: '',
    taxYearEnd: '',
    reportingCorpName: company?.companyName || '',
    reportingCorpEIN: company?.Ein || '',
    reportingCorpStreet: address.line1Comma,
    reportingCorpCityStateZip: address.line2,
    totalAssets: '',
    principalBusinessActivity: company?.principalActivity || '',
    principalBusinessActivityCode: '',
    grossPayments1f: '',
    totalForms5472Count: '',
    grossPayments1h: '',
    isConsolidatedFiling: false,
    isInitialYear: false,
    totalPartsVIII: '',
    countryOfIncorporation: company?.countryOfIncorporation || 'United States',
    dateIncorporated: toDateInputValue(company?.registrationDate),
    countryTaxResidence1n: '',
    principalCountryBusiness1o: 'United States',
    is50PctForeignOwned: true,
    isForeignOwnedDE: false,
    isSurrogateForeignCorp: false,
    foreignShareholders,
    relatedPartyIsForeign: 'yes',
    relatedPartyNameAndAddress: '',
    relatedPartyUsIdNumber: '',
    relatedPartyRefId: '',
    relatedPartyFtin: '',
    relatedPartyActivity: '',
    relatedPartyActivityCode: '',
    relatedPartyCountryBusiness: '',
    relatedPartyCountryTaxResidence: '',
    relatedPartyRelationship: '',
    noReportableTransactions: false,
    ...partIV,
    ...questions,
    csaDescription1: '',
    csaDescription2: '',
    csaDescription3: '',
    csaDescription4: '',
  };
};

const buildFederalFilingFields = company => ({
  companyName: company?.companyName || '',
});

const buildForm8821Fields = company => {
  const rd = company?.registrationRequestData || {};
  const address = usAddressText(company);
  return {
    taxpayerName: company?.companyName || '',
    taxpayerAddressLine1: address.line1,
    taxpayerAddressLine2: address.line2,
    taxpayerTIN: company?.Ein || 'APPLIED',
    taxpayerPhone: rd.phoneNumber || '',
    planNumber: '',
    designeeName: 'Rakesh Kumar',
    designeeAddressLine1: '5900 BALCONES DRIVE',
    designeeAddressLine2: 'STE 100 AUSTIN TX 78731',
    designeeCAF: 'NONE',
    designeePTIN: 'P02445210',
    designeePhone: '(505) 480 4746',
    designeeFax: '+1(646) 383 1987',
    designeeSendCopies: true,
    authorizeIntermediateServiceProvider: true,
    taxMatters: [
      {
        id: makeId(),
        typeOfTax: 'EIN APPLICATION',
        formNumber: 'SS4',
        years: 'N/A',
        specificMatters: 'NOT APPLICABLE',
      },
    ],
    specificUseNotOnCAF: true,
    retainPriorAuthorizations: false,
    signerName: '',
    signerDate: today(),
  };
};

const buildOperatingAgreementFields = company => {
  const everyone = namedShareholders(company);
  const address = usAddressText(company);
  return {
    companyName: company?.companyName || '',
    stateOfFormation: company?.stateOfRegistration || '',
    effectiveDate: registrationDateOf(company),
    formationDate: toDateInputValue(company?.registrationDate) || today(),
    registeredAgentAddress: [company?.companyName, address.line1, address.line2].filter(Boolean).join('\n'),
    businessPurpose: company?.principalActivity || '',
    taxYear: String(new Date().getFullYear()),
    members: everyone.length
      ? everyone.map(s => ({
          id: makeId(),
          name: s.name,
          contribution: '',
          percentInterest: s.pct != null ? `${s.pct}%` : '',
        }))
      : [{ id: makeId(), name: '', contribution: '', percentInterest: '' }],
  };
};

const FORM_CONFIGS = {
  formation: {
    title: 'Initial Resolution',
    subtitle: 'Congratulations letter + Initial Resolutions for a corporation.',
    build: buildFormationFields,
    sections: [
      {
        title: 'Company Details',
        fields: [
          { key: 'companyName', label: 'Company Name', full: true },
          { key: 'stateOfFormation', label: 'State of Formation' },
          { key: 'filingDate', label: 'Filing Date', placeholder: 'YYYY-MM-DD' },
          { key: 'filingNumber', label: 'Filing Number' },
          { key: 'resolutionDate', label: 'Resolution Date', placeholder: 'YYYY-MM-DD' },
          { key: 'incorporatorName', label: 'Incorporator Name', full: true },
          { key: 'filingAgentName', label: 'Filing Agent Name' },
          { key: 'filingAgentState', label: 'Filing Agent State' },
        ],
      },
      {
        title: 'Cover Letter',
        fields: [{ key: 'letterBody', label: 'Cover Letter Text', multiline: true }],
      },
    ],
    lists: [
      {
        key: 'officers',
        label: 'Officers',
        addLabel: 'Add Officer',
        defaultItem: () => ({ id: makeId(), role: '', name: '' }),
        fields: [
          { key: 'role', label: 'Role', flex: 0.4 },
          { key: 'name', label: 'Name' },
        ],
      },
      {
        key: 'directors',
        label: 'Directors',
        addLabel: 'Add Director',
        defaultItem: () => ({ id: makeId(), name: '' }),
        fields: [{ key: 'name', label: 'Name' }],
      },
    ],
  },
  initialResolutionLLC: {
    title: 'Initial Resolution (LLC)',
    subtitle: 'Congratulations letter + Initial Resolutions for an LLC.',
    build: buildInitialResolutionLLCFields,
    sections: [
      {
        title: 'Company Details',
        fields: [
          { key: 'companyName', label: 'Company Name', full: true },
          { key: 'stateOfFormation', label: 'State of Formation' },
          { key: 'filingDate', label: 'Filing Date', placeholder: 'YYYY-MM-DD' },
          { key: 'filingNumber', label: 'Filing Number' },
          { key: 'resolutionDate', label: 'Resolution Date', placeholder: 'YYYY-MM-DD' },
          { key: 'organizerName', label: 'Organizer Name', full: true },
          { key: 'filingAgentName', label: 'Filing Agent Name', full: true },
        ],
      },
      {
        title: 'Cover Letter',
        fields: [{ key: 'letterBody', label: 'Cover Letter Text', multiline: true }],
      },
    ],
    lists: [
      {
        key: 'members',
        label: 'Members',
        addLabel: 'Add Member',
        defaultItem: () => ({ id: makeId(), name: '' }),
        fields: [{ key: 'name', label: 'Name' }],
      },
    ],
  },
  membership: {
    title: 'Membership Certificate',
    subtitle: "Certifies one member's ownership stake in the company.",
    build: buildMembershipFields,
    sections: [
      {
        title: 'Certificate Details',
        fields: [
          { key: 'companyName', label: 'Company Name', full: true },
          { key: 'stateOfFormation', label: 'State of Formation' },
          { key: 'totalMembers', label: 'Total Members' },
          { key: 'memberName', label: 'Member Name', full: true },
          { key: 'percentageInterest', label: 'Membership Interest (%)' },
          { key: 'membersDate', label: 'Members Date', placeholder: 'YYYY-MM-DD' },
          { key: 'executionDate', label: 'Execution Date', placeholder: 'YYYY-MM-DD' },
          { key: 'namedMemberSignatory', label: 'Named Member (signatory)', full: true },
          { key: 'witnessMember', label: 'Witness and/or Member', full: true },
        ],
      },
    ],
    lists: [],
  },
  bylaws: {
    title: 'Corporate Bylaws',
    subtitle: "Full corporate bylaws with the company's shareholder table and secretary signature.",
    build: buildBylawsFields,
    sections: [
      {
        title: 'Bylaws Details',
        fields: [
          { key: 'companyName', label: 'Company Name', full: true },
          { key: 'stateOfFormation', label: 'State of Formation' },
          { key: 'effectiveDate', label: 'Effective Date', placeholder: 'YYYY-MM-DD' },
          { key: 'adoptionDate', label: 'Adoption Date', placeholder: 'YYYY-MM-DD' },
          { key: 'secretaryName', label: 'Secretary Name' },
        ],
      },
    ],
    lists: [
      {
        key: 'shareholders',
        label: 'Shareholders',
        addLabel: 'Add Shareholder',
        defaultItem: () => ({ id: makeId(), name: '', shares: '' }),
        fields: [
          { key: 'name', label: 'Name' },
          { key: 'shares', label: 'Shares', flex: 0.5 },
        ],
      },
    ],
  },
  stock: {
    title: 'Stock Certificate',
    subtitle: "Certifies one shareholder's share ownership.",
    build: buildStockFields,
    sections: [
      {
        title: 'Certificate Details',
        fields: [
          { key: 'companyName', label: 'Company Name', full: true },
          { key: 'stateOfFormation', label: 'State of Formation' },
          { key: 'certificateNumber', label: 'Certificate Number' },
          { key: 'totalAuthorizedShares', label: 'Total Authorized Shares' },
          { key: 'parValue', label: 'Par Value' },
          { key: 'shareholderName', label: 'Shareholder Name', full: true },
          { key: 'sharesOwned', label: 'Shares Owned' },
          { key: 'percentageOwned', label: 'Ownership (%)' },
          { key: 'presidentName', label: 'President' },
          { key: 'secretaryName', label: 'Secretary' },
          { key: 'treasurerName', label: 'Treasurer' },
        ],
      },
    ],
    lists: [],
  },
  forms: {
    title: 'Forms & Certificates',
    subtitle: 'Certification of Members + Membership Certificate + Bank Resolution.',
    build: buildFormsFields,
    sections: [
      {
        title: 'Company Details',
        fields: [
          { key: 'companyName', label: 'Company Name', full: true },
          { key: 'stateOfFormation', label: 'State of Formation' },
          { key: 'signedDate', label: 'Signed Date', placeholder: 'YYYY-MM-DD' },
        ],
      },
      {
        title: 'Membership Certificate',
        fields: [
          { key: 'certificateMemberName', label: 'Certificate Holder' },
          { key: 'certificateMemberPercent', label: 'Interest (%)' },
          { key: 'namedMemberSignatory', label: 'Named Member (signatory)' },
          { key: 'witnessMember', label: 'Witness and/or Member' },
        ],
      },
      {
        title: 'Bank Resolution',
        fields: [
          { key: 'accountHolder', label: 'Account Holder', full: true },
          { key: 'bankName', label: 'Bank Name' },
          { key: 'acctNumber', label: 'Account Number' },
          { key: 'bankAddress', label: 'Bank Address' },
          { key: 'principalOfficeAddress', label: 'Principal Office Address', full: true },
          { key: 'meetingDate', label: 'Initial Meeting Date', placeholder: 'YYYY-MM-DD' },
          { key: 'certifiedDate', label: 'Certified Date', placeholder: 'YYYY-MM-DD' },
          { key: 'llcMemberName', label: 'LLC Member (signature)', full: true },
        ],
      },
    ],
    lists: [
      {
        key: 'members',
        label: 'Members - Certification of Members',
        addLabel: 'Add Member',
        defaultItem: () => ({
          id: makeId(),
          name: '',
          title: 'Member',
          percent: '',
          addressLine1: '',
          addressLine2: '',
        }),
        fields: [
          { key: 'name', label: 'Name' },
          { key: 'title', label: 'Title' },
          { key: 'percent', label: 'Percent' },
          { key: 'addressLine1', label: 'Address line 1', full: true },
          { key: 'addressLine2', label: 'Address line 2', full: true },
        ],
      },
    ],
  },
  ss4: {
    title: 'Form SS-4',
    subtitle: 'IRS Application for Employer Identification Number.',
    build: buildSS4Fields,
    sections: [
      {
        title: 'Entity Information',
        fields: [
          { key: 'legalName', label: '1 Legal Name of Entity', full: true },
          { key: 'tradeName', label: '2 Trade Name' },
          { key: 'careOfName', label: '3 Care Of Name' },
          { key: 'mailingAddress', label: '4a Mailing Address' },
          { key: 'mailingCityStateZip', label: '4b City, State, ZIP' },
          { key: 'streetAddress', label: '5a Street Address' },
          { key: 'streetCityStateZip', label: '5b City, State, ZIP' },
          { key: 'countyState', label: '6 County and State', full: true },
          { key: 'responsiblePartyName', label: '7a Responsible Party' },
          { key: 'responsiblePartySSN', label: '7b SSN, ITIN, or EIN' },
        ],
      },
      {
        title: 'Entity Classification',
        fields: [
          { key: 'isLLC', label: '8a Is this an LLC?', type: 'choice', options: YES_NO },
          { key: 'llcMembersCount', label: '8b Number of LLC Members' },
          { key: 'llcOrganizedInUS', label: '8c Organized in the U.S.?', type: 'choice', options: YES_NO },
          { key: 'entityType', label: '9a Entity Type', type: 'choice', options: SS4_ENTITY_TYPES },
          { key: 'entityTypeDetail', label: 'Specify Entity Type', full: true },
          { key: 'groupExemptionNumber', label: 'Group Exemption Number' },
          { key: 'incorporatedState', label: '9b State' },
          { key: 'incorporatedForeignCountry', label: '9b Foreign Country' },
          { key: 'reason', label: '10 Reason for Applying', type: 'choice', options: SS4_REASONS, full: true },
          { key: 'reasonDetail', label: 'Specify Reason', full: true },
        ],
      },
      {
        title: 'Business Details',
        fields: [
          { key: 'dateBusinessStarted', label: '11 Date Business Started', placeholder: 'YYYY-MM-DD' },
          { key: 'closingMonth', label: '12 Closing Month' },
          { key: 'employeesAgricultural', label: '13 Agricultural Employees' },
          { key: 'employeesHousehold', label: '13 Household Employees' },
          { key: 'employeesOther', label: '13 Other Employees' },
          { key: 'form944Election', label: '14 File Form 944 instead of 941', type: 'checkbox', full: true },
          { key: 'firstWageDate', label: '15 First Date Wages Paid', placeholder: 'YYYY-MM-DD' },
          { key: 'principalActivity', label: '16 Principal Activity', type: 'choice', options: SS4_ACTIVITIES, full: true },
          { key: 'principalActivityDetail', label: 'Specify Activity', full: true },
          { key: 'principalMerchandise', label: '17 Merchandise/Services', full: true },
          { key: 'everAppliedForEIN', label: '18 Applied for EIN Before?', type: 'choice', options: YES_NO },
          { key: 'previousEIN', label: 'Previous EIN' },
        ],
      },
      {
        title: 'Designee and Applicant',
        fields: [
          { key: 'designeeName', label: "Designee's Name" },
          { key: 'designeePhone', label: "Designee's Phone" },
          { key: 'designeeAddress', label: 'Designee Address and ZIP', full: true },
          { key: 'designeeFax', label: "Designee's Fax" },
          { key: 'applicantNameTitle', label: 'Applicant Name and Title', full: true },
          { key: 'applicantPhone', label: "Applicant's Phone" },
          { key: 'applicantFax', label: "Applicant's Fax" },
        ],
      },
    ],
    lists: [],
  },
  form5472: {
    title: 'Form 5472',
    subtitle: 'IRS Information Return of a 25%-Foreign-Owned Corporation.',
    build: buildForm5472Fields,
    sections: [
      {
        title: 'Tax Year',
        fields: [
          { key: 'taxYearBegin', label: 'Beginning', placeholder: 'MM/DD/YYYY' },
          { key: 'taxYearEnd', label: 'Ending', placeholder: 'MM/DD/YYYY' },
        ],
      },
      {
        title: 'Part I - Reporting Corporation',
        fields: [
          { key: 'reportingCorpName', label: '1a Name', full: true },
          { key: 'reportingCorpEIN', label: '1b EIN' },
          { key: 'totalAssets', label: '1c Total Assets' },
          { key: 'reportingCorpStreet', label: 'Number, Street, Room/Suite' },
          { key: 'reportingCorpCityStateZip', label: 'City, State, ZIP' },
          { key: 'principalBusinessActivity', label: '1d Principal Business Activity' },
          { key: 'principalBusinessActivityCode', label: '1e Activity Code' },
          { key: 'grossPayments1f', label: '1f Gross Payments on This Form' },
          { key: 'totalForms5472Count', label: '1g Number of Forms 5472' },
          { key: 'grossPayments1h', label: '1h Gross Payments on All Forms' },
          { key: 'isConsolidatedFiling', label: '1i Consolidated filing', type: 'checkbox' },
          { key: 'isInitialYear', label: '1j Initial year of filing', type: 'checkbox' },
          { key: 'is50PctForeignOwned', label: '2 50%+ foreign-owned', type: 'checkbox' },
          { key: 'isForeignOwnedDE', label: '3 Foreign-owned disregarded entity', type: 'checkbox' },
          { key: 'isSurrogateForeignCorp', label: 'Surrogate foreign corporation', type: 'checkbox' },
          { key: 'totalPartsVIII', label: '1k Number of Parts VIII Attached' },
          { key: 'countryOfIncorporation', label: '1l Country of Incorporation' },
          { key: 'dateIncorporated', label: '1m Date Incorporated', placeholder: 'MM/DD/YYYY' },
          { key: 'countryTaxResidence1n', label: '1n Country of Tax Residence' },
          { key: 'principalCountryBusiness1o', label: '1o Principal Country of Business' },
        ],
      },
      {
        title: 'Part III - Related Party',
        fields: [
          {
            key: 'relatedPartyIsForeign',
            label: '8 Related Party Is',
            type: 'choice',
            options: [
              { value: 'yes', label: 'Foreign Person' },
              { value: 'no', label: 'U.S. Person' },
            ],
          },
          {
            key: 'relatedPartyRelationship',
            label: '8e Relationship',
            type: 'choice',
            options: [
              { value: 'reporting', label: 'Related to reporting corporation' },
              { value: 'shareholder', label: 'Related to 25% foreign shareholder' },
              { value: 'both', label: '25% foreign shareholder' },
            ],
          },
          { key: 'relatedPartyNameAndAddress', label: '8a Name and Address', full: true },
          { key: 'relatedPartyUsIdNumber', label: '8b(1) U.S. ID Number' },
          { key: 'relatedPartyRefId', label: '8b(2) Reference ID' },
          { key: 'relatedPartyFtin', label: '8b(3) FTIN' },
          { key: 'relatedPartyActivity', label: '8c Principal Business Activity' },
          { key: 'relatedPartyActivityCode', label: '8d Activity Code' },
          { key: 'relatedPartyCountryBusiness', label: '8f Country - Business' },
          { key: 'relatedPartyCountryTaxResidence', label: '8g Country - Tax Residence' },
          { key: 'noReportableTransactions', label: 'No reportable transactions', type: 'checkbox', full: true },
        ],
      },
      {
        title: 'Part IV - Monetary Transactions',
        fields: FORM_5472_PART_IV.map(line => ({ key: line.key, label: line.label })),
      },
      {
        title: 'Parts VII / VIII / IX - Additional Information',
        fields: FORM_5472_QUESTIONS,
      },
      {
        title: 'Cost Sharing Arrangement',
        fields: [
          { key: 'csaDescription1', label: 'Description line 1', full: true },
          { key: 'csaDescription2', label: 'Description line 2', full: true },
          { key: 'csaDescription3', label: 'Description line 3', full: true },
          { key: 'csaDescription4', label: 'Description line 4', full: true },
        ],
      },
    ],
    lists: [
      {
        key: 'foreignShareholders',
        label: 'Part II - 25% Foreign Shareholders',
        addLabel: 'Add Shareholder',
        max: 4,
        defaultItem: emptyForeignShareholder,
        fields: [
          { key: 'nameAndAddress', label: 'Name and Address', full: true },
          { key: 'usIdNumber', label: 'U.S. ID Number' },
          { key: 'refId', label: 'Reference ID' },
          { key: 'ftin', label: 'FTIN' },
          { key: 'countryBusiness', label: 'Country - Business' },
          { key: 'countryCitizenship', label: 'Country - Citizenship' },
          { key: 'countryTaxResidence', label: 'Country - Tax Residence' },
        ],
      },
    ],
  },
  federalFiling: {
    title: 'Federal Filing Accepted',
    subtitle: 'IRS federal corporation filing acceptance notice.',
    build: buildFederalFilingFields,
    sections: [
      {
        title: 'Notice Details',
        fields: [{ key: 'companyName', label: 'Company Name', full: true }],
      },
    ],
    lists: [],
  },
  form8821: {
    title: 'Form 8821',
    subtitle: 'IRS Tax Information Authorization.',
    build: buildForm8821Fields,
    sections: [
      {
        title: '1 Taxpayer Information',
        fields: [
          { key: 'taxpayerName', label: 'Taxpayer Name', full: true },
          { key: 'taxpayerAddressLine1', label: 'Address Line 1', full: true },
          { key: 'taxpayerAddressLine2', label: 'City, State, ZIP', full: true },
          { key: 'taxpayerTIN', label: 'Taxpayer Identification Number' },
          { key: 'taxpayerPhone', label: 'Daytime Telephone' },
          { key: 'planNumber', label: 'Plan Number' },
        ],
      },
      {
        title: '2 Designee',
        fields: [
          { key: 'designeeName', label: 'Name', full: true },
          { key: 'designeeAddressLine1', label: 'Address Line 1', full: true },
          { key: 'designeeAddressLine2', label: 'Address Line 2', full: true },
          { key: 'designeeCAF', label: 'CAF No.' },
          { key: 'designeePTIN', label: 'PTIN' },
          { key: 'designeePhone', label: 'Telephone No.' },
          { key: 'designeeFax', label: 'Fax No.' },
          { key: 'designeeSendCopies', label: 'Send copies of notices to designee', type: 'checkbox', full: true },
          { key: 'authorizeIntermediateServiceProvider', label: 'Authorize intermediate service provider', type: 'checkbox', full: true },
        ],
      },
      {
        title: '4 / 5 / 6 Authorization and Signature',
        fields: [
          { key: 'specificUseNotOnCAF', label: 'Specific use not recorded on CAF', type: 'checkbox', full: true },
          { key: 'retainPriorAuthorizations', label: 'Retain prior authorizations', type: 'checkbox', full: true },
          { key: 'signerName', label: 'Signed Name' },
          { key: 'signerDate', label: 'Date' },
        ],
      },
    ],
    lists: [
      {
        key: 'taxMatters',
        label: '3 Tax Information',
        addLabel: 'Add Row',
        max: 3,
        defaultItem: () => ({ id: makeId(), typeOfTax: '', formNumber: '', years: '', specificMatters: '' }),
        fields: [
          { key: 'typeOfTax', label: 'Type of Tax' },
          { key: 'formNumber', label: 'Form Number' },
          { key: 'years', label: 'Year(s)/Period(s)' },
          { key: 'specificMatters', label: 'Specific Matters' },
        ],
      },
    ],
  },
  operatingAgreement: {
    title: 'Operating Agreement',
    subtitle: 'Full LLC operating agreement with member details and signature page.',
    build: buildOperatingAgreementFields,
    sections: [
      {
        title: 'Agreement Details',
        fields: [
          { key: 'companyName', label: 'Company Name', full: true },
          { key: 'stateOfFormation', label: 'State of Formation' },
          { key: 'taxYear', label: 'Tax Year' },
          { key: 'effectiveDate', label: 'Effective Date', placeholder: 'YYYY-MM-DD' },
          { key: 'formationDate', label: 'Formation Date', placeholder: 'YYYY-MM-DD' },
          { key: 'registeredAgentAddress', label: 'Registered Office & Agent', multiline: true },
          { key: 'businessPurpose', label: 'Business Purpose', full: true },
        ],
      },
    ],
    lists: [
      {
        key: 'members',
        label: 'Members',
        addLabel: 'Add Member',
        defaultItem: () => ({ id: makeId(), name: '', contribution: '', percentInterest: '' }),
        fields: [
          { key: 'name', label: 'Name' },
          { key: 'contribution', label: 'Contribution', flex: 0.5 },
          { key: 'percentInterest', label: '% Interest', flex: 0.5 },
        ],
      },
    ],
  },
};

const esc = value =>
  String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const displayValue = (field, fields) => {
  const value = fields[field.key];
  if (field.type === 'checkbox' || typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (field.options) {
    const match = field.options.find(option => option.value === value);
    return match ? match.label : value || '';
  }
  return value == null ? '' : value;
};

const buildFormationHtml = fields => {
  const officerRows = (fields.officers || [])
    .map(o => '<tr><td>' + esc(o.role) + '</td><td>' + esc(o.name) + '</td></tr>')
    .join('');
  const directorItems = (fields.directors || [])
    .map(d => '<li>' + esc(d.name) + '</li>')
    .join('');
  return [
    '<!DOCTYPE html><html><head><meta charset="utf-8" />',
    '<style>body{font-family:Times New Roman,serif;font-size:12pt;line-height:1.6;color:rgb(17,17,17)}.header{text-align:center;margin-bottom:40px}.company{font-size:18pt;font-weight:bold;text-transform:uppercase}.section{margin-bottom:24px}table{width:100%;border-collapse:collapse}td,th{border:1px solid rgb(204,204,204);padding:8px;text-align:left}.sign{margin-top:60px}.line{border-bottom:1px solid rgb(17,17,17);width:260px;margin-top:40px}</style>',
    '</head><body>',
    '<div class="header"><div class="company">' + esc(fields.companyName) + '</div><div>State of Formation: ' + esc(fields.stateOfFormation) + '</div></div>',
    '<div class="section"><p>' + esc(fields.letterBody).replace(/\n/g, '<br/>') + '</p><p>Filing Date: ' + (esc(fields.filingDate) || '-') + '</p><p>Filing Number: ' + (esc(fields.filingNumber) || '-') + '</p></div>',
    '<div class="section"><h3>Officers</h3><table><tr><th>Role</th><th>Name</th></tr>' + officerRows + '</table></div>',
    '<div class="section"><h3>Directors</h3><ul>' + directorItems + '</ul></div>',
    '<div class="sign"><div class="line"></div><div>Incorporator: ' + esc(fields.incorporatorName) + '</div><div>Filing Agent: ' + esc(fields.filingAgentName) + ', ' + esc(fields.filingAgentState) + '</div><div>Resolution Date: ' + (esc(fields.resolutionDate) || '-') + '</div></div>',
    '</body></html>',
  ].join('');
};

const buildGenericHtml = (config, fields) => {
  const parts = [
    '<!DOCTYPE html><html><head><meta charset="utf-8" />',
    '<style>body{font-family:Times New Roman,serif;font-size:11pt;line-height:1.5;color:rgb(17,17,17)}h1{font-size:18pt;text-align:center;margin-bottom:6px}h2{font-size:12pt;margin-top:22px;border-bottom:1px solid rgb(204,204,204);padding-bottom:4px}p{margin:3px 0}table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid rgb(204,204,204);padding:5px;text-align:left;font-size:9pt}</style>',
    '</head><body>',
    '<h1>' + esc(config.title) + '</h1>',
    '<p style="text-align:center">' + esc(fields.companyName) + '</p>',
  ];

  (config.sections || []).forEach(section => {
    parts.push('<h2>' + esc(section.title) + '</h2>');
    section.fields.forEach(field => {
      parts.push('<p><b>' + esc(field.label) + ':</b> ' + esc(displayValue(field, fields)) + '</p>');
    });
  });

  (config.lists || []).forEach(list => {
    parts.push('<h2>' + esc(list.label) + '</h2>');
    const rows = (fields[list.key] || [])
      .map(item => {
        const cells = list.fields
          .map(field => '<td>' + esc(item[field.key]) + '</td>')
          .join('');
        return '<tr>' + cells + '</tr>';
      })
      .join('');
    const headers = list.fields
      .map(field => '<th>' + esc(field.label) + '</th>')
      .join('');
    parts.push('<table><tr>' + headers + '</tr>' + rows + '</table>');
  });

  parts.push('</body></html>');
  return parts.join('');
};

const FormationDocumentModal = ({ company, visible, onClose, documentKey = 'formation' }) => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const config = FORM_CONFIGS[documentKey] || FORM_CONFIGS.formation;
  const [fields, setFields] = useState(() => config.build(company));
  const [generating, setGenerating] = useState(false);

  const setField = (key, value) => setFields(f => ({ ...f, [key]: value }));

  const updateListItem = (listKey, id, key, value) =>
    setFields(f => ({
      ...f,
      [listKey]: (f[listKey] || []).map(item => (item.id === id ? { ...item, [key]: value } : item)),
    }));

  const addListItem = list => {
    if (list.max && (fields[list.key] || []).length >= list.max) return;
    setFields(f => ({
      ...f,
      [list.key]: [...(f[list.key] || []), list.defaultItem()],
    }));
  };

  const removeListItem = (listKey, id) =>
    setFields(f => ({
      ...f,
      [listKey]: (f[listKey] || []).filter(item => item.id !== id),
    }));

  const html = useMemo(
    () => (documentKey === 'formation' ? buildFormationHtml(fields) : buildGenericHtml(config, fields)),
    [config, documentKey, fields],
  );

  const handleGenerate = async () => {
    if (!fields.companyName) {
      Alert.alert('Missing', 'Company name is required.');
      return;
    }
    setGenerating(true);
    try {
      const baseName = config.title.replace(/[^a-zA-Z0-9]+/g, '_') + '_' + Date.now();
      const file = await generatePDF({
        html,
        fileName: baseName,
        directory: 'Documents',
      });
      if (!file?.filePath) {
        Alert.alert('Generated', 'PDF generated successfully.');
        return;
      }
      const fileName = baseName + '.pdf';
      const downloadsPath = RNFetchBlob.fs.dirs.DownloadDir + '/' + fileName;
      await RNFetchBlob.fs.cp(file.filePath, downloadsPath);
      if (RNFetchBlob.android?.addCompleteDownload) {
        await RNFetchBlob.android.addCompleteDownload({
          title: fileName,
          path: downloadsPath,
          mime: 'application/pdf',
          description: config.title,
          showNotification: true,
        });
      }
      Alert.alert('Downloaded', 'PDF saved to Downloads folder.');
    } catch (error) {
      Alert.alert('Error', error?.message || 'Failed to generate PDF');
    } finally {
      setGenerating(false);
    }
  };

  const renderField = field => {
    const value = fields[field.key];
    if (field.type === 'checkbox') {
      return (
        <TouchableOpacity
          key={field.key}
          style={[styles.checkRow, field.full && styles.fieldFull]}
          onPress={() => setField(field.key, !value)}
        >
          <Ionicons
            name={value ? 'checkbox' : 'square-outline'}
            size={18}
            color={colors.accent}
          />
          <Text style={styles.checkLabel}>{field.label}</Text>
        </TouchableOpacity>
      );
    }

    if (field.options) {
      return (
        <View key={field.key} style={[styles.field, field.full && styles.fieldFull]}>
          <Text style={styles.label}>{field.label}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {(field.options || []).map(option => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.chip,
                  value === option.value && styles.chipSelected,
                ]}
                onPress={() => setField(field.key, option.value)}
              >
                <Text
                  style={[
                    styles.chipText,
                    value === option.value && styles.chipTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      );
    }

    return (
      <View key={field.key} style={[styles.field, field.full && styles.fieldFull]}>
        <Text style={styles.label}>{field.label}</Text>
        <TextInput
          style={[styles.input, field.multiline && styles.textarea]}
          value={value == null ? '' : String(value)}
          onChangeText={text => setField(field.key, text)}
          placeholder={field.placeholder}
          multiline={Boolean(field.multiline)}
          textAlignVertical={field.multiline ? 'top' : 'auto'}
        />
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.modalWrap, { paddingTop: insets.top }]}>
        <View style={styles.modalHeader}>
          <View style={styles.flexOne}>
            <Text style={styles.modalTitle}>{config.title}</Text>
            <Text style={styles.modalSubtitle}>{config.subtitle}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={colors.muted} />
          </TouchableOpacity>
        </View>
        <ScrollView
          style={styles.modalBody}
          contentContainerStyle={styles.formScroll}
          showsVerticalScrollIndicator={false}
        >
          {(config.sections || []).map(section => (
            <View key={section.title}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <View style={styles.row}>{section.fields.map(renderField)}</View>
            </View>
          ))}

          {(config.lists || []).map(list => {
            const items = fields[list.key] || [];
            return (
              <View key={list.key}>
                <View style={styles.listHeader}>
                  <Text style={styles.sectionTitle}>{list.label}</Text>
                  <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() => addListItem(list)}
                    disabled={Boolean(list.max) && items.length >= list.max}
                  >
                    <Ionicons name="add" size={14} color={colors.accent} />
                    <Text style={styles.addBtnText}>{list.addLabel}</Text>
                  </TouchableOpacity>
                </View>
                {items.map(item => (
                  <View key={item.id} style={styles.listCard}>
                    {list.fields.map(field => (
                      <TextInput
                        key={field.key}
                        style={[
                          styles.input,
                          styles.listInput,
                          field.flex ? { flex: field.flex } : null,
                          field.full ? styles.fieldFull : null,
                        ]}
                        value={item[field.key] == null ? '' : String(item[field.key])}
                        onChangeText={text => updateListItem(list.key, item.id, field.key, text)}
                        placeholder={field.label}
                        multiline={Boolean(field.multiline)}
                        textAlignVertical={field.multiline ? 'top' : 'auto'}
                      />
                    ))}
                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() => removeListItem(list.key, item.id)}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            );
          })}

          <View style={styles.spacer} />
        </ScrollView>
        <View style={[styles.bottomBar, { paddingBottom: 10 + insets.bottom }]}>
          <TouchableOpacity style={styles.ghostBtn} onPress={onClose}>
            <Text style={styles.ghostBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryBtn, generating && styles.primaryBtnDisabled]}
            onPress={handleGenerate}
            disabled={generating}
          >
            <Text style={styles.primaryBtnText}>
              {generating ? 'Generating...' : 'Generate PDF'}
            </Text>
            <Ionicons name="download-outline" size={16} color={colors.buttonText} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default FormationDocumentModal;
