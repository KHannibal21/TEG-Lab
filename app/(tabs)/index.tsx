import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Типы Пельтье элементов
type PeltierType = {
  name: string;
  seebeck: number;      // В/К
  maxDeltaT: number;    // Максимальная ΔT
  internalResistance: number; // Внутреннее сопротивление (Ом)
};

const PELTIER_MODELS: Record<string, PeltierType> = {
  'TEC1-12706': { name: 'TEC1-12706', seebeck: 0.050, maxDeltaT: 68, internalResistance: 2.0 },
  'TEC1-12710': { name: 'TEC1-12710', seebeck: 0.052, maxDeltaT: 70, internalResistance: 1.8 },
  'TEC1-12715': { name: 'TEC1-12715', seebeck: 0.055, maxDeltaT: 72, internalResistance: 1.5 },
};

export default function VirtualExperimentScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();

  // Состояния
  const [selectedModel, setSelectedModel] = useState<keyof typeof PELTIER_MODELS>('TEC1-12706');
  const [hotTemp, setHotTemp] = useState('80');
  const [coldTemp, setColdTemp] = useState('25');
  const [loadResistance, setLoadResistance] = useState(4.0);
  const [voltage, setVoltage] = useState(0);
  const [current, setCurrent] = useState(0);
  const [power, setPower] = useState(0);
  const [efficiency, setEfficiency] = useState(0);
  const [deltaT, setDeltaT] = useState(0);
  const [lastExperiment, setLastExperiment] = useState<any>(null);

  // Загрузка последнего эксперимента для отображения
  useEffect(() => {
    const loadLast = async () => {
      try {
        const stored = await AsyncStorage.getItem('teg_experiments');
        if (stored) {
          const experiments = JSON.parse(stored);
          if (experiments.length > 0) setLastExperiment(experiments[0]);
        }
      } catch (error) {}
    };
    loadLast();
  }, []);

  // Функция пересчёта
  const calculate = () => {
    const hot = parseFloat(hotTemp);
    const cold = parseFloat(coldTemp);
    if (isNaN(hot) || isNaN(cold)) return;

    const dt = hot - cold;
    if (dt <= 0) {
      setVoltage(0);
      setCurrent(0);
      setPower(0);
      setEfficiency(0);
      setDeltaT(0);
      return;
    }

    const model = PELTIER_MODELS[selectedModel];
    const maxDT = model.maxDeltaT;
    const actualDT = Math.min(dt, maxDT);

    const u = model.seebeck * actualDT;
    const i = u / (loadResistance + model.internalResistance);
    const p = i * i * loadResistance;
    const eta = (u * i) / (model.seebeck * actualDT * i + 0.5 * model.internalResistance * i * i) * 100;
    const finalEta = isNaN(eta) || !isFinite(eta) ? 0 : Math.min(eta, 12);

    setDeltaT(actualDT);
    setVoltage(u);
    setCurrent(i);
    setPower(p);
    setEfficiency(finalEta);
  };

  useEffect(() => {
    calculate();
  }, [selectedModel, hotTemp, coldTemp, loadResistance]);

  // Сохранение эксперимента
  const saveToJournal = async () => {
    if (deltaT <= 0) {
      Alert.alert('Қате', 'Температура айырмасы оң болуы керек');
      return;
    }
    const experiment = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      model: selectedModel,
      hotTemp: parseFloat(hotTemp),
      coldTemp: parseFloat(coldTemp),
      deltaT,
      voltage,
      current,
      power,
      efficiency,
      loadResistance,
    };
    try {
      const existing = await AsyncStorage.getItem('teg_experiments');
      const experiments = existing ? JSON.parse(existing) : [];
      experiments.unshift(experiment);
      await AsyncStorage.setItem('teg_experiments', JSON.stringify(experiments));
      setLastExperiment(experiment);
      Alert.alert('Сақталды', 'Тәжірибе журналға қосылды');
    } catch (error) {
      Alert.alert('Қате', 'Сақтау кезінде қате кетті');
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Виртуалды ТЭГ зертханасы</Text>

        {/* Последний эксперимент (быстрый доступ) */}
        {lastExperiment && (
          <TouchableOpacity
            style={[styles.lastExpCard, { backgroundColor: colors.card, borderColor: colors.tint }]}
            onPress={() => router.push('/(tabs)/journal')}
            activeOpacity={0.8}
          >
            <Text style={[styles.lastExpTitle, { color: colors.text }]}>📋 Соңғы тәжірибе</Text>
            <Text style={{ color: colors.text }}>ΔT = {lastExperiment.deltaT.toFixed(1)}°C, U = {lastExperiment.voltage.toFixed(3)} В</Text>
            <Text style={[styles.lastExpHint, { color: colors.tint }]}>Журналға өту →</Text>
          </TouchableOpacity>
        )}

        {/* Выбор модели Пельтье */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Пельтье элементі</Text>
          <View style={styles.modelRow}>
            {Object.keys(PELTIER_MODELS).map((model) => (
              <TouchableOpacity
                key={model}
                style={[
                  styles.modelButton,
                  { backgroundColor: selectedModel === model ? colors.tint : colors.card, borderColor: colors.border },
                ]}
                onPress={() => setSelectedModel(model as keyof typeof PELTIER_MODELS)}
              >
                <Text style={{ color: selectedModel === model ? '#fff' : colors.text }}>{model}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.modelInfo, { color: colors.icon }]}>
            α = {PELTIER_MODELS[selectedModel].seebeck} В/К, R_int = {PELTIER_MODELS[selectedModel].internalResistance} Ом
          </Text>
        </View>

        {/* Температуры */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Температуралар</Text>
          <View style={styles.tempRow}>
            <View style={styles.tempInput}>
              <Text style={[styles.label, { color: colors.text }]}>🔥 Ыстық жақ (°C)</Text>
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.text }]}
                keyboardType="numeric"
                value={hotTemp}
                onChangeText={setHotTemp}
              />
            </View>
            <View style={styles.tempInput}>
              <Text style={[styles.label, { color: colors.text }]}>❄️ Суық жақ (°C)</Text>
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.text }]}
                keyboardType="numeric"
                value={coldTemp}
                onChangeText={setColdTemp}
              />
            </View>
          </View>
          <View style={styles.deltaContainer}>
            <Text style={[styles.deltaText, { color: colors.tint }]}>ΔT = {deltaT.toFixed(1)} °C</Text>
          </View>
        </View>

        {/* Нагрузка */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>⚡ Жүктеме кедергісі (Ом)</Text>
          <Slider
            style={styles.slider}
            minimumValue={0.5}
            maximumValue={20}
            step={0.1}
            value={loadResistance}
            onValueChange={setLoadResistance}
            minimumTrackTintColor={colors.tint}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.tint}
          />
          <View style={styles.loadRow}>
            <Text style={{ color: colors.text, fontWeight: '600' }}>{loadResistance.toFixed(1)} Ом</Text>
            <TouchableOpacity
              style={[styles.optimumBtn, { borderColor: colors.tint }]}
              onPress={() => {
                const opt = PELTIER_MODELS[selectedModel].internalResistance;
                setLoadResistance(opt);
              }}
            >
              <Text style={{ color: colors.tint }}>📈 Макс. қуат ({PELTIER_MODELS[selectedModel].internalResistance} Ом)</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Результаты */}
        <View style={[styles.resultsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.resultsTitle, { color: colors.text }]}>📊 Нәтижелер</Text>
          <View style={styles.resultRow}>
            <Text style={[styles.resultLabel, { color: colors.text }]}>Кернеу (U):</Text>
            <Text style={[styles.resultValue, { color: colors.tint }]}>{voltage.toFixed(3)} В</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={[styles.resultLabel, { color: colors.text }]}>Ток (I):</Text>
            <Text style={[styles.resultValue, { color: colors.tint }]}>{current.toFixed(3)} А</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={[styles.resultLabel, { color: colors.text }]}>Қуат (P):</Text>
            <Text style={[styles.resultValue, { color: colors.tint }]}>{power.toFixed(3)} Вт</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={[styles.resultLabel, { color: colors.text }]}>ПӘК (η):</Text>
            <Text style={[styles.resultValue, { color: colors.tint }]}>{efficiency.toFixed(2)}%</Text>
          </View>
        </View>

        {/* Кнопка сохранения */}
        <TouchableOpacity style={[styles.saveButton, { backgroundColor: colors.tint }]} onPress={saveToJournal}>
          <Text style={styles.saveButtonText}>📘 Тәжірибені журналға сақтау</Text>
        </TouchableOpacity>

        <View style={styles.note}>
          <Text style={[styles.noteText, { color: colors.icon }]}>
            * Есептеулер Зеебек эффектісіне негізделген. Максималды ΔT шектелген. Жүктеме кедергісін өзгерту арқылы максималды қуат нүктесін табуға болады.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  lastExpCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 24,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
      android: { elevation: 3 },
    }),
  },
  lastExpTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  lastExpHint: {
    fontSize: 12,
    marginTop: 6,
    textAlign: 'right',
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  modelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modelButton: {
    flex: 1,
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  modelInfo: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  tempRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tempInput: {
    flex: 1,
    marginHorizontal: 4,
  },
  label: {
    fontSize: 14,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
  },
  deltaContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  deltaText: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  loadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  optimumBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  resultsCard: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    marginBottom: 24,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6 },
      android: { elevation: 2 },
    }),
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  resultLabel: {
    fontSize: 16,
  },
  resultValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
      android: { elevation: 4 },
    }),
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  note: {
    marginTop: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  noteText: {
    fontSize: 12,
    textAlign: 'center',
  },
});