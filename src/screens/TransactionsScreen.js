import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Modal, Alert, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

// ─── Vendita Sub-Screen ────────────────────────────────────────────────────────
function VenditaScreen() {
  const { products, addVendita } = useApp();
  const [cart, setCart] = useState([]); // [{ productId, quantity, price }]

  const availableProducts = useMemo(() => {
    return products
      .filter(p => p.quantity > 0)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [note, setNote] = useState('');
  const [isDebt, setIsDebt] = useState(false);
  const [debtName, setDebtName] = useState('');
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [customQty, setCustomQty] = useState('1');
  const [customPrice, setCustomPrice] = useState('');

  const total = useMemo(
    () => cart.reduce((s, i) => s + parseFloat(i.price) * parseInt(i.quantity, 10), 0),
    [cart]
  );

  const openProductPicker = () => setShowProductPicker(true);

  const selectProduct = (product) => {
    setSelectedProduct(product);
    setCustomPrice(product.price.toFixed(2));
    setCustomQty('1');
    setShowProductPicker(false);
    setShowPriceModal(true);
  };

  const addToCart = () => {
    if (!selectedProduct) return;
    const qty = parseInt(customQty, 10) || 1;
    const price = parseFloat(customPrice) || 0;
    const existing = cart.findIndex(i => i.productId === selectedProduct.id && i.price === price);
    if (existing >= 0) {
      setCart(c => c.map((item, idx) => idx === existing ? { ...item, quantity: item.quantity + qty } : item));
    } else {
      setCart(c => [...c, { productId: selectedProduct.id, name: selectedProduct.name, size: selectedProduct.size, quantity: qty, price }]);
    }
    setShowPriceModal(false);
    setSelectedProduct(null);
  };

  const removeFromCart = (index) => {
    setCart(c => c.filter((_, i) => i !== index));
  };

  const confirmSale = async () => {
    if (cart.length === 0) { Alert.alert('Carrello vuoto', 'Aggiungi almeno un prodotto'); return; }
    if (isDebt && !debtName.trim()) { Alert.alert('Nome mancante', 'Inserisci il nome di chi deve il pagamento'); return; }
    await addVendita({ items: cart, note, isDebt, debtName });
    const hasNote = note && note.trim();
    Alert.alert(
      '✅ Vendita registrata',
      `Totale: €${total.toFixed(2)}\nTransazione salvata.${isDebt ? `\n\n💳 Debito di ${debtName.trim()} creato nella Home!` : hasNote ? '\n\n📌 Nota creata nella Home!' : ''}`,
    );
    setCart([]);
    setNote('');
    setIsDebt(false);
    setDebtName('');
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.tabContent}>
        {/* Cart */}
        {cart.length === 0 ? (
          <View style={styles.emptyCart}>
            <Ionicons name="cart-outline" size={48} color={COLORS.textDim} />
            <Text style={styles.emptyText}>Nessun prodotto nel carrello</Text>
          </View>
        ) : (
          cart.map((item, idx) => (
            <View key={idx} style={styles.cartItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cartName}>{item.name} <Text style={styles.cartSize}>{item.size}</Text></Text>
                <Text style={styles.cartMeta}>Qtà: {item.quantity} × €{parseFloat(item.price).toFixed(2)}</Text>
              </View>
              <Text style={styles.cartTotal}>€{(item.quantity * item.price).toFixed(2)}</Text>
              <TouchableOpacity onPress={() => removeFromCart(idx)} style={{ padding: 6 }}>
                <Ionicons name="close-circle" size={20} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))
        )}

        {/* Add Product Button */}
        <TouchableOpacity style={styles.addProductBtn} onPress={openProductPicker} activeOpacity={0.85}>
          <Ionicons name="add-circle-outline" size={20} color={COLORS.accent} />
          <Text style={styles.addProductBtnText}>Aggiungi Prodotto</Text>
        </TouchableOpacity>

        {/* Debt */}
        <TouchableOpacity
          style={[styles.debtToggle, isDebt && styles.debtToggleActive]}
          onPress={() => setIsDebt(v => !v)}
          activeOpacity={0.85}
        >
          <Ionicons name={isDebt ? 'checkbox' : 'square-outline'} size={22} color={isDebt ? COLORS.warning : COLORS.textMuted} />
          <Text style={[styles.debtToggleText, isDebt && { color: COLORS.warning }]}>Segna come debito</Text>
        </TouchableOpacity>

        {isDebt && (
          <>
            <Text style={styles.label}>Nome del debitore</Text>
            <TextInput
              style={styles.input}
              placeholder="Es. Mario Rossi"
              placeholderTextColor={COLORS.textDim}
              value={debtName}
              onChangeText={setDebtName}
            />
          </>
        )}

        {/* Note Field */}
        <Text style={styles.label}>Nota (opzionale)</Text>
        <TextInput
          style={styles.input}
          placeholder="Es. Mirsi deve pagarla..."
          placeholderTextColor={COLORS.textDim}
          value={note}
          onChangeText={setNote}
          multiline
        />

        {/* Total + Confirm */}
        {cart.length > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Totale</Text>
            <Text style={styles.totalValue}>€{total.toFixed(2)}</Text>
          </View>
        )}
        <TouchableOpacity
          style={[styles.confirmBtn, { backgroundColor: COLORS.vendita }]}
          onPress={confirmSale}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark-circle" size={22} color="#fff" />
          <Text style={styles.confirmBtnText}>Conferma Vendita</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Product Picker Modal */}
      <Modal visible={showProductPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleziona Prodotto</Text>
              <TouchableOpacity onPress={() => setShowProductPicker(false)}>
                <Ionicons name="close" size={24} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={availableProducts}
              keyExtractor={i => i.id}
              style={{ maxHeight: 400 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.pickerItem} onPress={() => selectProduct(item)} activeOpacity={0.8}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerName}>{item.name}</Text>
                    <Text style={styles.pickerMeta}>{item.size} · {item.type} · Qnt: {item.quantity}</Text>
                  </View>
                  <Text style={styles.pickerPrice}>€{item.price.toFixed(2)}</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.textDim} style={{ marginLeft: 8 }} />
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>Nessun prodotto in inventario</Text>}
            />
          </View>
        </View>
      </Modal>

      {/* Price Override Modal */}
      <Modal visible={showPriceModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedProduct?.name}</Text>
              <TouchableOpacity onPress={() => setShowPriceModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Quantità</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={customQty}
              onChangeText={setCustomQty}
              placeholder="1"
              placeholderTextColor={COLORS.textDim}
            />
            <Text style={styles.label}>Prezzo (€)  <Text style={styles.defaultPriceHint}>(default: €{selectedProduct?.price.toFixed(2)})</Text></Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={customPrice}
              onChangeText={setCustomPrice}
              placeholder="0.00"
              placeholderTextColor={COLORS.textDim}
            />
            {/* Quick presets */}
            <View style={styles.presetsRow}>
              <TouchableOpacity style={styles.preset} onPress={() => setCustomPrice('0')}>
                <Text style={styles.presetText}>Gratis</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.preset} onPress={() => setCustomPrice(selectedProduct ? (selectedProduct.price / 2).toFixed(2) : '0')}>
                <Text style={styles.presetText}>Metà</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.preset} onPress={() => setCustomPrice(selectedProduct ? selectedProduct.price.toFixed(2) : '0')}>
                <Text style={styles.presetText}>Pieno</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.saveBtn} onPress={addToCart} activeOpacity={0.85}>
              <Ionicons name="cart" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Aggiungi al carrello</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Carico Sub-Screen ─────────────────────────────────────────────────────────
