import { font } from '../../../../theme/typography';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { s } from '../../../../theme/responsive';
import { useThemeColors } from '../../../../theme/colors';

const formatDate = value => {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleString();
};

const LeadDetail = ({ label, value }) => {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || '—'}</Text>
    </View>
  );
};

const LeadsCard = ({ lead }) => {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <Text style={styles.leadName}>{lead.name || lead.fullName || 'Unnamed lead'}</Text>
      <Text style={styles.sourceBadge}>{lead.source || 'Website'}</Text>
    </View>

    {lead.company_name || lead.entity_type ? (
      <Text style={styles.companyDetails}>
        {[lead.company_name, lead.entity_type].filter(Boolean).join(' · ')}
      </Text>
    ) : null}

    <View style={styles.details}>
      <View style={styles.detailColumn}>
        <LeadDetail label="Email" value={lead.email} />
        <LeadDetail label="Phone" value={lead.phone} />
      </View>
      <View style={styles.detailColumn}>
        <LeadDetail label="Country" value={lead.country} />
        {lead.nextReminder?.remindAt ? (
          <LeadDetail
            label="Next follow-up"
            value={formatDate(lead.nextReminder.remindAt)}
          />
        ) : null}
      </View>
      {lead.message ? <LeadDetail label="Message" value={lead.message} /> : null}
    </View>

    <View style={styles.created}>
      <Text style={styles.createdLabel}>Created</Text>
      <Text style={styles.createdValue}>{formatDate(lead.createdAt)}</Text>
    </View>
  </View>
  );
};

export default LeadsCard;

const makeStyles = colors => {
  const isDark = colors.mode === 'dark';

  return StyleSheet.create({
  card: {
    padding: s(16),
    borderRadius: s(16),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: s(8),
  },
  leadName: {
    flex: 1,
    fontSize: font.lg,
    fontWeight: '700',
    color: colors.text,
  },
  sourceBadge: {
    overflow: 'hidden',
    paddingHorizontal: s(10),
    paddingVertical: s(5),
    borderRadius: s(16),
    backgroundColor: isDark
      ? 'rgba(59,130,246,0.18)'
      : colors.palette.hex_dbeafe,
    color: isDark ? colors.palette.hex_93c5fd : colors.palette.hex_1d4ed8,
    fontSize: font.xs,
    fontWeight: '600',
  },
  companyDetails: {
    fontSize: font.xs,
    color: colors.muted,
    marginTop: s(6),
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(14),
    marginTop: s(16),
  },
  detailColumn: {
    flex: 1,
    minWidth: '45%',
    gap: s(12),
  },
  detail: {
    flexBasis: '100%',
    gap: s(3),
  },
  detailLabel: {
    fontSize: font.xs,
    color: colors.subtle,
  },
  detailValue: {
    fontSize: font.sm,
    color: colors.text,
    lineHeight: font.sm + s(5),
  },
  created: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: s(16),
    paddingTop: s(12),
    gap: s(3),
  },
  createdLabel: {
    fontSize: font.xs,
    color: colors.muted,
  },
  createdValue: {
    fontSize: font.xs,
    color: colors.muted,
  },
  });
};
