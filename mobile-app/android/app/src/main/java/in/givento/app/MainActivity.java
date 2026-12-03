package in.givento.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.net.URISyntaxException;

public class MainActivity extends BridgeActivity {

    private static final String[] EXTERNAL_SCHEMES = new String[] {
        "upi",
        "tez",
        "phonepe",
        "paytmmp",
        "paytm",
        "bhim",
        "gpay",
        "credpay",
        "amazonpay",
        "whatsapp",
        "tel",
        "mailto"
    };

    private boolean isExternalAppScheme(String scheme) {
        if (scheme == null) return false;
        String lower = scheme.toLowerCase();
        for (String s : EXTERNAL_SCHEMES) {
            if (s.equals(lower)) return true;
        }
        return false;
    }

    private boolean isWhatsAppWebUrl(Uri url) {
        if (url == null || url.getHost() == null) return false;
        String host = url.getHost().toLowerCase();
        return host.equals("wa.me") || host.endsWith(".wa.me") || host.equals("api.whatsapp.com");
    }

    private boolean handleSpecialUrl(Uri url) {
        if (url == null) return false;
        String raw = url.toString();
        String scheme = url.getScheme() != null ? url.getScheme().toLowerCase() : "";

        if ("intent".equals(scheme)) {
            try {
                Intent intent = Intent.parseUri(raw, Intent.URI_INTENT_SCHEME);
                if (intent != null) {
                    if (intent.resolveActivity(getPackageManager()) != null) {
                        startActivity(intent);
                        return true;
                    }
                    String fallbackUrl = intent.getStringExtra("browser_fallback_url");
                    if (fallbackUrl != null && !fallbackUrl.isEmpty()) {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(fallbackUrl)));
                        return true;
                    }
                }
            } catch (URISyntaxException | ActivityNotFoundException ignored) {
                return true;
            }
            return true;
        }

        if (isExternalAppScheme(scheme) || isWhatsAppWebUrl(url)) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, url);
                startActivity(intent);
            } catch (ActivityNotFoundException ignored) {
                // Ignore cleanly if user has no matching external app installed
            }
            return true;
        }

        return false;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (getBridge() != null && getBridge().getWebView() != null) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(getBridge().getWebView(), true);
            getBridge().getWebView().setWebViewClient(new BridgeWebViewClient(getBridge()) {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    Uri url = request != null ? request.getUrl() : null;
                    if (handleSpecialUrl(url)) {
                        return true;
                    }
                    return super.shouldOverrideUrlLoading(view, request);
                }

                @Override
                public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                    if (request != null && request.isForMainFrame()) {
                        String failedUrl = request.getUrl() != null ? request.getUrl().toString() : "";
                        if (!failedUrl.startsWith("file://")) {
                            view.loadUrl("file:///android_asset/public/index.html");
                            return;
                        }
                    }
                    super.onReceivedError(view, request, error);
                }
            });
        }
    }
}
