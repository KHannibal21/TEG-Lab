import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Experiment = {
  id: string;
  date: string;
  model: string;
  hotTemp: number;
  coldTemp: number;
  deltaT: number;
  voltage: number;
  current: number;
  power: number;
  efficiency: number;
  loadResistance: number;
};

export default function JournalScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedExp, setSelectedExp] = useState<Experiment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const loadExperiments = async () => {
    try {
      const stored = await AsyncStorage.getItem('teg_experiments');
      const data = stored ? JSON.parse(stored) : [];
      setExperiments(data);
    } catch (error) {
      Alert.alert('Қате', 'Журналды жүктеу кезінде қате кетті');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadExperiments();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadExperiments();
  };

  const deleteExperiment = async (id: string) => {
    Alert.alert(
      'Жою',
      'Бұл тәжірибені жойғыңыз келе ме?',
      [
        { text: 'Болдырмау', style: 'cancel' },
        {
          text: 'Жою',
          style: 'destructive',
          onPress: async () => {
            const newList = experiments.filter(exp => exp.id !== id);
            await AsyncStorage.setItem('teg_experiments', JSON.stringify(newList));
            setExperiments(newList);
          },
        },
      ]
    );
  };

  const clearAll = () => {
    if (experiments.length === 0) {
      Alert.alert('Ақпарат', 'Журнал бос');
      return;
    }
    Alert.alert(
      'Барлығын жою',
      'Барлық тәжірибелер жойылады. Жалғастыру керек пе?',
      [
        { text: 'Болдырмау', style: 'cancel' },
        {
          text: 'Жою',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.setItem('teg_experiments', JSON.stringify([]));
            setExperiments([]);
          },
        },
      ]
    );
  };

  const exportToCSV = async () => {
    if (experiments.length === 0) {
      Alert.alert('Ақпарат', 'Экспорттау үшін ешқандай дерек жоқ');
      return;
    }

    // Латинские названия колонок без кракозябр
    const headers = [
      'ID',
      'Date',
      'Model',
      'HotTemp_C',
      'ColdTemp_C',
      'DeltaT_C',
      'Voltage_V',
      'Current_A',
      'Power_W',
      'Efficiency_Percent',
      'LoadResistance_Ohm',
    ].join(';');

    const rows = experiments.map(exp =>
      [
        exp.id,
        new Date(exp.date).toLocaleString(),
        exp.model,
        exp.hotTemp,
        exp.coldTemp,
        exp.deltaT,
        exp.voltage,
        exp.current,
        exp.power,
        exp.efficiency,
        exp.loadResistance,
      ].join(';')
    );

    const csvContent = [headers, ...rows].join('\n');
    const fileUri = FileSystem.cacheDirectory + 'teg_export.csv';

    try {
      await FileSystem.writeAsStringAsync(fileUri, csvContent, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'CSV экспорттау',
        });
      } else {
        Alert.alert('Ескерту', 'Бөлісу мүмкін емес. Файл сақталды: ' + fileUri);
      }
    } catch (error) {
      console.error('CSV export error:', error);
      Alert.alert('Қате', 'CSV экспорттау кезінде қате кетті');
    }
  };

  const renderItem = ({ item }: { item: Experiment }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <TouchableOpacity
        style={styles.cardContent}
        onPress={() => {
          setSelectedExp(item);
          setModalVisible(true);
        }}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <Text style={[styles.date, { color: colors.tint }]}>
            📅 {new Date(item.date).toLocaleDateString()}
          </Text>
          <Text style={[styles.model, { color: colors.text }]}>{item.model}</Text>
        </View>
        <View style={styles.cardDetails}>
          <Text style={{ color: colors.text }}>🌡️ ΔT = {item.deltaT.toFixed(1)}°C</Text>
          <Text style={{ color: colors.text }}>⚡ U = {item.voltage.toFixed(3)} В</Text>
          <Text style={{ color: colors.text }}>📊 P = {item.power.toFixed(3)} Вт</Text>
          <Text style={{ color: colors.tint }}>📈 η = {item.efficiency.toFixed(2)}%</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.deleteBtn, { backgroundColor: colors.error + '20' }]}
        onPress={() => deleteExperiment(item.id)}
      >
        <Text style={{ color: colors.error, fontSize: 22 }}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[styles.loaderContainer, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>📒 Зертханалық журнал</Text>
          <View style={styles.headerButtons}>
            <TouchableOpacity onPress={exportToCSV} style={styles.iconButton} activeOpacity={0.7}>
              <Text style={{ fontSize: 24, color: colors.tint }}>📎</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={clearAll} style={styles.iconButton} activeOpacity={0.7}>
              <Text style={{ fontSize: 24, color: colors.error }}>🗑️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {experiments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={{ color: colors.icon, fontSize: 16, textAlign: 'center' }}>
              📭 Әзірше ешқандай тәжірибе жоқ.{'\n'}
              Бірінші экранда тәжірибе жасап, сақтаңыз.
            </Text>
          </View>
        ) : (
          <FlatList
            data={experiments}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.tint]} tintColor={colors.tint} />}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        )}

        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>🔬 Тәжірибе мәліметтері</Text>
              {selectedExp && (
                <ScrollView showsVerticalScrollIndicator={false}>
                  <DetailRow label="📅 Күні" value={new Date(selectedExp.date).toLocaleString()} colors={colors} />
                  <DetailRow label="🧩 Пельтье моделі" value={selectedExp.model} colors={colors} />
                  <DetailRow label="🔥 Ыстық температура" value={`${selectedExp.hotTemp.toFixed(1)} °C`} colors={colors} />
                  <DetailRow label="❄️ Суық температура" value={`${selectedExp.coldTemp.toFixed(1)} °C`} colors={colors} />
                  <DetailRow label="🌡️ ΔT" value={`${selectedExp.deltaT.toFixed(1)} °C`} colors={colors} />
                  <DetailRow label="⚡ Кернеу (U)" value={`${selectedExp.voltage.toFixed(3)} В`} colors={colors} />
                  <DetailRow label="🔌 Ток (I)" value={`${selectedExp.current.toFixed(3)} А`} colors={colors} />
                  <DetailRow label="📊 Қуат (P)" value={`${selectedExp.power.toFixed(3)} Вт`} colors={colors} />
                  <DetailRow label="📈 ПӘК (η)" value={`${selectedExp.efficiency.toFixed(2)}%`} colors={colors} />
                  <DetailRow label="⚙️ Жүктеме кедергісі" value={`${selectedExp.loadResistance.toFixed(1)} Ом`} colors={colors} />
                </ScrollView>
              )}
              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: colors.tint }]}
                onPress={() => setModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.closeBtnText}>Жабу</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const DetailRow = ({ label, value, colors }: { label: string; value: string; colors: any }) => (
  <View style={styles.detailRow}>
    <Text style={[styles.detailLabel, { color: colors.text }]}>{label}:</Text>
    <Text style={[styles.detailValue, { color: colors.tint }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    flexShrink: 1,
    marginRight: 12,
  },
  headerButtons: {
    flexDirection: 'row',
    flexShrink: 0,
  },
  iconButton: {
    padding: 8,
    marginLeft: 8,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  card: {
    flexDirection: 'row',
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4 },
      android: { elevation: 2 },
    }),
  },
  cardContent: {
    flex: 1,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  date: {
    fontSize: 14,
    fontWeight: '600',
  },
  model: {
    fontSize: 14,
    fontWeight: '500',
  },
  cardDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  deleteBtn: {
    width: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    maxHeight: '80%',
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
      android: { elevation: 5 },
    }),
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  detailLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  closeBtn: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 40,
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});