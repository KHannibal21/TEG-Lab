import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import { useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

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

type Metric = 'voltage' | 'power' | 'efficiency';
type MetricInfo = { label: string; unit: string; icon: string; getValue: (exp: Experiment) => number };

const METRICS: Record<Metric, MetricInfo> = {
  voltage: { label: 'Кернеу (U)', unit: 'В', icon: '⚡', getValue: (exp) => exp.voltage },
  power: { label: 'Қуат (P)', unit: 'Вт', icon: '📊', getValue: (exp) => exp.power },
  efficiency: { label: 'ПӘК (η)', unit: '%', icon: '📈', getValue: (exp) => exp.efficiency },
};

function linearRegression(points: { x: number; y: number }[]) {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: 0, rSquared: 0 };

  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumX2 += p.x * p.x;
    sumY2 += p.y * p.y;
  }
  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) return { slope: 0, intercept: 0, rSquared: 0 };

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  const yMean = sumY / n;
  let ssRes = 0, ssTot = 0;
  for (const p of points) {
    const yPred = slope * p.x + intercept;
    ssRes += (p.y - yPred) ** 2;
    ssTot += (p.y - yMean) ** 2;
  }
  const rSquared = ssTot === 0 ? 0 : 1 - ssRes / ssTot;
  return { slope, intercept, rSquared };
}

