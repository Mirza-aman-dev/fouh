import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useAlertStore } from '../../store/useAlertStore';

export const InvoiceScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { order } = route.params;
  const { showAlert } = useAlertStore();
  const [isGenerating, setIsGenerating] = useState(false);

  // Constants
  const brandName = "FOH";
  const taxRate = 0.18; // 18% inclusive assumption
  
  // Calculations
  const totalAmount = order.total_amount || 0;
  const taxableAmount = totalAmount / (1 + taxRate);
  const taxAmount = totalAmount - taxableAmount;
  const merchantName = order.products?.merchant_id ? `Merchant ID: ${order.products.merchant_id.substring(0, 8)}` : "Premium Seller";

  const generateHTML = () => {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Invoice - ${order.id}</title>
          <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333; margin: 0; padding: 40px; }
              .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 40px; }
              .brand { font-size: 32px; font-weight: 800; letter-spacing: 4px; color: #000; }
              .invoice-title { font-size: 24px; color: #666; font-weight: 300; letter-spacing: 2px; }
              .info-section { display: flex; justify-content: space-between; margin-bottom: 40px; }
              .col { flex: 1; }
              .col h4 { margin: 0 0 10px 0; color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
              .col p { margin: 4px 0; font-size: 14px; line-height: 1.5; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
              th { text-align: left; padding: 12px; border-bottom: 2px solid #eee; color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
              td { padding: 16px 12px; border-bottom: 1px solid #eee; font-size: 14px; }
              .summary-section { width: 50%; float: right; }
              .summary-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #eee; }
              .summary-row.total { border-bottom: 2px solid #000; border-top: 2px solid #000; font-weight: bold; font-size: 18px; margin-top: 10px; }
              .footer { clear: both; margin-top: 80px; text-align: center; color: #888; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
      </head>
      <body>
          <div class="header">
              <div class="brand">${brandName}</div>
              <div class="invoice-title">TAX INVOICE</div>
          </div>
          
          <div class="info-section">
              <div class="col">
                  <h4>Billed To</h4>
                  <p><strong>Customer</strong></p>
                  <p>${order.shipping_address || 'Address not provided'}</p>
                  <p>Phone: ${order.phone_number || 'N/A'}</p>
              </div>
              <div class="col">
                  <h4>Sold By</h4>
                  <p><strong>${brandName} Retail</strong></p>
                  <p>${merchantName}</p>
              </div>
              <div class="col" style="text-align: right;">
                  <h4>Order Details</h4>
                  <p><strong>Order ID:</strong> ${order.id}</p>
                  <p><strong>Date:</strong> ${new Date(order.created_at).toLocaleDateString()}</p>
                  <p><strong>Status:</strong> ${order.status.toUpperCase()}</p>
                  <p><strong>Txn ID:</strong> ${order.transaction_id || 'N/A'}</p>
              </div>
          </div>

          <table>
              <thead>
                  <tr>
                      <th>Product Details</th>
                      <th style="text-align: right;">Qty</th>
                      <th style="text-align: right;">Amount</th>
                  </tr>
              </thead>
              <tbody>
                  <tr>
                      <td>
                          <strong>${order.products?.title || 'Luxury Product'}</strong>
                      </td>
                      <td style="text-align: right;">1</td>
                      <td style="text-align: right;">₹${totalAmount.toFixed(2)}</td>
                  </tr>
              </tbody>
          </table>

          <div class="summary-section">
              <div class="summary-row">
                  <span>Subtotal (Taxable Value)</span>
                  <span>₹${taxableAmount.toFixed(2)}</span>
              </div>
              <div class="summary-row">
                  <span>Tax (IGST/CGST 18%)</span>
                  <span>₹${taxAmount.toFixed(2)}</span>
              </div>
              <div class="summary-row">
                  <span>Shipping</span>
                  <span>₹0.00</span>
              </div>
              <div class="summary-row total">
                  <span>GRAND TOTAL</span>
                  <span>₹${totalAmount.toFixed(2)}</span>
              </div>
          </div>

          <div class="footer">
              <p>Terms & Conditions</p>
              <p>This is a computer-generated invoice and requires no physical signature. Refunds are strictly subject to FOH's return policy. Items must be returned in their original luxury packaging.</p>
              <p>&copy; ${new Date().getFullYear()} ${brandName}. All rights reserved.</p>
          </div>
      </body>
      </html>
    `;
  };

  const handleDownload = async () => {
    try {
      setIsGenerating(true);
      const html = generateHTML();
      const { uri } = await Print.printToFileAsync({ html });
      
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Invoice_${order.id.substring(0, 8)}.pdf`,
          UTI: 'com.adobe.pdf'
        });
      } else {
        showAlert('Success', `PDF saved to: ${uri}`);
      }
    } catch (error) {
      console.error(error);
      showAlert('Error', 'Failed to generate PDF. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.title}>INVOICE</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* Invoice Preview Card */}
        <View style={styles.invoiceCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.brandText}>{brandName}</Text>
            <Text style={styles.invoiceBadge}>TAX INVOICE</Text>
          </View>
          
          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Order ID</Text>
              <Text style={styles.value}>{order.id.substring(0, 12).toUpperCase()}</Text>
            </View>
            <View style={styles.colRight}>
              <Text style={styles.label}>Date</Text>
              <Text style={styles.value}>{new Date(order.created_at).toLocaleDateString()}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Sold By</Text>
              <Text style={styles.value}>{merchantName}</Text>
            </View>
            <View style={styles.colRight}>
              <Text style={styles.label}>Transaction</Text>
              <Text style={styles.value}>{order.transaction_id || 'N/A'}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.label}>Product</Text>
          <Text style={[styles.value, { marginBottom: 16 }]}>{order.products?.title}</Text>

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Subtotal</Text>
            <Text style={styles.billValue}>₹{taxableAmount.toFixed(2)}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Tax (18%)</Text>
            <Text style={styles.billValue}>₹{taxAmount.toFixed(2)}</Text>
          </View>
          
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalValue}>₹{totalAmount.toFixed(2)}</Text>
          </View>
          
          <View style={styles.termsBox}>
            <Text style={styles.termsTitle}>Terms & Conditions</Text>
            <Text style={styles.termsText}>
              This is a digitally generated invoice. Refunds and returns are processed strictly according to our policies.
            </Text>
          </View>

        </View>
      </ScrollView>

      {/* Floating Download Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.downloadBtn} 
          onPress={handleDownload}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <ActivityIndicator color="#000" />
          ) : (
            <>
              <Feather name="download" size={20} color="#000" style={{ marginRight: 8 }} />
              <Text style={styles.downloadBtnText}>DOWNLOAD PDF</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
    letterSpacing: 2,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  invoiceCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: '#FFF',
    letterSpacing: 4,
  },
  invoiceBadge: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: '#888',
    letterSpacing: 2,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#222',
    marginVertical: 24,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  col: {
    flex: 1,
  },
  colRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  label: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  value: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#FFF',
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  billLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#AAA',
  },
  billValue: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: '#FFF',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#222',
    paddingTop: 16,
    marginTop: 8,
  },
  totalLabel: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: '#FFF',
  },
  totalValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: '#FFF',
  },
  termsBox: {
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#222',
    alignItems: 'center',
  },
  termsTitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  termsText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 10,
    color: '#555',
    textAlign: 'center',
    lineHeight: 14,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    backgroundColor: '#000',
    borderTopWidth: 1,
    borderTopColor: '#111',
  },
  downloadBtn: {
    backgroundColor: '#FFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 30,
  },
  downloadBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: '#000',
    letterSpacing: 1,
  },
});
