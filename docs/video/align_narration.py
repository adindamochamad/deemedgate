"""Align the existing narration locally; no personnel or app data leaves the Mac."""

import json
from pathlib import Path

from faster_whisper import WhisperModel


ROOT = Path(__file__).resolve().parent


def main():
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(
        str(ROOT / "narration.mp3"),
        language="en",
        word_timestamps=True,
        beam_size=5,
    )
    result = []
    for segment in segments:
        entry = {
            "start": segment.start,
            "end": segment.end,
            "text": segment.text,
            "words": [
                {"start": w.start, "end": w.end, "word": w.word}
                for w in segment.words or []
            ],
        }
        result.append(entry)
        print(f"{segment.start:6.2f}-{segment.end:6.2f} {segment.text}", flush=True)
    (ROOT / "narration-alignment.json").write_text(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
