import React, { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FormField from '../../company/components/editCompany/FormField';
import FormSelect from '../../company/components/editCompany/FormSelect';
import { MONTH_OPTIONS, STATUS_OPTIONS, YES_NO_OPTIONS } from '../utils/bulkEditUtils';

const ALL_OPTION = { label: 'All', value: '' };

const toOptions = values =>
  values.map(value => ({ label: String(value), value: String(value) }));

const FilterSection = ({
  expanded,
  onToggle,
  filters,
  dateFilters,
  filterOptions,
  onFilterChange,
  onDateFilterChange,
  onClear,
  styles,
  colors,
}) => {
  const countryOptions = useMemo(
    () => [ALL_OPTION, ...toOptions(filterOptions.countries)],
    [filterOptions.countries],
  );
  const stateOptions = useMemo(
    () => [ALL_OPTION, ...toOptions(filterOptions.states)],
    [filterOptions.states],
  );
  const companyTypeOptions = useMemo(
    () => [ALL_OPTION, ...toOptions(filterOptions.companyTypes)],
    [filterOptions.companyTypes],
  );
  const ownershipOptions = useMemo(
    () => [ALL_OPTION, ...toOptions(filterOptions.ownershipTypes)],
    [filterOptions.ownershipTypes],
  );
  const yearOptions = useMemo(
    () => [ALL_OPTION, ...toOptions(filterOptions.years)],
    [filterOptions.years],
  );

  const hasActiveFilters =
    Object.values(filters).some(Boolean) ||
    Object.values(dateFilters).some(Boolean);

  return (
    <View style={styles.section}>
      <TouchableOpacity
        style={styles.sectionHeader}
        onPress={onToggle}
        activeOpacity={0.7}>
        <View style={styles.sectionIcon}>
          <Ionicons name="options-outline" size={17} color={colors.accent} />
        </View>
        <View style={styles.sectionTitleWrap}>
          <Text style={styles.sectionTitle}>Filters</Text>
          <Text style={styles.sectionSubtitle}>
            {hasActiveFilters ? 'Filters are active' : 'Narrow down the company list'}
          </Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.muted}
        />
      </TouchableOpacity>

      {expanded ? (
        <View style={styles.sectionBody}>
          <FormField
            label="Search"
            value={filters.search}
            onChangeText={value => onFilterChange('search', value)}
            placeholder="Name, country, state, website..."
            autoCapitalize="none"
          />
          <View style={styles.row}>
            <View style={styles.half}>
              <FormSelect
                label="Country"
                value={filters.country}
                options={countryOptions}
                onChange={value => onFilterChange('country', value)}
                placeholder="All countries"
              />
            </View>
            <View style={styles.half}>
              <FormSelect
                label="State"
                value={filters.state}
                options={stateOptions}
                onChange={value => onFilterChange('state', value)}
                placeholder="All states"
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.half}>
              <FormSelect
                label="Status"
                value={filters.registrationStatus}
                options={[ALL_OPTION, ...STATUS_OPTIONS]}
                onChange={value => onFilterChange('registrationStatus', value)}
                placeholder="All statuses"
              />
            </View>
            <View style={styles.half}>
              <FormSelect
                label="Company Type"
                value={filters.companyType}
                options={companyTypeOptions}
                onChange={value => onFilterChange('companyType', value)}
                placeholder="All types"
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.half}>
              <FormSelect
                label="Ownership"
                value={filters.ownershipType}
                options={ownershipOptions}
                onChange={value => onFilterChange('ownershipType', value)}
                placeholder="All ownerships"
              />
            </View>
            <View style={styles.half}>
              <FormSelect
                label="EIN"
                value={filters.hasEin}
                options={[ALL_OPTION, ...YES_NO_OPTIONS]}
                onChange={value => onFilterChange('hasEin', value)}
                placeholder="All"
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.half}>
              <FormSelect
                label="Local Address"
                value={filters.hasLocalAddress}
                options={[ALL_OPTION, ...YES_NO_OPTIONS]}
                onChange={value => onFilterChange('hasLocalAddress', value)}
                placeholder="All"
              />
            </View>
            <View style={styles.half}>
              <FormSelect
                label="Local Rep"
                value={filters.hasLocalRepresentative}
                options={[ALL_OPTION, ...YES_NO_OPTIONS]}
                onChange={value => onFilterChange('hasLocalRepresentative', value)}
                placeholder="All"
              />
            </View>
          </View>

          <View style={styles.divider} />
          <Text style={styles.subHeading}>Federal Due Date</Text>
          <View style={styles.row}>
            <View style={styles.half}>
              <FormSelect
                label="Month"
                value={dateFilters.federalMonth}
                options={[ALL_OPTION, ...MONTH_OPTIONS]}
                onChange={value => onDateFilterChange('federalMonth', value)}
                placeholder="All months"
              />
            </View>
            <View style={styles.half}>
              <FormSelect
                label="Year"
                value={dateFilters.federalYear}
                options={yearOptions}
                onChange={value => onDateFilterChange('federalYear', value)}
                placeholder="All years"
              />
            </View>
          </View>
          <Text style={styles.subHeading}>Annual Due Date</Text>
          <View style={styles.row}>
            <View style={styles.half}>
              <FormSelect
                label="Month"
                value={dateFilters.annualMonth}
                options={[ALL_OPTION, ...MONTH_OPTIONS]}
                onChange={value => onDateFilterChange('annualMonth', value)}
                placeholder="All months"
              />
            </View>
            <View style={styles.half}>
              <FormSelect
                label="Year"
                value={dateFilters.annualYear}
                options={yearOptions}
                onChange={value => onDateFilterChange('annualYear', value)}
                placeholder="All years"
              />
            </View>
          </View>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={onClear}
            activeOpacity={0.8}>
            <Ionicons name="refresh-outline" size={15} color={colors.text} />
            <Text style={styles.actionButtonText}>Clear all filters</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

export default FilterSection;
