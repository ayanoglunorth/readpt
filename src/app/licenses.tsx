import { Text, View } from 'react-native';
import { C, T } from '../theme';
import { Screen, styles } from '../ui';

const SECTIONS = [
  {
    title: 'Privacy',
    items: [
      ['Book content', 'Images and text of scanned pages are processed on the device and are not sent to translation services. Page images are deleted once their text has been extracted.'],
      ['Word translation', 'To display the meaning of a word, only that word may be transmitted to third-party translation services.'],
      ['Voice following', 'Speech recognition is performed on the device. Audio is not transmitted to any server.'],
      ['Backup', 'Saved words and the sentences in which they appear may be backed up, depending on the backup settings of your device.'],
      ['Usage data', 'Google ML Kit is used for page scanning and on-device translation. ML Kit sends Google usage data, such as device information and performance metrics. It does not send images or text.'],
    ],
  },
  {
    title: 'Open-source data',
    items: [
      ['Word frequency', 'FrequencyWords by hermitdave, based on the OpenSubtitles 2018 corpus. Licensed under CC BY-SA 4.0. The word ranking in this application is adapted from this data and is shared under the same license.'],
      ['CEFR level list', 'CEFR-J Vocabulary Profile 1.5, Tono Laboratory, Tokyo University of Foreign Studies (TUFS). Used with attribution.'],
      ['C1 and C2 word list', 'Octanove Vocabulary Profile. Licensed under CC BY-SA 4.0.'],
      ['English word list', 'ENABLE Word List. Public domain.'],
    ],
  },
  {
    title: 'Gizlilik (Türkçe)',
    items: [
      ['Kitap içeriği', 'Taranan sayfaların görüntüsü ve metni cihazda işlenir; çeviri hizmetlerine gönderilmez. Sayfa görüntüleri, metin çıkarıldıktan sonra silinir.'],
      ['Kelime çevirisi', 'Bir kelimenin anlamını göstermek için yalnızca o kelime, üçüncü taraf çeviri hizmetlerine iletilebilir.'],
      ['Sesli takip', 'Konuşma tanıma cihaz üzerinde yapılır; ses verisi hiçbir sunucuya gönderilmez.'],
      ['Yedekleme', 'Kaydedilen kelimeler ve geçtikleri cümleler, cihazınızın yedekleme ayarlarına bağlı olarak yedeklenebilir.'],
      ['Kullanım verileri', 'Sayfa tarama ve cihaz üzerinde çeviri için Google ML Kit kullanılır. ML Kit, cihaz bilgisi ve performans ölçümleri gibi kullanım verilerini Google’a gönderir; görüntü veya metin göndermez.'],
    ],
  },
];

export default function Licenses() {
  return (
    <Screen title="Privacy and licenses" scroll>
      {SECTIONS.map(s => (
        <View key={s.title} style={{ gap: 16 }}>
          <Text style={{ ...T.heading }}>{s.title}</Text>
          {s.items.map(([t, b]) => (
            <View key={t} style={{ gap: 6, paddingTop: 16, borderTopWidth: 1, borderTopColor: C.line }}>
              <Text style={{ ...T.heading, fontSize: 20 }}>{t}</Text>
              <Text style={styles.muted}>{b}</Text>
            </View>
          ))}
        </View>
      ))}
    </Screen>
  );
}
