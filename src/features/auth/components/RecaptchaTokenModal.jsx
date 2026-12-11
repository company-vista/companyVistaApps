import React, { useMemo } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useThemeColors } from '../../../theme/colors';

const RECAPTCHA_SITE_KEY = '6Lf77WAtAAAAAOGPrEhG-9RDpVNTgSdQBf2NSAgP';

function RecaptchaTokenModal({ request, onToken, onError }) {
    const colors = useThemeColors();
    const source = useMemo(() => {
        const action = JSON.stringify(request?.action || 'company_signup');
        const html = `<!doctype html>
<html>
<head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:12px;font-family:Arial,sans-serif;text-align:center;">
  <div>Verifying your request…</div>
  <script>
    (function () {
      function send(message) {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      }
      var script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}';
      script.onload = function () {
        window.grecaptcha.ready(function () {
          window.grecaptcha.execute('${RECAPTCHA_SITE_KEY}', { action: ${action} })
            .then(function (token) { send({ token: token }); })
            .catch(function () { send({ error: 'Could not generate a security token.' }); });
        });
      };
      script.onerror = function () {
        send({ error: 'Could not load Google reCAPTCHA. Check your connection and try again.' });
      };
      document.head.appendChild(script);
    })();
  </script>
</body>
</html>`;
        return { html, baseUrl: 'https://companyvista.com' };
    }, [request?.action]);

    const handleMessage = (event) => {
        try {
            const result = JSON.parse(event.nativeEvent.data);
            if (result.token) {
                onToken(result.token);
            } else {
                onError(result.error || 'Could not generate a security token.');
            }
        } catch {
            onError('Invalid response from the security check.');
        }
    };

    return (
        <Modal visible={!!request} transparent animationType="fade" onRequestClose={() => onError('Security check cancelled.')}>
            <View style={styles.overlay}>
                <View style={[styles.card, { backgroundColor: colors.surface }]}>
                    <ActivityIndicator size="small" color={colors.accent} />
                    <Text style={[styles.label, { color: colors.text }]}>Checking security…</Text>
                    <WebView
                        key={request?.id}
                        source={source}
                        onMessage={handleMessage}
                        onError={() => onError('Could not load Google reCAPTCHA. Check your connection and try again.')}
                        javaScriptEnabled
                        domStorageEnabled
                        style={styles.webView}
                    />
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
    },
    card: {
        width: '90%',
        maxWidth: 380,
        alignItems: 'center',
        borderRadius: 16,
        padding: 16,
    },
    label: {
        fontSize: 15,
        fontWeight: '600',
        marginTop: 10,
    },
    webView: {
        width: '100%',
        height: 110,
        backgroundColor: 'transparent',
    },
});

export default RecaptchaTokenModal;
