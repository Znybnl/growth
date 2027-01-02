export const CONTACTS_STOCK_CHANGE_CHANNEL = "okado:contacts-stock";
export const CONTACTS_STOCK_CHANGE_MESSAGE = "changed";

export function announceContactsStockChange() {
  try {
    const channel = new BroadcastChannel(CONTACTS_STOCK_CHANGE_CHANNEL);
    try { channel.postMessage(CONTACTS_STOCK_CHANGE_MESSAGE); }
    finally { channel.close(); }
  } catch { /* Returning to the dashboard still revalidates the stock. */ }
}
