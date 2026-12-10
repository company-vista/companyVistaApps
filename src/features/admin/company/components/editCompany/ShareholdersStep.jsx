import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useThemeColors } from '../../../../../theme/colors';
import { searchClientsForShareholder } from '../../api/companyApi';
import {
  DESIGNATION_OPTIONS,
  getShareholderName,
  getTotalSharePercentage,
} from '../../utils/editCompanyForm';
import FormField from './FormField';
import FormSelect from './FormSelect';
import SectionCard from './SectionCard';
import { makeEditCompanyStyles } from './editCompanyStyles';

const getClientLabel = client =>
  [client.firstName, client.lastName].filter(Boolean).join(' ') ||
  client.companyName ||
  client.email ||
  'Unnamed Client';

const getInitials = shareholder => {
  const initials = [shareholder.firstName, shareholder.lastName]
    .map(part => (part || '').trim().charAt(0))
    .filter(Boolean)
    .join('')
    .toUpperCase();
  return initials || (shareholder.email || '?').trim().charAt(0).toUpperCase();
};

const ShareholderClientPicker = ({
  shareholder,
  token,
  onUpdate,
  editColors,
  sharedStyles,
}) => {
  const [query, setQuery] = useState(shareholder.clientLabel || '');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const searchTerm = query.trim();
    if (shareholder.clientId || searchTerm.length < 2) {
      setResults([]);
      setIsSearching(false);
      setHasSearched(false);
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError('');
      try {
        const clients = await searchClientsForShareholder({
          token,
          query: searchTerm,
        });
        if (!cancelled) {
          setResults(Array.isArray(clients) ? clients.slice(0, 8) : []);
          setHasSearched(true);
        }
      } catch (error) {
        if (!cancelled) {
          setResults([]);
          setSearchError(error?.message || 'Unable to search clients.');
          setHasSearched(true);
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, shareholder.clientId, token]);

  const handleSelectClient = client => {
    const clientId = client._id || client.id;
    if (!clientId) {
      setSearchError('This client does not have a valid ID.');
      return;
    }
    const label = getClientLabel(client);
    onUpdate('clientId', clientId);
    onUpdate('clientLabel', label);
    onUpdate('firstName', client.firstName || client.companyName || label);
    onUpdate('lastName', client.lastName || '');
    onUpdate('email', client.email || '');
    setQuery(label);
    setResults([]);
    setSearchError('');
  };

  return (
    <View>
      <FormField
        label="Linked client"
        required
        value={query}
        onChangeText={value => {
          setQuery(value);
          setSearchError('');
          setHasSearched(false);
          if (shareholder.clientId) {
            onUpdate('clientId', '');
            onUpdate('clientLabel', '');
          }
        }}
        placeholder="Search clients by name or email"
        autoCapitalize="none"
        helper={
          shareholder.clientId
            ? 'Linked to this client account.'
            : 'Select an existing client from the search results.'
        }
      />
      {isSearching ? (
        <ActivityIndicator
          size="small"
          color={editColors.primary}
          style={sharedStyles.clientSearchIndicator}
        />
      ) : null}
      {searchError ? (
        <Text style={[sharedStyles.helper, sharedStyles.helperError]}>
          {searchError}
        </Text>
      ) : null}
      {hasSearched && !isSearching && !searchError && results.length === 0 ? (
        <Text style={[sharedStyles.helper, sharedStyles.clientNoResults]}>
          No matching clients found.
        </Text>
      ) : null}
      {results.length > 0 ? (
        <View
          style={[sharedStyles.field, sharedStyles.clientSearchResults]}>
          {results.map(client => {
            const label = getClientLabel(client);
            return (
              <TouchableOpacity
                key={client._id || client.id || label}
                style={[
                  sharedStyles.modalOption,
                  sharedStyles.clientResult,
                ]}
                onPress={() => handleSelectClient(client)}
                accessibilityRole="button">
                <View style={sharedStyles.sectionTextWrap}>
                  <Text style={sharedStyles.modalOptionText}>{label}</Text>
                  {client.email ? (
                    <Text style={sharedStyles.helper}>{client.email}</Text>
                  ) : null}
                </View>
                <Ionicons
                  name="add-circle-outline"
                  size={20}
                  color={editColors.primary}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

const ShareholdersStep = ({
  shareholders,
  token,
  onAdd,
  onRemove,
  onUpdate,
}) => {
  const colors = useThemeColors();
  const { editColors, sharedStyles, screenStyles } = useMemo(
    () => makeEditCompanyStyles(colors),
    [colors],
  );
  const total = getTotalSharePercentage(shareholders);
  const totalIsBalanced = total === 100;
  const hasMembers = shareholders.length > 0;

  return (
    <SectionCard
      icon="people-outline"
      title="Shareholders & Directors"
      subtitle="Manage ownership and leadership of the company">
      {hasMembers ? (
        <View
          style={[
            sharedStyles.totalCard,
            !totalIsBalanced && sharedStyles.totalCardWarning,
          ]}>
          <View>
            <Text style={sharedStyles.totalLabel}>Total ownership</Text>
            <Text style={sharedStyles.totalHint}>
              {totalIsBalanced
                ? 'Ownership is fully allocated.'
                : 'Shares should add up to 100%.'}
            </Text>
          </View>
          <Text
            style={[
              sharedStyles.totalValue,
              !totalIsBalanced && sharedStyles.totalValueWarning,
            ]}>
            {total}%
          </Text>
        </View>
      ) : null}

      {!hasMembers ? (
        <View style={sharedStyles.emptyState}>
          <Ionicons
            name="people-circle-outline"
            size={44}
            color={editColors.primaryBorder}
          />
          <Text style={sharedStyles.emptyTitle}>No shareholders yet</Text>
          <Text style={sharedStyles.emptyText}>
            Add the company owners or directors and assign their share
            percentage.
          </Text>
        </View>
      ) : (
        shareholders.map((shareholder, index) => (
          <View key={shareholder.id} style={sharedStyles.memberCard}>
            <View style={sharedStyles.memberHeader}>
              <View style={sharedStyles.memberIdentity}>
                <View style={sharedStyles.memberAvatar}>
                  <Text style={sharedStyles.memberName}>
                    {getInitials(shareholder)}
                  </Text>
                </View>
                <View style={sharedStyles.sectionTextWrap}>
                  <Text style={sharedStyles.memberName} numberOfLines={1}>
                    {getShareholderName(shareholder)}
                  </Text>
                  <Text style={sharedStyles.memberMeta} numberOfLines={1}>
                    {shareholder.designation}
                    {shareholder.sharePercentage
                      ? ` · ${shareholder.sharePercentage}%`
                      : ''}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={sharedStyles.removeButton}
                onPress={() => onRemove(shareholder.id)}
                accessibilityRole="button"
                accessibilityLabel={`Remove member ${index + 1}`}>
                <Ionicons
                  name="trash-outline"
                  size={17}
                  color={editColors.danger}
                />
              </TouchableOpacity>
            </View>

            <ShareholderClientPicker
              shareholder={shareholder}
              token={token}
              onUpdate={(field, value) =>
                onUpdate(shareholder.id, field, value)
              }
              editColors={editColors}
              sharedStyles={sharedStyles}
            />
            <View style={sharedStyles.fieldRow}>
              <View style={sharedStyles.fieldHalf}>
                <FormField
                  label="First Name"
                  value={shareholder.firstName}
                  onChangeText={value =>
                    onUpdate(shareholder.id, 'firstName', value)
                  }
                  placeholder="First name"
                />
              </View>
              <View style={sharedStyles.fieldHalf}>
                <FormField
                  label="Last Name"
                  value={shareholder.lastName}
                  onChangeText={value =>
                    onUpdate(shareholder.id, 'lastName', value)
                  }
                  placeholder="Last name"
                />
              </View>
            </View>
            <FormField
              label="Email"
              value={shareholder.email}
              onChangeText={value => onUpdate(shareholder.id, 'email', value)}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <View style={sharedStyles.fieldRow}>
              <View style={sharedStyles.fieldHalf}>
                <FormField
                  label="Share %"
                  value={shareholder.sharePercentage}
                  onChangeText={value =>
                    onUpdate(shareholder.id, 'sharePercentage', value)
                  }
                  placeholder="e.g. 25"
                  keyboardType="numeric"
                  autoCapitalize="none"
                  maxLength={5}
                />
              </View>
              <View style={sharedStyles.fieldHalf}>
                <FormSelect
                  label="Role"
                  value={shareholder.designation}
                  options={DESIGNATION_OPTIONS}
                  onChange={value =>
                    onUpdate(shareholder.id, 'designation', value)
                  }
                  placeholder="Select role"
                />
              </View>
            </View>
          </View>
        ))
      )}

      <TouchableOpacity
        style={[sharedStyles.addButton, hasMembers && screenStyles.addButtonSpacing]}
        onPress={onAdd}
        activeOpacity={0.8}
        accessibilityRole="button">
        <Ionicons name="add-circle-outline" size={19} color={editColors.primary} />
        <Text style={sharedStyles.addButtonText}>
          {hasMembers ? 'Add another member' : 'Add shareholder'}
        </Text>
      </TouchableOpacity>
    </SectionCard>
  );
};

export default ShareholdersStep;
