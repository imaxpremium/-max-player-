package com.imaxplayer.app;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        web = new WebView(this);
        web.setBackgroundColor(0xFF000000);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "AndroidTV");
        web.loadUrl("file:///android_asset/index.html");
    }

    /** JavaScript tarafının kullandığı köprü (window.AndroidTV). */
    private class Bridge {
        @JavascriptInterface
        public void exit() { runOnUiThread(() -> finishAffinity()); }

        /** Android TV / TV kutusu mu (dokunmatik yok ya da TV modu)? */
        @JavascriptInterface
        public boolean isTV() {
            UiModeManager m = (UiModeManager) getSystemService(UI_MODE_SERVICE);
            if (m != null && m.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION) return true;
            return !getPackageManager().hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN);
        }

        @JavascriptInterface
        public String version() { return "2.1.0"; }

        /** key: "vlc" veya "mx" */
        @JavascriptInterface
        public boolean hasApp(String key) { return pkgFor(key) != null; }

        /**
         * Yayını harici oynatıcıda açar.
         * key: "vlc", "mx" veya "sys" (sistem uygulama seçici).
         * Dönüş: "ok", "missing" (oynatıcı yüklü değil) ya da "err".
         */
        @JavascriptInterface
        public String openExternal(String url, String title, String key) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(Uri.parse(url), "video/*");
                i.putExtra("title", title == null ? "" : title);
                if ("sys".equals(key)) {
                    Intent c = Intent.createChooser(i, "Oynatıcı seçin");
                    startActivity(c);
                    return "ok";
                }
                String pkg = pkgFor(key);
                if (pkg == null) return "missing";
                i.setPackage(pkg);
                startActivity(i);
                return "ok";
            } catch (Exception e) {
                return "err";
            }
        }

        /** Aynı ağdaki telefondan liste almak için küçük bir web sunucusu başlatır; adresi döndürür. */
        @JavascriptInterface
        public String startServer() { return startLanServer(); }

        @JavascriptInterface
        public void stopServer() { stopLanServer(); }

        /** Telefondan gelen liste varsa JSON döndürür, yoksa boş metin. */
        @JavascriptInterface
        public String pollImport() { String p = pending; pending = ""; return p; }

        /** Metni QR matrisine çevirir: satırlar \n ile ayrılmış 0/1 dizisi. */
        @JavascriptInterface
        public String qr(String text) {
            try {
                Map<EncodeHintType, Object> h = new HashMap<>();
                h.put(EncodeHintType.MARGIN, 0);
                h.put(EncodeHintType.CHARACTER_SET, "UTF-8");
                BitMatrix m = new QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 0, 0, h);
                StringBuilder sb = new StringBuilder();
                for (int y = 0; y < m.getHeight(); y++) {
                    for (int x = 0; x < m.getWidth(); x++) sb.append(m.get(x, y) ? '1' : '0');
                    sb.append('\n');
                }
                return sb.toString();
            } catch (Exception e) { return ""; }
        }
    }

    // ---------- Yerel ağ sunucusu (QR ile liste ekleme) ----------
    private ServerSocket srv;
    private volatile String pending = "";

    private synchronized String startLanServer() {
        stopLanServer();
        String ip = localIp();
        if (ip == null) return "";
        try { srv = new ServerSocket(8765); }
        catch (Exception e) { try { srv = new ServerSocket(0); } catch (Exception e2) { return ""; } }
        final ServerSocket s = srv;
        Thread t = new Thread(() -> {
            while (!s.isClosed()) {
                try { handle(s.accept()); } catch (Exception e) { break; }
            }
        });
        t.setDaemon(true);
        t.start();
        return "http://" + ip + ":" + s.getLocalPort();
    }

    private synchronized void stopLanServer() {
        try { if (srv != null) srv.close(); } catch (Exception ignored) { }
        srv = null;
    }

    private String localIp() {
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) return a.getHostAddress();
                }
            }
        } catch (Exception ignored) { }
        return null;
    }

    private String readLine(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) != -1 && c != '\n') { if (c != '\r') b.write(c); if (b.size() > 8192) break; }
        return b.toString("UTF-8");
    }

    private void handle(Socket c) {
        try {
            c.setSoTimeout(5000);
            InputStream in = c.getInputStream();
            String req = readLine(in);
            int len = 0;
            String h;
            while ((h = readLine(in)).length() > 0) {
                if (h.toLowerCase().startsWith("content-length:")) len = Integer.parseInt(h.substring(15).trim());
            }
            String body = "";
            if (req.startsWith("POST /add") && len > 0 && len < 16384) {
                byte[] buf = new byte[len];
                int off = 0;
                while (off < len) { int n = in.read(buf, off, len - off); if (n < 0) break; off += n; }
                body = new String(buf, 0, off, "UTF-8");
                JSONObject o = new JSONObject();
                for (String kv : body.split("&")) {
                    int i = kv.indexOf('=');
                    if (i > 0) o.put(URLDecoder.decode(kv.substring(0, i), "UTF-8"), URLDecoder.decode(kv.substring(i + 1), "UTF-8"));
                }
                pending = o.toString();
            }
            String page;
            if (req.startsWith("POST /add")) {
                page = "<meta name=viewport content='width=device-width,initial-scale=1'><body style='font-family:sans-serif;background:#07080e;color:#fff;text-align:center;padding:3rem'><h2>&#10003; G&ouml;nderildi</h2><p>Liste TV'ye aktar&#305;l&#305;yor.</p>";
            } else {
                InputStream a = getAssets().open("phone.html");
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] t = new byte[4096]; int n;
                while ((n = a.read(t)) > 0) bo.write(t, 0, n);
                a.close();
                page = bo.toString("UTF-8");
            }
            byte[] out = page.getBytes("UTF-8");
            OutputStream os = c.getOutputStream();
            os.write(("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + out.length + "\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
            os.write(out);
            os.flush();
        } catch (Exception ignored) {
        } finally {
            try { c.close(); } catch (Exception ignored) { }
        }
    }

    private boolean installed(String pkg) {
        try {
            getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private String pkgFor(String key) {
        if ("vlc".equals(key)) return installed("org.videolan.vlc") ? "org.videolan.vlc" : null;
        if ("mx".equals(key)) {
            if (installed("com.mxtech.videoplayer.pro")) return "com.mxtech.videoplayer.pro";
            if (installed("com.mxtech.videoplayer.ad")) return "com.mxtech.videoplayer.ad";
        }
        return null;
    }

    // Android tuş kodlarını uygulamanın tuş kodlarına çevirir.
    private int map(int k) {
        switch (k) {
            case KeyEvent.KEYCODE_BACK: return 461;
            case KeyEvent.KEYCODE_PROG_RED: return 403;
            case KeyEvent.KEYCODE_PROG_GREEN: return 404;
            case KeyEvent.KEYCODE_PROG_YELLOW: return 405;
            case KeyEvent.KEYCODE_PROG_BLUE: return 406;
            case KeyEvent.KEYCODE_CHANNEL_UP: case KeyEvent.KEYCODE_MEDIA_NEXT: return 427;
            case KeyEvent.KEYCODE_CHANNEL_DOWN: case KeyEvent.KEYCODE_MEDIA_PREVIOUS: return 428;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: return 10001;
            case KeyEvent.KEYCODE_MEDIA_PLAY: return 415;
            case KeyEvent.KEYCODE_MEDIA_PAUSE: return 19;
            case KeyEvent.KEYCODE_MEDIA_STOP: return 413;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: return 417;
            case KeyEvent.KEYCODE_MEDIA_REWIND: return 412;
            case KeyEvent.KEYCODE_INFO: return 457;
            case KeyEvent.KEYCODE_CAPTIONS: return 460;
            case KeyEvent.KEYCODE_MENU: case KeyEvent.KEYCODE_SETTINGS: return 10002; // Ayarlar
            case KeyEvent.KEYCODE_GUIDE: return 10003;                                // Program rehberi
            default: return 0;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int m = map(e.getKeyCode());
        if (m != 0) {
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
                web.evaluateJavascript("(function(k){var e=new KeyboardEvent('keydown',{bubbles:true,cancelable:true});"
                    + "Object.defineProperty(e,'keyCode',{get:function(){return k}});document.dispatchEvent(e)})(" + m + ")", null);
            }
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.evaluateJavascript("window.onAppPause&&onAppPause()", null);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.onAppResume&&onAppResume()", null);
    }

    @Override
    protected void onDestroy() { stopLanServer(); if (web != null) web.destroy(); super.onDestroy(); }
}
