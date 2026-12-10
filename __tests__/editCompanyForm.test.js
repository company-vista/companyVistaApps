import {
  buildEditForm,
  buildUpdatePayload,
  createEmptyShareholder,
} from '../src/features/admin/company/utils/editCompanyForm';

const companyForm = {
  companyName: 'Vista Labs',
  countryOfIncorporation: 'United States',
  stateOfRegistration: 'Delaware',
  addressLine1: '100 Main St',
  city: 'Wilmington',
  zipCode: '19801',
  companyType: 'LLC',
  ownershipType: 'Individual',
  registrationStatus: 'active',
  companyWebsite: '',
  principalActivity: '',
  companyIntroduction: '',
  incorporationDate: '',
  Ein: '',
};

describe('edit company shareholders', () => {
  it('preserves a populated client ID in the update payload', () => {
    const company = {
      shareholders: [
        {
          clientId: {
            _id: 'client-123',
            firstName: 'Shivam',
            lastName: 'Chauhan',
            email: 'shivam@example.com',
          },
          sharePercentage: 100,
          designation: 'Shareholder',
        },
      ],
    };
    const form = buildEditForm(company);
    const payload = buildUpdatePayload(
      { ...companyForm, shareholders: form.shareholders },
      company,
    );

    expect(payload.shareholders[0].clientId).toBe('client-123');
  });

  it('preserves an unpopulated client ID and leaves new members unlinked until selected', () => {
    const form = buildEditForm({
      shareholders: [{ clientId: 'client-456', sharePercentage: 50 }],
    });

    expect(form.shareholders[0].clientId).toBe('client-456');
    expect(createEmptyShareholder().clientId).toBe('');
  });
});
