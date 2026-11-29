import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../../../../Extras/Constants/colors';
import { ms } from 'react-native-size-matters';
import useAuth from '../../../../Extras/Context/AuthContext';

interface MoneySectionProps {
  showInr: boolean;
}

const MoneySection = ({ showInr }: MoneySectionProps) => {
  const [visible, setVisible] = useState<boolean>(false);
  const [loadingState, setLoadingState] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const { accountDetails, FetchAccountDetails } = useAuth();
  const Balance = accountDetails?.balance;

  const { wholePart, decimalPart, fontSize } = useMemo(() => {
    const numericBalance = Number(Balance ?? 0);
    const formattedBalance = showInr
      ? numericBalance.toFixed(2)
      : (numericBalance / 97).toFixed(2);
    const [whole = '0', decimal = '00'] = formattedBalance.split('.');
    const size = whole.length >= 10 ? 39 : whole.length >= 8 ? 48 : 54;

    return {
      wholePart: Number(whole).toLocaleString('en-us'),
      decimalPart: decimal,
      fontSize: size,
    };
  }, [Balance, showInr]);

  const styles = useMemo(() => getStyles(fontSize), [fontSize]);

  const handleVisibleSwitch = async () => {
    setLoadingState(true);
    setVisible(prev => !prev);
    try {
      const res = await FetchAccountDetails();
      setIsOffline(Boolean(res?.data?.offline));
    } catch (error) {
      console.log('Error While Fetching Data', error);
    } finally {
      setLoadingState(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={handleVisibleSwitch}
        style={styles.CurrencyWrapper}
      >
        {visible ? (
          <>
            <Text style={styles.CurrencyStyle}>{showInr ? '₹' : '$'}</Text>
            <Text style={styles.CurrencyStyle}>
              {wholePart}
              <Text style={styles.CurrencyStyleDot}>{',' + decimalPart}</Text>
            </Text>
          </>
        ) : loadingState ? (
          <ActivityIndicator color={COLORS.Black} size={'large'} />
        ) : (
          <View style={styles.HiddenContainer}>
            <Text style={styles.CurrencyStyle}>{showInr ? '₹' : '$'}</Text>
            <View style={styles.dotContainer}>
              {[0, 1, 2, 3, 4].map(index => (
                <View key={index} style={styles.circle} />
              ))}
            </View>
          </View>
        )}
      </TouchableOpacity>
      {isOffline && (
        <Text style={styles.offlineText}>
          Offline · Please Connect to Network
        </Text>
      )}
    </View>
  );
};

const getStyles = (FONTSIZE: number) => {
  return StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',

      paddingBottom: ms(10),
    },

    HiddenContainer: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: ms(9),
    },

    dotContainer: {
      flexDirection: 'row',
      gap: ms(5),
    },
    circle: {
      height: ms(15),
      width: ms(15),
      backgroundColor: COLORS.Black,
      borderRadius: 100,
    },

    CurrencyWrapper: {
      flexDirection: 'row',
    },

    CurrencyStyle: {
      fontSize: ms(FONTSIZE),
      fontWeight: '600',
      letterSpacing: -1,
      color: COLORS.Black,
    },
    CurrencyStyleDot: {
      fontSize: ms(17),
      fontWeight: '600',
      letterSpacing: -1,
      color: COLORS.Gray,
    },
    offlineText: {
      marginTop: ms(4),
      fontSize: ms(11),
      color: COLORS.Gray,
    },
  });
};

export default MoneySection;
