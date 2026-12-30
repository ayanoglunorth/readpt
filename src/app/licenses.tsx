import { Text, View } from 'react-native';
import { C, T } from '../theme';
import { Screen, styles } from '../ui';

const ITEMS = [
  ['Kelime sıklığı', 'hermitdave/FrequencyWords (OpenSubtitles 2018 verisinden). Lisans: CC BY-SA 4.0. Bu uygulamadaki kelime sırası ondan türetilmiştir ve aynı lisansla paylaşılır.'],
  ['CEFR seviye listesi', 'CEFR-J Vocabulary Profile 1.5 (Tono Laboratuvarı, TUFS). Atıfla serbest kullanım.'],
  ['C1/C2 listesi', 'Octanove Vocabulary Profile. Lisans: CC BY-SA 4.0.'],
  ['Geçerli kelime listesi', 'ENABLE word list. Kamu malı.'],
  ['Kelime anlamı', 'Önce yalnızca tek kelime Cloudflare Workers AI ile çevrilir. O ulaşılamazsa telefonun kendi çeviri motoru (Apple Translation / Google ML Kit), o da çeviremezse Microsoft Translator kullanılır. Kitap metni cihazdan çıkmaz.'],
  ['Sayfa tarama', 'Google ML Kit sayfaları telefonda işler; görüntü ve metin Google’a gönderilmez. ML Kit, cihaz bilgisi ve performans gibi kullanım ölçümlerini Google’a gönderir.'],
];

export default function Licenses() {
  return (
    <Screen title="Lisanslar" scroll>
      {ITEMS.map(([t, b]) => (
        <View key={t} style={{ gap: 6, paddingTop: 16, borderTopWidth: 1, borderTopColor: C.line }}>
          <Text style={{ ...T.heading, fontSize: 20 }}>{t}</Text>
          <Text style={styles.muted}>{b}</Text>
        </View>
      ))}
    </Screen>
  );
}
