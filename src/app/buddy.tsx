import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { DS } from '../../engine';
import { loadPages } from '../bookFiles';
import { CFG } from '../config';
import { hasLlm } from '../llm';
import { DEFAULT_PREFS, getPrefs, setPrefs, type Prefs } from '../store';
import { useBuddy, type Phase } from '../useBuddy';
import { Sticker } from '../paper';
import { C, F, R, T } from '../theme';
import { Btn, Chip, Heading, Screen, styles } from '../ui';

const LABEL: Record<Phase, string> = { off: 'Hazır', reading: 'Seni dinliyorum', asking: 'Sorunu bekliyorum…', thinking: 'Düşünüyorum…', speaking: 'Konuşuyorum…' };
const TONES = [['friend', 'Samimi'], ['honest', 'Dürüst'], ['coach', 'Koç']] as const;

export default function Buddy() {
  const { id, page, para } = useLocalSearchParams<{ id?: string; page?: string; para?: string }>();
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [pages, setPages] = useState<string[][] | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [keyNote, setKeyNote] = useState('');
  useEffect(() => { getPrefs().then(setPrefsState); }, []);
  useEffect(() => { if (id) loadPages(id).then(setPages); }, [id]);
  const b = useBuddy({ prefs, pages, page: Number(page) || 1, para: Number(para) || 0 });
  const on = b.phase !== 'off';
  const change = async (p: Partial<Prefs>) => { setPrefsState(x => ({ ...x, ...p })); await setPrefs(p); };
  const phrase = prefs.buddyKey || DEFAULT_PREFS.buddyKey!;
  const saveKey = async () => {
    const v = (key ?? '').trim();
    setKey(null);
    if (!v || v === phrase) return;
    if (DS.soundKey(v).length < 4) return setKeyNote('Çağrı cümlesi çok kısa; en az iki hece ve birkaç ünsüz olsun.');
    setKeyNote('');
    await change({ buddyKey: v });
  };

  return (
    <Screen title="Okuma arkadaşı" scroll>
      <Sticker fill={C.butter} stroke={C.ink} shadow={C.ink} off={5} r={R.card} seed={9} style={{ marginRight: 5, marginBottom: 5 }} contentStyle={{ padding: 18, gap: 6 }}>
        <Text style={{ fontFamily: F.hand, fontSize: 30, lineHeight: 32, color: C.ink }}>{LABEL[b.phase]}{' '}</Text>
        <Text style={{ ...T.caption, color: C.ink }}>
          {b.phase === 'off' ? 'Dinlemeyi başlat ve kitabını sesli oku. Takıldığında arkadaşını çağır.' : b.phase === 'reading' ? `“${phrase}” de, “tık” sesini bekle, sonra sorunu sor.` : b.phase === 'asking' ? 'Sorunu sor.' : ' '}
        </Text>
      </Sticker>

      <Btn label={on ? 'Dinlemeyi durdur' : 'Dinlemeye başla'} kind={on ? 'soft' : 'primary'} arrow={!on} onPress={on ? b.stop : b.start} />
      {on && <Btn label="Soru sor" kind="soft" icon="mic" disabled={b.phase !== 'reading'} onPress={b.askNow} />}

      {!hasLlm() && <Text style={{ ...styles.muted, color: C.danger }}>Gemini anahtarı yok. .env dosyasına EXPO_PUBLIC_GEMINI_KEY ekleyip uygulamayı yeniden derle.</Text>}
      {!CFG.azureKey && !CFG.googleKey && <Text style={styles.muted}>Bulut sesi anahtarı yok: cevaplar telefonun kendi sesiyle okunur.</Text>}
      {!!b.note && <Text style={{ ...styles.muted, color: C.danger }}>{b.note}</Text>}
      {!!b.heard && on && <Text style={styles.muted}>Duyduğum: {b.heard}</Text>}
      {!!b.question && (
        <View style={{ gap: 4 }}>
          <Text style={{ ...T.caption, color: C.muted }}>Sen</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 26, color: C.ink }}>{b.question}</Text>
        </View>
      )}
      {!!b.reply && (
        <Sticker fill={C.card} stroke={C.ink} shadow={C.ink} off={5} r={R.card} seed={21} style={{ marginRight: 5, marginBottom: 5 }} contentStyle={{ padding: 16, gap: 4 }}>
          <Text style={{ ...T.caption, color: C.muted }}>Arkadaşın</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 26, color: C.ink }}>{b.reply}</Text>
        </Sticker>
      )}

      <Heading>Ayarlar</Heading>
      <View style={{ gap: 10 }}>
        <Text style={styles.muted}>Üslup</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {TONES.map(([v, label]) => <Chip key={v} label={label} on={(prefs.buddyTone ?? 'friend') === v} onPress={() => change({ buddyTone: v })} />)}
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Text style={styles.muted}>Sorularını hangi dilde soracaksın?</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Türkçe" on={(prefs.buddyAsk ?? 'tr') === 'tr'} onPress={() => change({ buddyAsk: 'tr' })} />
          <Chip label="İngilizce" on={prefs.buddyAsk === 'en'} onPress={() => change({ buddyAsk: 'en' })} />
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Text style={styles.muted}>Çağrı cümlesi (İngilizce okurken sık geçen kelimelerden uzak dur)</Text>
        <TextInput accessibilityLabel="Çağrı cümlesi" editable={!on} value={key ?? phrase} onChangeText={setKey} onEndEditing={saveKey} autoCapitalize="none" autoCorrect={false}
          style={{ fontFamily: F.uiMed, fontSize: 16, color: C.ink, backgroundColor: C.paper2, borderRadius: 14, paddingHorizontal: 16, minHeight: 48, opacity: on ? 0.5 : 1 }} />
        {!!keyNote && <Text style={{ ...styles.muted, color: C.danger }}>{keyNote}</Text>}
      </View>
    </Screen>
  );
}
