import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { COLORS } from '../../../Extras/Constants/colors';
import { ms } from 'react-native-size-matters';
import UpperCard from '../Components/UpperCard';
import { SafeAreaView } from 'react-native-safe-area-context';
import MiddleSection from '../Components/MiddleSection';
import BottomSection from '../Components/BottomSection';
import useAuth from '../../../Extras/Context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';

const HomePage = () => {
  const { FetchAccountDetails, user } = useAuth();

  useFocusEffect(
    useCallback(() => {
      if (!user?.id) return;
      FetchAccountDetails();
    }, [user?.id, FetchAccountDetails]),
  );
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      bounces={true}
    >
      <View style={styles.container1}>
        <SafeAreaView edges={['top']} style={styles.safeArea}>
          <UpperCard />
        </SafeAreaView>
      </View>

      <View style={styles.container2}>
        <MiddleSection />
      </View>
      <View style={styles.container3}>
        <BottomSection />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.Black,
  },
  contentContainer: {
    flexGrow: 1,
  },
  container1: {
    backgroundColor: COLORS.LevenderGrey,
    height: ms(300, 0.2),
    borderRadius: ms(20),
    width: '100%',
  },
  container2: {
    height: ms(110),
  },
  container3: {
    flex: 1,
    backgroundColor: COLORS.WhiteSmoke,
    borderRadius: ms(20),
  },
});

export default HomePage;
