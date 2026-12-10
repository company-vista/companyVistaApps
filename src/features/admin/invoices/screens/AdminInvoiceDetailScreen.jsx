import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFetchBlob from 'react-native-blob-util';
import Toast from 'react-native-toast-message';
import { useAppSelector } from '../../../../store/hooks';
import { useThemeColors } from '../../../../theme/colors';
import { font } from '../../../../theme/typography';
import logoR from '../../../../assets/images/logoR.png';
import {
  computeTotalsINR,
  computeTotalsUSD,
} from '../../dashboard/utils/invoiceTotals';
import {
  formatShortDate,
  formatStatusLabel,
} from '../../dashboard/utils/dashboardFormat';
import {
  buildInvoiceHtml,
  formatAmount,
  numberToWords,
} from '../../../home/screens/invoices/invoiceHtmlTemplate';
import {
  fetchAdminInvoice,
  recordAdminInvoicePayment,
} from '../api/invoicesApi';

const getCompany = invoice =>
  invoice?.company && typeof invoice.company === 'object'
    ? invoice.company
    : invoice?.companyInfo || {};

const getCompanyName = company =>
  company.companyName || company.name || 'Company';

const displayValue = value =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

const escapeHtml = value =>
  displayValue(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const PAYMENT_METHODS = [
  ['cash', 'Cash'],
  ['bank_transfer', 'Bank transfer'],
  ['credit_card', 'Card'],
  ['other', 'Other'],
];

const MOBILE_INVOICE_STYLES = `
  @media screen and (max-width: 700px) {
    body { padding: 10px !important; }
    body > div { width: 100% !important; max-width: none !important; }
    .header { padding: 18px 14px !important; }
    .header > div:first-child { flex: 1 1 0; min-width: 0; }
    .header > div:last-child { flex: 0 1 auto; max-width: 48%; min-width: 0; }
    .logo-image { width: 100%; max-width: 250px; }
    .header h1 { font-size: 20px !important; }
    .header > div:last-child > div { overflow-wrap: anywhere; }
    .details-grid { flex-direction: column; gap: 14px; padding: 16px !important; }
    .column { width: 100% !important; }
    .summary-box { flex-direction: column; }
    .summary-left, .summary-right { width: 100%; padding: 16px; }
    .summary-left { border-right: 0; border-bottom: 1px solid #e2e8f0; }
    table { display: block; width: 100%; }
    table thead { display: none; }
    table tbody { display: block; }
    table tbody tr {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      padding: 8px 4px;
      border-bottom: 1px solid #e2e8f0;
    }
    table tbody td {
      display: block;
      padding: 5px 6px !important;
      border: 0 !important;
      text-align: left !important;
      font-size: 12px !important;
    }
    table tbody td:first-child { display: none; }
    table tbody td:nth-child(2) { grid-column: 1 / -1; }
    table tbody td:nth-child(2)::before {
      content: 'Service / Description';
      display: block;
      margin-bottom: 5px;
      color: #64748b;
      font-size: 10px;
      text-transform: uppercase;
    }
    table tbody td:nth-child(3)::before,
    table tbody td:nth-child(4)::before,
    table tbody td:nth-child(5)::before,
    table tbody td:nth-child(6)::before {
      display: block;
      margin-bottom: 3px;
      color: #64748b;
      font-size: 9px;
      text-transform: uppercase;
    }
    table tbody td:nth-child(3)::before { content: 'Qty'; }
    table tbody td:nth-child(4)::before { content: 'Unit Price'; }
    table tbody td:nth-child(5)::before { content: 'Discount'; }
    table tbody td:nth-child(6)::before { content: 'Amount'; }
    .column h3 { margin-bottom: 7px; }
    .balance-bar { padding: 14px 16px; }
    .words-bar { padding: 12px 16px; }
    .footer { padding: 16px 12px; }
  }
`;

const companyLogoUri = Image.resolveAssetSource(logoR).uri;

const AdminInvoiceDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const webViewRef = useRef(null);
  const token = useAppSelector(state => state.auth.token);
  const invoiceId = route.params?.invoiceId;
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentBank, setPaymentBank] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [zoom, setZoom] = useState(100);

  const loadInvoice = useCallback(async () => {
    if (!invoiceId) {
      setError('Invoice ID is missing.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      setInvoice(await fetchAdminInvoice({ token, id: invoiceId }));
    } catch (loadError) {
      setError(loadError.message || 'Unable to load invoice.');
    } finally {
      setLoading(false);
    }
  }, [invoiceId, token]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const currency = String(invoice?.currency || 'INR').toUpperCase();
  const totals = useMemo(() => {
    if (!invoice) return null;
    return currency === 'INR'
      ? computeTotalsINR(invoice)
      : computeTotalsUSD(invoice);
  }, [currency, invoice]);
  const company = getCompany(invoice);
  const clientCompany = invoice?.companyInfo?.gst
    ? { ...invoice.companyInfo, companyName: invoice.companyInfo.name }
    : { ...(invoice?.companyInfo || {}), ...company };
  const issuer = invoice?.issuerInfo || invoice?.sellerInfo || invoice?.businessInfo || {};
  const issuerName =
    invoice?.companyName || invoice?.businessName || 'Company Vista Inc';
  const issuerAddress =
    invoice?.companyAddress ||
    invoice?.fromAddress ||
    '10409 Montgomery West Pkwy NE, Suite 202A, Albuquerque, NM 87111';
  const issuerEmail = invoice?.companyEmail || 'sales@companyvista.com';
  const clientName = getCompanyName(clientCompany);
  const clientAddress =
    displayValue(invoice?.clientAddress || invoice?.toAddress) ||
    displayValue(clientCompany.address) ||
    'Company address not available';
  const clientCountry =
    displayValue(
      invoice?.country ||
        invoice?.clientCountry ||
        clientCompany.countryOfIncorporation,
    ) || 'United States';
  const status = String(
    invoice?.paymentStatus || invoice?.status || 'pending',
  ).toLowerCase();
  const isPaid = status === 'paid';
  const total = currency === 'INR' ? totals?.rounded : totals?.total;
  const received = totals?.received || 0;
  const balance = totals?.balance || 0;
  const discount = currency === 'INR' ? totals?.discountAmt : totals?.discount;

  const invoiceHtml = useMemo(() => {
    if (!invoice || !totals) return '';
    const itemsHtml = (invoice.items || [])
      .map((item, index) => {
        const quantity = Number(item.quantity) || 1;
        const itemAmount = Number(item.amount) || 0;
        const itemDiscount =
          currency === 'USD' && invoice.discountMode === 'specific'
            ? Number(item.discount) || 0
            : 0;
        const itemName =
          item.itemName || item.name || item.description || `Item ${index + 1}`;
        const itemDescription =
          item.itemName && item.description ? item.description : '';
        const itemType = formatStatusLabel(item.type || item.itemType || 'one-time');
        const netAmount = Math.max(
          0,
          itemAmount * quantity - itemDiscount,
        );
        return `
          <tr style="vertical-align:top;">
            <td style="padding:12px 8px;text-align:center;border-bottom:1px solid #f1f5f9;">${index + 1}</td>
            <td style="padding:12px 8px;border-bottom:1px solid #f1f5f9;">
              <span style="background:#14b8a6;color:#fff;font-size:9px;font-weight:bold;padding:2px 5px;border-radius:3px;margin-right:5px;">${escapeHtml(itemType)}</span>
              <strong>${escapeHtml(itemName)}</strong>
              ${itemDescription ? `<div style="font-size:10px;color:#64748b;margin-top:4px;">${escapeHtml(itemDescription)}</div>` : ''}
            </td>
            <td style="padding:12px 8px;text-align:center;border-bottom:1px solid #f1f5f9;">${quantity}</td>
            <td style="padding:12px 8px;text-align:right;border-bottom:1px solid #f1f5f9;">${escapeHtml(formatAmount(itemAmount, currency))}</td>
            <td style="padding:12px 8px;text-align:right;border-bottom:1px solid #f1f5f9;">${itemDiscount > 0 ? `-${escapeHtml(formatAmount(itemDiscount, currency))}` : '—'}</td>
            <td style="padding:12px 8px;text-align:right;font-weight:bold;border-bottom:1px solid #f1f5f9;">${escapeHtml(formatAmount(netAmount, currency))}</td>
          </tr>`;
      })
      .join('');

    return buildInvoiceHtml({
      invoiceNumber: escapeHtml(invoice.invoiceNumber || '—'),
      isPaid,
      isPartial: status === 'partial',
      companyLogo: escapeHtml(companyLogoUri),
      companyName: escapeHtml(issuerName),
      fromAddress: escapeHtml(issuerAddress),
      companyEmail: escapeHtml(issuerEmail),
      clientName: escapeHtml(clientName),
      clientAddress: escapeHtml(clientAddress),
      clientCountry: escapeHtml(clientCountry),
      invDate: escapeHtml(formatShortDate(invoice.invoiceDate || invoice.createdAt)),
      dueDate: escapeHtml(formatShortDate(invoice.dueDate)),
      currency,
      itemsHtml,
      subtotal: totals.subtotal,
      gstAmount: totals.tax,
      taxLabel: currency === 'INR' ? `GST (${totals.taxRate || 0}%)` : `Tax (${totals.taxRate || 0}%)`,
      discountAmount: discount || 0,
      discountLabel:
        totals.discountType === 'percentage'
          ? `Discount (${totals.discountValue}%)`
          : 'Discount',
      totalAmount: total,
      paidAmount: received,
      balanceDue: balance,
      bankName: escapeHtml(invoice.bankName || issuer.bankName || '—'),
      accountNo: escapeHtml(
        invoice.accountNo || invoice.accountNumber || issuer.accountNumber || '—',
      ),
      routing: escapeHtml(
        invoice.routing || invoice.routingNumber || issuer.routingNumber || '—',
      ),
      amountInWords: escapeHtml(numberToWords(Math.round(total || 0), currency)),
    });
  }, [
    balance,
    clientAddress,
    clientCountry,
    clientName,
    currency,
    discount,
    invoice,
    isPaid,
    issuer.accountNumber,
    issuer.bankName,
    issuer.routingNumber,
    issuerAddress,
    issuerEmail,
    issuerName,
    received,
    status,
    total,
    totals,
  ]);

  const previewHtml = useMemo(
    () =>
      invoiceHtml
        .replace(
          '<meta charset="utf-8"/>',
          '<meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/>',
        )
        .replace('</style>', `${MOBILE_INVOICE_STYLES}</style>`),
    [invoiceHtml],
  );
  const previewSource = useMemo(() => ({ html: previewHtml }), [previewHtml]);

  const handleDownload = useCallback(async () => {
    if (!invoiceHtml) return;
    setDownloading(true);
    try {
      const file = await generatePDF({
        html: invoiceHtml,
        fileName: `Invoice_${invoice.invoiceNumber || invoiceId}`,
      });
      if (!file.filePath) throw new Error('PDF file was not created.');

      const fileName = `Invoice_${invoice.invoiceNumber || invoiceId}.pdf`;
      if (Platform.OS === 'android') {
        const downloadsPath = `${RNFetchBlob.fs.dirs.DownloadDir}/${fileName}`;
        await RNFetchBlob.fs.cp(file.filePath, downloadsPath);
        await RNFetchBlob.android.addCompleteDownload({
          title: fileName,
          path: downloadsPath,
          mime: 'application/pdf',
          description: `Invoice ${invoice.invoiceNumber || invoiceId}`,
          showNotification: true,
        });
        Toast.show({
          type: 'success',
          text1: 'PDF Downloaded',
          text2: 'Saved to Downloads folder',
        });
      } else {
        await Share.share({ title: fileName, url: file.filePath });
      }
    } catch (downloadError) {
      Toast.show({
        type: 'error',
        text1: 'PDF download failed',
        text2: downloadError.message || 'Could not save invoice PDF.',
      });
    } finally {
      setDownloading(false);
    }
  }, [invoice, invoiceHtml, invoiceId]);

  const openPaymentModal = () => {
    setPaymentAmount(balance > 0 ? balance.toFixed(2) : '');
    setPaymentMethod('cash');
    setPaymentBank('');
    setPaymentReference('');
    setPaymentDate(new Date().toLocaleDateString('en-CA'));
    setPaymentNotes('');
    setPaymentModalOpen(true);
  };

  const handleRecordPayment = useCallback(async () => {
    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      Toast.show({ type: 'error', text1: 'Enter an amount greater than 0.' });
      return;
    }
    if (amount > balance + 0.01) {
      Toast.show({
        type: 'error',
        text1: 'Amount exceeds the remaining balance.',
        text2: formatAmount(balance, currency),
      });
      return;
    }

    setPaymentSaving(true);
    try {
      await recordAdminInvoicePayment({
        id: invoice._id || invoice.id || invoiceId,
        token,
        payload: {
          amount,
          paymentMethod,
          paymentDate: paymentDate || undefined,
          notes: paymentNotes.trim(),
          ...(paymentMethod === 'bank_transfer'
            ? {
                bankName: paymentBank.trim(),
                referenceNumber: paymentReference.trim(),
              }
            : {}),
        },
      });
      setPaymentModalOpen(false);
      await loadInvoice();
      Toast.show({
        type: 'success',
        text1: amount >= balance - 0.01 ? 'Invoice marked as paid' : 'Payment recorded',
      });
    } catch (paymentError) {
      Toast.show({
        type: 'error',
        text1: 'Failed to record payment',
        text2: paymentError.message || 'Please try again.',
      });
    } finally {
      setPaymentSaving(false);
    }
  }, [
    balance,
    currency,
    invoice,
    invoiceId,
    loadInvoice,
    paymentAmount,
    paymentBank,
    paymentDate,
    paymentMethod,
    paymentNotes,
    paymentReference,
    token,
  ]);

  const handlePrint = useCallback(async () => {
    if (!invoiceHtml) return;
    try {
      const file = await generatePDF({
        html: invoiceHtml,
        fileName: `Invoice_${invoice.invoiceNumber || invoiceId}`,
      });
      if (!file.filePath) throw new Error('PDF file was not created.');
      if (Platform.OS === 'android') {
        await RNFetchBlob.android.actionViewIntent(file.filePath, 'application/pdf');
      } else {
        await Share.share({
          title: `Invoice_${invoice.invoiceNumber || invoiceId}.pdf`,
          message: 'Choose a printer or app to open this invoice.',
          url: file.filePath,
        });
      }
    } catch (printError) {
      Toast.show({
        type: 'error',
        text1: 'Unable to open invoice for printing',
        text2: printError.message || 'Please try again.',
      });
    }
  }, [invoice, invoiceHtml, invoiceId]);

  const updateZoom = amount => {
    const nextZoom = Math.min(140, Math.max(75, zoom + amount));
    setZoom(nextZoom);
    webViewRef.current?.injectJavaScript(
      `document.body.style.zoom='${nextZoom}%'; true;`,
    );
  };

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}>
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.message, { color: colors.muted }]}>
            Loading invoice…
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={32} color={colors.danger} />
          <Text style={[styles.message, { color: colors.text }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.buttonBackground }]}
            onPress={loadInvoice}>
            <Text style={[styles.retryText, { color: colors.buttonText }]}>
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      ) : invoice && totals ? (
        <>
          <ScrollView
            style={styles.actionBarScroll}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.actionBar}>
            <TouchableOpacity
              style={styles.toolbarButton}
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Go back">
              <Ionicons name="arrow-back" size={13} color="#374151" />
              <Text style={styles.toolbarText}>Back</Text>
            </TouchableOpacity>
            <View style={styles.zoomGroup}>
              <TouchableOpacity
                style={styles.zoomButton}
                onPress={() => updateZoom(-10)}
                accessibilityRole="button"
                accessibilityLabel="Zoom out">
                <Ionicons name="remove" size={12} color="#374151" />
              </TouchableOpacity>
              <Text style={styles.zoomPercent}>{zoom}%</Text>
              <TouchableOpacity
                style={styles.zoomButton}
                onPress={() => updateZoom(10)}
                accessibilityRole="button"
                accessibilityLabel="Zoom in">
                <Ionicons name="add" size={12} color="#374151" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.toolbarButton}
              onPress={() =>
                navigation.navigate('AdminEditInvoice', {
                  invoiceId: invoice._id || invoice.id,
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Edit invoice">
              <Ionicons name="create-outline" size={13} color="#374151" />
              <Text style={styles.toolbarText}>Edit</Text>
            </TouchableOpacity>
            {!isPaid ? (
              <TouchableOpacity
                style={styles.toolbarButton}
                onPress={openPaymentModal}
                accessibilityRole="button"
                accessibilityLabel="Record payment">
                <Ionicons name="cash-outline" size={13} color="#374151" />
                <Text style={styles.toolbarText}>Record Payment</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={styles.toolbarButton}
              onPress={handlePrint}
              accessibilityRole="button"
              accessibilityLabel="Print invoice">
              <Ionicons name="print-outline" size={13} color="#374151" />
              <Text style={styles.toolbarText}>Print</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toolbarButton, styles.downloadButton]}
              onPress={handleDownload}
              disabled={downloading}
              accessibilityRole="button"
              accessibilityLabel="Download invoice PDF">
              {downloading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="download-outline" size={13} color="#fff" />
              )}
              <Text style={styles.downloadText}>
                {downloading ? 'Preparing…' : 'Download PDF'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
          <WebView
            ref={webViewRef}
            style={styles.webView}
            originWhitelist={['*']}
            source={previewSource}
            javaScriptEnabled
            scalesPageToFit
            injectedJavaScript={`document.body.style.zoom='${zoom}%'; true;`}
            startInLoadingState
            renderLoading={() => (
              <View style={styles.webLoading}>
                <ActivityIndicator size="small" color={colors.accent} />
              </View>
            )}
          />
          <Modal
            visible={paymentModalOpen}
            transparent
            animationType="slide"
            onRequestClose={() => setPaymentModalOpen(false)}>
            <View style={styles.modalBackdrop}>
              <View
                style={[
                  styles.paymentModal,
                  {
                    backgroundColor: colors.surface,
                    paddingBottom: Math.max(insets.bottom, 16),
                  },
                ]}>
                <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>
                    Record Payment
                  </Text>
                  <TouchableOpacity
                    onPress={() => setPaymentModalOpen(false)}
                    disabled={paymentSaving}
                    accessibilityLabel="Close payment form">
                    <Ionicons name="close" size={22} color={colors.muted} />
                  </TouchableOpacity>
                </View>
                <ScrollView
                  contentContainerStyle={styles.paymentForm}
                  keyboardShouldPersistTaps="handled">
                  <View style={styles.paymentSummary}>
                    {[
                      ['Total', total],
                      ['Received', received],
                      ['Balance Due', balance],
                    ].map(([label, amount]) => (
                      <View
                        key={label}
                        style={[
                          styles.paymentSummaryCell,
                          { backgroundColor: label === 'Balance Due' ? colors.sheet : colors.background },
                        ]}>
                        <Text style={[styles.paymentSummaryLabel, { color: colors.muted }]}>
                          {label}
                        </Text>
                        <Text style={[styles.paymentSummaryValue, { color: colors.text }]}>
                          {formatAmount(amount, currency)}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>
                    Amount received
                  </Text>
                  <TextInput
                    value={paymentAmount}
                    onChangeText={setPaymentAmount}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.paymentInput,
                      { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
                    ]}
                  />
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>
                    Payment method
                  </Text>
                  <View style={styles.methodOptions}>
                    {PAYMENT_METHODS.map(([value, label]) => {
                      const selected = paymentMethod === value;
                      return (
                        <TouchableOpacity
                          key={value}
                          style={[
                            styles.methodChip,
                            {
                              backgroundColor: selected ? colors.buttonBackground : colors.background,
                              borderColor: selected ? colors.buttonBackground : colors.border,
                            },
                          ]}
                          onPress={() => setPaymentMethod(value)}>
                          <Text
                            style={[
                              styles.methodText,
                              { color: selected ? colors.buttonText : colors.muted },
                            ]}>
                            {label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  {paymentMethod === 'bank_transfer' ? (
                    <>
                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Bank</Text>
                      <TextInput
                        value={paymentBank}
                        onChangeText={setPaymentBank}
                        placeholder="Bank name"
                        placeholderTextColor={colors.muted}
                        style={[
                          styles.paymentInput,
                          { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
                        ]}
                      />
                      <Text style={[styles.fieldLabel, { color: colors.text }]}>
                        Reference number
                      </Text>
                      <TextInput
                        value={paymentReference}
                        onChangeText={setPaymentReference}
                        placeholder="Transaction reference"
                        placeholderTextColor={colors.muted}
                        style={[
                          styles.paymentInput,
                          { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
                        ]}
                      />
                    </>
                  ) : null}
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>
                    Payment date
                  </Text>
                  <TextInput
                    value={paymentDate}
                    onChangeText={setPaymentDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.paymentInput,
                      { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
                    ]}
                  />
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>
                    Notes (optional)
                  </Text>
                  <TextInput
                    value={paymentNotes}
                    onChangeText={setPaymentNotes}
                    multiline
                    numberOfLines={3}
                    placeholder="Add payment notes"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.paymentInput,
                      styles.notesInput,
                      { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
                    ]}
                  />
                </ScrollView>
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.cancelButton, { borderColor: colors.border }]}
                    onPress={() => setPaymentModalOpen(false)}
                    disabled={paymentSaving}>
                    <Text style={[styles.cancelText, { color: colors.muted }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.submitButton, { backgroundColor: colors.buttonBackground }]}
                    onPress={handleRecordPayment}
                    disabled={paymentSaving}>
                    {paymentSaving ? (
                      <ActivityIndicator size="small" color={colors.buttonText} />
                    ) : (
                      <Text style={[styles.submitText, { color: colors.buttonText }]}>
                        Record Payment
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </>
      ) : null}
    </View>
  );
};

export default AdminInvoiceDetailScreen;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  actionBarScroll: { flexGrow: 0, flexShrink: 0, height: 48 },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f3f4f6',
  },
  toolbarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
  },
  toolbarText: { color: '#374151', fontSize: 9, fontWeight: '600' },
  zoomGroup: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    backgroundColor: '#fff',
  },
  zoomButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomPercent: {
    minWidth: 37,
    color: '#374151',
    fontSize: 9,
    textAlign: 'center',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: '#d1d5db',
    paddingHorizontal: 3,
  },
  downloadButton: { backgroundColor: '#211b5a', borderColor: '#211b5a' },
  downloadText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  webView: { flex: 1, backgroundColor: '#f3f4f6' },
  webLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  message: { marginTop: 12, fontSize: font.sm, textAlign: 'center' },
  retryButton: { marginTop: 16, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  retryText: { fontSize: font.sm, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  paymentModal: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '92%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: font.md, fontWeight: '800' },
  paymentForm: { padding: 18, gap: 8 },
  paymentSummary: { flexDirection: 'row', gap: 7, marginBottom: 8 },
  paymentSummaryCell: { flex: 1, padding: 9, borderRadius: 9 },
  paymentSummaryLabel: { fontSize: font.xs },
  paymentSummaryValue: { fontSize: font.sm, fontWeight: '800', marginTop: 5 },
  fieldLabel: { fontSize: font.sm, fontWeight: '700', marginTop: 7 },
  paymentInput: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 11,
    fontSize: font.sm,
  },
  notesInput: { minHeight: 78, textAlignVertical: 'top', paddingTop: 10 },
  methodOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  methodChip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 18, borderWidth: 1 },
  methodText: { fontSize: font.xs, fontWeight: '700' },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  cancelButton: { paddingHorizontal: 15, paddingVertical: 10, borderWidth: 1, borderRadius: 9 },
  cancelText: { fontSize: font.sm, fontWeight: '700' },
  submitButton: {
    minWidth: 132,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 9,
  },
  submitText: { fontSize: font.sm, fontWeight: '700' },
});
