import React, { memo, useRef, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FormSelect from '../../company/components/editCompany/FormSelect';
import {
  formatDateForInput,
  formatEinInput,
  getDueDateInfo,
  getCompanyId,
  isCompleteEin,
  matchesDateFilter,
  STATUS_OPTIONS,
} from '../utils/bulkEditUtils';

const EinCell = memo(function EinCell({ companyId, value, onCommit, styles, colors }) {
  const [draft, setDraft] = useState(value || '');
  const [lastValue, setLastValue] = useState(value);
  const committedRef = useRef(false);

  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value || '');
  }

  const handleChange = text => {
    const formatted = formatEinInput(text);
    setDraft(formatted);
    if (isCompleteEin(formatted)) {
      committedRef.current = true;
      onCommit(companyId, formatted);
    } else {
      committedRef.current = false;
    }
  };

  return (
    <TextInput
      style={styles.einInput}
      value={draft}
      onChangeText={handleChange}
      onBlur={() => {
        if (!committedRef.current) onCommit(companyId, draft);
      }}
      placeholder="Add EIN"
      placeholderTextColor={colors.inputPlaceholder}
      maxLength={10}
      keyboardType="numeric"
      autoCapitalize="none"
      selectionColor={colors.accent}
    />
  );
});

const badgeTextStyle = (tone, styles) => {
  if (tone === 'danger') return styles.badgeDangerText;
  if (tone === 'warning') return styles.badgeWarningText;
  if (tone === 'success') return styles.badgeSuccessText;
  return styles.badgeNeutralText;
};

const statusTextStyle = (status, styles, colors) => {
  const value = String(status || '').toLowerCase();
  if (value === 'active' || value === 'completed') return { color: colors.primaryTextOnSurface };
  if (value === 'pending' || value === 'in review') {
    return { color: colors.palette.hex_f59e0b };
  }
  if (value === 'rejected' || value === 'inactive') return { color: colors.danger };
  return null;
};

