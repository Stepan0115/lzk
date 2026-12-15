package com.step11kk.weather;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

/**
 * Step11kk Weather для Android: полноэкранная обёртка вокруг опубликованной PWA
 * (https://stepan0115.github.io/lzk/). Приложение всегда показывает свежую версию сайта,
 * поддерживает геолокацию, закрытие шторок кнопкой «Назад» и офлайн-заглушку.
 */
public class MainActivity extends Activity {
  private static final String START_URL = "https://stepan0115.github.io/lzk/";
  private static final String ALLOWED_HOST = "stepan0115.github.io";
  private static final String ALLOWED_PATH = "/lzk";
  private static final int REQ_LOCATION = 4401;

  private static final int COLOR_LIGHT_BG = 0xFFD6DAE0;
  private static final int COLOR_LIGHT_BAR = 0xFFD6DAE0;
  private static final int COLOR_DARK_BG = 0xFF171C22;
  private static final int COLOR_DARK_BAR = 0xFF20262D;

  private static final String JS_ATTACH_THEME_WATCHER =
      "(function(){try{"
          + "var root=document.documentElement;if(!root)return;"
          + "var notify=function(){AndroidBridge.onThemeChanged(root.getAttribute('data-theme')==='dark'?'dark':'light');};"
          + "if(!window.__step11kkThemeHook){window.__step11kkThemeHook=true;"
          + "var obs=new MutationObserver(notify);"
          + "obs.observe(root,{attributes:true,attributeFilter:['data-theme']});}"
          + "notify();"
          + "}catch(e){}})()";

  private static final String JS_CLOSE_DIALOG =
      "(function(){try{"
          + "var d=document.querySelector('[role=\"dialog\"]');"
          + "if(d){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return 'closed';}"
          + "return 'none';"
          + "}catch(e){return 'none';}})()";

  private WebView webView;
  private ConnectivityManager.NetworkCallback networkCallback;
  private GeolocationPermissions.Callback pendingGeoCallback;
  private String pendingGeoOrigin;
  private boolean showingOffline = false;
  private boolean darkTheme = false;

  @SuppressLint("SetJavaScriptEnabled")
  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    darkTheme = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    applySystemBars(darkTheme);

    FrameLayout root = new FrameLayout(this);
    int bg = darkTheme ? COLOR_DARK_BG : COLOR_LIGHT_BG;
    root.setBackgroundColor(bg);

    webView = new WebView(this);
    webView.setBackgroundColor(bg);
    root.addView(webView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    setContentView(root);

    WebSettings settings = webView.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setDatabaseEnabled(true);
    settings.setGeolocationEnabled(true);
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(false);
    settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    settings.setMediaPlaybackRequiresUserGesture(true);
    settings.setSupportZoom(false);
    settings.setBuiltInZoomControls(false);
    settings.setDisplayZoomControls(false);
    settings.setTextZoom(100);
    settings.setCacheMode(WebSettings.LOAD_DEFAULT);
    settings.setUserAgentString(settings.getUserAgentString() + " Step11kkWeatherApp/1.1");
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      settings.setSafeBrowsingEnabled(true);
    }

    CookieManager.getInstance().setAcceptCookie(true);

    webView.addJavascriptInterface(new Bridge(), "AndroidBridge");
    webView.setWebViewClient(new AppWebViewClient());
    webView.setWebChromeClient(new AppChromeClient());

    registerNetworkCallback();

