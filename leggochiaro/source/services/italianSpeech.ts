const engineRoot = 'https://cdn.jsdelivr.net/npm/@spelling-creator/spellophone@0.2.1/';
let enginePromise: Promise<any> | undefined;

function getEngine() {
  if (!enginePromise) {
    const url = engineRoot + 'dist/browser.js';
    enginePromise = import(/* @vite-ignore */ url).then(async module => ({
      engine: await module.createEspeak({
        dataUrl: engineRoot + 'espeak-ng-data/',
        wasmUrl: engineRoot + 'wasm/espeak-ng.wasm',
        languages: ['it']
      }),
      encodeWav: module.encodeWav
    })).catch(error => {
      enginePromise = undefined;
      throw error;
    });
  }
  return enginePromise;
}

// Un lettore per una sola riproduzione, con annullamento anche durante il caricamento.
export class ItalianSpeech {
  private sequence = 0;
  private utterance: SpeechSynthesisUtterance | null = null;
  private audio: HTMLAudioElement | null = null;
  private url: string | null = null;
  private paused = false;

  stop() {
    this.sequence++;
    this.paused = false;
    if (this.utterance) {
      this.utterance.onend = this.utterance.onerror = null;
      window.speechSynthesis?.cancel();
      this.utterance = null;
    }
    this.releaseAudio();
  }

  private releaseAudio() {
    if (this.audio) {
      this.audio.onended = this.audio.onerror = null;
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio = null;
    }
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
  }

  pause() {
    this.paused = true;
    if (this.utterance) window.speechSynthesis.pause();
    this.audio?.pause();
  }

  resume() {
    this.paused = false;
    if (this.utterance) window.speechSynthesis.resume();
    this.audio?.play().catch(() => this.audio?.onerror?.(new Event('error')));
  }

  speak(text: string, done: () => void, failed: (message: string) => void) {
    this.stop();
    const token = this.sequence;
    const complete = () => {
      if (token !== this.sequence) return;
      this.releaseAudio();
      this.utterance = null;
      done();
    };
    const integrated = async () => {
      if (token !== this.sequence) return;
      this.utterance = null;
      try {
        const {engine, encodeWav} = await getEngine();
        if (token !== this.sequence) return;
        const result = engine.synthesize(text, {voice: 'it', rate: 155});
        this.url = URL.createObjectURL(new Blob([encodeWav(result.samples,result.sampleRate)], {type:'audio/wav'}));
        const audio = new Audio(this.url);
        this.audio = audio;
        audio.onended = complete;
        audio.onerror = () => {
          if (token !== this.sequence) return;
          this.releaseAudio();
          failed('La voce italiana integrata non è disponibile. Verifica la connessione e riprova.');
        };
        if (!this.paused) await audio.play();
      } catch {
        if (token !== this.sequence) return;
        this.releaseAudio();
        failed('La voce italiana integrata non è disponibile. Verifica la connessione e riprova.');
      }
    };
    const voices=window.speechSynthesis?.getVoices()||[];
    const italian=voices.filter(voice=>/^it(?:[-_]|$)/i.test(voice.lang));
    const selected=italian.find(voice=>voice.localService)||italian[0];
    if (!selected || !window.SpeechSynthesisUtterance) {
      void integrated();
      return;
    }
    try {
      const utterance=new SpeechSynthesisUtterance(text);
      this.utterance=utterance;
      utterance.voice=selected;
      utterance.lang=selected.lang;
      utterance.onend=complete;
      utterance.onerror=()=>{void integrated();};
      window.speechSynthesis.speak(utterance);
    } catch { void integrated(); }
  }
}