export default function AnalysisScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [loading, setLoading] = useState(true);
  const [metric, setMetric] = useState<Metric>('voltage');
  const [chartWidth, setChartWidth] = useState(Dimensions.get('window').width - 60);

  useFocusEffect(
    useCallback(() => {
      loadExperiments();
    }, [])
  );

  const loadExperiments = async () => {
    try {
      const stored = await AsyncStorage.getItem('teg_experiments');
      const data = stored ? JSON.parse(stored) : [];
      setExperiments(data);
    } catch (error) {
      Alert.alert('Қате', 'Деректерді жүктеу кезінде қате кетті');
    } finally {
      setLoading(false);
    }
  };

  const points = experiments
    .filter(exp => exp.deltaT > 0 && METRICS[metric].getValue(exp) > 0)
    .map(exp => ({ x: exp.deltaT, y: METRICS[metric].getValue(exp) }))
    .sort((a, b) => a.x - b.x);

  const { slope, intercept, rSquared } = linearRegression(points);

  const avgDeltaT = experiments.reduce((sum, e) => sum + e.deltaT, 0) / (experiments.length || 1);
  const avgMetric = experiments.reduce((sum, e) => sum + METRICS[metric].getValue(e), 0) / (experiments.length || 1);
  const maxMetric = experiments.length ? Math.max(...experiments.map(e => METRICS[metric].getValue(e))) : 0;

  const margin = { left: 50, right: 30, top: 30, bottom: 40 };
  const graphWidth = chartWidth - margin.left - margin.right;
  const graphHeight = 250;

  const xMin = points.length ? Math.min(...points.map(p => p.x)) : 0;
  const xMax = points.length ? Math.max(...points.map(p => p.x)) : 100;
  const yMin = points.length ? Math.min(0, ...points.map(p => p.y)) : 0;
  const yMax = points.length ? Math.max(...points.map(p => p.y)) : 10;

  const scaleX = (x: number) => margin.left + (x - xMin) / (xMax - xMin) * graphWidth;
  const scaleY = (y: number) => margin.top + graphHeight - (y - yMin) / (yMax - yMin) * graphHeight;

  const trendLinePoints = () => {
    if (points.length < 2) return null;
    const x1 = xMin;
    const y1 = slope * x1 + intercept;
    const x2 = xMax;
    const y2 = slope * x2 + intercept;
    if (isNaN(y1) || isNaN(y2)) return null;
    return `M ${scaleX(x1)} ${scaleY(y1)} L ${scaleX(x2)} ${scaleY(y2)}`;
  };

  const exportToPDF = async () => {
    if (experiments.length === 0) {
      Alert.alert('Ақпарат', 'Ешқандай дерек жоқ');
      return;
    }

    const htmlContent = `
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: 'Helvetica', sans-serif; padding: 20px; }
          h1 { color: #0a7ea4; text-align: center; }
          h2 { color: #333; margin-top: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: center; }
          th { background-color: #0a7ea4; color: white; }
          .stats { background: #f4f4f4; padding: 15px; border-radius: 10px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <h1>📊 ТЭГ зерттеу нәтижелері</h1>
        <p><strong>Есеп күні:</strong> ${new Date().toLocaleString()}</p>
        <p><strong>Тәжірибелер саны:</strong> ${experiments.length}</p>
        <div class="stats">
          <h2>Орташа көрсеткіштер</h2>
          <p>🌡️ Орташа ΔT: ${avgDeltaT.toFixed(1)}°C</p>
          <p>${METRICS[metric].icon} Орташа ${METRICS[metric].label}: ${avgMetric.toFixed(2)} ${METRICS[metric].unit}</p>
          <p>📈 Максималды ${METRICS[metric].label}: ${maxMetric.toFixed(2)} ${METRICS[metric].unit}</p>
          <p>📐 Сызықтық тренд: y = ${slope.toFixed(3)}·x + ${intercept.toFixed(2)} (R² = ${rSquared.toFixed(3)})</p>
        </div>
        <h2>📋 Барлық тәжірибелер</h2>
        <table>
          <thead><tr><th>Күні</th><th>Модель</th><th>ΔT (°C)</th><th>${METRICS[metric].label} (${METRICS[metric].unit})</th></tr></thead>
          <tbody>
            ${experiments.map(exp => `
              <tr>
                <td>${new Date(exp.date).toLocaleDateString()}</td>
                <td>${exp.model}</td>
                <td>${exp.deltaT.toFixed(1)}</td>
                <td>${METRICS[metric].getValue(exp).toFixed(3)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Есепті сақтау' });
      } else {
        Alert.alert('Ескерту', 'PDF сақталды: ' + uri);
      }
    } catch (error) {
      Alert.alert('Қате', 'PDF жасау кезінде қате кетті');
    }
  };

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
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>📐 Талдау және есеп</Text>

        <View style={styles.metricSwitch}>
          {(['voltage', 'power', 'efficiency'] as Metric[]).map(key => (
            <TouchableOpacity
              key={key}
              style={[
                styles.metricBtn,
                { backgroundColor: metric === key ? colors.tint : colors.card, borderColor: colors.border },
              ]}
              onPress={() => setMetric(key)}
              activeOpacity={0.7}
            >
              <Text style={{ color: metric === key ? '#fff' : colors.text }}>
                {METRICS[key].icon} {METRICS[key].label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {points.length === 0 ? (
          <View style={[styles.noDataCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ color: colors.icon, textAlign: 'center', fontSize: 16 }}>
              📭 Әзірше график салу үшін дерек жоқ.{'\n'}
              Бірінші экранда тәжірибелер жасап, сақтаңыз.
            </Text>
          </View>
        ) : (
          <View style={styles.chartContainer}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              {METRICS[metric].icon} {METRICS[metric].label} ↔ ΔT тәуелділігі
            </Text>
            <View
              style={{ width: '100%', height: 320, alignItems: 'center' }}
              onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}
            >
              <Svg width={chartWidth} height={320}>
                <Line x1={margin.left} y1={margin.top} x2={margin.left} y2={margin.top + graphHeight} stroke={colors.icon} strokeWidth="1" />
                <Line x1={margin.left} y1={margin.top + graphHeight} x2={margin.left + graphWidth} y2={margin.top + graphHeight} stroke={colors.icon} strokeWidth="1" />
                <SvgText x={chartWidth / 2} y={margin.top + graphHeight + 25} fontSize="12" fill={colors.icon} textAnchor="middle">🌡️ ΔT (°C)</SvgText>
                <SvgText x={15} y={margin.top + graphHeight / 2} fontSize="12" fill={colors.icon} textAnchor="middle" transform={`rotate(-90, 15, ${margin.top + graphHeight / 2})`}>
                  {METRICS[metric].unit}
                </SvgText>
                {points.map((p, idx) => (
                  <Circle key={idx} cx={scaleX(p.x)} cy={scaleY(p.y)} r="5" fill={colors.tint} />
                ))}
                {trendLinePoints() && (
                  <Path d={trendLinePoints()!} stroke={colors.success} strokeWidth="2.5" strokeDasharray="6,4" fill="none" />
                )}
              </Svg>
            </View>
            <Text style={[styles.trendText, { color: colors.icon }]}>
              📐 Тренд: y = {slope.toFixed(3)}·x + {intercept.toFixed(2)} &nbsp; R² = {rSquared.toFixed(3)}
            </Text>
          </View>
        )}

        {experiments.length > 0 && (
          <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.statsTitle, { color: colors.text }]}>📊 Статистика</Text>
            <View style={styles.statRow}>
              <Text style={{ color: colors.text }}>🧪 Тәжірибелер саны:</Text>
              <Text style={{ color: colors.tint, fontWeight: 'bold' }}>{experiments.length}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={{ color: colors.text }}>🌡️ Орташа ΔT:</Text>
              <Text style={{ color: colors.tint, fontWeight: 'bold' }}>{avgDeltaT.toFixed(1)} °C</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={{ color: colors.text }}>{METRICS[metric].icon} Орташа {METRICS[metric].label}:</Text>
              <Text style={{ color: colors.tint, fontWeight: 'bold' }}>{avgMetric.toFixed(2)} {METRICS[metric].unit}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={{ color: colors.text }}>📈 Максималды {METRICS[metric].label}:</Text>
              <Text style={{ color: colors.tint, fontWeight: 'bold' }}>{maxMetric.toFixed(2)} {METRICS[metric].unit}</Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.pdfButton, { backgroundColor: colors.tint }]}
          onPress={exportToPDF}
          activeOpacity={0.8}
        >
          <Text style={styles.pdfButtonText}>📄 PDF есеп құру және бөлісу</Text>
        </TouchableOpacity>

        <View style={styles.footerNote}>
          <Text style={{ color: colors.icon, fontSize: 12, textAlign: 'center' }}>
            График тек сақталған тәжірибелер бойынша құрылады. Жаңа тәжірибелер қосқаннан кейін бетті жаңартыңыз.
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
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  metricSwitch: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 10,
  },
  metricBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 40,
    borderWidth: 1,
  },
  chartContainer: {
    marginBottom: 24,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  noDataCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 40,
    marginBottom: 24,
    alignItems: 'center',
  },
  trendText: {
    fontSize: 12,
    marginTop: 8,
  },
  statsCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    marginBottom: 24,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4 },
      android: { elevation: 2 },
    }),
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 14,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  pdfButton: {
    borderRadius: 40,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
      android: { elevation: 4 },
    }),
  },
  pdfButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  footerNote: {
    marginTop: 10,
    padding: 12,
  },
});