    if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
      webView.loadUrl(START_URL);
    }
  }

  @Override
  protected void onSaveInstanceState(Bundle outState) {
    super.onSaveInstanceState(outState);
    if (webView != null) {
      webView.saveState(outState);
    }
  }

  @Override
  protected void onResume() {
    super.onResume();
    if (webView != null) {
      webView.onResume();
      if (!showingOffline) {
        syncSystemBarsFromPage();
      }
    }
  }

  @Override
  protected void onPause() {
    if (webView != null) {
      webView.onPause();
    }
    super.onPause();
  }

  @Override
  protected void onDestroy() {
    if (networkCallback != null) {
      ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
      if (cm != null) {
        try {
          cm.unregisterNetworkCallback(networkCallback);
        } catch (RuntimeException ignored) {
          // уже отписан
        }
      }
      networkCallback = null;
    }
    if (webView != null) {
      webView.removeJavascriptInterface("AndroidBridge");
      webView.destroy();
      webView = null;
    }
    super.onDestroy();
  }

  /** Кнопка «Назад»: сначала закрывает открытую шторку (Escape), потом историю WebView, потом приложение. */
  @SuppressWarnings("deprecation")
  @Override
  public void onBackPressed() {
    if (webView == null || showingOffline) {
      super.onBackPressed();
      return;
    }
    webView.evaluateJavascript(
        JS_CLOSE_DIALOG,
        value -> {
          if (value != null && value.contains("closed")) {
            return;
          }
          if (webView != null && webView.canGoBack()) {
            webView.goBack();
          } else if (webView != null) {
            finish();
          }
        });
  }

  /* ============================ Навигация и офлайн ============================ */

  private class AppWebViewClient extends WebViewClient {
    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
      Uri uri = request.getUrl();
      if (isOwnUrl(uri)) {
        return false;
      }
      openExternal(uri);
      return true;
    }

    @Override
    public void onPageFinished(WebView view, String url) {
      super.onPageFinished(view, url);
      if (showingOffline) {
        return;
      }
      if (isOwnUrl(Uri.parse(url))) {
        attachThemeWatcher();
        syncSystemBarsFromPage();
      }
    }

    @Override
    public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
      super.onReceivedError(view, request, error);
      if (request.isForMainFrame() && isOwnUrl(request.getUrl())) {
        showOfflinePage();
      }
    }
  }

  private static boolean isOwnUrl(Uri uri) {
    if (uri == null) {
      return false;
    }
    if (!"https".equalsIgnoreCase(uri.getScheme())) {
      return false;
    }
    if (!ALLOWED_HOST.equalsIgnoreCase(uri.getHost())) {
      return false;
    }
    String path = uri.getPath();
    return path == null || path.equals(ALLOWED_PATH) || path.startsWith(ALLOWED_PATH + "/");
  }

  private void openExternal(Uri uri) {
    try {
      Intent intent = new Intent(Intent.ACTION_VIEW, uri);
      intent.addCategory(Intent.CATEGORY_BROWSABLE);
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      startActivity(intent);
    } catch (ActivityNotFoundException e) {
      Toast.makeText(this, R.string.no_app_for_link, Toast.LENGTH_SHORT).show();
    }
  }

  private void showOfflinePage() {
    if (webView == null) {
      return;
    }
    showingOffline = true;
    webView.loadDataWithBaseURL(START_URL, readAsset("offline.html"), "text/html", "utf-8", null);
  }

  private void registerNetworkCallback() {
    ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
    if (cm == null) {
      return;
    }
    try {
      networkCallback = new ConnectivityManager.NetworkCallback() {
        @Override
        public void onAvailable(Network network) {
          runOnUiThread(() -> {
            // Связь вернулась, пока показана офлайн-заглушка — перезагружаем приложение сами
            if (showingOffline && webView != null) {
              showingOffline = false;
              webView.loadUrl(START_URL);
            }
          });
        }
      };
      cm.registerDefaultNetworkCallback(networkCallback);
    } catch (RuntimeException ignored) {
      networkCallback = null;
    }
  }

  private String readAsset(String name) {
    StringBuilder sb = new StringBuilder();
    try (InputStream in = getAssets().open(name);
        BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
      String line;
      while ((line = reader.readLine()) != null) {
        sb.append(line).append('\n');
      }
    } catch (IOException e) {
      return "<html><body><h1>Нет подключения</h1></body></html>";
    }
    return sb.toString();
  }

  /* ============================ Геолокация ============================ */

  private class AppChromeClient extends WebChromeClient {
    @Override
    public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
      Uri uri = Uri.parse(origin);
      if (!isOwnUrl(uri)) {
        callback.invoke(origin, false, false);
        return;
      }
      // Системный запрос сайта приходит только после нажатия «Разрешить» в карточке приложения
      if (hasLocationPermission()) {
        callback.invoke(origin, true, false);
        return;
      }
      if (pendingGeoCallback != null) {
        pendingGeoCallback.invoke(pendingGeoOrigin, false, false);
      }
      pendingGeoCallback = callback;
      pendingGeoOrigin = origin;
      requestPermissions(
          new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION},
          REQ_LOCATION);
    }

    @Override
    public void onGeolocationPermissionsHidePrompt() {
      if (pendingGeoCallback != null) {
        pendingGeoCallback.invoke(pendingGeoOrigin, false, false);
        pendingGeoCallback = null;
        pendingGeoOrigin = null;
      }
    }

    @Override
    public void onPermissionRequest(PermissionRequest request) {
      // Камера, микрофон и прочее приложению не нужны
      request.deny();
    }
  }

  private boolean hasLocationPermission() {
    return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
  }

  @Override
  public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    if (requestCode != REQ_LOCATION) {
      return;
    }
    boolean granted = false;
    for (int result : grantResults) {
      if (result == PackageManager.PERMISSION_GRANTED) {
        granted = true;
        break;
      }
    }
    if (pendingGeoCallback != null) {
      pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
      pendingGeoCallback = null;
      pendingGeoOrigin = null;
    }
    if (!granted) {
      Toast.makeText(this, R.string.location_denied, Toast.LENGTH_LONG).show();
    }
  }

  /* ============================ Тема и системные панели ============================ */

  private void applySystemBars(boolean dark) {
    darkTheme = dark;
    Window window = getWindow();
    int barColor = dark ? COLOR_DARK_BAR : COLOR_LIGHT_BAR;
    window.setStatusBarColor(barColor);
    window.setNavigationBarColor(barColor);

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      WindowInsetsController controller = window.getInsetsController();
      if (controller != null) {
        int mask =
            WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        controller.setSystemBarsAppearance(dark ? 0 : mask, mask);
      }
    } else {
      View decor = window.getDecorView();
      int flags = decor.getSystemUiVisibility();
      int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        light |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
      }
      if (dark) {
        flags &= ~light;
      } else {
        flags |= light;
      }
      decor.setSystemUiVisibility(flags);
    }
  }

  private void attachThemeWatcher() {
    if (webView == null) {
      return;
    }
    webView.evaluateJavascript(JS_ATTACH_THEME_WATCHER, null);
  }

  private void syncSystemBarsFromPage() {
    if (webView == null) {
      return;
    }
    webView.evaluateJavascript(
        "(document.documentElement && document.documentElement.getAttribute('data-theme')) || ''",
        value -> {
          if (value == null) {
            return;
          }
          if (value.contains("dark")) {
            applySystemBars(true);
          } else if (value.contains("light")) {
            applySystemBars(false);
          }
        });
  }

  /* ============================ Мост для страниц приложения ============================ */

  private class Bridge {
    @JavascriptInterface
    public void reload() {
      runOnUiThread(() -> {
        if (webView == null) {
          return;
        }
        showingOffline = false;
        webView.loadUrl(START_URL);
      });
    }

    @JavascriptInterface
    public void onThemeChanged(String theme) {
      final boolean dark = "dark".equals(theme);
      runOnUiThread(() -> applySystemBars(dark));
    }
  }
}
