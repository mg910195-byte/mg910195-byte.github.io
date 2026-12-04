# يحوّل جمل الأذان المُولَّدة لصوت مصطفى باستخدام OpenVoice V2 (MIT)
import glob, os
from openvoice.api import ToneColorConverter
ck = "/tmp/ov/converter"
tc = ToneColorConverter(f"{ck}/config.json", device="cpu", enable_watermark=False)
tc.load_ckpt(f"{ck}/checkpoint.pth")
refs = sorted(glob.glob("tts/ref/*.wav"))
tgt = tc.extract_se(refs)
os.makedirs("tts/conv", exist_ok=True)
for k in ["fajr", "dhuhr", "asr", "maghrib", "isha"]:
    src_path = f"tts/raw_{k}.wav"
    src = tc.extract_se([src_path])
    tc.convert(audio_src_path=src_path, src_se=src, tgt_se=tgt, output_path=f"tts/conv/{k}.wav", tau=0.3)
    print("ok", k)
