import React, { useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform,KeyboardAvoidingView,
         Modal, TextInput, Button, ColorValue, SafeAreaView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Cell {
  id: string;
  text: string;
  color: ColorValue;
}

const ROWS = 24;
const COLS = 4;
const STORAGE_KEY = '@schedule_data';

export interface ScheduleTableRef {
  clearTable: () => Promise<void>;
  save: (table: Cell[][]) => Promise<void>; // ← 加上
}
const timeLabel = (r: number) => `${String(r).padStart(2, '0')}:00`;

const initialTable = (): Cell[][] =>
  Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => ({
      id: `${r}-${c}`,
      text: '',
      color: '#333333' as ColorValue,
    }))
  );

const ScheduleTable = forwardRef<ScheduleTableRef, { storageKey: string }>(
  ({ storageKey }, ref) => {
    const [table, setTable] = useState<Cell[][]>(initialTable());

    /* 🎯 1. 多选状态 */
    const [multiMode, setMultiMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    /* 单格编辑弹窗（老逻辑） */
    const [modal, setModal] = useState<{
      visible: boolean;
      cell: Cell | null;
      row: number;
      col: number;
    }>({ visible: false, cell: null, row: 0, col: 0 });

    /* 批量栏文字/颜色 */
    const [batchText, setBatchText] = useState('');
    const [batchColor, setBatchColor] = useState<ColorValue>('#333');

    useEffect(() => {
      (async () => {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) setTable(JSON.parse(raw));
      })();
    }, [storageKey]);

    const save = async (newTable: Cell[][]) => {
      setTable(newTable);
      await AsyncStorage.setItem(storageKey, JSON.stringify(newTable));
    };

    /* 3. 供父组件调用的清空方法 */
    const clearTable = async () => {
      const empty = initialTable();
      await save(empty);
    };

    /* 4. 把 clearTable 暴露给外部 */
    useImperativeHandle(ref, () => ({ clearTable }));
    useImperativeHandle(ref, () => ({ clearTable, save }));

    /* 🎯 2. 点击格子 */
    const onCellPress = (row: number, col: number) => {
      const cell = table[row][col];
      if (!multiMode) {
        setModal({ visible: true, cell, row, col });
      } else {
        const next = new Set(selectedIds);
        if (next.has(cell.id)) next.delete(cell.id);
        else next.add(cell.id);
        setSelectedIds(next);
      }
    };

    /* 🎯 3. 批量更新 */
    const applyBatch = () => {
      const newTable = table.map((r) =>
        r.map((c) =>
          selectedIds.has(c.id) ? { ...c, text: batchText, color: batchColor } : c
        )
      );
      save(newTable);
      setSelectedIds(new Set());
      setMultiMode(false);
    };

    /* 老逻辑：单格更新 */
    const closeEditor = () => setModal({ ...modal, visible: false });
    const updateCell = (text: string, color: ColorValue) => {
      const { row, col } = modal;
      const newTable = table.map((r, ri) =>
        ri !== row ? r : r.map((c, ci) => (ci !== col ? c : { ...c, text, color }))
      );
      save(newTable);
      closeEditor();
    };

    /* 判断当前格子是否被选中 */
    const isSelected = (id: string) => selectedIds.has(id);

    return (
      <SafeAreaView style={{ flex: 1 }}>
        {/* 🎯 顶部工具栏 */}
        <View style={styles.toolbar}>
          <Text style={styles.toolbarTitle}>日程表</Text>
          <TouchableOpacity
            style={[styles.modeBtn, multiMode && styles.modeBtnActive]}
            onPress={() => {
              setMultiMode((m) => !m);
              setSelectedIds(new Set());
            }}
          >
            <Text style={styles.modeBtnTxt}>
              {multiMode ? '取消多选' : '多选'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.outer}>
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={styles.table}>
              {table.map((row, rIdx) => (
                <View key={rIdx} style={styles.row}>
                  <View style={styles.timeCell}>
                    <Text style={styles.timeText}>{timeLabel(rIdx)}</Text>
                  </View>
                  {row.map((cell, cIdx) => (
                    <TouchableOpacity
                      key={cell.id}
                      style={[
                        styles.cell,
                        {
                          backgroundColor:
                            multiMode && selectedIds.has(cell.id)
                              ? '#999'
                              : cell.color,
                        },
                      ]}
                      onPress={() => onCellPress(rIdx, cIdx)}
                    >
                      <Text style={styles.cellText}>{cell.text}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>


        </View>

       {multiMode && selectedIds.size > 0 && (
         <KeyboardAvoidingView
           behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
           style={styles.batchBarAvoid}
         >
           <View style={styles.batchBarModal}>
             <Text style={styles.modalTitle}>批量编辑</Text>

             <TextInput
               style={styles.input}
               placeholder="统一文字"
               value={batchText}
               onChangeText={setBatchText}
             />

             <View style={styles.colorRow}>
               {['#333', '#e91e63', '#3f51b5', '#4caf50', '#ff9800'].map((c) => (
                 <TouchableOpacity
                   key={c}
                   style={[
                     styles.colorBtn,
                     { backgroundColor: c },
                     batchColor === c && styles.colorBtnActive,
                   ]}
                   onPress={() => setBatchColor(c)}
                 />
               ))}
             </View>

             <View style={styles.modalActions}>
               <Button title="应用" onPress={applyBatch} />
               <Button
                 title="取消"
                 onPress={() => {
                   setMultiMode(false);
                   setSelectedIds(new Set());
                 }}
               />
             </View>
           </View>
         </KeyboardAvoidingView>
       )}


        {/* 单格编辑弹窗（原逻辑未动） */}
        {modal.visible && modal.cell && (
          <Modal transparent animationType="slide" onRequestClose={closeEditor}>
            <View style={styles.modalBg}>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>编辑格子</Text>
                <TextInput
                  style={styles.input}
                  defaultValue={modal.cell.text}
                  onChangeText={(t) => (modal.cell!.text = t)}
                />
                <View style={styles.colorRow}>
                  {['#333', '#e91e63', '#3f51b5', '#4caf50', '#ff9800'].map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.colorBtn, { backgroundColor: c }]}
                      onPress={() => (modal.cell!.color = c)}
                    />
                  ))}
                </View>
                <View style={styles.modalActions}>
                  <Button title="保存" onPress={() => updateCell(modal.cell!.text, modal.cell!.color)} />
                  <Button title="取消" onPress={closeEditor} />
                </View>
              </View>
             </View>
          </Modal>
        )}
      </SafeAreaView>
    );
  }
);

export default ScheduleTable;

/* ================== 样式 ================== */
const styles = StyleSheet.create({
  /* 顶部栏 */
  toolbar: {
    height: 48,
    backgroundColor: '#3f51b5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  toolbarTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  modeBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.2)' },
  modeBtnActive: { backgroundColor: 'rgba(255,255,255,0.35)' },
  modeBtnTxt: { color: '#fff' },

  outer: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingVertical: 8 },
  table: { width: '100%', alignSelf: 'flex-start', paddingLeft: 8 },
  row: { flexDirection: 'row', marginVertical: 2 },
  timeCell: {
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#222',
    borderRadius: 4,
    marginRight: 4,
  },
  timeText: { color: '#fff', fontWeight: 'bold' },
  cell: {
    flex: 1,
    marginHorizontal: 2,
    paddingVertical: 12,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedCell: { borderWidth: 2, borderColor: '#3f51b5' },
  cellText: { color: '#fff', textAlign: 'center' },

  /* 底部批量栏 */
  batchBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  batchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 4,
    paddingHorizontal: 8,
    marginRight: 8,
  },

  /* 颜色按钮 */
  colorRow: { flexDirection: 'row', alignItems: 'center' },
  colorBtn: { width: 28, height: 28, borderRadius: 14, marginHorizontal: 3 },
  colorBtnActive: { borderWidth: 2, borderColor: '#000' },

  /* 单格弹窗（老样式） */
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: '#fff', borderRadius: 8, padding: 20, width: '80%' },
  modalTitle: { fontSize: 18, marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#888', borderRadius: 4, padding: 8, marginBottom: 10 },
  modalActions: { flexDirection: 'row', justifyContent: 'space-evenly', marginTop: 10 },
  batchBarAvoid: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent', // ← 关键：不挡触摸
  },

  batchBarModal: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    margin: 16,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
  }
});