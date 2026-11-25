import React from 'react';
import { Switch, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FormField from '../../company/components/editCompany/FormField';
import FormSelect from '../../company/components/editCompany/FormSelect';
import { STATUS_OPTIONS } from '../utils/bulkEditUtils';

const BulkEditSection = ({
  expanded,
  onToggle,
  bulkEditData,
  bulkComplianceData,
  onBulkChange,
  onComplianceChange,
  selectedCount,
  onApply,
  styles,
  colors,
}) => (
  <View style={styles.section}>
    <TouchableOpacity
      style={styles.sectionHeader}
      onPress={onToggle}
      activeOpacity={0.7}>
      <View style={styles.sectionIcon}>
        <Ionicons name="flash-outline" size={17} color={colors.accent} />
      </View>
      <View style={styles.sectionTitleWrap}>
        <Text style={styles.sectionTitle}>Bulk Edit Panel</Text>
        <Text style={styles.sectionSubtitle}>
          {selectedCount > 0
            ? `${selectedCount} company${selectedCount === 1 ? '' : 'ies'} selected`
            : 'Select companies below to apply changes'}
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
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.actionButtonPrimary,
            selectedCount === 0 && styles.actionButtonDisabled,
          ]}
          onPress={onApply}
          disabled={selectedCount === 0}
          activeOpacity={0.85}>
          <Ionicons name="checkmark-done-outline" size={16} color={colors.buttonText} />
          <Text style={[styles.actionButtonText, styles.actionButtonTextPrimary]}>
            Apply to Selected
          </Text>
        </TouchableOpacity>

        <View style={styles.divider} />
        <Text style={styles.subHeading}>Company Information</Text>
        <FormField
          label="Company Name"
          value={bulkEditData.companyName}
          onChangeText={value => onBulkChange('companyName', value)}
          placeholder="Leave blank to keep existing"
        />
        <FormField
          label="Alternate Name"
          value={bulkEditData.alternateCompanyName}
          onChangeText={value => onBulkChange('alternateCompanyName', value)}
          placeholder="Leave blank to keep existing"
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <FormField
              label="Country"
              value={bulkEditData.countryOfIncorporation}
              onChangeText={value => onBulkChange('countryOfIncorporation', value)}
              placeholder="Country"
            />
          </View>
          <View style={styles.half}>
            <FormField
              label="State"
              value={bulkEditData.stateOfRegistration}
              onChangeText={value => onBulkChange('stateOfRegistration', value)}
              placeholder="State"
            />
          </View>
        </View>
        <FormField
          label="Website"
          value={bulkEditData.companyWebsite}
          onChangeText={value => onBulkChange('companyWebsite', value)}
          placeholder="https://"
          autoCapitalize="none"
          keyboardType="url"
        />
        <FormSelect
          label="Status"
          value={bulkEditData.registrationStatus}
          options={[{ label: 'Keep existing', value: '' }, ...STATUS_OPTIONS]}
          onChange={value => onBulkChange('registrationStatus', value)}
          placeholder="Keep existing"
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <FormField
              label="Company Type"
              value={bulkEditData.companyType}
              onChangeText={value => onBulkChange('companyType', value)}
              placeholder="Type"
            />
          </View>
          <View style={styles.half}>
            <FormField
              label="Ownership"
              value={bulkEditData.ownershipType}
              onChangeText={value => onBulkChange('ownershipType', value)}
              placeholder="Ownership"
            />
          </View>
        </View>
        <FormField
          label="Principal Activity"
          value={bulkEditData.principalActivity}
          onChangeText={value => onBulkChange('principalActivity', value)}
          placeholder="Activity"
        />
        <FormField
          label="Company Introduction"
          value={bulkEditData.companyIntroduction}
          onChangeText={value => onBulkChange('companyIntroduction', value)}
          placeholder="Introduction"
          multiline
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <FormField
              label="Registration Date"
              value={bulkEditData.registrationDate}
              onChangeText={value => onBulkChange('registrationDate', value)}
              placeholder="YYYY-MM-DD"
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
            />
          </View>
          <View style={styles.half}>
            <FormField
              label="Incorporation Date"
              value={bulkEditData.incorporationDate}
              onChangeText={value => onBulkChange('incorporationDate', value)}
              placeholder="YYYY-MM-DD"
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
            />
          </View>
        </View>
        <FormField
          label="Expiry Date"
          value={bulkEditData.expiryDate}
          onChangeText={value => onBulkChange('expiryDate', value)}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
        />

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Has Local Address</Text>
          <Switch
            value={bulkEditData.hasLocalAddress}
            onValueChange={value => onBulkChange('hasLocalAddress', value)}
            trackColor={{ false: colors.inputBorder, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Has Local Representative</Text>
          <Switch
            value={bulkEditData.hasLocalRepresentative}
            onValueChange={value => onBulkChange('hasLocalRepresentative', value)}
            trackColor={{ false: colors.inputBorder, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>

        <View style={styles.divider} />
        <Text style={styles.subHeading}>Compliance Information</Text>
        <View style={styles.row}>
          <View style={styles.half}>
            <FormField
              label="Federal Year"
              value={bulkComplianceData.federalApplicableYear}
              onChangeText={value => onComplianceChange('federalApplicableYear', value)}
              placeholder="2026"
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.half}>
            <FormField
              label="Federal Due Date"
              value={bulkComplianceData.federalDueDate}
              onChangeText={value => onComplianceChange('federalDueDate', value)}
              placeholder="YYYY-MM-DD"
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
            />
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.half}>
            <FormField
              label="Annual Year"
              value={bulkComplianceData.annualApplicableYear}
              onChangeText={value => onComplianceChange('annualApplicableYear', value)}
              placeholder="2026"
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.half}>
            <FormField
              label="Annual Due Date"
              value={bulkComplianceData.annualDueDate}
              onChangeText={value => onComplianceChange('annualDueDate', value)}
              placeholder="YYYY-MM-DD"
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
            />
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.half}>
            <FormField
              label="Agent & Address Year"
              value={bulkComplianceData.residentApplicableYear}
              onChangeText={value => onComplianceChange('residentApplicableYear', value)}
              placeholder="2026"
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.half}>
            <FormField
              label="Agent & Address Due Date"
              value={bulkComplianceData.residentDueDate}
              onChangeText={value => onComplianceChange('residentDueDate', value)}
              placeholder="YYYY-MM-DD"
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
            />
          </View>
        </View>
      </View>
    ) : null}
  </View>
);

export default BulkEditSection;
