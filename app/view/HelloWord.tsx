import React, { useRef } from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { NavigationContainer } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SchedulePage, { ScheduleTableRef } from '../components/SchedulePage';

const Tab = createMaterialTopTabNavigator();

const TODAY_KEY = '@schedule_today';
const TOMORROW_KEY = '@schedule_tomorrow';

export default function HelloWord() {
  const todayRef = useRef<ScheduleTableRef>(null);
  const tomorrowRef = useRef<ScheduleTableRef>(null);

const copyTomorrowToToday = async () => {
  const tomorrowRaw = await AsyncStorage.getItem(TOMORROW_KEY);
  if (tomorrowRaw) {
    await AsyncStorage.setItem(TODAY_KEY, tomorrowRaw); // 1. 写磁盘
    todayRef.current?.clearTable();                     // 2. 先清空今日（触发渲染）
    const newTable = JSON.parse(tomorrowRaw);
    await AsyncStorage.setItem(TODAY_KEY, tomorrowRaw); // 3. 再写一次（保证持久化）
    todayRef.current?.save(newTable);                   // 4. 手动传新数据并刷新
  }
  await AsyncStorage.removeItem(TOMORROW_KEY);
  tomorrowRef.current?.clearTable();
};

  return (
    <NavigationContainer>
      <View style={{ flex: 1 }}>
        {/* 绝对定位按钮：钉在右上角，多选按钮旁边 */}
        <TouchableOpacity style={styles.floatingBtn} onPress={copyTomorrowToToday}>
          <Text style={styles.floatingBtnTxt}>明日→今日</Text>
        </TouchableOpacity>

        <Tab.Navigator
          screenOptions={{
            tabBarActiveTintColor: '#fff',
            tabBarInactiveTintColor: '#888',
            tabBarIndicatorStyle: { backgroundColor: '#e91e63' },
            tabBarStyle: { backgroundColor: '#000' },
          }}
        >
          <Tab.Screen name="TodayPlan" options={{ title: '今日计划' }}>
            {() => <SchedulePage ref={todayRef} storageKey={TODAY_KEY} title="今日计划" />}
          </Tab.Screen>
          <Tab.Screen name="TodayDone" options={{ title: '今日完成' }}>
            {() => <SchedulePage storageKey="@schedule_done" title="今日完成" />}
          </Tab.Screen>
          <Tab.Screen name="TomorrowPlan" options={{ title: '明日计划' }}>
            {() => <SchedulePage ref={tomorrowRef} storageKey={TOMORROW_KEY} title="明日计划" />}
          </Tab.Screen>
        </Tab.Navigator>
      </View>
    </NavigationContainer>
  );
}

/* 绝对定位样式：贴在右上角，与工具栏多选按钮同一行 */
const styles = StyleSheet.create({
  floatingBtn: {
    position: 'absolute',
    top: 65,          // 状态栏 + 导航栏高度，iOS 一般 44，Android 可改成 56
    right: 100,
    zIndex: 999,
    backgroundColor: '#e91e63',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  floatingBtnTxt: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
});