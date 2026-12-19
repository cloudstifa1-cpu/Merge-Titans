package com.ravens.mergegrid;
import android.app.Activity;import android.os.Bundle;import android.webkit.WebView;import android.webkit.WebSettings;import android.graphics.Color;import android.os.Vibrator;import android.os.VibrationEffect;import android.os.Build;import android.webkit.JavascriptInterface;import android.speech.tts.TextToSpeech;import java.util.Locale;
public class MainActivity extends Activity {
  WebView w;TextToSpeech tts;boolean ttsReady=false;
  @Override protected void onCreate(Bundle b){super.onCreate(b);
    getWindow().setStatusBarColor(Color.parseColor("#07070f"));
    w=new WebView(this);w.setBackgroundColor(Color.parseColor("#07070f"));
    WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(true);s.setMediaPlaybackRequiresUserGesture(false);
    w.addJavascriptInterface(new Bridge(),"Android");setContentView(w);w.loadUrl("file:///android_asset/index.html");
    tts=new TextToSpeech(this,st->{if(st==TextToSpeech.SUCCESS){tts.setLanguage(Locale.US);ttsReady=true;}});}
  class Bridge{@JavascriptInterface public void vibrate(int ms){Vibrator v=(Vibrator)getSystemService(VIBRATOR_SERVICE);if(v==null)return;
    if(Build.VERSION.SDK_INT>=26)v.vibrate(VibrationEffect.createOneShot(ms,VibrationEffect.DEFAULT_AMPLITUDE));else v.vibrate(ms);}
    // Character voices: one line at a time, with the character's pitch and speed
    @JavascriptInterface public void speak(String text,float pitch,float rate,float vol){if(!ttsReady||tts==null)return;tts.setPitch(Math.max(.1f,pitch));tts.setSpeechRate(Math.max(.1f,rate));
      Bundle p=new Bundle();p.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME,Math.max(0f,Math.min(1f,vol)));tts.speak(text,TextToSpeech.QUEUE_FLUSH,p,"mt");}}
  @Override protected void onDestroy(){if(tts!=null){tts.stop();tts.shutdown();}super.onDestroy();}
  @Override public void onBackPressed(){finish();}
}