const CompanyRow = ({
  company,
  selected,
  edited,
  dateFilters,
  onToggleSelect,
  onChangeField,
  onChangeCompliance,
  onCommitEin,
  onView,
  styles,
  colors,
}) => {
  const id = getCompanyId(company);
  const federalDueDate = company.compliance?.federalTaxFiling?.dueDate;
  const annualDueDate = company.compliance?.annualFiling?.dueDate;
  const federalInfo = getDueDateInfo(federalDueDate);
  const annualInfo = getDueDateInfo(annualDueDate);

  const matchesFederal =
    (dateFilters.federalMonth || dateFilters.federalYear) &&
    matchesDateFilter(federalDueDate, dateFilters.federalMonth, dateFilters.federalYear);
  const matchesAnnual =
    (dateFilters.annualMonth || dateFilters.annualYear) &&
    matchesDateFilter(annualDueDate, dateFilters.annualMonth, dateFilters.annualYear);

  return (
    <View
      style={[
        styles.companyCard,
        selected && styles.companyCardSelected,
        edited && styles.companyCardEdited,
      ]}>
      <View style={styles.companyTopRow}>
        <TouchableOpacity
          style={[styles.checkbox, selected && styles.checkboxActive]}
          onPress={() => onToggleSelect(id)}
          activeOpacity={0.8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}>
          {selected ? (
            <Ionicons name="checkmark" size={15} color={colors.surface} />
          ) : null}
        </TouchableOpacity>
        <View style={styles.companyInfo}>
          <Text style={styles.companyName} numberOfLines={2}>
            {company.companyName || 'Unnamed Company'}
          </Text>
          {company.alternateCompanyName ? (
            <Text style={styles.companyAlt} numberOfLines={1}>
              {company.alternateCompanyName}
            </Text>
          ) : null}
          <View style={styles.metaRow}>
            {company.countryOfIncorporation ? (
              <Text style={styles.metaText}>{company.countryOfIncorporation}</Text>
            ) : null}
            {company.stateOfRegistration ? (
              <>
                <View style={styles.dot} />
                <Text style={styles.metaText}>{company.stateOfRegistration}</Text>
              </>
            ) : null}
            {company.companyType ? (
              <>
                <View style={styles.dot} />
                <Text style={styles.metaText}>{company.companyType}</Text>
              </>
            ) : null}
          </View>
          <View style={styles.metaRow}>
            <View style={styles.statusPill}>
              <Text style={[styles.statusText, statusTextStyle(company.registrationStatus, styles, colors)]}>
                {String(company.registrationStatus || 'pending').replace(/_/g, ' ')}
              </Text>
            </View>
            {edited ? (
              <View style={styles.editedBadge}>
                <Ionicons name="create-outline" size={10} color={colors.palette.hex_f59e0b} />
                <Text style={styles.editedBadgeText}>Edited</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <View style={styles.fieldRowInline}>
        <Text style={styles.inlineLabel}>EIN</Text>
        <EinCell
          companyId={id}
          value={company.Ein}
          onCommit={onCommitEin}
          styles={styles}
          colors={colors}
        />
      </View>

      <View style={styles.rowStatus}>
        <FormSelect
          label="Status"
          value={company.registrationStatus || ''}
          options={STATUS_OPTIONS}
          onChange={value => onChangeField(id, 'registrationStatus', value)}
          placeholder="Select status"
        />
      </View>

      {company.compliance?.federalTaxFiling ? (
        <View style={styles.fieldRowInline}>
          <Text style={styles.inlineLabel}>Federal</Text>
          <View style={styles.badge}>
            <Ionicons
              name={
                federalInfo.tone === 'success'
                  ? 'checkmark-circle-outline'
                  : federalInfo.tone === 'danger'
                    ? 'alert-circle-outline'
                    : 'time-outline'
              }
              size={11}
              color={
                federalInfo.tone === 'danger'
                  ? colors.danger
                  : federalInfo.tone === 'warning'
                    ? colors.palette.hex_f59e0b
                    : colors.primary
              }
            />
            <Text style={badgeTextStyle(federalInfo.tone, styles)}>{federalInfo.label}</Text>
          </View>
          <TextInput
            style={styles.dateInput}
            value={formatDateForInput(federalDueDate)}
            onChangeText={value =>
              onChangeCompliance(id, 'federalTaxFiling', {
                ...company.compliance.federalTaxFiling,
                dueDate: value,
              })
            }
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.inputPlaceholder}
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
            selectionColor={colors.accent}
          />
        </View>
      ) : null}

      {company.compliance?.annualFiling ? (
        <View style={styles.fieldRowInline}>
          <Text style={styles.inlineLabel}>Annual</Text>
          <View style={styles.badge}>
            <Ionicons
              name={
                annualInfo.tone === 'success'
                  ? 'checkmark-circle-outline'
                  : annualInfo.tone === 'danger'
                    ? 'alert-circle-outline'
                    : 'time-outline'
              }
              size={11}
              color={
                annualInfo.tone === 'danger'
                  ? colors.danger
                  : annualInfo.tone === 'warning'
                    ? colors.palette.hex_f59e0b
                    : colors.primary
              }
            />
            <Text style={badgeTextStyle(annualInfo.tone, styles)}>{annualInfo.label}</Text>
          </View>
          <TextInput
            style={styles.dateInput}
            value={formatDateForInput(annualDueDate)}
            onChangeText={value =>
              onChangeCompliance(id, 'annualFiling', {
                ...company.compliance.annualFiling,
                dueDate: value,
              })
            }
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.inputPlaceholder}
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
            selectionColor={colors.accent}
          />
        </View>
      ) : null}

      {matchesFederal || matchesAnnual ? (
        <Text style={[styles.fieldHint, { color: colors.palette.hex_f59e0b }]}>
          Matches date filter
        </Text>
      ) : null}

      <TouchableOpacity style={styles.viewButton} onPress={onView} activeOpacity={0.7}>
        <Ionicons name="eye-outline" size={13} color={colors.accent} />
        <Text style={styles.viewButtonText}>View</Text>
      </TouchableOpacity>
    </View>
  );
};

export default memo(CompanyRow);
