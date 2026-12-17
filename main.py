import random
import webview

VIDEOS = [
    "https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1",
    "https://www.youtube.com/embed/9bZkp7q19f0?autoplay=1&mute=1",
    "https://www.youtube.com/embed/oHg5SJYRHA0?autoplay=1&mute=1",
    "https://www.youtube.com/embed/kJQP7kiw5Fk?autoplay=1&mute=1",
    "https://www.youtube.com/embed/tVj0ZTS4WF4?autoplay=1&mute=1",
]


def main() -> None:
    video_url = random.choice(VIDEOS)
    webview.create_window(
        "Random Meme Player",
        video_url,
        width=640,
        height=360,
        resizable=False,
    )
    webview.start()


if __name__ == "__main__":
    main()
