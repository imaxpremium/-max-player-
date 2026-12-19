package com.imaxplayer.app;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.TextureView;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.TrackGroup;
import androidx.media3.common.TrackSelectionOverride;
import androidx.media3.common.Tracks;
import androidx.media3.common.VideoSize;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.SubtitleView;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import org.json.JSONArray;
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
    private FrameLayout root;
    private AspectRatioFrameLayout videoFrame;
    private TextureView textureView;
    private SubtitleView subtitleView;
    private ExoPlayer exo;
    private volatile boolean exoActive = false;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        videoFrame = new AspectRatioFrameLayout(this);
        videoFrame.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
        videoFrame.setVisibility(View.GONE);

        textureView = new TextureView(this);
        videoFrame.addView(textureView, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        subtitleView = new SubtitleView(this);
        subtitleView.setUserDefaultStyle();
        subtitleView.setUserDefaultTextSize();
        videoFrame.addView(subtitleView, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        root.addView(videoFrame, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        initExo();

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

    private void initExo() {
        DefaultRenderersFactory rf = new DefaultRenderersFactory(this)
            .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON);
        DefaultLoadControl lc = new DefaultLoadControl.Builder()
            .setBufferDurationsMs(4000, 30000, 1000, 2000)
            .build();
        exo = new ExoPlayer.Builder(this, rf).setLoadControl(lc).build();
        exo.setVideoTextureView(textureView);
        exo.addListener(new Player.Listener() {
            @Override
            public void onPlaybackStateChanged(int state) {
                if (state == Player.STATE_BUFFERING) {
                    eval("window.onExoState&&onExoState('buffering')");
                } else if (state == Player.STATE_READY) {
                    eval("window.onExoState&&onExoState('ready')");
                } else if (state == Player.STATE_ENDED) {
                    eval("window.onExoState&&onExoState('ended')");
                }
            }

            @Override
            public void onVideoSizeChanged(VideoSize vs) {
                if (vs.width > 0 && vs.height > 0) {
                    videoFrame.setAspectRatio((float) vs.width / vs.height);
                    eval("window.onExoMeta&&onExoMeta(" + vs.width + "," + vs.height + ")");
                }
            }

            @Override
            public void onCues(androidx.media3.common.text.CueGroup cueGroup) {
                subtitleView.setCues(cueGroup.cues);
            }

            @Override
            public void onPlayerError(PlaybackException error) {
                eval("window.onExoError&&onExoError(" + JSONObject.quote(error.getMessage()) + ")");
            }
        });
    }

    private void eval(String js) {
        if (web != null) runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    private class Bridge {
        @JavascriptInterface
        public void exit() { runOnUiThread(() -> finishAffinity()); }
        @JavascriptInterface
        public int adjustVolume(int delta) {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
            if (am == null) return 50;
            int max = am.getStreamMaxVolume(android.media.AudioManager.STREAM_MUSIC);
            int cur = am.getStreamVolume(android.media.AudioManager.STREAM_MUSIC);
            int next = Math.max(0, Math.min(max, cur + delta));
            am.setStreamVolume(android.media.AudioManager.STREAM_MUSIC, next, 0);
            return Math.round((next * 100f) / max);
        }

        @JavascriptInterface
        public boolean isTV() {
            UiModeManager m = (UiModeManager) getSystemService(UI_MODE_SERVICE);
            if (m != null && m.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION) return true;
            return !getPackageManager().hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN);
        }

        @JavascriptInterface
        public String version() { return "3.1.0"; }

        @JavascriptInterface
        public boolean hasExo() { return true; }

                   @JavascriptInterface
        public void playExo(String url, boolean mini) {
            runOnUiThread(() -> {
                exoActive = true;
                web.setBackgroundColor(0x00000000);
                web.invalidate();
                videoFrame.setVisibility(View.VISIBLE);
                setMiniBounds(mini);
                exo.setMediaItem(MediaItem.fromUri(url));
                exo.prepare();
                exo.setPlayWhenReady(true);
            });
        }

        @JavascriptInterface
        public void setExoMini(boolean mini) {
            runOnUiThread(() -> setMiniBounds(mini));
        }

        @JavascriptInterface
        public void stopExo() {
            runOnUiThread(() -> {
                exoActive = false;
                exo.stop();
                exo.clearMediaItems();
                videoFrame.setVisibility(View.GONE);
            });
        }

        @JavascriptInterface
        public void pauseExo() { runOnUiThread(() -> exo.setPlayWhenReady(false)); }

        @JavascriptInterface
        public void resumeExo() { runOnUiThread(() -> exo.setPlayWhenReady(true)); }

        @JavascriptInterface
        public void seekExo(long ms) { runOnUiThread(() -> exo.seekTo(Math.max(0, ms))); }

        @JavascriptInterface
        public void setExoAspect(String mode) {
            runOnUiThread(() -> {
                if ("fill".equals(mode)) videoFrame.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FILL);
                else if ("zoom".equals(mode)) videoFrame.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_ZOOM);
                else videoFrame.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
            });
        }

        @JavascriptInterface
        public String getExoStats() {
            try {
                final JSONObject o = new JSONObject();
                runOnUiThread(() -> {
                    try {
                        o.put("pos", exo.getCurrentPosition());
                        o.put("dur", exo.getDuration());
                        o.put("paused", !exo.getPlayWhenReady());
                        Format vf = exo.getVideoFormat();
                        if (vf != null) {
                            o.put("w", vf.width);
                            o.put("h", vf.height);
                            o.put("fps", vf.frameRate > 0 ? Math.round(vf.frameRate) : 50);
                            o.put("br", vf.bitrate > 0 ? vf.bitrate : 0);
                        }
                        Format af = exo.getAudioFormat();
                        if (af != null) {
                            o.put("aud", (af.channelCount > 2 ? "5.1 " : "Stereo ") + (af.sampleMimeType != null ? af.sampleMimeType.replace("audio/", "").toUpperCase() : ""));
                        }
                    } catch (Exception ignored) { }
                });
                Thread.sleep(25);
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }

        @JavascriptInterface
        public String getExoTracks() {
            try {
                final JSONArray arr = new JSONArray();
                runOnUiThread(() -> {
                    try {
                        Tracks tracks = exo.getCurrentTracks();
                        int gi = 0;
                        for (Tracks.Group g : tracks.getGroups()) {
                            int type = g.getType();
                            if (type == C.TRACK_TYPE_AUDIO || type == C.TRACK_TYPE_TEXT) {
                                for (int i = 0; i < g.length; i++) {
                                    Format f = g.getTrackFormat(i);
                                    JSONObject t = new JSONObject();
                                    t.put("type", type == C.TRACK_TYPE_AUDIO ? "audio" : "text");
                                    t.put("gi", gi);
                                    t.put("ti", i);
                                    t.put("selected", g.isTrackSelected(i));
                                    String label = (f.label != null ? f.label + " " : "") + (f.language != null ? "(" + f.language + ")" : "");
                                    if (label.trim().isEmpty()) label = (type == C.TRACK_TYPE_AUDIO ? "Ses " : "Altyazı ") + (i + 1);
                                    t.put("label", label.trim());
                                    arr.put(t);
                                }
                            }
                            gi++;
                        }
                    } catch (Exception ignored) { }
                });
                Thread.sleep(30);
                return arr.toString();
            } catch (Exception e) { return "[]"; }
        }

        @JavascriptInterface
        public void selectExoTrack(int gi, int ti, boolean disableText) {
            runOnUiThread(() -> {
                if (disableText) {
                    exo.setTrackSelectionParameters(exo.getTrackSelectionParameters().buildUpon()
                        .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true).build());
                    return;
                }
                Tracks tracks = exo.getCurrentTracks();
                if (gi >= 0 && gi < tracks.getGroups().size()) {
                    Tracks.Group g = tracks.getGroups().get(gi);
                    TrackGroup tg = g.getMediaTrackGroup();
                    exo.setTrackSelectionParameters(exo.getTrackSelectionParameters().buildUpon()
                        .setTrackTypeDisabled(g.getType(), false)
                        .setOverrideForType(new TrackSelectionOverride(tg, ti)).build());
                }
            });
        }

        @JavascriptInterface
        public boolean hasApp(String key) { return pkgFor(key) != null; }

        @JavascriptInterface
        public String openExternal(String url, String title, String key) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(Uri.parse(url), "video/*");
                i.putExtra("title", title == null ? "" : title);
                if ("sys".equals(key)) {
                    startActivity(Intent.createChooser(i, "Oynatıcı seçin"));
                    return "ok";
                }
                String pkg = pkgFor(key);
                if (pkg == null) return "missing";
                i.setPackage(pkg);
                startActivity(i);
                return "ok";
            } catch (Exception e) { return "err"; }
        }

        @JavascriptInterface
        public String startServer() { return startLanServer(); }

        @JavascriptInterface
        public void stopServer() { stopLanServer(); }

        @JavascriptInterface
        public String pollImport() { String p = pending; pending = ""; return p; }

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

    private void setMiniBounds(boolean mini) {
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) videoFrame.getLayoutParams();
        if (mini) {
            int h = getResources().getDisplayMetrics().heightPixels;
            int top = (int) (62 * getResources().getDisplayMetrics().density);
            lp.width = ViewGroup.LayoutParams.MATCH_PARENT;
            lp.height = (int) (h * 0.28f);
            lp.topMargin = top;
        } else {
            lp.width = ViewGroup.LayoutParams.MATCH_PARENT;
            lp.height = ViewGroup.LayoutParams.MATCH_PARENT;
            lp.topMargin = 0;
        }
        videoFrame.setLayoutParams(lp);
    }
         
        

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
            if (req.startsWith("POST /add") && len > 0 && len < 16384) {
                byte[] buf = new byte[len];
                int off = 0;
                while (off < len) { int n = in.read(buf, off, len - off); if (n < 0) break; off += n; }
                String body = new String(buf, 0, off, "UTF-8");
                JSONObject o = new JSONObject();
                for (String kv : body.split("&")) {
                    int i = kv.indexOf('=');
                    if (i > 0) o.put(URLDecoder.decode(kv.substring(0, i), "UTF-8"), URLDecoder.decode(kv.substring(i + 1), "UTF-8"));
                }
                pending = o.toString();
            }
            String page;
            if (req.startsWith("POST /add")) {
                page = "<meta name=viewport content='width=device-width,initial-scale=1'><body style='font-family:sans-serif;background:#07080e;color:#fff;text-align:center;padding:3rem'><h2>✓ G&ouml;nderildi</h2><p>Liste aktarılıyor.</p>";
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
        try { getPackageManager().getPackageInfo(pkg, 0); return true; }
        catch (Exception e) { return false; }
    }

    private String pkgFor(String key) {
        if ("vlc".equals(key)) return installed("org.videolan.vlc") ? "org.videolan.vlc" : null;
        if ("mx".equals(key)) {
            if (installed("com.mxtech.videoplayer.pro")) return "com.mxtech.videoplayer.pro";
            if (installed("com.mxtech.videoplayer.ad")) return "com.mxtech.videoplayer.ad";
        }
        return null;
    }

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
            case KeyEvent.KEYCODE_MENU: case KeyEvent.KEYCODE_SETTINGS: return 10002;
            case KeyEvent.KEYCODE_GUIDE: return 10003;
            default: return 0;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int m = map(e.getKeyCode());
        if (m != 0) {
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
                eval("(function(k){var e=new KeyboardEvent('keydown',{bubbles:true,cancelable:true});"
                    + "Object.defineProperty(e,'keyCode',{get:function(){return k}});document.dispatchEvent(e)})(" + m + ")");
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
        if (exoActive && exo != null) exo.setPlayWhenReady(false);
        eval("window.onAppPause&&onAppPause()");
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (exoActive && exo != null) exo.setPlayWhenReady(true);
        eval("window.onAppResume&&onAppResume()");
    }

    @Override
    protected void onDestroy() {
        stopLanServer();
        if (exo != null) { exo.release(); exo = null; }
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