function CaricoScreen() {
  const { products, addCarico } = useApp();
  const [cart, setCart] = useState([]); // [{ productId, quantity }]
  const [totalCost, setTotalCost] = useState('');
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [qtyInput, setQtyInput] = useState('');
  const [showQtyModal, setShowQtyModal] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    return [...products]
      .filter(p => !query || p.name.toLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, productSearch]);

  const selectProduct = (product) => {
    setSelectedProduct(product);
    setQtyInput('');
    setShowProductPicker(false);
    setShowQtyModal(true);
  };

  const addToCart = () => {
    const qty = parseInt(qtyInput, 10);
    if (!qty || qty <= 0) { Alert.alert('Errore', 'Quantità non valida'); return; }
    const existing = cart.findIndex(i => i.productId === selectedProduct.id);
    if (existing >= 0) {
      setCart(c => c.map((item, idx) => idx === existing ? { ...item, quantity: item.quantity + qty } : item));
    } else {
      setCart(c => [...c, { productId: selectedProduct.id, name: selectedProduct.name, size: selectedProduct.size, quantity: qty }]);
    }
    setShowQtyModal(false);
  };

  const confirmCarico = async () => {
    if (cart.length === 0) { Alert.alert('Carrello vuoto', 'Seleziona almeno un prodotto'); return; }
    await addCarico({ items: cart, totalCost });
    Alert.alert('✅ Carico completato', `${cart.length} prodotti aggiornati`);
    setCart([]);
    setTotalCost('');
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.tabContent}>
        {cart.length === 0 ? (
          <View style={styles.emptyCart}>
            <Ionicons name="archive-outline" size={48} color={COLORS.textDim} />
            <Text style={styles.emptyText}>Nessun prodotto selezionato</Text>
          </View>
        ) : (
          cart.map((item, idx) => (
            <View key={idx} style={styles.cartItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cartName}>{item.name} <Text style={styles.cartSize}>{item.size}</Text></Text>
                <Text style={styles.cartMeta}>+{item.quantity} pezzi</Text>
              </View>
              <TouchableOpacity onPress={() => setCart(c => c.filter((_, i) => i !== idx))} style={{ padding: 6 }}>
                <Ionicons name="close-circle" size={20} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))
        )}

        <TouchableOpacity
          style={styles.addProductBtn}
          onPress={() => { setProductSearch(''); setShowProductPicker(true); }}
          activeOpacity={0.85}
        >
          <Ionicons name="add-circle-outline" size={20} color={COLORS.carico} />
          <Text style={[styles.addProductBtnText, { color: COLORS.carico }]}>Seleziona Prodotto</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Spesa Totale (€)</Text>
        <TextInput
          style={styles.input}
          placeholder="Quanto hai speso in totale?"
          placeholderTextColor={COLORS.textDim}
          keyboardType="decimal-pad"
          value={totalCost}
          onChangeText={setTotalCost}
        />

        <TouchableOpacity
          style={[styles.confirmBtn, { backgroundColor: COLORS.carico }]}
          onPress={confirmCarico}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark-circle" size={22} color="#fff" />
          <Text style={styles.confirmBtnText}>Conferma Carico</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Product Picker */}
      <Modal visible={showProductPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleziona Prodotto</Text>
              <TouchableOpacity onPress={() => setShowProductPicker(false)}>
                <Ionicons name="close" size={24} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            {/* Search Bar */}
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Cerca prodotto per nome..."
                placeholderTextColor={COLORS.textDim}
                value={productSearch}
                onChangeText={setProductSearch}
              />
            </View>
            <FlatList
              data={filteredProducts}
              keyExtractor={i => i.id}
              style={{ maxHeight: 400 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.pickerItem} onPress={() => selectProduct(item)} activeOpacity={0.8}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerName}>{item.name}</Text>
                    <Text style={styles.pickerMeta}>{item.size} · Qnt attuale: {item.quantity}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.textDim} />
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>Nessun prodotto</Text>}
            />
          </View>
        </View>
      </Modal>

      {/* Qty Modal */}
      <Modal visible={showQtyModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedProduct?.name}</Text>
              <TouchableOpacity onPress={() => setShowQtyModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Quantità da aggiungere</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={qtyInput}
              onChangeText={setQtyInput}
              placeholder="Es. 24"
              placeholderTextColor={COLORS.textDim}
            />
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: COLORS.carico }]} onPress={addToCart} activeOpacity={0.85}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Aggiungi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Main Transactions Screen ──────────────────────────────────────────────────
export default function TransactionsScreen() {
  const [tab, setTab] = useState('vendita');

  return (
    <View style={styles.container}>
      {/* Tab Switcher */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'vendita' && { backgroundColor: COLORS.dangerDim, borderColor: COLORS.vendita }]}
          onPress={() => setTab('vendita')}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-up-circle" size={18} color={tab === 'vendita' ? COLORS.vendita : COLORS.textMuted} />
          <Text style={[styles.tabBtnText, tab === 'vendita' && { color: COLORS.vendita }]}>Vendita</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'carico' && { backgroundColor: COLORS.accentDim, borderColor: COLORS.carico }]}
          onPress={() => setTab('carico')}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-down-circle" size={18} color={tab === 'carico' ? COLORS.carico : COLORS.textMuted} />
          <Text style={[styles.tabBtnText, tab === 'carico' && { color: COLORS.carico }]}>Carico</Text>
        </TouchableOpacity>
      </View>

      {tab === 'vendita' ? <VenditaScreen /> : <CaricoScreen />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  tabBar: { flexDirection: 'row', gap: 12, padding: 16, paddingBottom: 8 },
  tabBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 12, borderRadius: SIZES.radius,
    backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border,
  },
  tabBtnText: { fontSize: SIZES.base, fontWeight: '700', color: COLORS.textMuted },

  tabContent: { padding: 16, paddingBottom: 60 },

  emptyCart: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyText: { color: COLORS.textMuted, fontSize: SIZES.base },

  cartItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: SIZES.radius,
    padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  cartName: { fontSize: SIZES.base, fontWeight: '700', color: COLORS.text },
  cartSize: { fontSize: SIZES.sm, fontWeight: '400', color: COLORS.textMuted },
  cartMeta: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 3 },
  cartTotal: { fontSize: SIZES.base, fontWeight: '800', color: COLORS.accent, marginRight: 6 },

  addProductBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: COLORS.accent,
    borderRadius: SIZES.radius, paddingVertical: 14, marginBottom: 16,
  },
  addProductBtnText: { fontSize: SIZES.base, fontWeight: '700', color: COLORS.accent },

  label: { fontSize: SIZES.sm, color: COLORS.textMuted, fontWeight: '600', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: COLORS.card, borderRadius: SIZES.radius, borderWidth: 1,
    borderColor: COLORS.border, color: COLORS.text, fontSize: SIZES.base,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  debtToggle: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginTop: 14, paddingVertical: 12, paddingHorizontal: 14,
    backgroundColor: COLORS.card, borderRadius: SIZES.radius,
    borderWidth: 1, borderColor: COLORS.border,
  },
  debtToggleActive: { borderColor: COLORS.warning, backgroundColor: COLORS.warningDim },
  debtToggleText: { color: COLORS.textMuted, fontSize: SIZES.base, fontWeight: '700' },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.card, borderRadius: SIZES.radius,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 12, marginBottom: 8,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: SIZES.base, paddingVertical: 12 },

  presetsRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  preset: {
    flex: 1, paddingVertical: 9, borderRadius: 8,
    backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center',
  },
  presetText: { color: COLORS.textMuted, fontWeight: '600', fontSize: SIZES.sm },

  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: SIZES.radius, padding: 16, marginTop: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  totalLabel: { fontSize: SIZES.lg, fontWeight: '700', color: COLORS.text },
  totalValue: { fontSize: SIZES.xl, fontWeight: '800', color: COLORS.accent },

  confirmBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    borderRadius: SIZES.radius, paddingVertical: 16, marginTop: 16,
  },
  confirmBtnText: { color: '#fff', fontSize: SIZES.lg, fontWeight: '700' },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40, borderWidth: 1, borderColor: COLORS.border,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: SIZES.xl, fontWeight: '800', color: COLORS.text },

  pickerItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  pickerName: { fontSize: SIZES.base, fontWeight: '700', color: COLORS.text },
  pickerMeta: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 2 },
  pickerPrice: { fontSize: SIZES.base, fontWeight: '700', color: COLORS.accent },

  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: COLORS.accent, borderRadius: SIZES.radius, padding: 16, marginTop: 20,
  },
  saveBtnText: { color: '#fff', fontSize: SIZES.base, fontWeight: '700' },
});
