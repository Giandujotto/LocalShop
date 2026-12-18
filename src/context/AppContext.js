import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AppContext = createContext(null);

const KEYS = {
  PRODUCTS: '@ls_products',
  TRANSACTIONS: '@ls_transactions',
  NOTES: '@ls_notes',
};

const genId = () => `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const formatName = (name) => {
  if (!name) return name;
  return name.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
};

export function AppProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [notes, setNotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, t, n] = await Promise.all([
          AsyncStorage.getItem(KEYS.PRODUCTS),
          AsyncStorage.getItem(KEYS.TRANSACTIONS),
          AsyncStorage.getItem(KEYS.NOTES),
        ]);
        if (p) {
          const parsedProducts = JSON.parse(p).map(prod => ({
            ...prod,
            name: formatName(prod.name)
          }));
          setProducts(parsedProducts);
        }
        if (t) setTransactions(JSON.parse(t));
        if (n) setNotes(JSON.parse(n));
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const persist = async (key, data) => {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  };

  // ---- Products ----
  const addProduct = async ({ name, price, size, type }) => {
    const formattedName = formatName(name);
    const product = { id: genId(), name: formattedName, price: parseFloat(price), size, type, quantity: 0 };
    const updated = [...products, product];
    setProducts(updated);
    await persist(KEYS.PRODUCTS, updated);
    return product;
  };

  const updateProduct = async (id, updates) => {
    if (updates.name) {
      updates.name = formatName(updates.name);
    }
    const updated = products.map(p => p.id === id ? { ...p, ...updates } : p);
    setProducts(updated);
    await persist(KEYS.PRODUCTS, updated);
  };

  const deleteProduct = async (id) => {
    const updated = products.filter(p => p.id !== id);
    setProducts(updated);
    await persist(KEYS.PRODUCTS, updated);
  };

  // ---- Carico (restocking) ----
  const addCarico = async ({ items, totalCost }) => {
    const enrichedItems = items.map(item => {
      const product = products.find(p => p.id === item.productId);
      return { ...item, name: product?.name, size: product?.size };
    });
    const transaction = {
      id: genId(),
      type: 'carico',
      items: enrichedItems,
      totalCost: parseFloat(totalCost) || 0,
      date: new Date().toISOString(),
    };
    let updatedProducts = [...products];
    for (const item of items) {
      updatedProducts = updatedProducts.map(p =>
        p.id === item.productId
          ? { ...p, quantity: p.quantity + parseInt(item.quantity, 10) }
          : p
      );
    }
    setProducts(updatedProducts);
    await persist(KEYS.PRODUCTS, updatedProducts);
    const updatedTx = [transaction, ...transactions];
    setTransactions(updatedTx);
    await persist(KEYS.TRANSACTIONS, updatedTx);
    return transaction;
  };

  // ---- Vendita (sale) ----
  const addVendita = async ({ items, note, isDebt, debtName }) => {
    const enrichedItems = items.map(item => {
      const product = products.find(p => p.id === item.productId);
      return { ...item, name: product?.name, size: product?.size, defaultPrice: product?.price };
    });
    const transaction = {
      id: genId(),
      type: 'vendita',
      items: enrichedItems,
      note: note || null,
      isDebt: Boolean(isDebt),
      debtName: isDebt ? (debtName || '').trim() : null,
      date: new Date().toISOString(),
    };
    let updatedProducts = [...products];
    for (const item of items) {
      updatedProducts = updatedProducts.map(p =>
        p.id === item.productId
          ? { ...p, quantity: Math.max(0, p.quantity - parseInt(item.quantity, 10)) }
          : p
      );
    }
    setProducts(updatedProducts);
    await persist(KEYS.PRODUCTS, updatedProducts);
    const updatedTx = [transaction, ...transactions];
    setTransactions(updatedTx);
    await persist(KEYS.TRANSACTIONS, updatedTx);

    const totalAmount = enrichedItems.reduce(
      (sum, i) => sum + parseFloat(i.price) * parseInt(i.quantity, 10),
      0
    );

    if (isDebt && (debtName || '').trim()) {
      const newNote = {
        id: genId(),
        text: `Debito di ${debtName.trim()}`,
        amount: totalAmount,
        date: new Date().toISOString(),
        transactionId: transaction.id,
        paid: false,
        isDebt: true,
        debtName: debtName.trim(),
      };
      const updatedNotes = [...notes, newNote];
      setNotes(updatedNotes);
      await persist(KEYS.NOTES, updatedNotes);
    } else if (note && note.trim()) {
      const newNote = {
        id: genId(),
        text: note.trim(),
        amount: totalAmount,
        date: new Date().toISOString(),
        transactionId: transaction.id,
        paid: false,
        isDebt: false,
      };
      const updatedNotes = [...notes, newNote];
      setNotes(updatedNotes);
      await persist(KEYS.NOTES, updatedNotes);
    }
    return transaction;
  };

  // ---- Notes ----
  const markNotePaid = async (noteId) => {
    const updated = notes.map(n => n.id === noteId ? { ...n, paid: true } : n);
    setNotes(updated);
    await persist(KEYS.NOTES, updated);
  };

  const deleteNote = async (noteId) => {
    const updated = notes.filter(n => n.id !== noteId);
    setNotes(updated);
    await persist(KEYS.NOTES, updated);
  };

  return (
    <AppContext.Provider value={{
      products, transactions, notes, isLoading,
      addProduct, updateProduct, deleteProduct,
      addCarico, addVendita,
      markNotePaid, deleteNote,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
