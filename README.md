# Random Meme Player (EXE)

A tiny desktop window that plays a random YouTube meme video on launch.

## Requirements

- Python 3.10+
- Internet access (YouTube)

## Setup

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
```

## Run

```bash
python main.py
```

## Build Windows EXE (PyInstaller)

```bash
pip install pyinstaller
pyinstaller --noconfirm --onefile --windowed --name "RandomMemePlayer" main.py
```

The EXE will be in `dist/RandomMemePlayer.exe`.

## Notes

- The app picks a random meme video each launch.
- YouTube autoplay policies can block audio; the embed starts muted.
