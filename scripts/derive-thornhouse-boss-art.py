"""Rebuild the portraits and compact boss sheets from the playable cels (requires Pillow)."""
from argparse import ArgumentParser
from pathlib import Path
import struct
import zlib

from PIL import Image

ART = Path(__file__).resolve().parents[1] / 'dist/arcade/thornhouse/art'
CELL = 52
NATIVE = {'mini': 40, 'mid': 42, 'main': 52}
RANKS = ('mini', 'mid', 'main')


def framed(cel, size, padding):
    """Fit the painted pixels into a codex portrait."""
    bounds = cel.getchannel('A').getbbox()
    if bounds is None:
        raise ValueError('Cannot frame an empty boss cel')
    body = cel.crop(bounds)
    scale = (size - padding * 2) / max(body.size)
    body = body.resize(tuple(max(1, round(n * scale)) for n in body.size), Image.Resampling.NEAREST)
    tile = Image.new('RGBA', (size, size))
    top = (size - body.height) // 2
    tile.paste(body, ((size - body.width) // 2, top))
    return tile


def mounted(cel, size):
    """Register neutral and compatibility sprites to the same foot as combat."""
    n = cel.width
    tile = Image.new('RGBA', (size, size))
    tile.paste(cel, ((size - n) // 2, size - n))
    return tile


def pack(image):
    # Raw scanlines compress the repeated native pixel colours and empty space well.
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

    raw = image.tobytes()
    pitch = image.width * 4
    rows = b''.join(b'\0' + raw[i:i + pitch] for i in range(0, len(raw), pitch))
    header = struct.pack('>IIBBBBB', image.width, image.height, 8, 6, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b'')


def build():
    outputs = {name: Image.new('RGBA', size) for name, size in {
        'court-neutral': (8 * CELL, 5 * CELL),
        'court-finale': (8 * 60, 5 * 60),
        'court-strikes': (14 * CELL, 39 * CELL),
        'champions': (3 * 48, 2 * 48),
        'guardian-regalia': (3 * 80, 80),
    }.items()}
    for rank_index, rank in enumerate(RANKS):
        n = NATIVE[rank]
        with Image.open(ART / f'court-motion-{rank}.png') as atlas:
            if atlas.size != (44 * n, 39 * n):
                raise ValueError(f'Unexpected motion sheet dimensions for {rank}')
            atlas = atlas.convert('RGBA')
        visitors = Image.new('RGBA', (400, 320))
        for row in range(13):
            top = row * n
            slot = rank_index * 10 + row if row < 10 else 30 + 3 * rank_index + row - 10
            neutral = atlas.crop((0, top, n, top + n))
            col, band = slot % 8, slot // 8
            outputs['court-neutral'].paste(mounted(neutral, CELL), (col * CELL, band * CELL))
            outputs['court-finale'].paste(framed(neutral, 60, 3), (col * 60, band * 60))
            for frame in range(14):
                x = (14 + frame) * n
                pose = atlas.crop((x, top, x + n, top + n))
                outputs['court-strikes'].paste(mounted(pose, CELL), (frame * CELL, slot * CELL))
            if row < 10:
                walk = atlas.crop((9 * n, top, 10 * n, top + n))
                for phase, cel in enumerate((neutral, walk)):
                    visitors.paste(mounted(cel, 80), (row % 5 * 80, (row // 5 + 2 * phase) * 80))
            elif rank == 'main':
                outputs['guardian-regalia'].paste(mounted(neutral, 80), ((row - 10) * 80, 0))
            else:
                outputs['champions'].paste(mounted(neutral, 48), ((row - 10) * 48, rank_index * 48))
        outputs[f'boss-{rank}-court'] = visitors
    return outputs


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='verify the shipped images without writing them')
    args = parser.parse_args()
    for name, image in build().items():
        dest = ART / (name + '.png')
        if args.check:
            with Image.open(dest) as saved:
                if image.size != saved.size or image.tobytes() != saved.convert('RGBA').tobytes():
                    raise SystemExit(f'{dest.name} differs from the playable artwork')
        else:
            dest.write_bytes(pack(image))
