import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Section = {
  id: string;
  title: string;
  icon: string;
  content: React.ReactNode;
};

export default function TheoryScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['what', 'how']));

  const toggleSection = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const newSet = new Set(expandedSections);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setExpandedSections(newSet);
  };

  const sections: Section[] = [
    {
      id: 'what',
      icon: '🔬',
      title: 'Пельтье элементі дегеніміз не?',
      content: (
        <View>
          <Text style={[styles.contentText, { color: colors.text }]}>
            Пельтье элементі – екі түрлі жартылай өткізгіш материалдардан (p-тип және n-тип) тұратын 
            термоэлектрлік түрлендіргіш. Ол арқылы ток өткенде бір жағы қызып, екінші жағы суиды 
            (Пельтье эффектісі). Кері процесс – Зеебек эффектісі: элементтің бір жағын қыздырып, 
            екіншісін салқындатқанда электр тогы пайда болады.
          </Text>
        </View>
      ),
    },
    {
      id: 'how',
      icon: '⚡',
      title: 'Термоэлектрлік генератор (ТЭГ) қалай жұмыс істейді?',
      content: (
        <View>
          <Text style={[styles.contentText, { color: colors.text }]}>
            ТЭГ – Пельтье элементінің Зеебек эффектісіне негізделген құрылғы. Ыстық жақ пен суық жақ 
            арасындағы температуралар айырмасы (ΔT) электр қозғаушы күшін тудырады:
          </Text>
          <View style={[styles.formulaBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.formula, { color: colors.tint }]}>U = α · ΔT</Text>
            <Text style={[styles.formulaDesc, { color: colors.icon }]}>
              α – Зеебек коэффициенті (В/К), материалға тәуелді.
            </Text>
          </View>
          <Text style={[styles.contentText, { color: colors.text }]}>
            Мысалы, TEC1-12706 үшін α ≈ 0.05 В/К. ΔT = 60°C болғанда, U ≈ 3 В.
          </Text>
        </View>
      ),
    },
    {
      id: 'efficiency',
      icon: '📈',
      title: 'ПӘК (η) және оны арттыру жолдары',
      content: (
        <View>
          <Text style={[styles.contentText, { color: colors.text }]}>
            Термоэлектрлік генератордың пайдалы әсер коэффициенті (ПӘК) әдетте 2–8% аралығында болады. 
            Ол келесі формуламен анықталады:
          </Text>
          <View style={[styles.formulaBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.formula, { color: colors.tint }]}>η = P_электр / P_жылу × 100%</Text>
          </View>
          <Text style={[styles.contentText, { color: colors.text }]}>
            ПӘК-ті арттыру үшін:
          </Text>
          <View style={styles.bulletList}>
            <Text style={[styles.bulletItem, { color: colors.text }]}>• ΔT-ны мүмкіндігінше үлкейту (жақсы салқындату)</Text>
            <Text style={[styles.bulletItem, { color: colors.text }]}>• Радиатор және желдеткіш қолдану</Text>
            <Text style={[styles.bulletItem, { color: colors.text }]}>• Жүктеме кедергісін ішкі кедергіге теңестіру (макс. қуат)</Text>
            <Text style={[styles.bulletItem, { color: colors.text }]}>• Бірнеше Пельтье элементтерін тізбектей немесе параллель қосу</Text>
          </View>
        </View>
      ),
    },
    {
      id: 'types',
      icon: '🔄',
      title: 'Пельтье элементтерінің түрлері',
      content: (
        <View>
          <Text style={[styles.contentText, { color: colors.text }]}>
            Нарықта кең тараған модельдер:
          </Text>
          <View style={[styles.table, { borderColor: colors.border }]}>
            <View style={[styles.tableRow, { backgroundColor: colors.tint + '20' }]}>
              <Text style={[styles.tableCell, { color: colors.text, fontWeight: 'bold' }]}>Модель</Text>
              <Text style={[styles.tableCell, { color: colors.text, fontWeight: 'bold' }]}>α (В/К)</Text>
              <Text style={[styles.tableCell, { color: colors.text, fontWeight: 'bold' }]}>R_int (Ом)</Text>
              <Text style={[styles.tableCell, { color: colors.text, fontWeight: 'bold' }]}>ΔT_max</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, { color: colors.text }]}>TEC1-12706</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>0.050</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>2.0</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>68°C</Text>
            </View>
            <View style={[styles.tableRow, { backgroundColor: colors.card }]}>
              <Text style={[styles.tableCell, { color: colors.text }]}>TEC1-12710</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>0.052</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>1.8</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>70°C</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, { color: colors.text }]}>TEC1-12715</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>0.055</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>1.5</Text>
              <Text style={[styles.tableCell, { color: colors.text }]}>72°C</Text>
            </View>
          </View>
        </View>
      ),
    },
    {
      id: 'practice',
      icon: '🛠️',
      title: 'Практикалық кеңестер',
      content: (
        <View>
          <Text style={[styles.contentText, { color: colors.text }]}>
            • Ыстық жаққа жылуды жақсы өткізетін паста немесе термиялық прокладка қолданыңыз.{'\n'}
            • Суық жақты сумен немесе радиатор+желдеткішпен салқындатыңыз – бұл ΔT-ны едәуір арттырады.{'\n'}
            • Өлшеу кезінде вольтметр мен амперметрді дұрыс қосыңыз.{'\n'}
            • Қысқа тұйықталудан сақтаныңыз – элемент қызып кетуі мүмкін.{'\n'}
            • Шағын құрылғыларды (смартфон, светодиод) қуаттау үшін кернеуді тұрақтандырғыш (DC-DC) қолданған тиімді.
          </Text>
        </View>
      ),
    },
    {
      id: 'sources',
      icon: '📚',
      title: 'Қосымша ақпарат көздері',
      content: (
        <View>
          <Text style={[styles.contentText, { color: colors.text }]}>
            • https://en.wikipedia.org/wiki/Thermoelectric_generator{'\n'}
            • https://www.tegpower.com/{'\n'}
            • Қазақстан Республикасының Ғылым және жоғары білім министрлігінің физикалық зерттеу материалдары{'\n'}
            • «Термоэлектрические генераторы» – О.И. Работкин, ФИЗМАТЛИТ
          </Text>
        </View>
      ),
    },
  ];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>📖 Термоэлектрлік генератор теориясы</Text>
        <Text style={[styles.subtitle, { color: colors.icon }]}>
          Пельтье элементтері, Зеебек эффектісі, ПӘК және практика
        </Text>

        {sections.map((section) => (
          <View key={section.id} style={[styles.section, { borderColor: colors.border }]}>
            <TouchableOpacity
              style={[styles.sectionHeader, { backgroundColor: colors.card }]}
              onPress={() => toggleSection(section.id)}
              activeOpacity={0.7}
            >
              <View style={styles.sectionHeaderLeft}>
                <Text style={styles.sectionIcon}>{section.icon}</Text>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{section.title}</Text>
              </View>
              <Text style={[styles.sectionChevron, { color: colors.tint }]}>
                {expandedSections.has(section.id) ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>
            {expandedSections.has(section.id) && (
              <View style={[styles.sectionContent, { backgroundColor: colors.background }]}>
                {section.content}
              </View>
            )}
          </View>
        ))}

        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Text style={[styles.footerText, { color: colors.icon }]}>
            Бұл қосымша ғылыми-зерттеу жұмыстарына арналған. Барлық формулалар жеңілдетілген модельге негізделген.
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
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 30,
    textAlign: 'center',
  },
  section: {
    marginBottom: 16,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
      android: { elevation: 1 },
    }),
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sectionIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    flex: 1,
  },
  sectionChevron: {
    fontSize: 14,
    marginLeft: 12,
  },
  sectionContent: {
    padding: 16,
    paddingTop: 0,
  },
  contentText: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  formulaBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginVertical: 12,
    alignItems: 'center',
  },
  formula: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  },
  formulaDesc: {
    fontSize: 12,
    marginTop: 6,
  },
  bulletList: {
    marginTop: 4,
    marginBottom: 8,
  },
  bulletItem: {
    fontSize: 15,
    lineHeight: 24,
    marginLeft: 8,
  },
  table: {
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
    marginVertical: 12,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  tableCell: {
    flex: 1,
    fontSize: 13,
    textAlign: 'center',
  },
  footer: {
    marginTop: 30,
    paddingTop: 20,
    borderTopWidth: 1,
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
  },
});