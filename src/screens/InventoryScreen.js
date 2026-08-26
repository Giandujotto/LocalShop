import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Modal, Alert, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

const SIZES_LIST = ['25ml', '33ml', '50ml', 'Monster', 'Altro'];
const TYPES_LIST = ['Bevanda', 'Snack'];

export default function InventoryScreen() {
  const { products, addProduct, deleteProduct, updateProduct } = useApp();

  // Filters
  const [filterInStock, setFilterInStock] = useState(false);
  const [filterType, setFilterType] = useState(null);
  const [filterSize, setFilterSize] = useState(null);
  const [search, setSearch] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', price: '', size: '33ml', type: 'Bevanda' });

  const filteredProducts = useMemo(() => {
    const filtered = products.filter(p => {
      if (filterInStock && p.quantity <= 0) return false;
      if (filterType && p.type !== filterType) return false;
      if (filterSize && p.size !== filterSize) return false;
      if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
    return filtered.sort((a, b) => b.quantity - a.quantity);
  }, [products, filterInStock, filterType, filterSize, search]);

  const handleSave = async () => {
    if (!form.name.trim()) { Alert.alert('Errore', 'Inserisci un nome'); return; }
    if (!form.price || isNaN(parseFloat(form.price))) { Alert.alert('Errore', 'Inserisci un prezzo valido'); return; }
    
    if (editingId) {
      await updateProduct(editingId, { name: form.name.trim(), price: parseFloat(form.price), size: form.size, type: form.type });
    } else {
      await addProduct({ name: form.name.trim(), price: form.price, size: form.size, type: form.type });
    }
    
    closeModal();
  };

  const closeModal = () => {
    setShowModal(false);
    setForm({ name: '', price: '', size: '33ml', type: 'Bevanda' });
    setEditingId(null);
  };

  const handleEdit = (product) => {
    setForm({ name: product.name, price: product.price.toString(), size: product.size, type: product.type });
    setEditingId(product.id);
    setShowModal(true);
  };

  const handleDelete = (product) => {
    Alert.alert('Elimina prodotto', `Eliminare "${product.name}"?`, [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: () => deleteProduct(product.id) },
    ]);
  };

  const FilterChip = ({ label, active, onPress }) => (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  const renderProduct = ({ item }) => (
    <View style={styles.productCard}>
      <View style={[styles.typeIcon, { backgroundColor: item.type === 'Bevanda' ? COLORS.infoDim : COLORS.warningDim }]}>
        <Ionicons
          name={item.type === 'Bevanda' ? 'beer' : 'fast-food'}
          size={20}
          color={item.type === 'Bevanda' ? COLORS.info : COLORS.warning}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.productName}>{item.name}</Text>
        <View style={styles.productMeta}>
          <Text style={styles.productTag}>{item.size}</Text>
          <Text style={styles.productTag}>{item.type}</Text>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.productPrice}>€{parseFloat(item.price).toFixed(2)}</Text>
        <Text style={[styles.productQty, { color: item.quantity > 0 ? COLORS.accent : COLORS.danger }]}>
          Qnt: {item.quantity}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionBtn}>
          <Ionicons name="pencil" size={18} color={COLORS.info} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Search */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cerca prodotto..."
          placeholderTextColor={COLORS.textDim}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.filtersRow} 
          contentContainerStyle={styles.filtersContent}
        >
          <FilterChip label="✓ In stock" active={filterInStock} onPress={() => setFilterInStock(v => !v)} />
          {TYPES_LIST.map(t => (
            <FilterChip key={t} label={t} active={filterType === t} onPress={() => setFilterType(filterType === t ? null : t)} />
          ))}
          {SIZES_LIST.map(s => (
            <FilterChip key={s} label={s} active={filterSize === s} onPress={() => setFilterSize(filterSize === s ? null : s)} />
          ))}
        </ScrollView>
      </View>

      {/* Count */}
      <Text style={styles.countLabel}>{filteredProducts.length} prodotti</Text>

      {/* List */}
      <FlatList
        data={filteredProducts}
        keyExtractor={item => item.id}
        renderItem={renderProduct}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="cube-outline" size={48} color={COLORS.textDim} />
            <Text style={styles.emptyText}>Nessun prodotto trovato</Text>
            <Text style={styles.emptySubText}>Premi + per aggiungere</Text>
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowModal(true)} activeOpacity={0.85}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Add Product Modal */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingId ? 'Modifica Prodotto' : 'Nuovo Prodotto'}</Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Nome</Text>
            <TextInput
              style={styles.input}
              placeholder="Es. Pepsi, Pringles..."
              placeholderTextColor={COLORS.textDim}
              value={form.name}
              onChangeText={v => setForm(f => ({ ...f, name: v }))}
            />

            <Text style={styles.label}>Prezzo (€)</Text>
            <TextInput
              style={styles.input}
              placeholder="Es. 1.50"
              placeholderTextColor={COLORS.textDim}
              keyboardType="decimal-pad"
              value={form.price}
              onChangeText={v => setForm(f => ({ ...f, price: v }))}
            />

            <Text style={styles.label}>Dimensione</Text>
            <View style={styles.optionRow}>
              {SIZES_LIST.map(s => (
                <TouchableOpacity
                  key={s}
                  style={[styles.option, form.size === s && styles.optionActive]}
                  onPress={() => setForm(f => ({ ...f, size: s }))}
                >
                  <Text style={[styles.optionText, form.size === s && styles.optionTextActive]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Tipologia</Text>
            <View style={styles.optionRow}>
              {TYPES_LIST.map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.option, form.type === t && styles.optionActive]}
                  onPress={() => setForm(f => ({ ...f, type: t }))}
                >
                  <Text style={[styles.optionText, form.type === t && styles.optionTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
              <Ionicons name="checkmark" size={20} color="#fff" />
              <Text style={styles.saveBtnText}>{editingId ? 'Salva Modifiche' : 'Aggiungi Prodotto'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.card, margin: 16, borderRadius: SIZES.radius,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: SIZES.base },

  filtersContainer: { height: 40, marginBottom: 12 },
  filtersRow: { flexGrow: 0 },
  filtersContent: { gap: 8, paddingHorizontal: 16, alignItems: 'center' },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7,
    backgroundColor: COLORS.card, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.accentDim, borderColor: COLORS.accent },
  chipText: { fontSize: SIZES.sm, color: COLORS.textMuted, fontWeight: '600' },
  chipTextActive: { color: COLORS.accent },

  countLabel: { fontSize: SIZES.sm, color: COLORS.textDim, paddingHorizontal: 16, marginBottom: 6 },

  list: { paddingHorizontal: 16, paddingBottom: 100 },
  productCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.card, borderRadius: SIZES.radius,
    padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  typeIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  productName: { fontSize: SIZES.base, fontWeight: '700', color: COLORS.text },
  productMeta: { flexDirection: 'row', gap: 6, marginTop: 4 },
  productTag: {
    fontSize: SIZES.xs, color: COLORS.textMuted,
    backgroundColor: COLORS.surface, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6,
  },
  productPrice: { fontSize: SIZES.base, fontWeight: '800', color: COLORS.text },
  productQty: { fontSize: SIZES.sm, fontWeight: '600', marginTop: 2 },
  actionBtn: { padding: 6, marginLeft: 4 },

  empty: { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyText: { fontSize: SIZES.lg, color: COLORS.textMuted, fontWeight: '600' },
  emptySubText: { fontSize: SIZES.md, color: COLORS.textDim },

  fab: {
    position: 'absolute', right: 20, bottom: 30,
    backgroundColor: COLORS.accent, width: 58, height: 58,
    borderRadius: 29, alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8,
  },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40,
    borderWidth: 1, borderColor: COLORS.border,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: SIZES.xl, fontWeight: '800', color: COLORS.text },

  label: { fontSize: SIZES.sm, color: COLORS.textMuted, fontWeight: '600', marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: COLORS.card, borderRadius: SIZES.radius, borderWidth: 1,
    borderColor: COLORS.border, color: COLORS.text, fontSize: SIZES.base,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  optionRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  option: {
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10,
    backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border,
  },
  optionActive: { backgroundColor: COLORS.accentDim, borderColor: COLORS.accent },
  optionText: { color: COLORS.textMuted, fontWeight: '600', fontSize: SIZES.md },
  optionTextActive: { color: COLORS.accent },

  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: COLORS.accent, borderRadius: SIZES.radius,
    padding: 16, marginTop: 24,
  },
  saveBtnText: { color: '#fff', fontSize: SIZES.base, fontWeight: '700' },
});
