// screens/SchedulePage.tsx
import React,{ forwardRef } from 'react';
import { View, StyleSheet } from 'react-native';
import ScheduleTable,{ ScheduleTableRef } from '../components/ScheduleTable';

interface Props {
  storageKey: string;
  title: string;
}
const SchedulePage = forwardRef<ScheduleTableRef, Props>(
  ({ storageKey }, ref) => (
    <View style={styles.container}>
      <ScheduleTable ref={ref} storageKey={storageKey} />
    </View>
  )
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111' },
});
export default SchedulePage;

