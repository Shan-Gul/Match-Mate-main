import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import EnterPlayersStyle from '../styles/EnterPlayersStyle';
import AntDesign from 'react-native-vector-icons/AntDesign';
import CustomPopup from '../Modal/CustomPopup';
import PointsTable from './PointsTable';

const FixturesScreen = ({ route }) => {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { noOfTeam, teamNames, selectedTournamentType } = route.params || {};
  const teamCount = parseInt(noOfTeam, 10);
  const [fixtures, setFixtures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [winner, setWinner] = useState(null);
  const [standings, setStandings] = useState([]);

  useEffect(() => {
    setLoading(true);
    // Normalize tournament type
    const rawType = selectedTournamentType || 'unknown';
    const normalizedType = rawType
      .toLowerCase()
      .replace(/[- ]/g, '')
      .replace(/singleelimination|elimination|knockedout|knockout/, 'knockout')
      .replace(/roundrobin|league/, 'league');

    let tournamentType = normalizedType;
    if (!['league', 'knockout'].includes(normalizedType)) {
      Alert.alert(
        'Warning',
        `Invalid tournament type: "${rawType}" (Normalized: "${normalizedType}"). Defaulting to Knockout.`,
      );
      tournamentType = 'knockout';
    }

    // Validate team data
    if (!teamNames || !Array.isArray(teamNames) || teamNames.length !== teamCount || isNaN(teamCount)) {
      Alert.alert('Error', 'Invalid team data or team count');
      navigation.goBack();
      return;
    }

    const generateLeagueFixtures = (teams) => {
      const n = teams.length;
      const matches = [];
      const rounds = n % 2 === 0 ? n - 1 : n;
      const teamsWithBye = n % 2 === 0 ? teams : [...teams, 'Bye'];
      const numTeams = teamsWithBye.length;

      const newStandings = teams.map((team) => ({
        team,
        points: 0,
        matchesPlayed: 0,
        won: 0,
        lost: 0,
        drawn: 0,
      }));
      setStandings(newStandings);
      console.log('Set standings in generateLeagueFixtures:', newStandings);

      for (let round = 0; round < rounds; round++) {
        const roundMatches = [];
        for (let i = 0; i < numTeams / 2; i++) {
          const team1 = teamsWithBye[i];
          const team2 = teamsWithBye[numTeams - 1 - i];
          if (team1 !== 'Bye' && team2 !== 'Bye') {
            roundMatches.push({
              round: round + 1,
              matchNumber: roundMatches.length + 1,
              team1,
              team2,
              result: null,
            });
          }
        }
        teamsWithBye.splice(1, 0, teamsWithBye.pop());
        if (roundMatches.length > 0) {
          matches.push({ round: round + 1, matches: roundMatches });
        }
      }
      return matches;
    };

    const generateKnockoutFixtures = (teams) => {
      const matches = [];
      const teamsWithBye = teamCount % 2 === 0 ? teams : [...teams, 'Bye'];

      for (let i = 0; i < teamsWithBye.length; i += 2) {
        if (i + 1 < teamsWithBye.length) {
          matches.push({
            round: 1,
            matchNumber: matches.length + 1,
            team1: teamsWithBye[i],
            team2: teamsWithBye[i + 1],
            winner: teamsWithBye[i + 1] === 'Bye' ? teamsWithBye[i] : null,
          });
        }
      }
      return [{ round: 1, matches }];
    };

    const generateFixtures = () => {
      if (tournamentType === 'league') {
        setFixtures(generateLeagueFixtures(teamNames));
      } else {
        setFixtures(generateKnockoutFixtures(teamNames));
      }
    };

    generateFixtures();
    setLoading(false);
  }, [noOfTeam, teamNames, selectedTournamentType, navigation, teamCount]);

  const handleLeagueResult = (roundIndex, matchIndex, result) => {
    setLoading(true);
    const newFixtures = [...fixtures];
    const match = newFixtures[roundIndex].matches[matchIndex];
    match.result = result;

    const newStandings = [...standings];
    const team1 = newStandings.find((s) => s.team === match.team1);
    const team2 = newStandings.find((s) => s.team === match.team2);

    if (result === 'team1') {
      team1.points += 3;
      team1.won += 1;
      team2.lost += 1;
      team1.matchesPlayed += 1;
      team2.matchesPlayed += 1;
    } else if (result === 'team2') {
      team2.points += 3;
      team2.won += 1;
      team1.lost += 1;
      team1.matchesPlayed += 1;
      team2.matchesPlayed += 1;
    } else if (result === 'draw') {
      team1.points += 1;
      team2.points += 1;
      team1.drawn += 1;
      team2.drawn += 1;
      team1.matchesPlayed += 1;
      team2.matchesPlayed += 1;
    }

    newStandings.sort((a, b) => b.points - a.points || a.lost - b.lost);
    setStandings(newStandings);
    console.log('Updated standings in handleLeagueResult:', newStandings);
    setFixtures(newFixtures);

    const allMatchesCompleted = fixtures.every((round) =>
      round.matches.every((m) => m.result !== null),
    );
    if (allMatchesCompleted) {
      const champion = newStandings[0]?.team || 'No champion';
      setWinner(champion);
    }

    setLoading(false);
  };

  const handleKnockoutWinner = (roundIndex, matchIndex, selectedTeam) => {
    setLoading(true);
    const newFixtures = [...fixtures];
    newFixtures[roundIndex].matches[matchIndex].winner = selectedTeam;

    const currentRound = newFixtures[roundIndex];
    const allWinnersSelected = currentRound.matches.every((m) => m.winner !== null);

    if (allWinnersSelected) {
      if (currentRound.matches.length > 1) {
        const nextRoundMatches = [];
        const winners = currentRound.matches.map((m) => m.winner);
        for (let i = 0; i < winners.length; i += 2) {
          if (i + 1 < winners.length) {
            nextRoundMatches.push({
              round: currentRound.round + 1,
              matchNumber: nextRoundMatches.length + 1,
              team1: winners[i],
              team2: winners[i + 1],
              winner: null,
            });
          }
        }
        newFixtures.push({ round: currentRound.round + 1, matches: nextRoundMatches });
      } else if (currentRound.matches.length === 1) {
        setWinner(selectedTeam);
      }
    }

    setFixtures(newFixtures);
    setLoading(false);
  };

  return (
    <ScrollView style={[EnterPlayersStyle.container, { backgroundColor: colors.background }]}>
      <CustomPopup visible={loading} />
      <View style={EnterPlayersStyle.header}>
        <View style={EnterPlayersStyle.iconContainer}>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('EnterTournamentTeamName', {
                noOfTeam,
                teamNames,
                selectedTournamentType,
              })
            }
          >
            <AntDesign name="caretleft" size={25} color="#EB001B" />
          </TouchableOpacity>
        </View>
        <Text style={[EnterPlayersStyle.title, { color: colors.text }]}>
          {selectedTournamentType || 'Tournament'} Fixtures
        </Text>
      </View>

      <View style={EnterPlayersStyle.middleText}>
        <Text style={[EnterPlayersStyle.welTxt, { color: colors.text }]}>
          {selectedTournamentType || 'Tournament'} Tournament
        </Text>
      </View>

      <View style={EnterPlayersStyle.centeredContent}>
        <View style={EnterPlayersStyle.cardContainer}>
          {fixtures.map((round, roundIndex) => (
            <View key={round.round} style={{ marginVertical: 10 }}>
              <Text
                style={[EnterPlayersStyle.welTxt, { color: colors.text, fontSize: 18, textAlign: 'center' }]}
              >
                {selectedTournamentType
                  ?.toLowerCase()
                  .replace(/[- ]/g, '')
                  .replace(/singleelimination|elimination|knockedout/, 'knockout') === 'knockout'
                  ? round.matches.length > 1
                    ? `Round ${round.round}`
                    : 'Final'
                  : `Round ${round.round}`}
              </Text>
              {round.matches.map((match, matchIndex) => (
                <View
                  key={match.matchNumber}
                  style={[EnterPlayersStyle.inputContainer, { flexDirection: 'column', alignItems: 'center', marginVertical: 10 }]}
                >
                  <Text
                    style={[EnterPlayersStyle.welTxt, { color: colors.text, fontSize: 16, marginBottom: 5 }]}
                  >
                    Match {match.matchNumber}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                    {selectedTournamentType
                      ?.toLowerCase()
                      .replace(/[- ]/g, '')
                      .replace(/singleelimination|elimination|knockedout/, 'knockout') === 'knockout' ? (
                      <>
                        <TouchableOpacity
                          style={[
                            EnterPlayersStyle.button,
                            {
                              backgroundColor: match.winner === match.team1 ? 'green' : '#444',
                              flex: 1,
                              marginRight: 5,
                              padding: 10,
                            },
                          ]}
                          onPress={() => handleKnockoutWinner(roundIndex, matchIndex, match.team1)}
                          disabled={match.winner !== null}
                        >
                          <Text style={[EnterPlayersStyle.buttonText, { color: 'white', textAlign: 'center' }]}>
                            {match.team1}
                          </Text>
                        </TouchableOpacity>
                        <Text style={{ color: colors.text, fontSize: 16, marginHorizontal: 10 }}>
                          vs
                        </Text>
                        <TouchableOpacity
                          style={[
                            EnterPlayersStyle.button,
                            {
                              backgroundColor: match.winner === match.team2 ? 'green' : '#444',
                              flex: 1,
                              marginLeft: 5,
                              padding: 10,
                            },
                          ]}
                          onPress={() => handleKnockoutWinner(roundIndex, matchIndex, match.team2)}
                          disabled={match.winner !== null}
                        >
                          <Text style={[EnterPlayersStyle.buttonText, { color: 'white', textAlign: 'center' }]}>
                            {match.team2}
                          </Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <>
                        <TouchableOpacity
                          style={[
                            EnterPlayersStyle.button,
                            {
                              backgroundColor: match.result === 'team1' ? 'green' : '#444',
                              flex: 1,
                              marginRight: 5,
                              padding: 10,
                            },
                          ]}
                          onPress={() => handleLeagueResult(roundIndex, matchIndex, 'team1')}
                          disabled={match.result !== null}
                        >
                          <Text style={[EnterPlayersStyle.buttonText, { color: 'white', textAlign: 'center' }]}>
                            {match.team1}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            EnterPlayersStyle.button,
                            {
                              backgroundColor: match.result === 'draw' ? 'blue' : '#444',
                              width: 60,
                              marginHorizontal: 5,
                              padding: 10,
                            },
                          ]}
                          onPress={() => handleLeagueResult(roundIndex, matchIndex, 'draw')}
                          disabled={match.result !== null}
                        >
                          <Text style={[EnterPlayersStyle.buttonText, { color: 'white', textAlign: 'center' }]}>
                            Draw
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            EnterPlayersStyle.button,
                            {
                              backgroundColor: match.result === 'team2' ? 'green' : '#444',
                              flex: 1,
                              marginLeft: 5,
                              padding: 10,
                            },
                          ]}
                          onPress={() => handleLeagueResult(roundIndex, matchIndex, 'team2')}
                          disabled={match.result !== null}
                        >
                          <Text style={[EnterPlayersStyle.buttonText, { color: 'white', textAlign: 'center' }]}>
                            {match.team2}
                          </Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                  {selectedTournamentType
                    ?.toLowerCase()
                    .replace(/[- ]/g, '')
                    .replace(/singleelimination|elimination|knockedout/, 'knockout') === 'knockout' &&
                    match.winner && (
                      <Text style={{ color: colors.text, fontSize: 14, marginTop: 5 }}>
                        Winner: {match.winner}
                      </Text>
                    )}
                  {selectedTournamentType
                    ?.toLowerCase()
                    .replace(/[- ]/g, '')
                    .replace(/singleelimination|elimination|knockedout/, 'knockout') === 'league' &&
                    match.result && (
                      <Text style={{ color: colors.text, fontSize: 14, marginTop: 5 }}>
                        Result: {match.result === 'team1' ? match.team1 : match.result === 'team2' ? match.team2 : 'Draw'}
                      </Text>
                    )}
                </View>
              ))}
            </View>
          ))}
          {selectedTournamentType
            ?.toLowerCase()
            .replace(/[- ]/g, '')
            .replace(/singleelimination|elimination|knockedout/, 'knockout') === 'league' &&
            Array.isArray(standings) &&
            standings.length > 0 && (
              <>
                {console.log('Rendering PointsTable with standings:', standings)}
                <PointsTable
                  standings={standings}
                  colors={colors}
                  tournamentName={selectedTournamentType || 'Tournament'}
                />
              </>
            )}
          {winner && (
            <View style={{ alignItems: 'center', marginVertical: 20 }}>
              <Text style={[EnterPlayersStyle.welTxt, { color: colors.text, fontSize: 20 }]}>
                {selectedTournamentType || 'Tournament'} Champion: {winner}
              </Text>
            </View>
          )}
          {fixtures.length === 0 && !loading && (
            <Text style={[EnterPlayersStyle.welTxt, { color: colors.text, textAlign: 'center' }]}>
              No fixtures generated
            </Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

export default FixturesScreen;