import React, { useState } from 'react';
import {
  SafeAreaView, ScrollView, View, Text, TouchableOpacity,
  StyleSheet, TextInput, StatusBar,
} from 'react-native';
import { generateGame } from './engine/gameGenerator';

const PHASE = {
  SETUP: 'setup',
  DEAL: 'deal',
  PLAY: 'play',
  VOTE: 'vote',
  REVEAL: 'reveal',
};

export default function App() {
  const [phase, setPhase] = useState(PHASE.SETUP);
  const [playerCount, setPlayerCount] = useState('5');
  const [game, setGame] = useState(null);
  const [dealIdx, setDealIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [accused, setAccused] = useState(null);
  const [viewingId, setViewingId] = useState(null);

  const start = () => {
    const n = Math.max(4, Math.min(12, parseInt(playerCount, 10) || 5));
    setGame(generateGame(n));
    setDealIdx(0);
    setRevealed(false);
    setPhase(PHASE.DEAL);
  };

  // ---------- SETUP ----------
  if (phase === PHASE.SETUP) {
    return (
      <SafeAreaView style={styles.root}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>🕵️ Дело об угоне UAZ PATRIOT</Text>
          <Text style={styles.subtitle}>
            Следственный квест: следователи против угонщиков
          </Text>
          <Text style={styles.label}>Сколько игроков (4–12)?</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={playerCount}
            onChangeText={setPlayerCount}
          />
          <TouchableOpacity style={styles.button} onPress={start}>
            <Text style={styles.buttonText}>Сгенерировать дело</Text>
          </TouchableOpacity>
          <Text style={styles.hint}>
            Приложение само распределит роли, выберет свидетелей из пула 20 человек
            и придумает, кто из них угонщик.
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- DEAL ----------
  if (phase === PHASE.DEAL) {
    const p = game.players[dealIdx];

    if (!revealed) {
      return (
        <SafeAreaView style={styles.root}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.title}>Передайте телефон</Text>
            <Text style={styles.subtitle}>Игроку №{p.playerId}</Text>
            <TouchableOpacity style={styles.button} onPress={() => setRevealed(true)}>
              <Text style={styles.buttonText}>👁 Показать мою карту</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView style={styles.root}>
        <ScrollView contentContainerStyle={styles.content}>
          <PlayerCard player={p} />
          <TouchableOpacity
            style={[styles.button, { marginTop: 24 }]}
            onPress={() => {
              setRevealed(false);
              if (dealIdx + 1 >= game.players.length) setPhase(PHASE.PLAY);
              else setDealIdx(dealIdx + 1);
            }}
          >
            <Text style={styles.buttonText}>
              {dealIdx + 1 >= game.players.length
                ? 'Все увидели карты → Начать игру'
                : 'Скрыть и передать дальше →'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- PLAY ----------
  if (phase === PHASE.PLAY) {
    return (
      <SafeAreaView style={styles.root}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Игра началась</Text>
          <Text style={styles.subtitle}>Фабула дела</Text>
          <View style={styles.block}>
            <Text style={styles.blockText}>{game.players[0]?.role === 'investigator' ? '' : ''}</Text>
            <Text style={styles.blockText}>
              {game.players.find(p => p.role === 'investigator')?.brief?.фабула}
            </Text>
          </View>
          <Text style={styles.hint}>
            Следователи допрашивают свидетелей. Свидетели отвечают по своим картам.
            Преступники придерживаются общей легенды.
          </Text>
          <Text style={styles.label}>Показать карту игроку (только ему!):</Text>
          <View style={styles.row}>
            {game.players.map(p => (
              <TouchableOpacity
                key={p.playerId}
                style={styles.smallButton}
                onPress={() => setViewingId(p.playerId)}
              >
                <Text style={styles.smallButtonText}>№{p.playerId}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {viewingId && (
            <>
              <PlayerCard player={game.players.find(p => p.playerId === viewingId)} />
              <TouchableOpacity
                style={[styles.button, { marginTop: 12 }]}
                onPress={() => setViewingId(null)}
              >
                <Text style={styles.buttonText}>Скрыть</Text>
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity
            style={[styles.button, { marginTop: 24 }]}
            onPress={() => setPhase(PHASE.VOTE)}
          >
            <Text style={styles.buttonText}>Все допрошены → Голосование</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- VOTE ----------
  if (phase === PHASE.VOTE) {
    const suspects = game.players.filter(p => p.role !== 'investigator');
    return (
      <SafeAreaView style={styles.root}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Голосование</Text>
          <Text style={styles.subtitle}>Кого подозревают в угоне?</Text>
          {suspects.map(p => (
            <TouchableOpacity
              key={p.playerId}
              style={[styles.voteRow, accused === p.playerId && { borderColor: '#f472b6' }]}
              onPress={() => setAccused(p.playerId)}
            >
              <Text style={styles.voteText}>
                №{p.playerId} — {p.fio || p.roleInLife}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.button, { marginTop: 20 }]}
            disabled={!accused}
            onPress={() => setPhase(PHASE.REVEAL)}
          >
            <Text style={styles.buttonText}>Подтвердить обвинение</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- REVEAL ----------
  const accusedPlayer = game.players.find(p => p.playerId === accused);
  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Развязка</Text>
        <Text style={styles.subtitle}>
          Обвинён игрок №{accused}
        </Text>
        <Text style={styles.verdict}>
          {accusedPlayer?.role === 'culprit' ? '🎯 Верно! Это угонщик.' : '❌ Ошибка. Угонщик ушёл.'}
        </Text>
        <Text style={styles.label}>Все роли:</Text>
        {game.players.map(p => (
          <View key={p.playerId} style={styles.revealRow}>
            <Text style={styles.revealText}>
              №{p.playerId} — {p.fio || p.roleInLife} —{' '}
              {p.role === 'investigator' ? 'Следователь'
                : p.role === 'culprit' ? '🚨 УГОНЩИК' : 'Свидетель'}
            </Text>
          </View>
        ))}
        <TouchableOpacity style={[styles.button, { marginTop: 20 }]} onPress={() => setPhase(PHASE.SETUP)}>
          <Text style={styles.buttonText}>Новая партия</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function PlayerCard({ player }) {
  if (player.role === 'investigator') {
    return (
      <View style={styles.card}>
        <Text style={styles.roleTag}>СЛЕДОВАТЕЛЬ</Text>
        <Text style={styles.cardName}>{player.fio}</Text>
        <Text style={styles.sectionTitle}>Установленные факты</Text>
        <Text style={styles.cardText}>{player.knownFacts.note}</Text>
        <Text style={styles.sectionTitle}>Методика</Text>
        {player.hints.map((h, i) => (
          <Text key={i} style={styles.cardText}>• {h}</Text>
        ))}
      </View>
    );
  }

  if (player.role === 'culprit') {
    return (
      <View style={[styles.card, { borderColor: '#f472b6' }]}>
        <Text style={[styles.roleTag, { color: '#f472b6' }]}>🚨 УГОНЩИК</Text>
        <Text style={styles.cardName}>{player.fio}</Text>
        <Text style={styles.cardMeta}>
          {player.roleInLife} • {player.age} лет • {player.psychotype}
        </Text>

        <Text style={styles.sectionTitle}>Твоя легенда (говори всем)</Text>
        <Text style={styles.cardText}>{player.cover.sharedLie}</Text>
        <Text style={styles.cardText}>Ты: {player.cover.whatIDid}</Text>
        <Text style={styles.cardText}>Личная деталь: {player.cover.personalDetail}</Text>

        <Text style={styles.sectionTitle}>Правда (знаешь только ты)</Text>
        <Text style={styles.cardText}>Роль в угоне: {player.truth.roleInCrime}</Text>
        <Text style={styles.cardText}>{player.truth.whatReallyHappened}</Text>
        <Text style={styles.cardText}>Вместе с тобой: {player.truth.whoElse.join(', ')}</Text>

        <Text style={styles.sectionTitle}>Слабые места</Text>
        {player.weakPoints.map((w, i) => (
          <Text key={i} style={styles.cardText}>⚠ {w}</Text>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.roleTag}>СВИДЕТЕЛЬ</Text>
      <Text style={styles.cardName}>{player.fio}</Text>
      <Text style={styles.cardMeta}>
        {player.gender === 'м' ? 'муж.' : 'жен.'} • {player.age} лет • {player.education}
      </Text>
      <Text style={styles.cardMeta}>
        Психотип: {player.psychotype}. {player.traits.join(', ')}.
      </Text>
      <Text style={styles.cardMeta}>{player.roleInLife}</Text>

      <Text style={styles.sectionTitle}>Где ты был(а)</Text>
      <Text style={styles.cardText}>{player.testimony.whereIWas}</Text>

      <Text style={styles.sectionTitle}>Что ты видел(а)</Text>
      {player.testimony.whatISaw.length
        ? player.testimony.whatISaw.map((o, i) => <Text key={i} style={styles.cardText}>• {o}</Text>)
        : <Text style={styles.cardText}>Ничего существенного не видел(а).</Text>}

      {player.testimony.whatIHeard.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Что слышал(а)</Text>
          {player.testimony.whatIHeard.map((h, i) => (
            <Text key={i} style={styles.cardText}>• {h}</Text>
          ))}
        </>
      )}

      <Text style={styles.sectionTitle}>Твоя версия</Text>
      <Text style={styles.cardText}>{player.testimony.myTheory}</Text>

      <Text style={styles.sectionTitle}>Личная тайна (не по делу)</Text>
      <Text style={styles.cardText}>{player.testimony.mySecret}</Text>

      <Text style={styles.sectionTitle}>Уверенность в показаниях</Text>
      <Text style={styles.cardText}>{player.testimony.certainty}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0f0f1a' },
  content: { padding: 20, alignItems: 'center' },
  title: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 10, textAlign: 'center' },
  subtitle: { color: '#9aa', fontSize: 14, marginTop: 6, marginBottom: 20, textAlign: 'center' },
  label: { color: '#ccc', fontSize: 14, marginTop: 14, alignSelf: 'flex-start' },
  input: { width: 100, backgroundColor: '#1c1c2e', color: '#fff', borderRadius: 10, padding: 12, fontSize: 18, textAlign: 'center', marginTop: 8 },
  button: { backgroundColor: '#7c3aed', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 30, marginTop: 16, alignSelf: 'stretch', alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  hint: { color: '#7a7a98', fontSize: 12, marginTop: 16, lineHeight: 18, textAlign: 'center' },
  block: { backgroundColor: '#1c1c2e', borderRadius: 14, padding: 16, marginBottom: 10, alignSelf: 'stretch' },
  blockText: { color: '#eee', fontSize: 13, lineHeight: 20 },
  card: { backgroundColor: '#1c1c2e', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#2e2e4a', alignSelf: 'stretch', marginTop: 12 },
  roleTag: { color: '#a78bfa', fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 6 },
  cardName: { color: '#fff', fontSize: 18, fontWeight: '800' },
  cardMeta: { color: '#a8a8c0', fontSize: 12, marginTop: 4 },
  sectionTitle: { color: '#a78bfa', fontSize: 12, fontWeight: '700', marginTop: 14, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardText: { color: '#e8e8f0', fontSize: 13, lineHeight: 19, marginBottom: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, alignSelf: 'stretch', justifyContent: 'center' },
  smallButton: { backgroundColor: '#1c1c2e', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#2e2e4a' },
  smallButtonText: { color: '#fff', fontWeight: '700' },
  voteRow: { backgroundColor: '#1c1c2e', padding: 14, borderRadius: 12, marginTop: 8, borderWidth: 2, borderColor: '#2e2e4a', alignSelf: 'stretch' },
  voteText: { color: '#fff', fontSize: 14 },
  verdict: { color: '#f472b6', fontSize: 18, fontWeight: '800', marginVertical: 12, textAlign: 'center' },
  revealRow: { alignSelf: 'stretch', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#2e2e4a' },
  revealText: { color: '#eee', fontSize: 13 },
});

