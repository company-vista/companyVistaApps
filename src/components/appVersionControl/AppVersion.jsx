import { StyleSheet, Text, View } from "react-native";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { useEffect } from "react";
import { setAppVersion } from "../../store/slices/appVersion";

export const AppVersionControl = () => {
    const dispatch = useAppDispatch();
    const { version, isUpdateAvailable } = useAppSelector(state => state.appVersion);
    const versionCode = "1.10.1"; // Replace with your actual version code
    useEffect(() => {
        dispatch(setAppVersion(versionCode));
    }, [versionCode, dispatch]);
return (
    <View style={styles.container}>
      <Text style={styles.versionText}>App Version: {version || 'Loading...'}</Text>
      {isUpdateAvailable && (
        <Text style={styles.updateText}>An update is available!</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    versionText: {
        fontSize: 14,
        marginBottom: 10,
    },
    updateText: {
        fontSize: 14,
        color: 'green',
    },
})