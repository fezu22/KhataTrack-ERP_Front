const createDefaultData = () => ({
  demoVersion: 1,
  parties: [],
  ledgerEntries: [],
  products: [],
  orders: [],
  stockMovements: [],
  activities: [],
  weeklyCheques: [],
  whatsappSettings: {
    shopName: '',
    shopContactWhatsapp: '',
    apiBaseUrl: '',
    whatsappWebEnabled: false,
    qrConnected: false,
    qrAccountLabel: '',
    dailyRemindersEnabled: false,
    reminderTemplateName: 'khata_installment_reminder_ur',
    lowStockAlertsEnabled: false,
    lowStockTemplateName: 'inventory_low_stock_alert',
    lowStockRecipient1: '',
    lowStockRecipient2: '',
    cloudTemplateLanguage: 'en_US'
  }
});

export default createDefaultData;
export { createDefaultData };
