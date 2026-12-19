"""只读已发布的照片，为列表生成单独的本地构建缓存。"""
from base64 import b64encode
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import sys
from tempfile import NamedTemporaryFile
from urllib.parse import unquote

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".photo-previews"
ALBUMS = (ROOT / "public/site-photos/albums").resolve()
EDGE = 1080
QUALITY = 92


def published_file(src):
    if not src or not src.startswith("/site-photos/albums/"):
        return None
    source = (ROOT / "public" / unquote(src[1:])).resolve()
    return source if source.is_relative_to(ALBUMS) and source.is_file() else None


def inline_previews(photos, ids):
    """精选小图随主脚本到达，单独的照片请求挂起时也能显示。"""
    thumbs = {photo["id"]: photo.get("thumb") for photo in photos}
    result = {}
    for index, photo_id in enumerate(ids):
        source = published_file(thumbs.get(photo_id))
        if not source:
            continue
        edge = 384 if index == 0 else 144
        data = BytesIO()
        with Image.open(source) as image:
            image.thumbnail((edge, edge), Image.Resampling.LANCZOS)
            image.save(data, "WEBP", quality=48, method=5)
        result[photo_id] = "data:image/webp;base64," + b64encode(data.getvalue()).decode("ascii")
    return result


def preview(photo):
    source = published_file(photo.get("src"))
    if not photo.get("thumb") or not source:
        return None

    data = source.read_bytes()
    version = f"lanczos-{EDGE}-{QUALITY}-v1".encode()
    name = sha256(version + data).hexdigest()[:20] + ".webp"
    target = CACHE / name
    if not target.exists():
        with Image.open(BytesIO(data)) as image:
            if max(image.size) <= EDGE:
                return None
            image.thumbnail((EDGE, EDGE), Image.Resampling.LANCZOS)
            # 不同相册可能使用同一张照片，避免并发构建读到未写完的缓存。
            with NamedTemporaryFile(dir=CACHE, delete=False) as temp:
                image.save(temp, "WEBP", quality=QUALITY, method=5)
            Path(temp.name).replace(target)

    if target.stat().st_size >= len(data):
        return None
    with Image.open(target) as image:
        if photo.get("thumbWidth", 0) < image.width < photo.get("width", 0):
            return dict(id=photo["id"], file=name, width=image.width)
    return None


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True)
    photos = json.loads((ROOT / "src/data/photos.json").read_text(encoding="utf-8"))
    with ThreadPoolExecutor(max_workers=4) as pool:
        previews = [item for item in pool.map(preview, photos) if item]
    print(json.dumps({"previews": previews, "inline": inline_previews(photos, sys.argv[1:])}))
